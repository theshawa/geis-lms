import "server-only"

import type { DocumentSnapshot, QuerySnapshot } from "firebase-admin/firestore"

import { hasActiveEnrollment } from "@/lib/enrollment"
import { adminDb } from "@/lib/firebase/admin"
import { audioUrl, checkAudio, deleteAudio } from "./audio"
import { AssessmentError } from "./error"
import {
  attemptDeadline,
  canRevealAnswers,
  isClosed,
  reviewAnswers,
  sanitizeAnswers,
  scoreAnswers,
  settle,
} from "./grade"
import type {
  Assessment,
  AssessmentInput,
  AssessmentKey,
  AssessmentListItem,
  AttemptSession,
  LessonActivity,
  ReviewItem,
  Submission,
  TeacherSubmission,
} from "./types"
import { editBlockedReason } from "./validate"

const assessments = () => adminDb.collection("assessments")
const keys = () => adminDb.collection("assessmentKeys")
const submissions = () => adminDb.collection("submissions")

const notFound = () => new AssessmentError("Quiz not found", 404)

// IDs come from URLs; a decoded "/" would point at a different Firestore path
function checkId(id: string) {
  if (!/^[\w-]{1,300}$/.test(id)) throw notFound()
  return id
}

// Quizzes saved before listening existed have no clips
function toAssessment(doc: DocumentSnapshot): Assessment {
  const data = { clips: [], ...doc.data(), id: doc.id } as unknown as Assessment
  return {
    ...data,
    questions: data.questions.map((q) => ({ ...q, clipId: q.clipId ?? null })),
  }
}
const toKey = (doc: DocumentSnapshot) =>
  (doc.get("answers") ?? {}) as AssessmentKey
const toSubmissions = (snap: QuerySnapshot) =>
  snap.docs
    .map((d) => ({ ...d.data(), id: d.id }) as Submission)
    .sort((a, b) => a.attempt - b.attempt)

const attemptsQuery = (assessmentId: string, uid: string) =>
  submissions()
    .where("assessmentId", "==", assessmentId)
    .where("studentId", "==", uid)

function groupBy<T>(items: T[], keyOf: (item: T) => string) {
  const map = new Map<string, T[]>()
  for (const item of items) {
    const k = keyOf(item)
    map.set(k, [...(map.get(k) ?? []), item])
  }
  return map
}

async function loadKeys(ids: string[]) {
  if (!ids.length) return new Map<string, AssessmentKey>()
  const docs = await adminDb.getAll(...ids.map((id) => keys().doc(id)))
  return new Map(docs.map((d) => [d.id, toKey(d)]))
}

function summarize(
  assessment: Assessment,
  key: AssessmentKey,
  attempts: Submission[],
  now: number
): LessonActivity {
  const settled = attempts.map((s) => settle(s, assessment, now))
  const scores = settled
    .filter((s) => s.status === "submitted")
    .map((s) => scoreAnswers(assessment.questions, key, s.answers))
    .sort((a, b) => b.score - a.score)
  return {
    id: assessment.id,
    type: assessment.type,
    title: assessment.title,
    questionCount: assessment.questions.length,
    dueAt: assessment.dueAt,
    closed: isClosed(assessment, now),
    timeLimitMin: assessment.timeLimitMin,
    maxAttempts: assessment.maxAttempts,
    attemptsUsed: attempts.length,
    inProgress: settled.some((s) => s.status === "in_progress"),
    best: scores[0] ?? null,
  }
}

// ── Student ────────────────────────────────────────────────────────────────

/** Published quizzes of a course, grouped by lesson key. Check access first. */
export async function getCourseActivities(uid: string, courseId: string) {
  const [quizSnap, attemptSnap] = await Promise.all([
    assessments()
      .where("courseId", "==", courseId)
      .where("status", "==", "published")
      .get(),
    submissions()
      .where("courseId", "==", courseId)
      .where("studentId", "==", uid)
      .get(),
  ])
  const quizzes = quizSnap.docs
    .map(toAssessment)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  const attempts = groupBy(toSubmissions(attemptSnap), (s) => s.assessmentId)
  const keyMap = await loadKeys(
    quizzes.filter((q) => attempts.has(q.id)).map((q) => q.id)
  )
  const now = Date.now()

  const byLesson: Record<string, LessonActivity[]> = {}
  for (const quiz of quizzes) {
    const activity = summarize(
      quiz,
      keyMap.get(quiz.id) ?? {},
      attempts.get(quiz.id) ?? [],
      now
    )
    ;(byLesson[quiz.lessonKey] ??= []).push(activity)
  }
  return byLesson
}

