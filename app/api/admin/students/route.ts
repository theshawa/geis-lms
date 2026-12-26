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
    adminDb.collection("users").orderBy("createdAt", "desc").get(),
    adminDb.collection("enrollments").get(),
  ])

  const now = new Date()

  // Group enrollments by studentId
  const byStudent = new Map<string, {
    id: string
    courseId: string
    courseTitle: string
    status: string
    requestedAt: string | null
    expiresAt: string | null
  }[]>()

  for (const doc of enrollmentsSnap.docs) {
    const d = doc.data()
    const uid = d.studentId as string
    if (!uid) continue
    let status = d.status as string
    if (status === "active" && d.expiresAt && new Date(d.expiresAt as string) < now) {
      status = "expired"
    }
    const entry = {
      id: doc.id,
      courseId: (d.courseId as string) ?? "",
      courseTitle: (d.courseTitle as string) ?? "",
      status,
      requestedAt: toISO(d.requestedAt),
      expiresAt: (d.expiresAt as string) ?? null,
    }
    const list = byStudent.get(uid) ?? []
    list.push(entry)
    byStudent.set(uid, list)
  }

  const students = usersSnap.docs.map((doc) => {
    const d = doc.data()
    return {
      uid: doc.id,
      fullName: (d.fullName as string) ?? "",
      phone: (d.phone as string) ?? "",
      address: (d.address as string) ?? "",
      school: (d.school as string) ?? "",
      grade: (d.grade as string) ?? "",
      status: (d.status as string) ?? "active",
      createdAt: toISO(d.createdAt),
      enrollments: byStudent.get(doc.id) ?? [],
    }
  })

  return NextResponse.json({ students })
}
