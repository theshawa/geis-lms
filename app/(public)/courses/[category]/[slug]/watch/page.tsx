import { createHash } from "crypto"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { notFound } from "next/navigation"
import { adminAuth, adminDb } from "@/lib/firebase/admin"
import { client } from "@/sanity/lib/client"
import { courseWatchQuery } from "@/sanity/lib/queries"
import CourseWatchView from "./_components/course-watch-view"

// ── Types ─────────────────────────────────────────────────────────────────

export type WatchMaterial = {
  _type: "bunnyVideo" | "video" | "pdf" | "worksheet"
  _key: string
  title?: string
  duration?: number
  // bunnyVideo
  videoId?: string
  libraryId?: number
  signedEmbedUrl?: string   // injected server-side
  notes?: unknown[]
  // legacy video
  url?: string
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

// ── Signed Bunny embed URL ──────────────────────────────────────────────────

function signedBunnyEmbedUrl(videoId: string, libraryId: string | number): string {
  const securityKey = process.env.BUNNY_STREAM_SECURITY_KEY ?? ""
  const expires     = Math.floor(Date.now() / 1000) + 7200 // 2 hours

  const token = securityKey
    ? createHash("sha256").update(securityKey + videoId + expires).digest("hex")
    : ""

  const params = new URLSearchParams({
    autoplay:    "false",
    loop:        "false",
    muted:       "false",
    preload:     "true",
    responsive:  "true",
    download:    "false",
    ...(token ? { token: token, expires: String(expires) } : {}),
  })

  return `https://iframe.mediadelivery.net/embed/${libraryId}/${videoId}?${params.toString()}`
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
  const cookieStore = await cookies()
  const sessionCookie = cookieStore.get("__session")?.value

  if (!sessionCookie) {
    redirect(`/login?from=${encodeURIComponent(`/courses/${category}/${slug}/watch`)}`)
  }

  let uid: string
  let userEmail: string
  try {
    const decoded = await adminAuth.verifySessionCookie(sessionCookie, true)
    uid       = decoded.uid
    userEmail = decoded.email ?? "student"
  } catch {
    redirect(`/login?from=${encodeURIComponent(`/courses/${category}/${slug}/watch`)}`)
  }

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

  // 4. Inject signed Bunny embed URLs into all materials
  const modules: WatchModule[] = (course.modules ?? []).map((mod) => ({
    ...mod,
    lessons: (mod.lessons ?? []).map((lesson) => ({
      ...lesson,
      materials: (lesson.materials ?? []).map((mat) => {
        if (mat._type === "bunnyVideo" && mat.videoId && mat.libraryId) {
          return {
            ...mat,
            signedEmbedUrl: signedBunnyEmbedUrl(mat.videoId, mat.libraryId),
          }
        }
        return mat
      }),
    })),
  }))

  const enrichedCourse: WatchCourse = { ...course, modules }

  // 5. Determine initial lesson
  const allLessons = modules.flatMap((m) => m.lessons ?? [])
  const initialLessonId = lessonParam && allLessons.some((l) => l._key === lessonParam)
    ? lessonParam
    : (allLessons[0]?._key ?? "")

  return (
    <CourseWatchView
      course={enrichedCourse}
      initialLessonId={initialLessonId}
      userEmail={userEmail}
    />
  )
}
