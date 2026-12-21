import type { ComponentProps } from "react"
import { notFound } from "next/navigation"
import { client } from "@/sanity/lib/client"
import { sanityFetch } from "@/sanity/lib/live"
import { courseBySlugQuery, courseSlugListQuery } from "@/sanity/lib/queries"
import CourseDetail from "./_components/course-detail"

export async function generateStaticParams() {
  const courses = await client.fetch<{ slug: string; category: string }[]>(courseSlugListQuery)
  return courses
    .filter((c) => c.slug && c.category)
    .map(({ slug, category }) => ({ category, slug }))
}

export default async function CoursePage({ params }: { params: Promise<{ category: string; slug: string }> }) {
  const { slug } = await params
  const { data: course } = (await sanityFetch({ query: courseBySlugQuery, params: { slug } })) as {
    data: ComponentProps<typeof CourseDetail>["course"] | null
  }
  if (!course) notFound()
  return <CourseDetail course={course} />
}
