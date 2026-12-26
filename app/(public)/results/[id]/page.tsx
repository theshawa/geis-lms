import Link from "next/link"
import { notFound, redirect } from "next/navigation"
import { Check, ChevronLeft, X } from "lucide-react"

import { formatDateTime, plural } from "@/lib/assessments/format"
import { AssessmentError } from "@/lib/assessments/error"
import { getResult } from "@/lib/assessments/server"
import { getCurrentUser } from "@/lib/firebase/session"

export const dynamic = "force-dynamic"
export const metadata = { title: "Quiz Result" }

export default async function ResultPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const user = await getCurrentUser()
  if (!user) redirect(`/login?from=${encodeURIComponent(`/results/${id}`)}`)

  let result: Awaited<ReturnType<typeof getResult>>
  try {
    result = await getResult(user.uid, id)
  } catch (err) {
    if (err instanceof AssessmentError) notFound()
    throw err
  }
  const percent = result.total
    ? Math.round((result.score / result.total) * 100)
    : 0

  return (
    <main className="min-h-screen bg-slate-50 px-4 pt-28 pb-16 sm:px-6">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/results"
          className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition-colors hover:text-slate-800"
        >
          <ChevronLeft className="h-4 w-4" />
          My Results
        </Link>

        <section className="flex flex-wrap items-end justify-between gap-6 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              {result.title}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Attempt {result.attempt} · {formatDateTime(result.submittedAt)}
            </p>
            {result.canRetry && (
              <Link
                href={`/quiz/${result.assessmentId}`}
                className="mt-4 inline-block rounded-xl bg-slate-800 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-700"
              >
                Try again
              </Link>
            )}
          </div>
          <p className="tabular-nums">
            <span className="text-4xl font-bold text-slate-900">
              {result.score}
            </span>
            <span className="text-lg text-slate-500"> / {result.total}</span>
            <span className="block text-sm text-slate-500">{percent}%</span>
          </p>
        </section>

        {!result.answersShown && (
          <p className="mt-6 text-sm text-slate-600">
            {result.dueAt
              ? `Correct answers will be shown here after ${formatDateTime(result.dueAt)}.`
              : "Correct answers will be shown here once you have used all your attempts."}
          </p>
        )}

        <ol className="mt-6 space-y-4">
          {result.review.map((item, i) => (
            <li
              key={item.id}
              className="rounded-2xl border border-slate-200 bg-white p-6"
            >
              <div className="flex items-center justify-between gap-4 text-xs">
                <span className="text-slate-500">Question {i + 1}</span>
                <span
                  className={`inline-flex items-center gap-1 font-semibold ${item.correct ? "text-green-700" : "text-red-700"}`}
                >
                  {item.correct ? (
                    <Check className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <X className="h-4 w-4" aria-hidden="true" />
                  )}
                  {item.correct ? "Correct" : "Incorrect"} · {item.score} of{" "}
                  {plural(item.points, "point")}
                </span>
              </div>
              <p className="mt-2 font-medium whitespace-pre-line text-slate-900">
                {item.prompt}
              </p>
              <dl className="mt-4 space-y-2 text-sm">
                <div>
                  <dt className="inline text-slate-500">Your answer: </dt>
                  <dd className="inline font-medium text-slate-800">
                    {item.answer ?? "Not answered"}
                  </dd>
                </div>
                {item.correctAnswer !== null && !item.correct && (
                  <div>
                    <dt className="inline text-slate-500">Correct answer: </dt>
                    <dd className="inline font-medium text-green-700">
                      {item.correctAnswer}
                    </dd>
                  </div>
                )}
              </dl>
            </li>
          ))}
        </ol>
      </div>
    </main>
  )
}
