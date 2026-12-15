import { NextResponse } from "next/server"
import { Timestamp } from "firebase-admin/firestore"
import { adminDb } from "@/lib/firebase/admin"
import { getCurrentUser } from "@/lib/firebase/session"

export async function GET() {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ enrollments: [] })
  const uid = user.uid

  const snap = await adminDb
    .collection("enrollments")
    .where("studentId", "==", uid)
    .get()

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
      courseSlug: (d.courseSlug as string | undefined) ?? "",
      status,
      requestedAt,
      expiresAt: (d.expiresAt as string | undefined) ?? null,
      rejectionReason: (d.rejectionReason as string | undefined) ?? null,
    }
  })

  return NextResponse.json({ enrollments })
}
