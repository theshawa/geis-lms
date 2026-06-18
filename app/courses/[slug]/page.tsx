import { notFound } from "next/navigation"
import { client } from "@/sanity/lib/client"
import { sanityFetch } from "@/sanity/lib/live"
import { courseBySlugQuery, courseSlugListQuery } from "@/sanity/lib/queries"
import CourseDetail from "./_components/course-detail"

export async function generateStaticParams() {
  const slugs = await client.fetch<{ slug: string }[]>(courseSlugListQuery)
  return slugs.map(({ slug }) => ({ slug }))
}

export default async function CoursePage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const { data: course } = await sanityFetch({
    query: courseBySlugQuery,
    params: { slug },
  })

  if (!course) notFound()

  return <CourseDetail course={course} />
}
