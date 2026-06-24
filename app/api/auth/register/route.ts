import { FieldValue } from "firebase-admin/firestore"
import { cookies } from "next/headers"
import { type NextRequest, NextResponse } from "next/server"

import { adminAuth, adminDb } from "@/lib/firebase/admin"

const SESSION_COOKIE = "__session"
const TWO_WEEKS_MS = 60 * 60 * 24 * 14 * 1000

export async function POST(req: NextRequest) {
  const { idToken, profile } = await req.json()

  if (!idToken || !profile) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 })
  }

  let uid: string
  try {
    const decoded = await adminAuth.verifyIdToken(idToken)
    uid = decoded.uid
  } catch {
    return NextResponse.json({ error: "Invalid token" }, { status: 401 })
  }

  try {
    await adminDb.collection("users").doc(uid).set({
      fullName: profile.fullName,
      nic: profile.nic,
      dateOfBirth: profile.dateOfBirth,
      gender: profile.gender,
      phone: profile.phone,
      school: profile.school,
      grade: profile.grade,
      stream: profile.stream ?? null,
      role: "student",
      createdAt: FieldValue.serverTimestamp(),
    })
  } catch {
    return NextResponse.json({ error: "Failed to save profile" }, { status: 500 })
  }

  try {
    const sessionCookie = await adminAuth.createSessionCookie(idToken, {
      expiresIn: TWO_WEEKS_MS,
    })
    const cookieStore = await cookies()
    cookieStore.set(SESSION_COOKIE, sessionCookie, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: TWO_WEEKS_MS / 1000,
      path: "/",
    })
  } catch {
    return NextResponse.json({ error: "Failed to create session" }, { status: 500 })
  }

  return NextResponse.json({ success: true })
}
