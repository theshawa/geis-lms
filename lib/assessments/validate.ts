import { AUDIO_PATH_RE } from "./audio-rules"
import { normalizeAnswer } from "./grade"
import type {
  Assessment,
  AssessmentInput,
  AssessmentKey,
  AudioClip,
  Question,
  QuestionOption,
} from "./types"

const ID_RE = /^[\w-]{1,64}$/
const MAX_QUESTIONS = 100
const MAX_CLIPS = 20
const MAX_OPTIONS = 8
const MAX_ACCEPTED = 20

class InputError extends Error {}

function fail(message: string): never {
  throw new InputError(message)
}

function record(value: unknown, name: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    fail(`Invalid ${name}.`)
  return value as Record<string, unknown>
}

function text(value: unknown, name: string, max: number): string {
  const s = value ?? ""
  if (typeof s !== "string") fail(`Invalid ${name}.`)
  const trimmed = s.trim()
  if (trimmed.length > max)
    fail(`${name} is too long (maximum ${max} characters).`)
  return trimmed
}

function required(value: unknown, name: string, max: number): string {
  return text(value, name, max) || fail(`${name} is required.`)
}

function integer(value: unknown, name: string, min: number, max: number) {
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < min ||
    value > max
  )
    fail(`${name} must be a whole number from ${min} to ${max}.`)
  return value
}

function list(value: unknown, name: string, max: number): unknown[] {
  if (!Array.isArray(value)) fail(`Invalid ${name}.`)
  if (value.length > max) fail(`Too many ${name} (maximum ${max}).`)
  return value
}

function uniqueId(value: unknown, seen: Set<string>, name: string): string {
  if (typeof value !== "string" || !ID_RE.test(value) || seen.has(value))
    fail(`${name}: invalid ID.`)
  seen.add(value)
  return value
}

/**
 * Checks what the Studio editor sends. Drafts may be incomplete;
 * a published quiz must be fully answerable and markable.
 */
