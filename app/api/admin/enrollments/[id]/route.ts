import { type NextRequest, NextResponse } from "next/server"
import { FieldValue } from "firebase-admin/firestore"
import { adminDb } from "@/lib/firebase/admin"
import { getTeacher } from "@/lib/firebase/session"

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await getTeacher())) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { id } = await params
  const { action, rejectionReason } = await req.json()

  if (!["approve", "reject", "cancel"].includes(action)) {
    return NextResponse.json({ error: "Invalid action" }, { status: 400 })
  }

  const ref = adminDb.collection("enrollments").doc(id)
  const snap = await ref.get()
  if (!snap.exists) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const data = snap.data()!

  if (action === "cancel") {
    if (data.status !== "active") {
      return NextResponse.json({ error: "Only active enrollments can be cancelled" }, { status: 400 })
    }
    await ref.update({
      status: "cancelled",
      cancelledAt: FieldValue.serverTimestamp(),
    })
    return NextResponse.json({ success: true })
  }

  if (data.status !== "pending") {
    return NextResponse.json({ error: "Only pending enrollments can be approved or rejected" }, { status: 400 })
  }

  if (action === "approve") {
    const update: Record<string, unknown> = {
      status: "active",
      approvedAt: FieldValue.serverTimestamp(),
    }
    if (data.enrollmentPeriod) {
      const exp = new Date()
      exp.setMonth(exp.getMonth() + (data.enrollmentPeriod as number))
      update.expiresAt = exp.toISOString()
    }
    await ref.update(update)
  } else {
    await ref.update({
      status: "rejected",
      rejectedAt: FieldValue.serverTimestamp(),
      rejectionReason: (rejectionReason as string | undefined)?.trim() ?? "",
    })
  }

  return NextResponse.json({ success: true })
}
