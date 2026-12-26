import { NextResponse } from "next/server"
import { Timestamp } from "firebase-admin/firestore"
import { adminDb } from "@/lib/firebase/admin"
import { getTeacher } from "@/lib/firebase/session"

function toISO(value: unknown): string | null {
  if (value instanceof Timestamp) return value.toDate().toISOString()
  if (typeof value === "string") return value
  return null
}

export async function GET() {
  if (!(await getTeacher())) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const [usersSnap, enrollmentsSnap] = await Promise.all([
    adminDb.collection("users").get(),
    adminDb.collection("enrollments").orderBy("requestedAt", "desc").get(),
  ])

  const now = new Date()
  let activeEnrollments = 0
  let pendingEnrollments = 0
  const recentEnrollments: {
    id: string
    studentName: string
    courseTitle: string
    status: string
    requestedAt: string | null
  }[] = []
  const enrollmentCountByCourseId: Record<string, number> = {}

  for (const doc of enrollmentsSnap.docs) {
    const d = doc.data()
    let status = d.status as string
    if (status === "active" && d.expiresAt && new Date(d.expiresAt as string) < now) {
      status = "expired"
    }

    if (status === "active") {
      activeEnrollments++
      const courseId = d.courseId as string
      if (courseId) enrollmentCountByCourseId[courseId] = (enrollmentCountByCourseId[courseId] ?? 0) + 1
    }
    if (status === "pending") pendingEnrollments++

    if (recentEnrollments.length < 10) {
      recentEnrollments.push({
        id: doc.id,
        studentName: (d.studentName as string) ?? "",
        courseTitle: (d.courseTitle as string) ?? "",
        status,
        requestedAt: toISO(d.requestedAt),
      })
    }
  }

  return NextResponse.json({
    totalStudents: usersSnap.size,
    activeEnrollments,
    pendingEnrollments,
    recentEnrollments,
    enrollmentCountByCourseId,
  })
}
