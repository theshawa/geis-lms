import { sanityFetch } from "@/sanity/lib/live"
import { coursesQuery } from "@/sanity/lib/queries"
import CoursesPage from "../_components/courses-page"

export default async function Page() {
  const { data: courses } = await sanityFetch({ query: coursesQuery })
  return <CoursesPage courses={courses} />
}
