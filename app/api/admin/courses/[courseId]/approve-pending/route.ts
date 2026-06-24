import { type NextRequest, NextResponse } from "next/server"
import { FieldValue } from "firebase-admin/firestore"
import { adminDb } from "@/lib/firebase/admin"

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ courseId: string }> }
) {
  const { courseId } = await params

  const snap = await adminDb
    .collection("enrollments")
    .where("courseId", "==", courseId)
    .where("status", "==", "pending")
    .get()

  if (snap.empty) return NextResponse.json({ approved: 0 })

  const batch = adminDb.batch()
  const now = new Date()

  snap.docs.forEach((doc) => {
    const data = doc.data()
    const update: Record<string, unknown> = {
      status: "active",
      approvedAt: FieldValue.serverTimestamp(),
    }
    if (data.enrollmentPeriod) {
      const exp = new Date(now)
      exp.setMonth(exp.getMonth() + (data.enrollmentPeriod as number))
      update.expiresAt = exp.toISOString()
    }
    batch.update(doc.ref, update)
  })

  await batch.commit()
  return NextResponse.json({ approved: snap.size })
}
