import { type NextRequest, NextResponse } from "next/server"
import { groq } from "next-sanity"
import { getCourseActivities } from "@/lib/assessments/server"
import { adminDb } from "@/lib/firebase/admin"
import { getCurrentUser } from "@/lib/firebase/session"
import { client } from "@/sanity/lib/client"

// ── Types (exported for use in the client component) ───────────────────────

export type ContentMaterial = {
  _type: "video" | "fileDocument" | "externalLink"
  _key: string
  title?: string
  duration?: number
  notes?: unknown[]
  // externalLink
  url?: string
  // file
  file?: { url?: string; mimeType?: string; extension?: string }
  // externalLink / file description
  description?: string
}

export type ContentLesson = {
  _key: string
  title?: string
  description?: unknown[]
  materials?: ContentMaterial[]
}

export type ContentModule = {
  _key: string
  title?: string
  lessons?: ContentLesson[]
}

// ── Helpers ────────────────────────────────────────────────────────────────

const courseContentQuery = groq`
  *[_type == "course" && _id == $id && isPublished == true][0] {
    _id,
    title,
    "modules": modules[]{
      _key,
      title,
      "lessons": lessons[isPublished == true]{
        _key,
        title,
        description,
        "materials": materials[isHidden != true]{
          _type,
          _key,
          title,
          duration,
          notes,
          "url": select(_type == "video" => null, url),
          "file": file.asset->{ url, mimeType, extension },
          description
        }
      }
    }
  }
`

// ── Route ──────────────────────────────────────────────────────────────────

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ courseId: string }> }
) {
  const { courseId } = await params

  // 1. Verify session
  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  const uid = user.uid

  // 2. Check active enrollment
  const enrollSnap = await adminDb
    .collection("enrollments")
    .where("studentId", "==", uid)
    .where("courseId", "==", courseId)
    .where("status", "==", "active")
    .limit(1)
    .get()

  if (enrollSnap.empty) {
    return NextResponse.json({ error: "Not enrolled" }, { status: 403 })
  }

  // Check expiry
  const enr = enrollSnap.docs[0].data()
  if (enr.expiresAt && new Date(enr.expiresAt as string) < new Date()) {
    await enrollSnap.docs[0].ref.update({ status: "expired" })
    return NextResponse.json({ error: "Enrollment expired" }, { status: 403 })
  }

  // 3. Fetch course content from Sanity
  const course = await client.fetch<{
    _id: string
    modules?: ContentModule[]
  } | null>(courseContentQuery, { id: courseId })

  if (!course) {
    return NextResponse.json({ error: "Course not found" }, { status: 404 })
  }

  // Video URLs are never selected (see query); the player fetches the video ID
  // from /api/courses/[courseId]/videos/[materialKey] after an access check.
  return NextResponse.json({
    modules: course.modules ?? [],
    activities: await getCourseActivities(uid, courseId),
  })
}
