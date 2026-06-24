import { cookies } from "next/headers"
import { NextResponse } from "next/server"
import { Timestamp } from "firebase-admin/firestore"
import { adminAuth, adminDb } from "@/lib/firebase/admin"

const SESSION_COOKIE = "__session"

export async function GET() {
  const cookieStore = await cookies()
  const sessionCookie = cookieStore.get(SESSION_COOKIE)?.value
  if (!sessionCookie) return NextResponse.json({ enrollments: [] })

  let uid: string
  try {
    const decoded = await adminAuth.verifySessionCookie(sessionCookie, true)
    uid = decoded.uid
  } catch {
    return NextResponse.json({ enrollments: [] })
  }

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