/** The page shown before starting. Never includes the questions. */
export async function getQuizIntro(uid: string, id: string) {
  const doc = await assessments().doc(checkId(id)).get()
  if (!doc.exists) throw notFound()
  const quiz = toAssessment(doc)
  if (quiz.status !== "published") throw notFound()
  if (!(await hasActiveEnrollment(uid, quiz.courseId)))
    throw new AssessmentError("Not enrolled", 403)

  const now = Date.now()
  const attempts = toSubmissions(await attemptsQuery(id, uid).get())
  const key = (await loadKeys([id])).get(id) ?? {}
  return {
    ...summarize(quiz, key, attempts, now),
    instructions: quiz.instructions,
    courseId: quiz.courseId,
    courseTitle: quiz.courseTitle,
    lessonKey: quiz.lessonKey,
    lessonTitle: quiz.lessonTitle,
    results: attempts
      .map((s) => settle(s, quiz, now))
      .filter((s) => s.status === "submitted")
      .map((s) => ({
        id: s.id,
        attempt: s.attempt,
        submittedAt: s.submittedAt!,
        ...scoreAnswers(quiz.questions, key, s.answers),
      })),
  }
}

export type QuizIntro = Awaited<ReturnType<typeof getQuizIntro>>

/** Starts a new attempt, or resumes the one already in progress */
export async function startAttempt(
  uid: string,
  id: string
): Promise<AttemptSession> {
  const ref = assessments().doc(checkId(id))
  const first = await ref.get()
  if (!first.exists) throw notFound()
  if (!(await hasActiveEnrollment(uid, toAssessment(first).courseId)))
    throw new AssessmentError("Not enrolled", 403)

  // A transaction, so two tabs can't start two attempts at once
  return adminDb.runTransaction(async (tx) => {
    const [doc, attemptSnap] = await Promise.all([
      tx.get(ref),
      tx.get(attemptsQuery(id, uid)),
    ])
    if (!doc.exists) throw notFound()
    const quiz = toAssessment(doc)
    if (quiz.status !== "published") throw notFound()

    const now = Date.now()
    const attempts = toSubmissions(attemptSnap)
    let current = attempts.find(
      (s) => settle(s, quiz, now).status === "in_progress"
    )

    if (!current) {
      if (isClosed(quiz, now))
        throw new AssessmentError("This quiz is closed.", 409)
      if (attempts.length >= quiz.maxAttempts)
        throw new AssessmentError("You have used all your attempts.", 409)

      const attempt = attempts.length + 1
      const { id: submissionId, ...data }: Submission = {
        id: `${id}_${uid}_${attempt}`,
        assessmentId: id,
        courseId: quiz.courseId,
        studentId: uid,
        attempt,
        status: "in_progress",
        startedAt: new Date(now).toISOString(),
        timeLimitAt: quiz.timeLimitMin
          ? new Date(now + quiz.timeLimitMin * 60_000).toISOString()
          : null,
        submittedAt: null,
        answers: {},
      }
      tx.create(submissions().doc(submissionId), data)
      current = { id: submissionId, ...data }
    }

    const deadline = attemptDeadline(current, quiz)
    return {
      submissionId: current.id,
      attempt: current.attempt,
      clips: quiz.clips.map(({ id: clipId, title, maxPlays }) => ({
        id: clipId,
        title,
        maxPlays,
        playsUsed: current.plays?.[clipId] ?? 0,
      })),
      questions: quiz.questions,
      answers: current.answers,
      remainingMs: deadline === null ? null : Math.max(0, deadline - now),
    }
  })
}

/**
 * Saves answers, and hands the attempt in when `submit` is true.
 * After the deadline nothing is written: the last saved answers count.
 */
export async function saveAttempt(
  uid: string,
  submissionId: string,
  rawAnswers: unknown,
  submit: boolean
) {
  const ref = submissions().doc(checkId(submissionId))
  return adminDb.runTransaction(async (tx) => {
    const doc = await tx.get(ref)
    if (!doc.exists || doc.get("studentId") !== uid) throw notFound()
    const submission = { ...doc.data(), id: doc.id } as Submission
    const quizDoc = await tx.get(assessments().doc(submission.assessmentId))
    if (!quizDoc.exists) throw notFound()
    const quiz = toAssessment(quizDoc)

    const now = Date.now()
    if (settle(submission, quiz, now).status === "submitted")
      return { submitted: true }

    const answers = sanitizeAnswers(quiz.questions, rawAnswers)
    tx.update(
      ref,
      submit
        ? {
            answers,
            status: "submitted",
            submittedAt: new Date(now).toISOString(),
          }
        : { answers }
    )
    return { submitted: submit }
  })
}

