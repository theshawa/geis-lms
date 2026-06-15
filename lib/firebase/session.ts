import "server-only"

import { cookies } from "next/headers"
import { redirect } from "next/navigation"

import { adminAuth } from "./admin"

const SESSION_COOKIE = "__session"

export async function getCurrentUser() {
  const cookieStore = await cookies()
  const sessionCookie = cookieStore.get(SESSION_COOKIE)?.value

  if (!sessionCookie) return null

  try {
    return await adminAuth.verifySessionCookie(sessionCookie, true)
  } catch {
    return null
  }
}

export async function requireUser(redirectTo = "/") {
  const user = await getCurrentUser()
  if (!user) redirect(redirectTo)
  return user
}
