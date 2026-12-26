import Link from "next/link"
import { ChevronRight, ClipboardList, Headphones } from "lucide-react"

import { formatDateTime, plural } from "@/lib/assessments/format"
import type { LessonActivity } from "@/lib/assessments/types"

function statusText(a: LessonActivity) {
  if (a.inProgress) return "In progress"
  if (a.best) return `Best ${a.best.score} / ${a.best.total}`
  return a.closed ? "Closed" : "Start"
}

export default function LessonActivities({
  activities,
}: {
  activities: LessonActivity[]
}) {
  if (!activities.length) return null
  return (
    <section>
      <h3 className="mb-3 text-base font-bold text-slate-900">Quizzes</h3>
      <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200">
        {activities.map((a) => (
          <li key={a.id}>
            <Link
              href={`/quiz/${a.id}`}
              className="flex items-center gap-4 bg-white px-5 py-4 transition-colors hover:bg-slate-50"
            >
              {a.type === "listening" ? (
                <Headphones
                  className="h-5 w-5 shrink-0 text-slate-400"
                  aria-hidden="true"
                />
              ) : (
                <ClipboardList
                  className="h-5 w-5 shrink-0 text-slate-400"
                  aria-hidden="true"
                />
              )}
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-slate-800">
                  {a.title}
                </span>
                <span className="mt-0.5 block text-xs text-slate-500">
                  {[
                    a.type === "listening" && "Listening",
                    plural(a.questionCount, "question"),
                    a.timeLimitMin && plural(a.timeLimitMin, "minute"),
                    a.dueAt &&
                      `${a.closed ? "Closed" : "Due"} ${formatDateTime(a.dueAt)}`,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </span>
              <span className="shrink-0 text-sm font-semibold text-slate-700 tabular-nums">
                {statusText(a)}
              </span>
              <ChevronRight
                className="h-4 w-4 shrink-0 text-slate-400"
                aria-hidden="true"
              />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
