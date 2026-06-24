import { cookies } from "next/headers"
import { type NextRequest, NextResponse } from "next/server"
import { adminAuth, adminDb } from "@/lib/firebase/admin"

const SESSION_COOKIE = "__session"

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

  const { phone } = await req.json()
  if (!phone || !/^\+94\d{9}$/.test(phone)) {
    return NextResponse.json({ error: "Invalid phone number" }, { status: 400 })
  }

  try {
    // Update both Firebase Auth and Firestore
    await Promise.all([
      adminAuth.updateUser(uid, { phoneNumber: phone }),
      adminDb.collection("users").doc(uid).update({ phone }),
    ])
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: "Phone update failed" }, { status: 500 })
  }
}
