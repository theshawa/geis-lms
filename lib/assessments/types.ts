// Shared by the server, the student pages and the Studio tool. No secrets here:
// correct answers live in AssessmentKey, which only server code reads.

export type QuestionKind = "mcq" | "gap_fill"

export type QuestionOption = { id: string; text: string }

export type Question = {
  id: string
  kind: QuestionKind
  prompt: string
  /** Only used by "mcq" */
  options: QuestionOption[]
  points: number
}

export type AssessmentStatus = "draft" | "published"

/** assessments/{id} */
export type Assessment = {
  id: string
  type: "quiz"
  status: AssessmentStatus
  title: string
  instructions: string
  courseId: string
  courseTitle: string
  /** `_key` of the lesson inside the Sanity course */
  lessonKey: string
  lessonTitle: string
  dueAt: string | null
  timeLimitMin: number | null
  maxAttempts: number
  questions: Question[]
  createdAt: string
  updatedAt: string
}

/**
 * assessmentKeys/{id}: question ID → accepted answers.
 * "mcq" holds the correct option ID, "gap_fill" holds every accepted spelling.
 */
export type AssessmentKey = Record<string, string[]>

/** Question ID → option ID or typed text */
export type Answers = Record<string, string>

/** submissions/{assessmentId}_{uid}_{attempt} */
export type Submission = {
  id: string
  assessmentId: string
  courseId: string
  studentId: string
  attempt: number
  status: "in_progress" | "submitted"
  startedAt: string
  /** When the time limit runs out, fixed at the start of the attempt */
  timeLimitAt: string | null
  submittedAt: string | null
  answers: Answers
}

export type ReviewItem = {
  id: string
  prompt: string
  points: number
  score: number
  correct: boolean
  answer: string | null
  /** null while the student may not see it yet */
  correctAnswer: string | null
}

/** A quiz as listed under a lesson */
export type LessonActivity = {
  id: string
  title: string
  questionCount: number
  dueAt: string | null
  closed: boolean
  timeLimitMin: number | null
  maxAttempts: number
  attemptsUsed: number
  inProgress: boolean
  best: { score: number; total: number } | null
}

export type AttemptSession = {
  submissionId: string
  attempt: number
  questions: Question[]
  answers: Answers
  /** Time left when the server replied; null when there is no deadline */
  remainingMs: number | null
}

/** What the Studio editor loads and saves */
export type AssessmentInput = Omit<
  Assessment,
  "id" | "type" | "createdAt" | "updatedAt"
> & { answers: AssessmentKey }

export type AssessmentListItem = Omit<Assessment, "questions"> & {
  questionCount: number
  attemptCount: number
}

export type TeacherSubmission = {
  id: string
  studentName: string
  attempt: number
  status: "in_progress" | "submitted"
  startedAt: string
  submittedAt: string | null
  score: number
  total: number
  review: ReviewItem[]
}
