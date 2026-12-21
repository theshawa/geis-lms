import Link from "next/link"
import { ArrowRight, BookOpen, CalendarDays, MonitorPlay, Target, UserCheck } from "lucide-react"
import { sanityFetch } from "@/sanity/lib/live"
import { categoriesWithCountQuery, classScheduleQuery } from "@/sanity/lib/queries"
import { dayTitle, formatTime, sortClasses, type ClassSchedule } from "@/lib/schedule"
import HomeNavDark from "./_components/home-nav-dark"

export const revalidate = 60

type Category = { _id: string; title: string; slug: string; courseCount: number }

const FEATURES = [
  {
    icon: UserCheck,
    title: "Taught by Isuru Samarakoon",
    text: "Clear, personal English tuition from an experienced teacher who knows what students need.",
  },
  {
    icon: MonitorPlay,
    title: "Learn online, anywhere",
    text: "Watch structured video lessons and download materials from any device while you're enrolled.",
  },
  {
    icon: Target,
    title: "Built around results",
    text: "Courses are organised module by module for school syllabuses, exams and everyday spoken English.",
  },
  {
    icon: CalendarDays,
    title: "Live class timetable",
    text: "See when each class runs at a glance, always kept up to date.",
  },
]

const FAQ = [
  {
    q: "How do I register?",
    a: "Create a free student account with your Google account, then enrol in any course you like from the Courses page.",
  },
  {
    q: "How long do I have access to a course?",
    a: "Each course has its own access period, shown on the course page. Your remaining time appears once you're enrolled.",
  },
  {
    q: "Where can I see class times?",
    a: "The Class Schedule page lists every class by day and time, and it is updated whenever timings change.",
  },
  {
    q: "Which devices can I use?",
    a: "Any modern phone, tablet or computer with a web browser and an internet connection.",
  },
]

export default async function HomePage() {
  const [{ data: categories }, { data: schedule }] = await Promise.all([
    sanityFetch({ query: categoriesWithCountQuery }) as Promise<{ data: Category[] }>,
    sanityFetch({ query: classScheduleQuery }) as Promise<{ data: ClassSchedule | null }>,
  ])
  const upcoming = sortClasses(schedule?.classes).slice(0, 5)

  return (
    <div className="bg-white">
      <HomeNavDark />

      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-800 via-slate-900 to-[#001741] pt-36 pb-24 text-white">
        <div className="pointer-events-none absolute -right-24 -top-24 h-[28rem] w-[28rem] rounded-full bg-gold-400/10 blur-3xl" aria-hidden />
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-[1.2fr_1fr] lg:px-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-gold-400">GEIS Online School · by Isuru Samarakoon</p>
            <h1 className="mt-4 text-4xl font-bold leading-tight tracking-tight sm:text-6xl">
              English tuition that builds <span className="text-gold-400">confidence</span>.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-300">
              Expert English courses for school students and lifelong learners — from grammar and writing to exam
              preparation and spoken English, all online.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link
                href="/courses"
                className="inline-flex items-center gap-2 rounded-xl bg-gold-400 px-6 py-3 text-sm font-semibold text-slate-900 transition-colors hover:bg-gold-300"
              >
                Browse courses <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/schedule"
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
              >
                Class schedule
              </Link>
            </div>
          </div>
          <div className="flex justify-center lg:justify-end">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/logo-mark.png"
              alt="GEIS Online School"
              width={364}
              height={533}
              fetchPriority="high"
              className="h-64 w-auto drop-shadow-[0_20px_50px_rgba(251,196,96,0.25)] sm:h-80 lg:h-96"
            />
          </div>
        </div>
      </section>

      {/* Why GEIS */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-gold-700">Why GEIS</p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Learning made simple</h2>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900">
                <Icon className="h-5 w-5 text-gold-400" />
              </div>
              <h3 className="mt-5 font-bold text-slate-900">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-500">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Classes / categories */}
      {categories.length > 0 && (
        <section className="bg-slate-50 py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-gold-700">Classes</p>
                <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Find your course</h2>
              </div>
              <Link href="/courses" className="text-sm font-semibold text-slate-900 hover:underline underline-offset-4">
                View all courses →
              </Link>
            </div>
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {categories.map((cat) => (
                <Link
                  key={cat._id}
                  href={`/courses/${cat.slug}`}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-7 transition-all hover:-translate-y-0.5 hover:border-gold-400"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 transition-colors group-hover:bg-slate-900">
                    <BookOpen className="h-5 w-5 text-slate-500 transition-colors group-hover:text-gold-400" />
                  </div>
                  <div className="mt-6">
                    <h3 className="text-lg font-bold text-slate-900">{cat.title}</h3>
                    <p className="mt-1 text-sm text-slate-400">
                      {cat.courseCount} course{cat.courseCount !== 1 ? "s" : ""}
                    </p>
                  </div>
                  <span className="mt-5 text-sm font-medium text-slate-900 group-hover:underline underline-offset-4">View courses →</span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Schedule teaser */}
      {upcoming.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-gold-700">Timetable</p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">This week&apos;s classes</h2>
            </div>
            <Link href="/schedule" className="text-sm font-semibold text-slate-900 hover:underline underline-offset-4">
              Full schedule →
            </Link>
          </div>
          <div className="mt-8 overflow-x-auto rounded-2xl border border-slate-200">
            <table className="w-full min-w-[520px] text-left text-sm">
              <tbody>
                {upcoming.map((c) => (
                  <tr key={c._key} className="border-b border-slate-100 last:border-0">
                    <td className="w-36 px-5 py-4 font-semibold text-slate-900">{dayTitle(c.day)}</td>
                    <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                      {formatTime(c.startTime)} – {formatTime(c.endTime)}
                    </td>
                    <td className="px-5 py-4 font-medium text-slate-900">{c.className}</td>
                    <td className="px-5 py-4 text-slate-500">{c.level}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-gradient-to-br from-slate-800 via-slate-900 to-[#001741] px-8 py-14 text-center">
          <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">Ready to start learning?</h2>
          <p className="mx-auto mt-3 max-w-xl text-slate-300">Create your free student account and enrol in your first course today.</p>
          <Link
            href="/register"
            className="mt-8 inline-flex items-center gap-2 rounded-xl bg-gold-400 px-7 py-3 text-sm font-semibold text-slate-900 transition-colors hover:bg-gold-300"
          >
            Register now <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-3xl px-4 pb-24 sm:px-6 lg:px-8">
        <h2 className="text-center text-3xl font-bold tracking-tight text-slate-900">Frequently asked questions</h2>
        <div className="mt-8 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
          {FAQ.map(({ q, a }) => (
            <details key={q} className="group px-6 py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between font-semibold text-slate-900">
                {q}
                <span className="ml-4 text-gold-700 transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-slate-500">{a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  )
}
