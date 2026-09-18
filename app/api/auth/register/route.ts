import { FieldValue } from "firebase-admin/firestore"
import { type NextRequest, NextResponse } from "next/server"

import { adminDb } from "@/lib/firebase/admin"
import { getCurrentUser } from "@/lib/firebase/session"

const PHONE_RE = /^\+94\d{9}$/
const NIC_RE = /^(\d{9}[VX]|\d{12})$/

// Firestore ALREADY_EXISTS gRPC status
const ALREADY_EXISTS = 6

export async function POST(req: NextRequest) {
  // The user already signed in with Google — the session cookie identifies them.
  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { profile } = await req.json()
  if (
    !profile ||
    typeof profile.fullName !== "string" || profile.fullName.trim().length < 3 ||
    typeof profile.nic !== "string" || !NIC_RE.test(profile.nic) ||
    !profile.dateOfBirth || !profile.gender ||
    typeof profile.phone !== "string" || !PHONE_RE.test(profile.phone) ||
    !profile.school || !profile.grade
  ) {
    return NextResponse.json({ error: "Invalid profile" }, { status: 400 })
  }

  try {
    // create() rejects if the doc exists, so a repeat submit can't overwrite a profile
    await adminDb.collection("users").doc(user.uid).create({
      fullName: profile.fullName.trim(),
      nic: profile.nic,
      dateOfBirth: profile.dateOfBirth,
      gender: profile.gender,
      phone: profile.phone,
      school: profile.school,
      grade: profile.grade,
      stream: profile.stream ?? null,
      email: user.email ?? null,
      photoURL: user.picture ?? null,
      role: "student",
      createdAt: FieldValue.serverTimestamp(),
    })
  } catch (err) {
    if ((err as { code?: number })?.code === ALREADY_EXISTS) {
      return NextResponse.json({ error: "Profile already exists" }, { status: 409 })
    }
    return NextResponse.json({ error: "Failed to save profile" }, { status: 500 })
  }

  return NextResponse.json({ success: true })
}
