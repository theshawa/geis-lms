import { AddIcon, ArrowLeftIcon } from "@sanity/icons"
import {
  Button,
  Card,
  Flex,
  Grid,
  Heading,
  Select,
  Stack,
  Text,
  TextArea,
  TextInput,
  useToast,
} from "@sanity/ui"
import { useEffect, useState } from "react"
import { useClient } from "sanity"

import { fromLocalInput, toLocalInput } from "../../../lib/assessments/format"
import type {
  AssessmentInput,
  AssessmentStatus,
  AssessmentType,
  AudioClip,
  Question,
  QuestionKind,
} from "../../../lib/assessments/types"
import { adminApi } from "./api"
import { AudioUploadButton } from "./AudioUploadButton"
import { ClipCard } from "./ClipCard"
import { Field } from "./Field"
import { newId } from "./id"
import { QuestionCard } from "./QuestionCard"

type CourseOption = {
  _id: string
  title: string
  lessons: { key: string; title: string }[]
}

// Accepted answers are typed as text, one per line, and split when saving
type Draft = Omit<AssessmentInput, "answers"> & {
  answers: Record<string, string>
}

const EMPTY: Draft = {
  type: "quiz",
  status: "draft",
  title: "",
  instructions: "",
  courseId: "",
  courseTitle: "",
  lessonKey: "",
  lessonTitle: "",
  dueAt: null,
  timeLimitMin: null,
  maxAttempts: 1,
  clips: [],
  questions: [],
  answers: {},
}

/** Questions in the order students see them: clip by clip */
function inOrder({ clips, questions }: Pick<Draft, "clips" | "questions">) {
  if (!clips.length) return questions
  return clips.flatMap((c) => questions.filter((q) => q.clipId === c.id))
}

function toDraft(input: AssessmentInput): Draft {
  return {
    ...input,
    answers: Object.fromEntries(
      Object.entries(input.answers).map(([id, list]) => [id, list.join("\n")])
    ),
  }
}

function toInput(draft: Draft, status: AssessmentStatus): AssessmentInput {
  return {
    ...draft,
    status,
    questions: inOrder(draft),
    answers: Object.fromEntries(
      draft.questions.map((q) => [
        q.id,
        (draft.answers[q.id] ?? "").split("\n").filter((a) => a.trim()),
      ])
    ),
  }
}

