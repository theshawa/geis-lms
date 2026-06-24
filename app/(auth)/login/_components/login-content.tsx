"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useCallback, useEffect, useRef, useState } from "react"
import { GraduationCap, Loader2, Phone } from "lucide-react"
import { RecaptchaVerifier, signInWithPhoneNumber, type ConfirmationResult } from "firebase/auth"

import { auth } from "@/lib/firebase/client"
import { confirmOtp, createSession } from "@/lib/firebase/auth"

const OTP_LENGTH = 6
const RESEND_COOLDOWN = 60
const MAX_SENDS = 3

type Step = "phone" | "otp"

function firebaseErrorMessage(code: string): string {
  switch (code) {
    case "auth/invalid-phone-number":
      return "Please enter a valid phone number."
    case "auth/too-many-requests":
      return "Too many attempts. Please try again later."
    case "auth/invalid-verification-code":
      return "Incorrect code. Please try again."
    case "auth/code-expired":
      return "Code has expired. Please request a new one."
    case "auth/captcha-check-failed":
      return "Verification check failed. Please try again."
    default:
      return "Something went wrong. Please try again."
  }
}

export default function LoginContent({ redirectTo }: { redirectTo: string }) {
  const router = useRouter()

  const [step, setStep] = useState<Step>("phone")
  const [phone, setPhone] = useState("")
  const [phoneError, setPhoneError] = useState("")
  const [isSending, setIsSending] = useState(false)
  const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(""))
  const [otpError, setOtpError] = useState("")
  const [isVerifying, setIsVerifying] = useState(false)
  const confirmResultRef = useRef<ConfirmationResult | null>(null)
  const otpRefs = useRef<(HTMLInputElement | null)[]>([])
  const [countdown, setCountdown] = useState(0)
  const [sendCount, setSendCount] = useState(0)
  const [isResending, setIsResending] = useState(false)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => () => { if (timerRef.current) clearInterval(timerRef.current) }, [])

  const startCountdown = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current)
    setCountdown(RESEND_COOLDOWN)
    timerRef.current = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) { clearInterval(timerRef.current!); return 0 }
        return c - 1
      })
    }, 1000)
  }, [])

  const digits = phone.replace(/\D/g, "")
  const e164 = `+94${digits.slice(1)}`
  const canResend = countdown === 0 && sendCount < MAX_SENDS && !isResending

  async function sendOtp(isResend = false) {
    setPhoneError("")
    setOtpError("")
    if (digits.length !== 10 || !digits.startsWith("0")) {
      setPhoneError("Enter a valid 10-digit mobile number (e.g. 0712345678).")
      return
    }
    isResend ? setIsResending(true) : setIsSending(true)
    document.querySelectorAll(".jd-recaptcha").forEach((el) => el.remove())
    const container = document.createElement("div")
    container.className = "jd-recaptcha"
    document.body.appendChild(container)
    const verifier = new RecaptchaVerifier(auth, container, { size: "invisible" })
    try {
      const result = await signInWithPhoneNumber(auth, e164, verifier)
      confirmResultRef.current = result
      setSendCount((n) => n + 1)
      startCountdown()
      setOtp(Array(OTP_LENGTH).fill(""))
      if (!isResend) setStep("otp")
      setTimeout(() => otpRefs.current[0]?.focus(), 50)
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code ?? ""
      console.error("[phone-auth] error:", code, err)
      const msg = firebaseErrorMessage(code)
      isResend ? setOtpError(msg) : setPhoneError(msg)
    } finally {
      verifier.clear()
      container.remove()
      isResend ? setIsResending(false) : setIsSending(false)
    }
  }

  function handleBack() {
    setStep("phone")
    setOtp(Array(OTP_LENGTH).fill(""))
    setOtpError("")
    if (timerRef.current) clearInterval(timerRef.current)
    setCountdown(0)
    setSendCount(0)
    confirmResultRef.current = null
  }

  async function verify(code: string) {
    if (!confirmResultRef.current || isVerifying) return
    setIsVerifying(true)
    setOtpError("")
    try {
      const user = await confirmOtp(confirmResultRef.current, code)
      await createSession(user)
      router.push(redirectTo)
    } catch (err: unknown) {
      const errCode = (err as { code?: string })?.code ?? ""
      setOtpError(firebaseErrorMessage(errCode))
      setOtp(Array(OTP_LENGTH).fill(""))
      setTimeout(() => otpRefs.current[0]?.focus(), 50)
    } finally {
      setIsVerifying(false)
    }
  }

  function handleOtpChange(index: number, value: string) {
    const digit = value.replace(/\D/g, "").slice(-1)
    const next = [...otp]
    next[index] = digit
    setOtp(next)
    if (digit && index < OTP_LENGTH - 1) otpRefs.current[index + 1]?.focus()
    const code = next.join("")
    if (code.length === OTP_LENGTH) void verify(code)
  }

  function handleOtpKeyDown(index: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !otp[index] && index > 0) otpRefs.current[index - 1]?.focus()
    if (e.key === "Enter") { const code = otp.join(""); if (code.length === OTP_LENGTH) void verify(code) }
  }

  function handleOtpPaste(e: React.ClipboardEvent) {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, OTP_LENGTH)
    if (pasted.length === OTP_LENGTH) {
      e.preventDefault()
      setOtp(pasted.split(""))
      otpRefs.current[OTP_LENGTH - 1]?.focus()
      void verify(pasted)
    }
  }

  const registerHref = redirectTo !== "/account"
    ? `/register?from=${encodeURIComponent(redirectTo)}`
    : "/register"

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-16">
      <Link href="/" className="mb-10 flex items-center gap-2.5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-800">
          <GraduationCap className="h-6 w-6 text-white" />
        </div>
        <span className="text-xl font-bold tracking-tight text-slate-900">John Doe</span>
      </Link>

      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-8">
        {step === "phone" ? (
          <>
            <div className="mb-7">
              <h1 className="text-xl font-bold text-slate-900">Sign in</h1>
              <p className="mt-1.5 text-sm text-slate-500">
                Enter your mobile number to receive a one-time code.
              </p>
            </div>
            <div className="mb-5">
              <label className="mb-1.5 block text-xs font-semibold text-slate-600">Mobile number</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/[^\d]/g, "").slice(0, 10))}
                onKeyDown={(e) => e.key === "Enter" && sendOtp(false)}
                autoFocus
                maxLength={10}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
                placeholder="0712345678"
              />
              {phoneError && <p className="mt-2 text-xs text-red-500">{phoneError}</p>}
            </div>
            <button
              onClick={() => sendOtp(false)}
              disabled={isSending}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-800 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-slate-700 disabled:opacity-60"
            >
              {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Phone className="h-4 w-4" />}
              {isSending ? "Sending…" : "Send code"}
            </button>
            <p className="mt-6 text-center text-xs text-slate-400">
              New here?{" "}
              <Link href={registerHref} className="font-medium text-slate-700 hover:text-slate-900">
                Create an account
              </Link>
            </p>
          </>
        ) : (
          <>
            <button
              onClick={handleBack}
              className="mb-5 text-xs font-medium text-slate-500 transition-colors hover:text-slate-800"
            >
              ← Change number
            </button>
            <div className="mb-7">
              <h1 className="text-xl font-bold text-slate-900">Enter the code</h1>
              <p className="mt-1.5 text-sm text-slate-500">
                We sent a 6-digit code to{" "}
                <span className="font-semibold text-slate-700">{phone}</span>
              </p>
            </div>
            <div className="mb-5 flex justify-between gap-2" onPaste={handleOtpPaste}>
              {otp.map((digit, i) => (
                <input
                  key={i}
                  ref={(el) => { otpRefs.current[i] = el }}
                  type="text"
                  inputMode="numeric"
                  maxLength={2}
                  value={digit}
                  onChange={(e) => handleOtpChange(i, e.target.value)}
                  onKeyDown={(e) => handleOtpKeyDown(i, e)}
                  className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 text-center text-lg font-bold text-slate-900 outline-none transition-colors focus:border-slate-500 focus:ring-2 focus:ring-slate-100"
                />
              ))}
            </div>
            {otpError && <p className="mb-4 text-xs text-red-500">{otpError}</p>}
            <button
              onClick={() => verify(otp.join(""))}
              disabled={otp.join("").length !== OTP_LENGTH || isVerifying}
              className="mb-5 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-800 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-slate-700 disabled:opacity-50"
            >
              {isVerifying && <Loader2 className="h-4 w-4 animate-spin" />}
              {isVerifying ? "Verifying…" : "Verify"}
            </button>
            <div className="text-center">
              {countdown > 0 ? (
                <p className="text-xs text-slate-400">
                  Resend code in <span className="tabular-nums font-medium text-slate-600">{countdown}s</span>
                </p>
              ) : sendCount >= MAX_SENDS ? (
                <p className="text-xs text-slate-400">Maximum attempts reached.</p>
              ) : (
                <button
                  onClick={() => sendOtp(true)}
                  disabled={!canResend || isResending}
                  className="text-xs font-medium text-slate-600 transition-colors hover:text-slate-900 disabled:opacity-50"
                >
                  {isResending
                    ? <span className="flex items-center gap-1.5"><Loader2 className="h-3 w-3 animate-spin" />Resending…</span>
                    : "Resend code"}
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
