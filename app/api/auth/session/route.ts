import { cookies } from "next/headers"
import { type NextRequest, NextResponse } from "next/server"
import { FieldValue } from "firebase-admin/firestore"

import { adminAuth, adminDb } from "@/lib/firebase/admin"
import {
  activeSessionRef,
  getCurrentUser,
  hashSession,
  SESSION_COOKIE,
} from "@/lib/firebase/session"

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

  // Newest login wins: overwriting the hash invalidates every other device's cookie
  await activeSessionRef(uid).set({
    sessionHash: hashSession(sessionCookie),
    createdAt: FieldValue.serverTimestamp(),
    userAgent: req.headers.get("user-agent") ?? "",
  })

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
  const sessionCookie = cookieStore.get(SESSION_COOKIE)?.value

  if (sessionCookie) {
    try {
      const { uid } = await adminAuth.verifySessionCookie(sessionCookie)
      const ref = activeSessionRef(uid)
      // Only clear the record if it still belongs to this device
      await adminDb.runTransaction(async (tx) => {
        const snap = await tx.get(ref)
        if (snap.get("sessionHash") === hashSession(sessionCookie))
          tx.delete(ref)
      })
    } catch {
      // Expired or invalid cookie: nothing to clear
    }
  }

  cookieStore.delete(SESSION_COOKIE)
  return NextResponse.json({ success: true })
}

// Lets the client find out if this device has been replaced by a newer login
export async function GET() {
  const user = await getCurrentUser()
  return NextResponse.json({ active: !!user, teacher: user?.teacher === true })
}
