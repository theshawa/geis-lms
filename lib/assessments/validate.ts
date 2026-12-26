import { normalizeAnswer } from "./grade"
import type {
  Assessment,
  AssessmentInput,
  AssessmentKey,
  Question,
  QuestionOption,
} from "./types"

const ID_RE = /^[\w-]{1,64}$/
const MAX_QUESTIONS = 100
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

    let dueAt: string | null = null
    if (input.dueAt !== null && input.dueAt !== undefined) {
      const time = typeof input.dueAt === "string" ? Date.parse(input.dueAt) : NaN
      if (Number.isNaN(time)) fail("Invalid due date.")
      dueAt = new Date(time).toISOString()
    }

    const rawAnswers = record(input.answers, "answers")
    const answers: AssessmentKey = {}
    const questionIds = new Set<string>()

    const questions = list(input.questions, "questions", MAX_QUESTIONS).map(
      (raw, index): Question => {
        const name = `Question ${index + 1}`
        const q = record(raw, name)
        const id = uniqueId(q.id, questionIds, name)
        const kind = q.kind
        if (kind !== "mcq" && kind !== "gap_fill") fail(`${name}: invalid type.`)
        const prompt = text(q.prompt, `${name} text`, 2000)
        if (strict && !prompt) fail(`${name} needs some text.`)
        const points = integer(q.points, `${name} points`, 1, 100)
        const accepted = list(
          Object.hasOwn(rawAnswers, id) ? rawAnswers[id] : [],
          `${name} answers`,
          MAX_ACCEPTED
        ).map((a) => text(a, `${name} answer`, 300))

        if (kind === "gap_fill") {
          answers[id] = accepted.filter((a) => normalizeAnswer(a) !== "")
          if (strict && !answers[id].length)
            fail(`${name} needs at least one correct answer.`)
          return { id, kind, prompt, options: [], points }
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
        return { id, kind, prompt, options, points }
      }
    )
    if (strict && !questions.length) fail("Add at least one question.")

    return {
      data: {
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
        questions,
        answers,
      },
    }
  } catch (err) {
    if (err instanceof InputError) return { error: err.message }
    throw err
  }
}

/**
 * Once a student has started, wording and correct answers can still be fixed,
 * but nothing may change that would make existing answers unfair or unreadable.
 */
export function editBlockedReason(
  before: Pick<Assessment, "courseId" | "lessonKey" | "questions">,
  after: Pick<Assessment, "courseId" | "lessonKey" | "questions">
): string | null {
  if (before.courseId !== after.courseId || before.lessonKey !== after.lessonKey)
    return "Students have started this quiz, so it can't move to another lesson."
  const old = new Map(before.questions.map((q) => [q.id, q]))
  for (const q of after.questions) {
    const previous = old.get(q.id)
    if (!previous || previous.kind !== q.kind)
      return "Students have started this quiz, so questions can't be added. Create a new quiz instead."
    if (previous.options.some((o) => !q.options.some((n) => n.id === o.id)))
      return "Students have started this quiz, so options can't be removed."
  }
  return null
}
