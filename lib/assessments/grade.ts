import type {
  Answers,
  Assessment,
  AssessmentKey,
  Question,
  ReviewItem,
  Submission,
} from "./types"

// Extra time for a submit that was sent as the clock ran out
export const GRACE_MS = 30_000

const MAX_ANSWER_LENGTH = 300

/** Ignores case, extra spaces and curly vs straight quotes */
export function normalizeAnswer(text: string) {
  return text
    .normalize("NFKC")
    .replace(/[\u2018\u2019\u02BC]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase()
}

/** Keeps only answers to real questions, and only options that exist */
export function sanitizeAnswers(questions: Question[], raw: unknown): Answers {
  const clean: Answers = {}
  if (!raw || typeof raw !== "object") return clean
  const input = new Map(Object.entries(raw))
  for (const q of questions) {
    const value = input.get(q.id)
    if (typeof value !== "string" || !value.trim()) continue
    if (q.kind === "mcq") {
      if (q.options.some((o) => o.id === value)) clean[q.id] = value
    } else {
      clean[q.id] = value.slice(0, MAX_ANSWER_LENGTH)
    }
  }
  return clean
}

function isCorrect(q: Question, accepted: string[], answer?: string) {
  if (!answer) return false
  if (q.kind === "mcq") return accepted.includes(answer)
  const given = normalizeAnswer(answer)
  return accepted.some((a) => normalizeAnswer(a) === given)
}

/**
 * Marks are worked out from the current answer key every time instead of being
 * stored, so when a teacher corrects a wrong key every past attempt is fixed.
 */
export function reviewAnswers(
  questions: Question[],
  key: AssessmentKey,
  answers: Answers,
  reveal: boolean
): ReviewItem[] {
  return questions.map((q) => {
    const accepted = key[q.id] ?? []
    const given = answers[q.id]
    const correct = isCorrect(q, accepted, given)
    const label = (value: string) =>
      q.kind === "mcq"
        ? (q.options.find((o) => o.id === value)?.text ?? value)
        : value
    return {
      id: q.id,
      prompt: q.prompt,
      points: q.points,
      score: correct ? q.points : 0,
      correct,
      answer: given ? label(given) : null,
      correctAnswer: reveal ? accepted.map(label).join(" / ") : null,
    }
  })
}

export function scoreAnswers(
  questions: Question[],
  key: AssessmentKey,
  answers: Answers
) {
  const items = reviewAnswers(questions, key, answers, false)
  return {
    score: items.reduce((sum, i) => sum + i.score, 0),
    total: items.reduce((sum, i) => sum + i.points, 0),
  }
}

export function isClosed(assessment: Pick<Assessment, "dueAt">, now: number) {
  return assessment.dueAt !== null && now >= Date.parse(assessment.dueAt)
}

/** The earlier of the attempt's time limit and the quiz due date */
export function attemptDeadline(
  submission: Pick<Submission, "timeLimitAt">,
  assessment: Pick<Assessment, "dueAt">
): number | null {
  const times = [submission.timeLimitAt, assessment.dueAt]
    .filter((t): t is string => t !== null)
    .map((t) => Date.parse(t))
  return times.length ? Math.min(...times) : null
}

/**
 * An attempt whose time ran out counts as submitted with its last saved
 * answers, even if the student closed the browser and never pressed Submit.
 */
export function settle(
  submission: Submission,
  assessment: Pick<Assessment, "dueAt">,
  now: number
): Submission {
  if (submission.status === "submitted") return submission
  const deadline = attemptDeadline(submission, assessment)
  if (deadline === null || now <= deadline + GRACE_MS) return submission
  return {
    ...submission,
    status: "submitted",
    submittedAt: new Date(deadline).toISOString(),
  }
}

/**
 * Correct answers stay hidden while they could still help someone: until the
 * due date, or without one, until this student has used every attempt.
 */
export function canRevealAnswers(
  assessment: Pick<Assessment, "dueAt" | "maxAttempts">,
  submittedAttempts: number,
  now: number
) {
  if (assessment.dueAt !== null) return isClosed(assessment, now - GRACE_MS)
  return submittedAttempts >= assessment.maxAttempts
}
