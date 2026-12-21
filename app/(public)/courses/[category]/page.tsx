import { notFound } from "next/navigation"
import { client } from "@/sanity/lib/client"
import { sanityFetch } from "@/sanity/lib/live"
import { categoryBySlugQuery, categorySlugListQuery, coursesByCategoryQuery } from "@/sanity/lib/queries"
import CourseCard from "@/app/_components/course-card"
import type { CourseCardData } from "@/app/_components/course-card"

export async function generateStaticParams() {
  const slugs = await client.fetch<{ slug: string }[]>(categorySlugListQuery)
  return slugs.map(({ slug }) => ({ category: slug }))
}

export default async function CategoryPage({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params

  const [{ data: categoryInfo }, { data: courses }] = await Promise.all([
    sanityFetch({ query: categoryBySlugQuery, params: { slug: category } }) as Promise<{
      data: { _id: string; title: string; slug: string } | null
    }>,
    sanityFetch({ query: coursesByCategoryQuery, params: { categorySlug: category } }) as Promise<{
      data: CourseCardData[]
    }>,
  ])

  if (!categoryInfo) notFound()

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Hero */}
      <section className="border-b border-slate-100 bg-slate-50 pb-16 pt-36">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h1 className="text-5xl font-bold tracking-tight text-slate-900 sm:text-6xl">
            {categoryInfo.title}
          </h1>
          <p className="mt-3 text-sm text-slate-400">
            {courses.length} course{courses.length !== 1 ? "s" : ""} available
          </p>
        </div>
      </section>

      {/* Grid */}
      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {courses.length === 0 ? (
          <div className="flex flex-col items-center py-24 text-center">
            <p className="text-base font-medium text-slate-400">No courses in this category yet.</p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((course) => (
              <CourseCard key={course._id} course={course} />
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