/**
 * Counts one play of a clip and returns a temporary link to the audio.
 * The count is kept here, so reloading the page doesn't give more plays.
 */
export async function playClip(
  uid: string,
  submissionId: string,
  clipId: unknown
) {
  const ref = submissions().doc(checkId(submissionId))
  const { path, playsUsed } = await adminDb.runTransaction(async (tx) => {
    const doc = await tx.get(ref)
    if (!doc.exists || doc.get("studentId") !== uid) throw notFound()
    const submission = { ...doc.data(), id: doc.id } as Submission
    const quizDoc = await tx.get(assessments().doc(submission.assessmentId))
    if (!quizDoc.exists) throw notFound()
    const quiz = toAssessment(quizDoc)
    if (settle(submission, quiz, Date.now()).status === "submitted")
      throw new AssessmentError("This attempt has ended.", 409)
    const clip = quiz.clips.find((c) => c.id === clipId)
    if (!clip) throw notFound()

    const used = submission.plays?.[clip.id] ?? 0
    if (clip.maxPlays !== null && used >= clip.maxPlays)
      throw new AssessmentError("You have no plays left for this audio.", 409)
    tx.update(ref, { plays: { ...submission.plays, [clip.id]: used + 1 } })
    return { path: clip.path, playsUsed: used + 1 }
  })
  return { url: await audioUrl(path), playsUsed }
}

export type StudentResult = {
  id: string
  title: string
  courseTitle: string
  attempt: number
  submittedAt: string
  score: number
  total: number
}

/** Every finished attempt of a student, newest first */
export async function listResults(uid: string): Promise<StudentResult[]> {
  const mine = toSubmissions(
    await submissions().where("studentId", "==", uid).get()
  )
  const ids = [...new Set(mine.map((s) => s.assessmentId))]
  if (!ids.length) return []
  const [docs, keyMap] = await Promise.all([
    adminDb.getAll(...ids.map((id) => assessments().doc(id))),
    loadKeys(ids),
  ])
  const quizzes = new Map(
    docs.filter((d) => d.exists).map((d) => [d.id, toAssessment(d)])
  )
  const now = Date.now()
  return mine
    .flatMap((raw) => {
      const quiz = quizzes.get(raw.assessmentId)
      if (!quiz) return []
      const s = settle(raw, quiz, now)
      if (s.status !== "submitted") return []
      return {
        id: s.id,
        title: quiz.title,
        courseTitle: quiz.courseTitle,
        attempt: s.attempt,
        submittedAt: s.submittedAt!,
        ...scoreAnswers(quiz.questions, keyMap.get(quiz.id) ?? {}, s.answers),
      }
    })
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
}

export async function getResult(
  uid: string,
  submissionId: string
): Promise<
  StudentResult & {
    assessmentId: string
    review: ReviewItem[]
    answersShown: boolean
    dueAt: string | null
    canRetry: boolean
  }
> {
  const doc = await submissions().doc(checkId(submissionId)).get()
  if (!doc.exists || doc.get("studentId") !== uid) throw notFound()
  const raw = { ...doc.data(), id: doc.id } as Submission
  const [quizDoc, keyMap, attemptSnap] = await Promise.all([
    assessments().doc(raw.assessmentId).get(),
    loadKeys([raw.assessmentId]),
    attemptsQuery(raw.assessmentId, uid).get(),
  ])
  if (!quizDoc.exists) throw notFound()
  const quiz = toAssessment(quizDoc)
  const now = Date.now()
  const submission = settle(raw, quiz, now)
  if (submission.status !== "submitted") throw notFound()

  const attempts = toSubmissions(attemptSnap).map((s) => settle(s, quiz, now))
  const finished = attempts.filter((s) => s.status === "submitted").length
  const answersShown = canRevealAnswers(quiz, finished, now)
  const key = keyMap.get(quiz.id) ?? {}
  return {
    id: submission.id,
    assessmentId: quiz.id,
    title: quiz.title,
    courseTitle: quiz.courseTitle,
    attempt: submission.attempt,
    submittedAt: submission.submittedAt!,
    ...scoreAnswers(quiz.questions, key, submission.answers),
    review: reviewAnswers(
      quiz.questions,
      key,
      submission.answers,
      answersShown
    ),
    answersShown,
    dueAt: quiz.dueAt,
    canRetry:
      quiz.status === "published" &&
      !isClosed(quiz, now) &&
      attempts.length < quiz.maxAttempts,
  }
}

