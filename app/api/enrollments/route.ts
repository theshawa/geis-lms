import { NextResponse } from "next/server"
import { Timestamp } from "firebase-admin/firestore"
import { adminDb } from "@/lib/firebase/admin"
import { getCurrentUser } from "@/lib/firebase/session"
import { client } from "@/sanity/lib/client"

export async function GET() {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ enrollments: [] })
  const uid = user.uid

  const snap = await adminDb
    .collection("enrollments")
    .where("studentId", "==", uid)
    .get()

  // Resolve current course + category slugs from Sanity so the UI can link to course pages
  const courseIds = [...new Set(snap.docs.map((d) => d.data().courseId as string).filter(Boolean))]
  const courseLinks = courseIds.length
    ? await client.fetch<{ _id: string; slug?: string; category?: string }[]>(
        `*[_type == "course" && _id in $ids]{ _id, "slug": slug.current, "category": courseCategory->slug.current }`,
        { ids: courseIds },
      )
    : []
  const linkById = new Map(courseLinks.map((c) => [c._id, c]))

  const now = new Date()
  const enrollments = snap.docs.map((doc) => {
    const d = doc.data()
    const requestedAt = d.requestedAt instanceof Timestamp
      ? d.requestedAt.toDate().toISOString()
      : null
    let status = d.status as string
    if (status === "active" && d.expiresAt && new Date(d.expiresAt as string) < now) {
      status = "expired"
    }
    return {
      id: doc.id,
      courseId: d.courseId as string,
      courseTitle: (d.courseTitle as string | undefined) ?? "",
      courseSlug: linkById.get(d.courseId as string)?.slug ?? (d.courseSlug as string | undefined) ?? "",
      categorySlug: linkById.get(d.courseId as string)?.category ?? "",
      status,
      requestedAt,
      expiresAt: (d.expiresAt as string | undefined) ?? null,
      rejectionReason: (d.rejectionReason as string | undefined) ?? null,
    }
  })

  return NextResponse.json({ enrollments })
}
