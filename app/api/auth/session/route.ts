import { cookies } from "next/headers"
import { type NextRequest, NextResponse } from "next/server"

import { adminAuth, adminDb } from "@/lib/firebase/admin"

const SESSION_COOKIE = "__session"
const TWO_WEEKS_MS = 60 * 60 * 24 * 14 * 1000

export async function POST(req: NextRequest) {
  const { idToken } = await req.json()
  if (!idToken) {
    return NextResponse.json({ error: "Missing idToken" }, { status: 400 })
  }

  let uid: string
  let sessionCookie: string
  try {
    const decoded = await adminAuth.verifyIdToken(idToken)
    uid = decoded.uid
    sessionCookie = await adminAuth.createSessionCookie(idToken, {
      expiresIn: TWO_WEEKS_MS,
    })
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const cookieStore = await cookies()
  cookieStore.set(SESSION_COOKIE, sessionCookie, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: TWO_WEEKS_MS / 1000,
    path: "/",
  })

  // New Google users have an auth account but no student profile yet —
  // the client uses this to route them to /register.
  const profileSnap = await adminDb.collection("users").doc(uid).get()
  return NextResponse.json({ success: true, hasProfile: profileSnap.exists })
}

export async function DELETE() {
  const cookieStore = await cookies()
  cookieStore.delete(SESSION_COOKIE)
  return NextResponse.json({ success: true })
}
