"use client"

import { GoogleAuthProvider, signInWithPopup, signOut, type User } from "firebase/auth"

import { auth } from "./client"

export async function signInWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider()
  // Always show the account chooser so shared devices don't silently reuse an account
  provider.setCustomParameters({ prompt: "select_account" })
  const result = await signInWithPopup(auth, provider)
  return result.user
}

// Exchanges the Firebase ID token for an httpOnly session cookie.
// Resolves with whether the user has completed their student profile.
export async function createSession(user: User): Promise<{ hasProfile: boolean }> {
  const idToken = await user.getIdToken()
  const res = await fetch("/api/auth/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken }),
  })
  if (!res.ok) throw new Error("session-failed")
  const data = (await res.json()) as { hasProfile: boolean }
  return { hasProfile: data.hasProfile }
}

export async function signOutUser(): Promise<void> {
  await signOut(auth)
  await fetch("/api/auth/session", { method: "DELETE" })
}
