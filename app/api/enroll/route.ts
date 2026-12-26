import { type NextRequest, NextResponse } from "next/server"
import { FieldValue } from "firebase-admin/firestore"
import { groq } from "next-sanity"
import { adminDb } from "@/lib/firebase/admin"
import { getCurrentUser } from "@/lib/firebase/session"
import { client } from "@/sanity/lib/client"

const enrollCourseQuery = groq`
  *[_type == "course" && _id == $id && isPublished == true][0]{
    title,
    "slug": slug.current,
    isFree,
    enrollmentPeriod
  }
`

export async function POST(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const uid = user.uid

  const body = await req.json().catch(() => null)
  const courseId: unknown = body?.courseId
  if (typeof courseId !== "string" || !courseId) {
    return NextResponse.json({ error: "Missing course data" }, { status: 400 })
  }

  // Only the course ID comes from the browser. Price and access period are read
  // from Sanity, bypassing the CDN so a recent free/paid change is respected.
  const course = await client.withConfig({ useCdn: false }).fetch<{
    title?: string
    slug?: string
    isFree?: boolean
    enrollmentPeriod?: number
  } | null>(enrollCourseQuery, { id: courseId })
  if (!course) {
    return NextResponse.json({ error: "Course not found" }, { status: 404 })
  }
  const isFree = course.isFree === true
  const enrollmentPeriod = course.enrollmentPeriod ?? null

  // Check for an existing enrollment
  const existing = await adminDb
    .collection("enrollments")
    .where("studentId", "==", uid)
    .where("courseId", "==", courseId)
    .get()

  if (!existing.empty) {
    const doc = existing.docs[0]
    const status = doc.data().status as string
    // Allow re-enroll only if the previous attempt was cancelled or expired
    if (status === "cancelled" || status === "expired") {
      await doc.ref.delete()
    } else {
      return NextResponse.json({ error: "Already enrolled" }, { status: 409 })
    }
  }

  // Pull student profile for snapshot fields
  const studentSnap = await adminDb.collection("users").doc(uid).get()
  if (!studentSnap.exists) {
    return NextResponse.json({ error: "Profile not found" }, { status: 404 })
  }
  const profile = studentSnap.data()!

  const enrollment: Record<string, unknown> = {
    studentId: uid,
    courseId,
    courseSlug: course.slug ?? "",
    courseTitle: course.title ?? "",
    isFree,
    enrollmentPeriod,
    studentName: profile.fullName ?? "",
    studentPhone: profile.phone ?? "",
    studentAddress: profile.address ?? "",
    studentSchool: profile.school ?? "",
    studentGrade: profile.grade ?? "",
    status: isFree ? "active" : "pending",
    requestedAt: FieldValue.serverTimestamp(),
  }

  // Free courses: calculate expiry immediately
  if (isFree && enrollmentPeriod) {
    const exp = new Date()
    exp.setMonth(exp.getMonth() + enrollmentPeriod)
    enrollment.expiresAt = exp.toISOString()
  }

  await adminDb.collection("enrollments").add(enrollment)
  return NextResponse.json({ success: true, status: enrollment.status })
}
