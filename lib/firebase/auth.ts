"use client"

import {
  type ConfirmationResult,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  signOut,
  type User,
} from "firebase/auth"

import { auth } from "./client"

let recaptchaVerifier: RecaptchaVerifier | null = null

export function getRecaptchaVerifier(containerId: string): RecaptchaVerifier {
  if (!recaptchaVerifier) {
    recaptchaVerifier = new RecaptchaVerifier(auth, containerId, {
      size: "invisible",
    })
  }
  return recaptchaVerifier
}

export function resetRecaptchaVerifier() {
  recaptchaVerifier?.clear()
  recaptchaVerifier = null
}

export async function startPhoneSignIn(
  phoneE164: string,
  verifier: RecaptchaVerifier
): Promise<ConfirmationResult> {
  return signInWithPhoneNumber(auth, phoneE164, verifier)
}

export async function confirmOtp(
  confirmationResult: ConfirmationResult,
  code: string
): Promise<User> {
  const result = await confirmationResult.confirm(code)
  return result.user
}

export async function createSession(user: User): Promise<void> {
  const idToken = await user.getIdToken()
  await fetch("/api/auth/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken }),
  })
}

export async function signOutUser(): Promise<void> {
  await signOut(auth)
  await fetch("/api/auth/session", { method: "DELETE" })
}