// ── Teacher (routes must check getTeacher() first) ─────────────────────────

export async function listAssessments(): Promise<AssessmentListItem[]> {
  const snap = await assessments().orderBy("createdAt", "desc").get()
  return Promise.all(
    snap.docs.map(async (doc) => {
      const { questions, ...rest } = toAssessment(doc)
      const count = await submissions()
        .where("assessmentId", "==", doc.id)
        .count()
        .get()
      return {
        ...rest,
        questionCount: questions.length,
        attemptCount: count.data().count,
      }
    })
  )
}

export async function getAssessmentForEdit(id: string) {
  const [doc, keyDoc, started] = await Promise.all([
    assessments().doc(checkId(id)).get(),
    keys().doc(id).get(),
    submissions().where("assessmentId", "==", id).limit(1).get(),
  ])
  if (!doc.exists) throw notFound()
  const quiz = toAssessment(doc)
  const urls = await Promise.all(quiz.clips.map((c) => audioUrl(c.path)))
  return {
    assessment: { ...quiz, answers: toKey(keyDoc) },
    hasAttempts: !started.empty,
    audioUrls: Object.fromEntries(quiz.clips.map((c, i) => [c.id, urls[i]])),
  }
}

export async function createAssessment(input: AssessmentInput) {
  const { answers, ...data } = input
  await checkAudio(data.clips)
  const ref = assessments().doc()
  const now = new Date().toISOString()
  const batch = adminDb.batch()
  batch.create(ref, { ...data, createdAt: now, updatedAt: now })
  batch.create(keys().doc(ref.id), { answers })
  await batch.commit()
  return ref.id
}

export async function updateAssessment(id: string, input: AssessmentInput) {
  const { answers, ...data } = input
  const ref = assessments().doc(checkId(id))
  await checkAudio(data.clips)
  const before = await adminDb.runTransaction(async (tx) => {
    const [doc, started] = await Promise.all([
      tx.get(ref),
      tx.get(submissions().where("assessmentId", "==", id).limit(1)),
    ])
    if (!doc.exists) throw notFound()
    const old = toAssessment(doc)
    if (!started.empty) {
      const reason = editBlockedReason(old, data)
      if (reason) throw new AssessmentError(reason, 409)
    }
    tx.update(ref, { ...data, updatedAt: new Date().toISOString() })
    tx.set(keys().doc(id), { answers })
    return old
  })
  const kept = new Set(data.clips.map((c) => c.path))
  await deleteAudio(before.clips.filter((c) => !kept.has(c.path)))
}

export async function deleteAssessment(id: string) {
  const ref = assessments().doc(checkId(id))
  const clips = await adminDb.runTransaction(async (tx) => {
    const [doc, started] = await Promise.all([
      tx.get(ref),
      tx.get(submissions().where("assessmentId", "==", id).limit(1)),
    ])
    if (!doc.exists) throw notFound()
    if (!started.empty)
      throw new AssessmentError(
        "Students have started this quiz. Unpublish it instead, so their results are kept.",
        409
      )
    tx.delete(ref)
    tx.delete(keys().doc(id))
    return toAssessment(doc).clips
  })
  await deleteAudio(clips)
}

export async function listSubmissions(
  id: string
): Promise<TeacherSubmission[]> {
  const [doc, keyDoc, snap] = await Promise.all([
    assessments().doc(checkId(id)).get(),
    keys().doc(id).get(),
    submissions().where("assessmentId", "==", id).get(),
  ])
  if (!doc.exists) throw notFound()
  const quiz = toAssessment(doc)
  const key = toKey(keyDoc)
  const all = toSubmissions(snap)
  const uids = [...new Set(all.map((s) => s.studentId))]
  const users = uids.length
    ? await adminDb.getAll(
        ...uids.map((u) => adminDb.collection("users").doc(u))
      )
    : []
  const names = new Map(
    users.map((u) => [u.id, u.get("fullName") as string | undefined])
  )
  const now = Date.now()
  return all
    .map((raw) => {
      const s = settle(raw, quiz, now)
      return {
        id: s.id,
        studentName: names.get(s.studentId) || "Unknown student",
        attempt: s.attempt,
        status: s.status,
        startedAt: s.startedAt,
        submittedAt: s.submittedAt,
        ...scoreAnswers(quiz.questions, key, s.answers),
        review: reviewAnswers(quiz.questions, key, s.answers, true),
      }
    })
    .sort(
      (a, b) =>
        a.studentName.localeCompare(b.studentName) || a.attempt - b.attempt
    )
}