export function QuizEditor({
  id: initialId,
  newType,
  onDone,
}: {
  id: string | null
  /** Used when creating, so when `id` is null */
  newType: AssessmentType
  onDone: () => void
}) {
  const toast = useToast()
  const client = useClient({ apiVersion: "2024-01-01" })
  const [id, setId] = useState(initialId)
  const [draft, setDraft] = useState<Draft | null>(
    initialId ? null : { ...EMPTY, type: newType }
  )
  // Clip ID → address for listening to the audio here
  const [audioUrls, setAudioUrls] = useState<Record<string, string>>({})
  const [uploads, setUploads] = useState(0)
  const [hasAttempts, setHasAttempts] = useState(false)
  const [courses, setCourses] = useState<CourseOption[]>([])
  const [dirty, setDirty] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    if (!initialId) return
    adminApi<{
      assessment: AssessmentInput
      hasAttempts: boolean
      audioUrls: Record<string, string>
    }>(`/${initialId}`)
      .then((d) => {
        setDraft(toDraft(d.assessment))
        setHasAttempts(d.hasAttempts)
        setAudioUrls(d.audioUrls)
      })
      .catch((err: Error) => setError(err.message))
  }, [initialId])

  useEffect(() => {
    client
      .withConfig({ perspective: "published" })
      .fetch<CourseOption[]>(
        `*[_type == "course"] | order(title asc) {
          _id, title,
          "lessons": coalesce(modules[].lessons[]{ "key": _key, title }, [])
        }`
      )
      .then(setCourses)
      .catch(() => setError("Could not load the courses. Reload the page."))
  }, [client])

  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [dirty])

  if (!draft) {
    return (
      <Stack space={4}>
        <Text size={1} muted={!error}>
          {error || "Loading…"}
        </Text>
        {error && (
          <Flex>
            <Button mode="ghost" text="All quizzes" onClick={onDone} />
          </Flex>
        )}
      </Stack>
    )
  }

  function patch(changes: Partial<Draft>) {
    setDraft((d) => d && { ...d, ...changes })
    setDirty(true)
    setError("")
    setLeaving(false)
  }

  function patchQuestion(questionId: string, changes: Partial<Question>) {
    setDraft(
      (d) =>
        d && {
          ...d,
          questions: d.questions.map((q) =>
            q.id === questionId ? { ...q, ...changes } : q
          ),
        }
    )
    setDirty(true)
    setError("")
  }

  function setAnswer(questionId: string, value: string) {
    setDraft(
      (d) => d && { ...d, answers: { ...d.answers, [questionId]: value } }
    )
    setDirty(true)
    setError("")
  }

  function patchClip(clipId: string, changes: Partial<AudioClip>) {
    setDraft(
      (d) =>
        d && {
          ...d,
          clips: d.clips.map((c) =>
            c.id === clipId ? { ...c, ...changes } : c
          ),
        }
    )
    setDirty(true)
    setError("")
  }

  function addClip(path: string, file: File) {
    const clip: AudioClip = {
      id: newId(),
      title: file.name.replace(/\.[^.]+$/, ""),
      path,
      maxPlays: 2,
    }
    // Uses the latest draft: the teacher may have typed during the upload
    setDraft((d) => d && { ...d, clips: [...d.clips, clip] })
    setAudioUrls((urls) => ({ ...urls, [clip.id]: URL.createObjectURL(file) }))
    setDirty(true)
    setError("")
  }

  function addQuestion(kind: QuestionKind, clipId: string | null) {
    patch({
      questions: [
        ...draft!.questions,
        {
          id: newId(),
          kind,
          prompt: "",
          points: 1,
          clipId,
          options:
            kind === "mcq"
              ? [
                  { id: newId(), text: "" },
                  { id: newId(), text: "" },
                ]
              : [],
        },
      ],
    })
  }

  /** Swaps with the next or previous question of the same clip */
  function moveQuestion(q: Question, by: 1 | -1) {
    const questions = [...inOrder(draft!)]
    const from = questions.indexOf(q)
    const other = questions[from + by]
    if (other?.clipId !== q.clipId) return
    questions.splice(from, 1)
    questions.splice(from + by, 0, q)
    patch({ questions })
  }

  async function save(status: AssessmentStatus) {
    setSaving(true)
    setError("")
    try {
      const saved = await adminApi<{ id: string }>(
        id ? `/${id}` : "",
        id ? "PUT" : "POST",
        toInput(draft!, status)
      )
      setId(saved.id)
      setDraft((d) => d && { ...d, status })
      setDirty(false)
      toast.push({
        title: status === "published" ? "Quiz published" : "Draft saved",
        status: "success",
      })
      if (status === "published") onDone()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  const lessons = courses.find((c) => c._id === draft.courseId)?.lessons ?? []
  const published = draft.status === "published"
  const listening = draft.type === "listening"
  const questions = inOrder(draft)
  const busy = saving || uploads > 0
  const countUpload = (active: boolean) =>
    setUploads((n) => n + (active ? 1 : -1))

  const questionList = (clipId: string | null) => {
    const group = questions.filter((q) => q.clipId === clipId)
    return (
      <Stack space={4}>
        {group.map((q, i) => (
          <QuestionCard
            key={q.id}
            question={q}
            number={questions.indexOf(q) + 1}
            isFirst={i === 0}
            isLast={i === group.length - 1}
            locked={hasAttempts}
            answer={draft.answers[q.id] ?? ""}
            onAnswer={(value) => setAnswer(q.id, value)}
            onChange={(changes) => patchQuestion(q.id, changes)}
            onMove={(by) => moveQuestion(q, by)}
            onRemove={() =>
              patch({ questions: questions.filter((x) => x.id !== q.id) })
            }
          />
        ))}
        {!hasAttempts && (
          <Flex gap={2} wrap="wrap">
            <Button
              mode="ghost"
              icon={AddIcon}
              text="Multiple choice"
              fontSize={1}
              padding={3}
              onClick={() => addQuestion("mcq", clipId)}
            />
            <Button
              mode="ghost"
              icon={AddIcon}
              text="Fill in the gap"
              fontSize={1}
              padding={3}
              onClick={() => addQuestion("gap_fill", clipId)}
            />
          </Flex>
        )}
      </Stack>
    )
  }

  return (
    <Stack space={5}>
      <Flex align="center" gap={3}>
        <Button
          mode="bleed"
          icon={ArrowLeftIcon}
          text={leaving ? "Leave without saving" : "All quizzes"}
          tone={leaving ? "critical" : "default"}
          fontSize={1}
          padding={3}
          onClick={() => (dirty && !leaving ? setLeaving(true) : onDone())}
        />
        {leaving && <Text size={1}>You have unsaved changes.</Text>}
      </Flex>

      <Heading size={3}>
        {id ? "Edit " : "New "}
        {listening ? "listening quiz" : "quiz"}
      </Heading>

      {hasAttempts && (
        <Card padding={4} radius={2} tone="caution">
          <Text size={1}>
            Students have started this quiz. You can fix wording, points and
            correct answers, and every score updates automatically. You can’t
            add questions, remove options, change the audio or move the quiz.
          </Text>
        </Card>
      )}

      <Card padding={4} radius={2} shadow={1}>
        <Stack space={4}>
          <Field label="Title">
            {(fieldId) => (
              <TextInput
                id={fieldId}
                value={draft.title}
                onChange={(e) => patch({ title: e.currentTarget.value })}
              />
            )}
          </Field>

          <Grid columns={[1, 2]} gap={4}>
            <Field label="Course">
              {(fieldId) => (
                <Select
                  id={fieldId}
                  value={draft.courseId}
                  disabled={hasAttempts}
                  onChange={(e) => {
                    const course = courses.find(
                      (c) => c._id === e.currentTarget.value
                    )
                    patch({
                      courseId: course?._id ?? "",
                      courseTitle: course?.title ?? "",
                      lessonKey: "",
                      lessonTitle: "",
                    })
                  }}
                >
                  <option value="">Choose a course</option>
                  {draft.courseId &&
                    !courses.some((c) => c._id === draft.courseId) && (
                      <option value={draft.courseId}>
                        {draft.courseTitle}
                      </option>
                    )}
                  {courses.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.title}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field label="Lesson">
              {(fieldId) => (
                <Select
                  id={fieldId}
                  value={draft.lessonKey}
                  disabled={hasAttempts || !draft.courseId}
                  onChange={(e) => {
                    const lesson = lessons.find(
                      (l) => l.key === e.currentTarget.value
                    )
                    patch({
                      lessonKey: lesson?.key ?? "",
                      lessonTitle: lesson?.title ?? "",
                    })
                  }}
                >
                  <option value="">Choose a lesson</option>
                  {draft.lessonKey &&
                    !lessons.some((l) => l.key === draft.lessonKey) && (
                      <option value={draft.lessonKey}>
                        {draft.lessonTitle}
                      </option>
                    )}
                  {lessons.map((l) => (
                    <option key={l.key} value={l.key}>
                      {l.title}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          </Grid>

          <Field label="Instructions (optional)">
            {(fieldId) => (
              <TextArea
                id={fieldId}
                rows={3}
                value={draft.instructions}
                onChange={(e) => patch({ instructions: e.currentTarget.value })}
              />
            )}
          </Field>

          <Grid columns={[1, 3]} gap={4}>
            <Field label="Due (Sri Lanka time, optional)">
              {(fieldId) => (
                <TextInput
                  id={fieldId}
                  type="datetime-local"
                  value={toLocalInput(draft.dueAt)}
                  onChange={(e) =>
                    patch({ dueAt: fromLocalInput(e.currentTarget.value) })
                  }
                />
              )}
            </Field>
            <Field label="Time limit in minutes (optional)">
              {(fieldId) => (
                <TextInput
                  id={fieldId}
                  type="number"
                  min={1}
                  value={draft.timeLimitMin ?? ""}
                  onChange={(e) =>
                    patch({
                      timeLimitMin: e.currentTarget.value
                        ? Number(e.currentTarget.value)
                        : null,
                    })
                  }
                />
              )}
            </Field>
            <Field label="Attempts allowed">
              {(fieldId) => (
                <TextInput
                  id={fieldId}
                  type="number"
                  min={1}
                  max={20}
                  value={draft.maxAttempts || ""}
                  onChange={(e) =>
                    patch({ maxAttempts: Number(e.currentTarget.value) })
                  }
                />
              )}
            </Field>
          </Grid>
        </Stack>
      </Card>

      <Stack space={4}>
        <Heading size={1}>
          {listening ? "Audio and questions" : "Questions"}
        </Heading>
        {listening ? (
          <Stack space={5}>
            {draft.clips.map((clip) => (
              <ClipCard
                key={clip.id}
                clip={clip}
                url={audioUrls[clip.id]}
                questionCount={
                  questions.filter((q) => q.clipId === clip.id).length
                }
                locked={hasAttempts}
                onChange={(changes) => patchClip(clip.id, changes)}
                onReplace={(path, file) => {
                  patchClip(clip.id, { path })
                  setAudioUrls((urls) => ({
                    ...urls,
                    [clip.id]: URL.createObjectURL(file),
                  }))
                }}
                onUploading={countUpload}
                onRemove={() =>
                  patch({
                    clips: draft.clips.filter((c) => c.id !== clip.id),
                    questions: questions.filter((q) => q.clipId !== clip.id),
                  })
                }
              >
                {questionList(clip.id)}
              </ClipCard>
            ))}
            {!hasAttempts && (
              <AudioUploadButton
                text="Add audio clip"
                onUploaded={addClip}
                onUploading={countUpload}
              />
            )}
          </Stack>
        ) : (
          questionList(null)
        )}
      </Stack>

      {error && (
        <Card padding={4} radius={2} tone="critical" role="alert">
          <Text size={1}>{error}</Text>
        </Card>
      )}

      <Flex gap={2} justify="flex-end">
        <Button
          mode="ghost"
          text={published ? "Unpublish" : "Save draft"}
          disabled={busy}
          onClick={() => void save("draft")}
        />
        <Button
          tone="primary"
          text={published ? "Save changes" : "Publish"}
          disabled={busy}
          onClick={() => void save("published")}
        />
      </Flex>
    </Stack>
  )
}
