import { type NextRequest, NextResponse } from "next/server"
import { FieldValue, Timestamp } from "firebase-admin/firestore"
import { adminDb } from "@/lib/firebase/admin"
import { getTeacher } from "@/lib/firebase/session"

function serialize(value: unknown): unknown {
  if (value instanceof Timestamp) return value.toDate().toISOString()
  if (Array.isArray(value)) return value.map(serialize)
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, serialize(v)])
    )
  }
  return value
}

export async function GET() {
  if (!(await getTeacher())) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const snap = await adminDb
    .collection("enrollments")
    .orderBy("requestedAt", "desc")
    .get()

  const now = new Date()
  const enrollments = snap.docs.map((doc) => {
    const data = serialize({ id: doc.id, ...doc.data() }) as Record<string, unknown>
    // Mark active enrollments as expired if past their expiry date
    if (data.status === "active" && data.expiresAt) {
      if (new Date(data.expiresAt as string) < now) {
        data.status = "expired"
      }
    }
    return data
  })

  return NextResponse.json({ enrollments })
}

export async function POST(req: NextRequest) {
  if (!(await getTeacher())) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const {
    studentId, courseId, courseSlug, courseTitle,
    isFree, enrollmentPeriod, status,
  } = await req.json() as {
    studentId: string; courseId: string; courseSlug: string; courseTitle: string
    isFree: boolean; enrollmentPeriod: number | null; status: "active" | "pending"
  }

  if (!studentId || !courseId || !courseTitle) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
  }

  // Fetch student profile snapshot
  const studentSnap = await adminDb.collection("users").doc(studentId).get()
  if (!studentSnap.exists) {
    return NextResponse.json({ error: "Student not found" }, { status: 404 })
  }
  const studentData = studentSnap.data()!

  // Check for an existing enrollment
  const existing = await adminDb
    .collection("enrollments")
    .where("studentId", "==", studentId)
    .where("courseId", "==", courseId)
    .get()

  if (!existing.empty) {
    const existingStatus = existing.docs[0].data().status as string
    if (existingStatus === "cancelled" || existingStatus === "expired") {
      await existing.docs[0].ref.delete()
    } else {
      return NextResponse.json({ error: "Student already has an enrollment for this course" }, { status: 409 })
    }
  }

  const enrollment: Record<string, unknown> = {
    studentId,
    courseId,
    courseSlug: courseSlug ?? "",
    courseTitle,
    isFree: !!isFree,
    enrollmentPeriod: enrollmentPeriod ?? null,
    studentName: studentData.fullName ?? "",
    studentPhone: studentData.phone ?? "",
    studentAddress: studentData.address ?? "",
    studentSchool: studentData.school ?? "",
    studentGrade: studentData.grade ?? "",
    status: status ?? "pending",
    requestedAt: FieldValue.serverTimestamp(),
  }

  if (status === "active") {
    enrollment.approvedAt = FieldValue.serverTimestamp()
    if (enrollmentPeriod) {
      const exp = new Date()
      exp.setMonth(exp.getMonth() + enrollmentPeriod)
      enrollment.expiresAt = exp.toISOString()
    }
  }

  await adminDb.collection("enrollments").add(enrollment)
  return NextResponse.json({ success: true })
}
