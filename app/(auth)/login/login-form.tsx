"use client"

import { useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { type ConfirmationResult } from "firebase/auth"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group"
import {
  confirmOtp,
  createSession,
  getRecaptchaVerifier,
  resetRecaptchaVerifier,
  startPhoneSignIn,
} from "@/lib/firebase/auth"

type Step = "phone" | "otp"

const AUTH_ERRORS: Record<string, string> = {
  "auth/invalid-verification-code": "Incorrect code. Please check and try again.",
  "auth/code-expired": "This code has expired. Please request a new one.",
  "auth/session-expired": "Your session has expired. Please request a new code.",
  "auth/missing-verification-code": "Please enter the verification code.",
  "auth/invalid-phone-number": "That doesn't look like a valid phone number.",
  "auth/too-many-requests": "Too many attempts. Please wait a moment and try again.",
  "auth/quota-exceeded": "SMS limit reached. Please try again later.",
  "auth/captcha-check-failed": "Security check failed. Please refresh and try again.",
  "auth/network-request-failed": "No internet connection. Please check your network.",
  "auth/user-disabled": "This account has been disabled. Please contact support.",
  "auth/operation-not-allowed": "Phone sign-in is not available right now.",
  "auth/configuration-not-found": "Phone sign-in is not available right now.",
}

function friendlyError(err: unknown): string {
  const code = (err as { code?: string })?.code
  return (code && AUTH_ERRORS[code]) ?? "Something went wrong. Please try again."
}

export function LoginForm() {
  const router = useRouter()

  const [step, setStep] = useState<Step>("phone")
  const [digits, setDigits] = useState("")
  const [otp, setOtp] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  const confirmationRef = useRef<ConfirmationResult | null>(null)

  // No useEffect redirect here — the server wrapper handles already-logged-in users,
  // and handleConfirmOtp redirects after the session cookie is set.
  // A useEffect based on onAuthStateChanged would fire before createSession completes,
  // causing a redirect loop between / (no cookie yet) and /login.

  const e164 = `+94${digits}`

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    setBusy(true)
    try {
      const verifier = getRecaptchaVerifier("recaptcha-container")
      confirmationRef.current = await startPhoneSignIn(e164, verifier)
      setStep("otp")
    } catch (err) {
      setError(friendlyError(err))
      resetRecaptchaVerifier()
    } finally {
      setBusy(false)
    }
  }

  async function handleConfirmOtp(e: React.FormEvent) {
    e.preventDefault()
    if (!confirmationRef.current) return
    setError("")
    setBusy(true)
    try {
      const user = await confirmOtp(confirmationRef.current, otp)
      await createSession(user) // cookie is set before we navigate
      router.replace("/")
    } catch (err) {
      setError(friendlyError(err))
      setBusy(false)
    }
  }

  function handleBack() {
    setStep("phone")
    setOtp("")
    setError("")
    resetRecaptchaVerifier()
  }

  function handleDigitsChange(e: React.ChangeEvent<HTMLInputElement>) {
    const val = e.target.value.replace(/\D/g, "")
    if (val.length <= 9) setDigits(val)
  }

  return (
    <div className="flex min-h-svh items-center justify-center p-6">
      <div className="w-full max-w-sm space-y-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
          <p className="text-sm text-muted-foreground">
            {step === "phone"
              ? "Enter your phone number to receive a one-time code."
              : `We sent a code to +94${digits}. Enter it below.`}
          </p>
        </div>

        {step === "phone" ? (
          <form onSubmit={handleSendOtp} className="space-y-4">
            <InputGroup>
              <InputGroupAddon>
                <InputGroupText>+94</InputGroupText>
              </InputGroupAddon>
              <InputGroupInput
                type="tel"
                inputMode="numeric"
                placeholder="766743755"
                value={digits}
                onChange={handleDigitsChange}
                maxLength={9}
                required
                autoFocus
              />
            </InputGroup>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button
              type="submit"
              className="w-full"
              disabled={busy || digits.length !== 9}
            >
              {busy ? "Sending…" : "Send code"}
            </Button>
          </form>
        ) : (
          <form onSubmit={handleConfirmOtp} className="space-y-4">
            <Input
              type="text"
              inputMode="numeric"
              placeholder="123456"
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              required
              autoFocus
            />
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? "Verifying…" : "Verify code"}
            </Button>
            <button
              type="button"
              onClick={handleBack}
              className="w-full text-sm text-muted-foreground hover:text-foreground"
            >
              Use a different number
            </button>
          </form>
        )}

        <div id="recaptcha-container" />
      </div>
    </div>
  )
}
