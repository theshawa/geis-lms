"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useCallback, useEffect, useRef, useState } from "react"
import { Clock, Headphones, Loader2 } from "lucide-react"

import { formatDateTime, plural } from "@/lib/assessments/format"
import type { QuizIntro } from "@/lib/assessments/server"
import type { Answers, AttemptSession, Question } from "@/lib/assessments/types"
import ClipPlayer from "./clip-player"
import { request } from "./request"

const AUTOSAVE_DELAY_MS = 800
const DAY_MS = 24 * 60 * 60 * 1000

const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-slate-800 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-slate-700 disabled:opacity-50"

export default function QuizView({ quiz }: { quiz: QuizIntro }) {
  // endsAt is on this device's clock, set from the server's time remaining
  const [session, setSession] = useState<
    (AttemptSession & { endsAt: number | null }) | null
  >(null)
  const [starting, setStarting] = useState(false)
  const [error, setError] = useState("")

  async function start() {
    setStarting(true)
    setError("")
    try {
      const data = await request<AttemptSession>(
        `/api/assessments/${quiz.id}/start`,
        "POST"
      )
      setSession({
        ...data,
        endsAt:
          data.remainingMs === null ? null : Date.now() + data.remainingMs,
      })
      window.scrollTo({ top: 0 })
    } catch (err) {
      setError((err as Error).message)
      setStarting(false)
    }
  }

  if (session) return <Attempt title={quiz.title} session={session} />

  const attemptsLeft = quiz.maxAttempts - quiz.attemptsUsed
  const canStart = quiz.inProgress || (!quiz.closed && attemptsLeft > 0)

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <p className="text-sm text-slate-500">{quiz.courseTitle}</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">{quiz.title}</h1>
        {quiz.instructions && (
          <p className="mt-4 leading-relaxed whitespace-pre-line text-slate-600">
            {quiz.instructions}
          </p>
        )}

        <dl className="mt-6 grid gap-4 border-y border-slate-100 py-5 text-sm sm:grid-cols-2">
          <Fact label="Questions" value={String(quiz.questionCount)} />
          <Fact
            label="Time limit"
            value={
              quiz.timeLimitMin ? plural(quiz.timeLimitMin, "minute") : "None"
            }
          />
          <Fact
            label="Attempts used"
            value={`${quiz.attemptsUsed} of ${quiz.maxAttempts}`}
          />
          <Fact
            label={quiz.closed ? "Closed" : "Due"}
            value={quiz.dueAt ? formatDateTime(quiz.dueAt) : "No due date"}
          />
        </dl>

        <div className="mt-6">
          {canStart ? (
            <>
              {quiz.type === "listening" && (
                <p className="mb-4 flex items-start gap-2 text-sm text-slate-600">
                  <Headphones className="h-5 w-5 shrink-0" aria-hidden="true" />
                  This quiz has audio. Turn your sound on or use headphones.
                </p>
              )}
              {quiz.timeLimitMin && !quiz.inProgress && (
                <p className="mb-4 text-sm text-slate-600">
                  The clock starts when you press Start, and keeps running if
                  you leave the page.
                </p>
              )}
              <button
                onClick={() => void start()}
                disabled={starting}
                className={primaryButton}
              >
                {starting && <Loader2 className="h-4 w-4 animate-spin" />}
                {quiz.inProgress
                  ? "Continue quiz"
                  : quiz.attemptsUsed > 0
                    ? "Try again"
                    : "Start quiz"}
              </button>
            </>
          ) : (
            <p className="text-sm font-medium text-slate-600">
              {quiz.closed
                ? "This quiz is closed."
                : "You have used all your attempts."}
            </p>
          )}
          <ErrorMessage message={error} />
        </div>
      </section>

      {quiz.results.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white">
          <h2 className="border-b border-slate-100 px-6 py-4 text-sm font-semibold text-slate-800 sm:px-8">
            Your attempts
          </h2>
          <ul className="divide-y divide-slate-100">
            {quiz.results.map((r) => (
              <li key={r.id}>
                <Link
                  href={`/results/${r.id}`}
                  className="flex items-center justify-between gap-4 px-6 py-4 text-sm transition-colors hover:bg-slate-50 sm:px-8"
                >
                  <span>
                    <span className="font-medium text-slate-800">
                      Attempt {r.attempt}
                    </span>
                    <span className="block text-xs text-slate-500">
                      {formatDateTime(r.submittedAt)}
                    </span>
                  </span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {r.score} / {r.total}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-slate-500">{label}</dt>
      <dd className="mt-0.5 font-semibold text-slate-800">{value}</dd>
    </div>
  )
}

function ErrorMessage({ message }: { message: string }) {
  if (!message) return null
  return (
    <p
      role="alert"
      className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700"
    >
      {message}
    </p>
  )
}

// ── Taking the quiz ────────────────────────────────────────────────────────

type SaveState = "saved" | "saving" | "failed"

function Attempt({
  title,
  session,
}: {
  title: string
  session: AttemptSession & { endsAt: number | null }
}) {
  const router = useRouter()
  const { submissionId, clips, questions, endsAt } = session
  const [answers, setAnswers] = useState<Answers>(session.answers)
  const [saveState, setSaveState] = useState<SaveState>("saved")
  const [confirming, setConfirming] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")

  const latest = useRef(answers)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  // Requests run one after another, so an old save can't overwrite a newer one
  const queue = useRef<Promise<unknown>>(Promise.resolve())
  const submitted = useRef(false)

  const send = useCallback(
    (submit: boolean) => {
      const run = queue.current.then(() =>
        request<{ submitted: boolean }>(
          `/api/submissions/${submissionId}`,
          "PATCH",
          { answers: latest.current, submit }
        )
      )
      queue.current = run.catch(() => {})
      return run
    },
    [submissionId]
  )

  const submit = useCallback(async () => {
    if (submitted.current) return
    submitted.current = true
    clearTimeout(timer.current)
    setSubmitting(true)
    setError("")
    try {
      await send(true)
      router.replace(`/results/${submissionId}`)
    } catch (err) {
      submitted.current = false
      setSubmitting(false)
      setError(`Your quiz was not submitted. ${(err as Error).message}`)
    }
  }, [router, send, submissionId])

  function change(questionId: string, value: string) {
    if (submitted.current) return
    const next = { ...latest.current, [questionId]: value }
    latest.current = next
    setAnswers(next)
    setConfirming(false)
    setSaveState("saving")
    clearTimeout(timer.current)
    timer.current = setTimeout(async () => {
      try {
        const res = await send(false)
        // The server closed the attempt: another tab submitted it, or time ran out
        if (res.submitted) router.replace(`/results/${submissionId}`)
        else if (latest.current === next) setSaveState("saved")
      } catch {
        setSaveState("failed")
      }
    }, AUTOSAVE_DELAY_MS)
  }

  useEffect(() => () => clearTimeout(timer.current), [])

  // Warn before closing the tab while an answer is not saved yet
  useEffect(() => {
    if (saveState === "saved" || submitting) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [saveState, submitting])

  function renderQuestion(q: Question) {
    const number = questions.indexOf(q) + 1
    return (
      <li
        key={q.id}
        className="rounded-2xl border border-slate-200 bg-white p-6"
      >
        <fieldset disabled={submitting}>
          <legend className="float-left w-full">
            <span className="flex items-baseline justify-between gap-4 text-xs text-slate-500">
              <span>Question {number}</span>
              <span>{plural(q.points, "point")}</span>
            </span>
            <span className="mt-2 block font-medium whitespace-pre-line text-slate-900">
              {q.prompt}
            </span>
          </legend>
          <div className="clear-both pt-4">
            {q.kind === "mcq" ? (
              <div className="space-y-2">
                {q.options.map((o) => (
                  <label
                    key={o.id}
                    className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-700 transition-colors hover:bg-slate-50 has-checked:border-slate-800 has-checked:bg-slate-50 has-checked:text-slate-900"
                  >
                    <input
                      type="radio"
                      name={q.id}
                      value={o.id}
                      checked={answers[q.id] === o.id}
                      onChange={() => change(q.id, o.id)}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-slate-800"
                    />
                    {o.text}
                  </label>
                ))}
              </div>
            ) : (
              <input
                type="text"
                aria-label={`Your answer to question ${number}`}
                placeholder="Type your answer"
                value={answers[q.id] ?? ""}
                maxLength={300}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                onChange={(e) => change(q.id, e.target.value)}
                // Enter would hand in the whole quiz by accident
                onKeyDown={(e) => {
                  if (e.key === "Enter") e.preventDefault()
                }}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-base text-slate-900 outline-none placeholder:text-slate-400 focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
              />
            )}
          </div>
        </fieldset>
      </li>
    )
  }

  const unanswered = questions.filter((q) => !answers[q.id]?.trim()).length

  return (
    <div>
      <div className="sticky top-20 z-10 mb-6 flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-3">
        <div className="min-w-0">
          <h1 className="truncate text-sm font-bold text-slate-900">{title}</h1>
          <p className="text-xs text-slate-500" aria-live="polite">
            {questions.length - unanswered} of {questions.length} answered
            {" · "}
            {saveState === "saved"
              ? "Saved"
              : saveState === "saving"
                ? "Saving…"
                : "Not saved. Check your connection."}
          </p>
        </div>
        {endsAt !== null && (
          <Countdown endsAt={endsAt} onEnd={() => void submit()} />
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (unanswered > 0 && !confirming) setConfirming(true)
          else void submit()
        }}
      >
        {clips.length === 0 ? (
          <ol className="space-y-5">{questions.map(renderQuestion)}</ol>
        ) : (
          <div className="space-y-10">
            {clips.map((clip) => (
              <section key={clip.id} aria-labelledby={`clip-${clip.id}`}>
                <div className="rounded-2xl border border-slate-200 bg-white p-6">
                  <h2
                    id={`clip-${clip.id}`}
                    className="mb-4 font-bold text-slate-900"
                  >
                    {clip.title}
                  </h2>
                  <ClipPlayer
                    submissionId={submissionId}
                    clip={clip}
                    disabled={submitting}
                  />
                </div>
                <ol className="mt-5 space-y-5">
                  {questions
                    .filter((q) => q.clipId === clip.id)
                    .map(renderQuestion)}
                </ol>
              </section>
            ))}
          </div>
        )}

        <div className="mt-6">
          {confirming && (
            <p className="mb-4 text-sm text-slate-700" role="alert">
              {plural(unanswered, "question")} not answered. Press the button
              again to submit anyway.
            </p>
          )}
          <button
            type="submit"
            disabled={submitting}
            className={`${primaryButton} w-full sm:w-auto`}
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {submitting
              ? "Submitting…"
              : confirming
                ? "Submit anyway"
                : "Submit quiz"}
          </button>
          <ErrorMessage message={error} />
        </div>
      </form>
    </div>
  )
}

function Countdown({ endsAt, onEnd }: { endsAt: number; onEnd: () => void }) {
  const [left, setLeft] = useState<number | null>(null)
  const onEndRef = useRef(onEnd)
  useEffect(() => {
    onEndRef.current = onEnd
  }, [onEnd])

  useEffect(() => {
    let ended = false
    const id = setInterval(() => {
      const ms = Math.max(0, endsAt - Date.now())
      setLeft(ms)
      if (ms === 0 && !ended) {
        ended = true
        clearInterval(id)
        onEndRef.current()
      }
    }, 500)
    return () => clearInterval(id)
  }, [endsAt])

  // A due date days away doesn't need a clock
  if (left === null || left > DAY_MS) return null

  const total = Math.ceil(left / 1000)
  const pad = (n: number) => String(n).padStart(2, "0")
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  return (
    <p
      role="timer"
      className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold tabular-nums ${
        total <= 60 ? "bg-red-50 text-red-700" : "bg-slate-100 text-slate-700"
      }`}
    >
      <Clock className="h-4 w-4" aria-hidden="true" />
      <span className="sr-only">Time left</span>
      {hours > 0 && `${hours}:`}
      {hours > 0 ? pad(minutes) : minutes}:{pad(total % 60)}
    </p>
  )
}
