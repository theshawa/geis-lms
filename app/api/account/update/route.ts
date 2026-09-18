import { cookies } from "next/headers"
import { type NextRequest, NextResponse } from "next/server"
import { adminAuth, adminDb } from "@/lib/firebase/admin"

const SESSION_COOKIE = "__session"
const ALLOWED = ["fullName", "nic", "dateOfBirth", "gender", "phone", "school", "grade", "stream"]
const PHONE_RE = /^\+94\d{9}$/

export async function POST(req: NextRequest) {
  const cookieStore = await cookies()
  const sessionCookie = cookieStore.get(SESSION_COOKIE)?.value
  if (!sessionCookie) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  let uid: string
  try {
    const decoded = await adminAuth.verifySessionCookie(sessionCookie, true)
    uid = decoded.uid
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const body = await req.json()
  const updates: Record<string, unknown> = {}
  for (const field of ALLOWED) {
    if (field in body) updates[field] = body[field] ?? null
  }

  if ("phone" in updates && (typeof updates.phone !== "string" || !PHONE_RE.test(updates.phone))) {
    return NextResponse.json({ error: "Invalid phone number" }, { status: 400 })
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: "No valid fields" }, { status: 400 })
  }

  try {
    await adminDb.collection("users").doc(uid).update(updates)
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: "Update failed" }, { status: 500 })
  }
}
