import Link from "next/link"
import { notFound, redirect } from "next/navigation"
import { ChevronLeft } from "lucide-react"

import { AssessmentError } from "@/lib/assessments/error"
import { getQuizIntro, type QuizIntro } from "@/lib/assessments/server"
import { getCurrentUser } from "@/lib/firebase/session"
import { client } from "@/sanity/lib/client"
import QuizView from "./_components/quiz-view"

export const dynamic = "force-dynamic"

export default async function QuizPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const user = await getCurrentUser()
  if (!user) redirect(`/login?from=${encodeURIComponent(`/quiz/${id}`)}`)

  let quiz: QuizIntro
  try {
    quiz = await getQuizIntro(user.uid, id)
  } catch (err) {
    // "Not enrolled" looks the same as "doesn't exist"
    if (err instanceof AssessmentError) notFound()
    throw err
  }

  const course = await client.fetch<{
    slug?: string
    category?: string
  } | null>(
    `*[_type == "course" && _id == $id][0]{ "slug": slug.current, "category": courseCategory->slug.current }`,
    { id: quiz.courseId }
  )
  const courseHref =
    course?.slug && course.category
      ? `/courses/${course.category}/${course.slug}`
      : "/account"

  return (
    <main className="min-h-screen bg-slate-50 px-4 pt-28 pb-16 sm:px-6">
      <div className="mx-auto max-w-3xl">
        <Link
          href={courseHref}
          className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition-colors hover:text-slate-800"
        >
          <ChevronLeft className="h-4 w-4" />
          {quiz.courseTitle || "Back to course"}
        </Link>
        <QuizView quiz={quiz} />
      </div>
    </main>
  )
}
