import { createHash } from "crypto"
import { cookies } from "next/headers"
import { type NextRequest, NextResponse } from "next/server"
import { groq } from "next-sanity"
import { adminAuth, adminDb } from "@/lib/firebase/admin"
import { client } from "@/sanity/lib/client"

// ── Types (exported for use in the client component) ───────────────────────

export type ContentMaterial = {
  _type: "bunnyVideo" | "video" | "fileDocument" | "externalLink"
  _key: string
  title?: string
  // bunnyVideo
  duration?: number
  signedEmbedUrl?: string
  notes?: unknown[]
  videoId?: string
  libraryId?: number
  processingStatus?: string
  // video (URL)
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

function signedBunnyEmbedUrl(videoId: string, libraryId: string | number): string {
  const securityKey = process.env.BUNNY_STREAM_SECURITY_KEY ?? ""
  const expires     = Math.floor(Date.now() / 1000) + 7200 // 2 hours

  const params = new URLSearchParams({
    autoplay:   "false",
    loop:       "false",
    muted:      "false",
    preload:    "true",
    responsive: "true",
    download:   "false",
  })

  if (securityKey) {
    const token = createHash("sha256")
      .update(securityKey + videoId + expires)
      .digest("hex")
    params.set("token", token)
    params.set("expires", String(expires))
  }

  return `https://iframe.mediadelivery.net/embed/${libraryId}/${videoId}?${params.toString()}`
}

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
          videoId,
          libraryId,
          processingStatus,
          notes,
          url,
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
  const cookieStore = await cookies()
  const sessionCookie = cookieStore.get("__session")?.value
  if (!sessionCookie) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  let uid: string
  try {
    const decoded = await adminAuth.verifySessionCookie(sessionCookie, true)
    uid = decoded.uid
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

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

  // 4. Inject signed Bunny embed URLs
  const modules: ContentModule[] = (course.modules ?? []).map((mod) => ({
    ...mod,
    lessons: (mod.lessons ?? []).map((lesson) => ({
      ...lesson,
      materials: (lesson.materials ?? []).map((mat) => {
        if (mat._type === "bunnyVideo" && mat.videoId && mat.libraryId) {
          return { ...mat, signedEmbedUrl: signedBunnyEmbedUrl(mat.videoId, mat.libraryId) }
        }
        return mat
      }),
    })),
  }))

  return NextResponse.json({ modules })
}