export function parseAssessmentInput(
  body: unknown
): { data: AssessmentInput } | { error: string } {
  try {
    const input = record(body, "quiz")
    const status = input.status
    if (status !== "draft" && status !== "published") fail("Invalid status.")
    const strict = status === "published"
    const type = input.type ?? "quiz"
    if (type !== "quiz" && type !== "listening") fail("Invalid quiz type.")

    let dueAt: string | null = null
    if (input.dueAt !== null && input.dueAt !== undefined) {
      const time =
        typeof input.dueAt === "string" ? Date.parse(input.dueAt) : NaN
      if (Number.isNaN(time)) fail("Invalid due date.")
      dueAt = new Date(time).toISOString()
    }

    const clipIds = new Set<string>()
    const clips = list(input.clips ?? [], "audio clips", MAX_CLIPS).map(
      (raw, index): AudioClip => {
        const name = `Audio clip ${index + 1}`
        const c = record(raw, name)
        if (typeof c.path !== "string" || !AUDIO_PATH_RE.test(c.path))
          fail(`${name}: upload the audio again.`)
        return {
          id: uniqueId(c.id, clipIds, name),
          title: text(c.title, `${name} title`, 200) || name,
          path: c.path,
          maxPlays:
            c.maxPlays === null || c.maxPlays === undefined
              ? null
              : integer(c.maxPlays, `${name} plays allowed`, 1, 20),
        }
      }
    )
    if (type === "quiz" && clips.length)
      fail("Only a listening quiz can have audio.")
    if (new Set(clips.map((c) => c.path)).size !== clips.length)
      fail("Two audio clips use the same file.")

    const rawAnswers = record(input.answers, "answers")
    const answers: AssessmentKey = {}
    const questionIds = new Set<string>()

    const questions = list(input.questions, "questions", MAX_QUESTIONS).map(
      (raw, index): Question => {
        const name = `Question ${index + 1}`
        const q = record(raw, name)
        const id = uniqueId(q.id, questionIds, name)
        const kind = q.kind
        if (kind !== "mcq" && kind !== "gap_fill")
          fail(`${name}: invalid type.`)
        const prompt = text(q.prompt, `${name} text`, 2000)
        if (strict && !prompt) fail(`${name} needs some text.`)
        const points = integer(q.points, `${name} points`, 1, 100)
        let clipId: string | null = null
        if (type === "listening") {
          if (typeof q.clipId !== "string" || !clipIds.has(q.clipId))
            fail(`${name} needs an audio clip.`)
          clipId = q.clipId
        }
        const accepted = list(
          Object.hasOwn(rawAnswers, id) ? rawAnswers[id] : [],
          `${name} answers`,
          MAX_ACCEPTED
        ).map((a) => text(a, `${name} answer`, 300))

        if (kind === "gap_fill") {
          answers[id] = accepted.filter((a) => normalizeAnswer(a) !== "")
          if (strict && !answers[id].length)
            fail(`${name} needs at least one correct answer.`)
          return { id, kind, prompt, options: [], points, clipId }
        }

        const optionIds = new Set<string>()
        const options = list(q.options, `${name} options`, MAX_OPTIONS).map(
          (rawOption): QuestionOption => {
            const o = record(rawOption, `${name} option`)
            return {
              id: uniqueId(o.id, optionIds, name),
              text: text(o.text, `${name} option`, 500),
            }
          }
        )
        answers[id] = accepted.filter((a) => optionIds.has(a)).slice(0, 1)
        if (strict) {
          if (options.length < 2) fail(`${name} needs at least two options.`)
          if (options.some((o) => !o.text)) fail(`${name} has an empty option.`)
          if (!answers[id].length) fail(`${name}: choose the correct option.`)
        }
        return { id, kind, prompt, options, points, clipId }
      }
    )
    if (strict) {
      if (type === "listening" && !clips.length)
        fail("Add at least one audio clip.")
      for (const clip of clips)
        if (!questions.some((q) => q.clipId === clip.id))
          fail(`“${clip.title}” needs at least one question.`)
      if (!questions.length) fail("Add at least one question.")
    }

    return {
      data: {
        type,
        status,
        title: required(input.title, "Title", 200),
        instructions: text(input.instructions, "Instructions", 5000),
        courseId: required(input.courseId, "Course", 200),
        courseTitle: text(input.courseTitle, "Course title", 300),
        lessonKey: required(input.lessonKey, "Lesson", 200),
        lessonTitle: text(input.lessonTitle, "Lesson title", 300),
        dueAt,
        timeLimitMin:
          input.timeLimitMin === null || input.timeLimitMin === undefined
            ? null
            : integer(input.timeLimitMin, "Time limit", 1, 600),
        maxAttempts: integer(input.maxAttempts, "Attempts allowed", 1, 20),
        clips,
        questions,
        answers,
      },
    }
  } catch (err) {
    if (err instanceof InputError) return { error: err.message }
    throw err
  }
}

type Editable = Pick<
  Assessment,
  "type" | "courseId" | "lessonKey" | "clips" | "questions"
>

/**
 * Once a student has started, wording and correct answers can still be fixed,
 * but nothing may change that would make existing answers unfair or unreadable.
 */
export function editBlockedReason(
  before: Editable,
  after: Editable
): string | null {
  if (
    before.courseId !== after.courseId ||
    before.lessonKey !== after.lessonKey
  )
    return "Students have started this quiz, so it can't move to another lesson."
  const files = (a: Editable) =>
    a.clips
      .map((c) => `${c.id} ${c.path}`)
      .sort()
      .join()
  if (before.type !== after.type || files(before) !== files(after))
    return "Students have started this quiz, so its audio can't be changed. Create a new quiz instead."
  const old = new Map(before.questions.map((q) => [q.id, q]))
  for (const q of after.questions) {
    const previous = old.get(q.id)
    if (!previous || previous.kind !== q.kind || previous.clipId !== q.clipId)
      return "Students have started this quiz, so questions can't be added. Create a new quiz instead."
    if (previous.options.some((o) => !q.options.some((n) => n.id === o.id)))
      return "Students have started this quiz, so options can't be removed."
  }
  return null
}
