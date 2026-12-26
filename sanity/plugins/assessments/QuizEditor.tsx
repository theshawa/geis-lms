import {
  AddIcon,
  ArrowDownIcon,
  ArrowLeftIcon,
  ArrowUpIcon,
  TrashIcon,
} from "@sanity/icons"
import {
  Box,
  Button,
  Card,
  Flex,
  Grid,
  Heading,
  Radio,
  Select,
  Stack,
  Text,
  TextArea,
  TextInput,
  useToast,
} from "@sanity/ui"
import { useEffect, useId, useState, type ReactNode } from "react"
import { useClient } from "sanity"

import { fromLocalInput, toLocalInput } from "../../../lib/assessments/format"
import type {
  AssessmentInput,
  AssessmentStatus,
  Question,
  QuestionKind,
} from "../../../lib/assessments/types"
import { adminApi } from "./api"

type CourseOption = {
  _id: string
  title: string
  lessons: { key: string; title: string }[]
}

// Accepted answers are typed as text, one per line, and split when saving
type Draft = Omit<AssessmentInput, "answers"> & {
  answers: Record<string, string>
}

const newId = () => crypto.randomUUID().slice(0, 8)

const EMPTY: Draft = {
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
  questions: [],
  answers: {},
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
  onDone,
}: {
  id: string | null
  onDone: () => void
}) {
  const toast = useToast()
  const client = useClient({ apiVersion: "2024-01-01" })
  const [id, setId] = useState(initialId)
  const [draft, setDraft] = useState<Draft | null>(initialId ? null : EMPTY)
  const [hasAttempts, setHasAttempts] = useState(false)
  const [courses, setCourses] = useState<CourseOption[]>([])
  const [dirty, setDirty] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    if (!initialId) return
    adminApi<{ assessment: AssessmentInput; hasAttempts: boolean }>(
      `/${initialId}`
    )
      .then((d) => {
        setDraft(toDraft(d.assessment))
        setHasAttempts(d.hasAttempts)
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

  function addQuestion(kind: QuestionKind) {
    patch({
      questions: [
        ...draft!.questions,
        {
          id: newId(),
          kind,
          prompt: "",
          points: 1,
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

  function moveQuestion(index: number, by: number) {
    const questions = [...draft!.questions]
    const [moved] = questions.splice(index, 1)
    questions.splice(index + by, 0, moved)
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

      <Heading size={3}>{id ? "Edit quiz" : "New quiz"}</Heading>

      {hasAttempts && (
        <Card padding={4} radius={2} tone="caution">
          <Text size={1}>
            Students have started this quiz. You can fix wording, points and
            correct answers, and every score updates automatically. You can’t
            add questions, remove options or move the quiz.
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
        <Heading size={1}>Questions</Heading>
        {draft.questions.map((q, i) => (
          <QuestionCard
            key={q.id}
            question={q}
            number={i + 1}
            isLast={i === draft.questions.length - 1}
            locked={hasAttempts}
            answer={draft.answers[q.id] ?? ""}
            onAnswer={(value) => setAnswer(q.id, value)}
            onChange={(changes) => patchQuestion(q.id, changes)}
            onMove={(by) => moveQuestion(i, by)}
            onRemove={() =>
              patch({ questions: draft.questions.filter((x) => x.id !== q.id) })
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
              onClick={() => addQuestion("mcq")}
            />
            <Button
              mode="ghost"
              icon={AddIcon}
              text="Fill in the gap"
              fontSize={1}
              padding={3}
              onClick={() => addQuestion("gap_fill")}
            />
          </Flex>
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
          disabled={saving}
          onClick={() => void save("draft")}
        />
        <Button
          tone="primary"
          text={published ? "Save changes" : "Publish"}
          disabled={saving}
          onClick={() => void save("published")}
        />
      </Flex>
    </Stack>
  )
}

function Field({
  label,
  children,
}: {
  label: string
  children: (id: string) => ReactNode
}) {
  const id = useId()
  return (
    <Stack space={2}>
      <Text as="label" htmlFor={id} size={1} weight="medium">
        {label}
      </Text>
      {children(id)}
    </Stack>
  )
}

function QuestionCard({
  question: q,
  number,
  isLast,
  locked,
  answer,
  onAnswer,
  onChange,
  onMove,
  onRemove,
}: {
  question: Question
  number: number
  isLast: boolean
  locked: boolean
  answer: string
  onAnswer: (value: string) => void
  onChange: (changes: Partial<Question>) => void
  onMove: (by: number) => void
  onRemove: () => void
}) {
  return (
    <Card padding={4} radius={2} shadow={1}>
      <Stack space={4}>
        <Flex align="center" gap={2}>
          <Box flex={1}>
            <Text size={1} weight="semibold">
              {number}.{" "}
              {q.kind === "mcq" ? "Multiple choice" : "Fill in the gap"}
            </Text>
          </Box>
          <Button
            mode="bleed"
            icon={ArrowUpIcon}
            aria-label={`Move question ${number} up`}
            disabled={number === 1}
            onClick={() => onMove(-1)}
          />
          <Button
            mode="bleed"
            icon={ArrowDownIcon}
            aria-label={`Move question ${number} down`}
            disabled={isLast}
            onClick={() => onMove(1)}
          />
          <Button
            mode="bleed"
            tone="critical"
            icon={TrashIcon}
            aria-label={`Remove question ${number}`}
            onClick={onRemove}
          />
        </Flex>

        <Field
          label={
            q.kind === "mcq" ? "Question" : "Question (type ____ for the gap)"
          }
        >
          {(id) => (
            <TextArea
              id={id}
              rows={2}
              value={q.prompt}
              onChange={(e) => onChange({ prompt: e.currentTarget.value })}
            />
          )}
        </Field>

        {q.kind === "mcq" ? (
          <Stack space={3}>
            <Text size={1} weight="medium">
              Options (select the correct one)
            </Text>
            {q.options.map((o, i) => (
              <Flex key={o.id} align="center" gap={3}>
                <Radio
                  name={`correct-${q.id}`}
                  aria-label={`Option ${i + 1} is correct`}
                  checked={answer === o.id}
                  onChange={() => onAnswer(o.id)}
                />
                <Box flex={1}>
                  <TextInput
                    aria-label={`Option ${i + 1}`}
                    value={o.text}
                    onChange={(e) => {
                      const text = e.currentTarget.value
                      onChange({
                        options: q.options.map((x) =>
                          x.id === o.id ? { ...x, text } : x
                        ),
                      })
                    }}
                  />
                </Box>
                <Button
                  mode="bleed"
                  icon={TrashIcon}
                  aria-label={`Remove option ${i + 1}`}
                  disabled={locked || q.options.length <= 2}
                  onClick={() => {
                    onChange({
                      options: q.options.filter((x) => x.id !== o.id),
                    })
                    if (answer === o.id) onAnswer("")
                  }}
                />
              </Flex>
            ))}
            {q.options.length < 8 && (
              <Flex>
                <Button
                  mode="bleed"
                  icon={AddIcon}
                  text="Add option"
                  fontSize={1}
                  padding={2}
                  onClick={() =>
                    onChange({
                      options: [...q.options, { id: newId(), text: "" }],
                    })
                  }
                />
              </Flex>
            )}
          </Stack>
        ) : (
          <Field label="Correct answers (one per line, capitals don’t matter)">
            {(id) => (
              <TextArea
                id={id}
                rows={2}
                value={answer}
                onChange={(e) => onAnswer(e.currentTarget.value)}
              />
            )}
          </Field>
        )}

        <Box style={{ maxWidth: 120 }}>
          <Field label="Points">
            {(id) => (
              <TextInput
                id={id}
                type="number"
                min={1}
                max={100}
                value={q.points || ""}
                onChange={(e) =>
                  onChange({ points: Number(e.currentTarget.value) })
                }
              />
            )}
          </Field>
        </Box>
      </Stack>
    </Card>
  )
}
