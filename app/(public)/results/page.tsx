import Link from "next/link"
import { redirect } from "next/navigation"
import { ChevronRight } from "lucide-react"

import { formatDateTime } from "@/lib/assessments/format"
import { listResults } from "@/lib/assessments/server"
import { getCurrentUser } from "@/lib/firebase/session"

export const dynamic = "force-dynamic"
export const metadata = { title: "My Results" }

export default async function ResultsPage() {
  const user = await getCurrentUser()
  if (!user) redirect("/login?from=/results")
  const results = await listResults(user.uid)

  return (
    <main className="min-h-screen bg-slate-50 px-4 pt-28 pb-16 sm:px-6">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-2xl font-bold text-slate-900">My Results</h1>
        {results.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center">
            <p className="text-sm text-slate-600">
              You haven&apos;t finished a quiz yet. Quizzes are listed under the
              lessons in your courses.
            </p>
            <Link
              href="/account"
              className="mt-5 inline-block rounded-xl bg-slate-800 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-700"
            >
              Go to my courses
            </Link>
          </div>
        ) : (
          <ul className="mt-6 divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white">
            {results.map((r) => (
              <li key={r.id}>
                <Link
                  href={`/results/${r.id}`}
                  className="flex items-center gap-4 px-6 py-4 transition-colors hover:bg-slate-50"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-slate-800">
                      {r.title}
                    </span>
                    <span className="mt-0.5 block text-xs text-slate-500">
                      {r.courseTitle} · Attempt {r.attempt} ·{" "}
                      {formatDateTime(r.submittedAt)}
                    </span>
                  </span>
                  <span className="shrink-0 text-sm font-bold text-slate-900 tabular-nums">
                    {r.score} / {r.total}
                  </span>
                  <ChevronRight
                    className="h-4 w-4 shrink-0 text-slate-400"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  )
}
