import { redirect } from "next/navigation"
import { notFound } from "next/navigation"
import { getCourseActivities } from "@/lib/assessments/server"
import { adminDb } from "@/lib/firebase/admin"
import { getCurrentUser } from "@/lib/firebase/session"
import { client } from "@/sanity/lib/client"
import { courseWatchQuery } from "@/sanity/lib/queries"
import CourseWatchView from "./_components/course-watch-view"

// ── Types ─────────────────────────────────────────────────────────────────

export type WatchMaterial = {
  _type: "video" | "pdf" | "worksheet"
  _key: string
  title?: string
  duration?: number
  notes?: unknown[]
  // pdf / worksheet
  file?: { url?: string }
  description?: unknown[]
}

export type WatchLesson = {
  _key: string
  title?: string
  description?: unknown[]
  materials?: WatchMaterial[]
}

export type WatchModule = {
  _key: string
  title?: string
  lessons?: WatchLesson[]
}

export type WatchCourse = {
  _id: string
  title?: string
  slug?: { current?: string }
  courseCategory?: { title?: string; slug?: string }
  isFree?: boolean
  enrollmentPeriod?: number
  modules?: WatchModule[]
}

// ── Page ───────────────────────────────────────────────────────────────────

export const dynamic = "force-dynamic"

export default async function WatchPage({
  params,
  searchParams,
}: {
  params: Promise<{ category: string; slug: string }>
  searchParams: Promise<{ lesson?: string }>
}) {
  const { slug, category } = await params
  const { lesson: lessonParam } = await searchParams

  // 1. Verify session
  const user = await getCurrentUser()
  if (!user) {
    redirect(`/login?from=${encodeURIComponent(`/courses/${category}/${slug}/watch`)}`)
  }
  const uid       = user.uid
  const userEmail = user.email ?? "student"

  // 2. Fetch course from Sanity
  const course = await client.fetch<WatchCourse | null>(courseWatchQuery, { slug })
  if (!course) notFound()

  // 3. Verify enrollment
  const enrollSnap = await adminDb
    .collection("enrollments")
    .where("studentId", "==", uid)
    .where("courseId", "==", course._id)
    .where("status", "==", "active")
    .limit(1)
    .get()

  if (enrollSnap.empty) {
    // Check if expired
    const expiredSnap = await adminDb
      .collection("enrollments")
      .where("studentId", "==", uid)
      .where("courseId", "==", course._id)
      .limit(1)
      .get()

    if (!expiredSnap.empty) {
      const s = expiredSnap.docs[0].data().status
      // Redirect with a status indicator so the course page can show the right message
      redirect(`/courses/${category}/${slug}?access=${s}`)
    }
    redirect(`/courses/${category}/${slug}`)
  }

  // Also check expiry (the Firestore rule only checks status=active, not date)
  const enrollment = enrollSnap.docs[0].data()
  if (enrollment.expiresAt) {
    const expiresAt = new Date(enrollment.expiresAt as string)
    if (expiresAt < new Date()) {
      // Update status to expired
      await enrollSnap.docs[0].ref.update({ status: "expired" })
      redirect(`/courses/${category}/${slug}?access=expired`)
    }
  }

  // Video URLs are never selected by the query; the player fetches the video ID
  // from an access-checked endpoint (/api/courses/[courseId]/videos/[materialKey]).
  const modules: WatchModule[] = course.modules ?? []
  const enrichedCourse: WatchCourse = course

  // 5. Determine initial lesson
  const allLessons = modules.flatMap((m) => m.lessons ?? [])
  const initialLessonId = lessonParam && allLessons.some((l) => l._key === lessonParam)
    ? lessonParam
    : (allLessons[0]?._key ?? "")

  const activities = await getCourseActivities(uid, course._id)

  return (
    <CourseWatchView
      course={enrichedCourse}
      initialLessonId={initialLessonId}
      userEmail={userEmail}
      activities={activities}
    />
  )
}
