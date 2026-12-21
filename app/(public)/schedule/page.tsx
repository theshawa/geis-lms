import type { Metadata } from "next"
import { CalendarDays, Video } from "lucide-react"
import { sanityFetch } from "@/sanity/lib/live"
import { classScheduleQuery } from "@/sanity/lib/queries"
import { dayTitle, formatTime, sortClasses, type ClassSchedule } from "@/lib/schedule"

export const revalidate = 60

export const metadata: Metadata = { title: "Class Schedule" }

export default async function SchedulePage() {
  const { data: schedule } = (await sanityFetch({ query: classScheduleQuery })) as { data: ClassSchedule | null }
  const classes = sortClasses(schedule?.classes)

  return (
    <div className="min-h-screen bg-slate-50">
      <section className="border-b border-slate-100 pb-14 pt-36">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-widest text-gold-700">Timetable</p>
          <h1 className="mt-2 text-5xl font-bold tracking-tight text-slate-900 sm:text-6xl">
            {schedule?.title || "Class Schedule"}
          </h1>
          {schedule?.intro && (
            <p className="mt-4 max-w-2xl text-lg leading-relaxed text-slate-500">{schedule.intro}</p>
          )}
        </div>
      </section>

      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {classes.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white py-20 text-center">
            <CalendarDays className="mb-3 h-10 w-10 text-slate-300" />
            <p className="text-slate-500">The class schedule hasn&apos;t been published yet. Please check back soon.</p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
            <table className="w-full min-w-[720px] border-collapse text-left text-sm">
              <thead>
                <tr className="bg-slate-900 text-xs uppercase tracking-wide text-white">
                  <th className="px-5 py-3.5 font-semibold">Day</th>
                  <th className="px-5 py-3.5 font-semibold">Time</th>
                  <th className="px-5 py-3.5 font-semibold">Class</th>
                  <th className="px-5 py-3.5 font-semibold">Grade / Level</th>
                  <th className="px-5 py-3.5 font-semibold">Notes</th>
                </tr>
              </thead>
              <tbody>
                {classes.map((c, i) => {
                  const firstOfDay = i === 0 || classes[i - 1].day !== c.day
                  const span = firstOfDay ? classes.filter((x) => x.day === c.day).length : 0
                  return (
                    <tr key={c._key} className={`border-t ${firstOfDay ? "border-slate-300" : "border-slate-100"}`}>
                      {firstOfDay && (
                        <td rowSpan={span} className="border-r border-slate-100 bg-slate-50 px-5 py-4 align-top font-semibold text-slate-900">
                          {dayTitle(c.day)}
                        </td>
                      )}
                      <td className="whitespace-nowrap px-5 py-4 text-slate-700">
                        {formatTime(c.startTime)} – {formatTime(c.endTime)}
                      </td>
                      <td className="px-5 py-4 font-medium text-slate-900">{c.className}</td>
                      <td className="px-5 py-4 text-slate-600">{c.level || "—"}</td>
                      <td className="px-5 py-4 text-slate-500">
                        <div className="flex flex-wrap items-center gap-3">
                          {c.notes && <span>{c.notes}</span>}
                          {c.joinLink && (
                            <a
                              href={c.joinLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-lg bg-gold-400 px-3 py-1.5 text-xs font-semibold text-slate-900 transition-colors hover:bg-gold-300"
                            >
                              <Video className="h-3.5 w-3.5" />
                              Join
                            </a>
                          )}
                          {!c.notes && !c.joinLink && "—"}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
        {schedule?.footnote && <p className="mt-4 text-sm text-slate-500">{schedule.footnote}</p>}
      </main>
    </div>
  )
}
