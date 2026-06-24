import { cookies } from "next/headers"
import { type NextRequest, NextResponse } from "next/server"

import { adminAuth } from "@/lib/firebase/admin"

const SESSION_COOKIE = "__session"
const TWO_WEEKS_MS = 60 * 60 * 24 * 14 * 1000

export async function POST(req: NextRequest) {
  const { idToken } = await req.json()
  if (!idToken) {
    return NextResponse.json({ error: "Missing idToken" }, { status: 400 })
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
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
}

export async function DELETE() {
  const cookieStore = await cookies()
  cookieStore.delete(SESSION_COOKIE)
  return NextResponse.json({ success: true })
}
