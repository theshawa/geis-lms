import Link from "next/link"
import { BookOpen } from "lucide-react"
import { sanityFetch } from "@/sanity/lib/live"
import { categoriesWithCountQuery } from "@/sanity/lib/queries"
import type { NavCategory } from "@/app/_components/nav"

type CategoryWithCount = NavCategory & { courseCount: number }

export default async function CoursesPage() {
  const { data: categories } = (await sanityFetch({ query: categoriesWithCountQuery })) as { data: CategoryWithCount[] }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Hero */}
      <section className="border-b border-slate-100 bg-slate-50 pb-16 pt-36">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">Library</p>
          <h1 className="mt-2 text-5xl font-bold tracking-tight text-slate-900 sm:text-6xl">
            Courses
          </h1>
          <p className="mt-4 max-w-xl text-lg leading-relaxed text-slate-500">
            Master English with expertly crafted courses for school students and lifelong learners —
            from grammar and writing to exam preparation.
          </p>
        </div>
      </section>

      {/* Category grid */}
      <main className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
            <Link
              key={cat._id}
              href={`/courses/${cat.slug}`}
              className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white p-7 transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-400"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 transition-colors group-hover:bg-slate-900">
                <BookOpen className="h-5 w-5 text-slate-500 transition-colors group-hover:text-white" />
              </div>
              <div className="mt-6">
                <h2 className="text-lg font-bold text-slate-900 group-hover:text-slate-700">{cat.title}</h2>
                <p className="mt-1 text-sm text-slate-400">
                  {cat.courseCount} course{cat.courseCount !== 1 ? "s" : ""}
                </p>
              </div>
              <span className="mt-5 inline-flex items-center text-sm font-medium text-slate-900 group-hover:underline group-hover:underline-offset-4">
                View courses →
              </span>
            </Link>
          ))}
        </div>
      </main>
    </div>
  )
}
