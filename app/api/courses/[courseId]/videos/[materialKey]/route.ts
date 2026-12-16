import { type NextRequest, NextResponse } from "next/server"
import { groq } from "next-sanity"
import { adminDb } from "@/lib/firebase/admin"
import { getCurrentUser } from "@/lib/firebase/session"
import { getYouTubeId } from "@/lib/youtube"
import { client } from "@/sanity/lib/client"

export const dynamic = "force-dynamic"

const videoUrlQuery = groq`
  *[_type == "course" && _id == $id && isPublished == true][0]{
    "urls": modules[].lessons[isPublished == true].materials[_key == $key && _type == "video" && isHidden != true].url
  }
`

const NO_STORE = { "Cache-Control": "no-store, private" }

/**
 * Returns the YouTube video ID for one video material, only to a signed-in
 * student with an active enrollment. The ID is never part of the page HTML,
 * the RSC payload or the course content API response.
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ courseId: string; materialKey: string }> }
) {
  const { courseId, materialKey } = await params

  const user = await getCurrentUser()
  if (!user)
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401, headers: NO_STORE }
    )

  const enrollSnap = await adminDb
    .collection("enrollments")
    .where("studentId", "==", user.uid)
    .where("courseId", "==", courseId)
    .where("status", "==", "active")
    .limit(1)
    .get()
  if (enrollSnap.empty)
    return NextResponse.json(
      { error: "Not enrolled" },
      { status: 403, headers: NO_STORE }
    )

  const enr = enrollSnap.docs[0].data()
  if (enr.expiresAt && new Date(enr.expiresAt as string) < new Date()) {
    return NextResponse.json(
      { error: "Enrollment expired" },
      { status: 403, headers: NO_STORE }
    )
  }

  const res = await client.fetch<{ urls?: unknown } | null>(videoUrlQuery, {
    id: courseId,
    key: materialKey,
  })
  const url = (
    Array.isArray(res?.urls) ? (res.urls as unknown[]).flat(Infinity) : []
  ).find((u): u is string => typeof u === "string")
  const videoId = getYouTubeId(url)
  if (!videoId)
    return NextResponse.json(
      { error: "Video not found" },
      { status: 404, headers: NO_STORE }
    )

  return NextResponse.json({ videoId }, { headers: NO_STORE })
}
