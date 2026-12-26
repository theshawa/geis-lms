import { type NextRequest, NextResponse } from "next/server"
import { adminDb } from "@/lib/firebase/admin"
import { getTeacher } from "@/lib/firebase/session"

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ uid: string }> }
) {
  if (!(await getTeacher())) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { uid } = await params
  const { action } = await req.json()

  if (action !== "toggleStatus") {
    return NextResponse.json({ error: "Invalid action" }, { status: 400 })
  }

  const ref = adminDb.collection("users").doc(uid)
  const snap = await ref.get()
  if (!snap.exists) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const current = (snap.data()?.status as string) ?? "active"
  const next = current === "active" ? "inactive" : "active"
  await ref.update({ status: next })
  return NextResponse.json({ status: next })
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ uid: string }> }
) {
  if (!(await getTeacher())) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { uid } = await params
  const ref = adminDb.collection("users").doc(uid)
  const snap = await ref.get()
  if (!snap.exists) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const status = (snap.data()?.status as string) ?? "active"
  if (status !== "inactive") {
    return NextResponse.json({ error: "Only inactive students can be deleted" }, { status: 400 })
  }

  await ref.delete()
  return NextResponse.json({ success: true })
}
