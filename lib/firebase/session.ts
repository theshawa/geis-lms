import "server-only"

import { createHash } from "crypto"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { cache } from "react"

import { adminAuth, adminDb } from "./admin"

export const SESSION_COOKIE = "__session"

// Only one session per user is valid: the one whose hash is stored here.
// A newer login overwrites it, which signs out every older device.
export const activeSessionRef = (uid: string) =>
  adminDb.collection("activeSessions").doc(uid)

export function hashSession(sessionCookie: string) {
  return createHash("sha256").update(sessionCookie).digest("hex")
}

// cache() dedupes the Firestore read when one request checks the session more than once
export const getCurrentUser = cache(async () => {
  const cookieStore = await cookies()
  const sessionCookie = cookieStore.get(SESSION_COOKIE)?.value

  if (!sessionCookie) return null

  try {
    const decoded = await adminAuth.verifySessionCookie(sessionCookie, true)
    const active = await activeSessionRef(decoded.uid).get()
    if (active.get("sessionHash") !== hashSession(sessionCookie)) return null
    return decoded
  } catch {
    return null
  }
})

// For API routes: the signed-in user if they hold the `teacher` custom claim
// (granted with `npm run set-teacher`), otherwise null.
export async function getTeacher() {
  const user = await getCurrentUser()
  return user?.teacher === true ? user : null
}

export async function requireUser(redirectTo = "/") {
  const user = await getCurrentUser()
  if (!user) redirect(redirectTo)
  return user
}
