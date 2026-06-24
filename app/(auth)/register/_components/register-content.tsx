"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useCallback, useEffect, useRef, useState } from "react"
import { GraduationCap, Loader2 } from "lucide-react"
import { RecaptchaVerifier, signInWithPhoneNumber, type ConfirmationResult } from "firebase/auth"

import { auth } from "@/lib/firebase/client"
import { confirmOtp } from "@/lib/firebase/auth"

const OTP_LENGTH = 6
const RESEND_COOLDOWN = 60
const MAX_SENDS = 3

const GRADES = [
  "Grade 6", "Grade 7", "Grade 8", "Grade 9", "Grade 10",
  "Grade 11 (O/L)", "Grade 12 (A/L — 1st Year)", "Grade 13 (A/L — 2nd Year)",
  "O/L Repeat", "A/L Repeat", "Other",
]
const AL_GRADES = new Set(["Grade 12 (A/L — 1st Year)", "Grade 13 (A/L — 2nd Year)", "A/L Repeat"])
const STREAMS = ["Science", "Commerce", "Arts", "Technology"]

type Step = "personal" | "academic" | "phone" | "otp"
type PersonalInfo = { fullName: string; nic: string; dateOfBirth: string; gender: string }
type AcademicInfo = { school: string; grade: string; stream: string }

function isValidNIC(v: string) {
  return /^\d{9}[VXvx]$/.test(v) || /^\d{12}$/.test(v)
}

function firebaseErrorMessage(code: string) {
  switch (code) {
    case "auth/invalid-phone-number": return "Please enter a valid phone number."
    case "auth/too-many-requests": return "Too many attempts. Please try again later."
    case "auth/invalid-verification-code": return "Incorrect code. Please try again."
    case "auth/code-expired": return "Code has expired. Please request a new one."
    case "registration-failed": return "Failed to save your profile. Please try again."
    default: return "Something went wrong. Please try again."
  }
}

const STEP_LABELS: Record<Step, string> = {
  personal: "Personal Details",
  academic: "Academic Details",
  phone: "Phone Verification",
  otp: "Phone Verification",
}

export default function RegisterContent({ redirectTo }: { redirectTo: string }) {
  const router = useRouter()
  const [step, setStep] = useState<Step>("personal")

  const [personal, setPersonal] = useState<PersonalInfo>({ fullName: "", nic: "", dateOfBirth: "", gender: "" })
  const [academic, setAcademic] = useState<AcademicInfo>({ school: "", grade: "", stream: "" })
  const [phone, setPhone] = useState("")
  const [personalErrors, setPersonalErrors] = useState<Partial<PersonalInfo>>({})
  const [academicErrors, setAcademicErrors] = useState<Partial<AcademicInfo>>({})

  const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(""))
  const [phoneError, setPhoneError] = useState("")
  const [otpError, setOtpError] = useState("")
  const [isSending, setIsSending] = useState(false)
  const [isVerifying, setIsVerifying] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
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
      setCountdown((c) => { if (c <= 1) { clearInterval(timerRef.current!); return 0 } return c - 1 })
    }, 1000)
  }, [])

  const digits = phone.replace(/\D/g, "")
  const e164 = `+94${digits.slice(1)}`
  const needsStream = AL_GRADES.has(academic.grade)
  const canResend = countdown === 0 && sendCount < MAX_SENDS && !isResending

  const progressStep = step === "otp" ? 3 : (["personal", "academic", "phone"] as Step[]).indexOf(step) + 1

  function validatePersonal(): boolean {
    const errs: Partial<PersonalInfo> = {}
    if (!personal.fullName.trim() || personal.fullName.trim().length < 3)
      errs.fullName = "Full name must be at least 3 characters."
    if (!isValidNIC(personal.nic.trim()))
      errs.nic = "Enter a valid NIC (e.g. 951234567V or 199512345678)."
    if (!personal.dateOfBirth) errs.dateOfBirth = "Date of birth is required."
    if (!personal.gender) errs.gender = "Please select a gender."
    setPersonalErrors(errs)
    return Object.keys(errs).length === 0
  }

  function validateAcademic(): boolean {
    const errs: Partial<AcademicInfo> = {}
    if (!academic.school.trim() || academic.school.trim().length < 2) errs.school = "School name is required."
    if (!academic.grade) errs.grade = "Please select a grade."
    if (needsStream && !academic.stream) errs.stream = "Please select a stream."
    setAcademicErrors(errs)
    return Object.keys(errs).length === 0
  }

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
      console.error("[register] send-otp error:", code, err)
      isResend ? setOtpError(firebaseErrorMessage(code)) : setPhoneError(firebaseErrorMessage(code))
    } finally {
      verifier.clear()
      container.remove()
      isResend ? setIsResending(false) : setIsSending(false)
    }
  }

  async function verify(code: string) {
    if (!confirmResultRef.current || isVerifying) return
    setIsVerifying(true)
    setOtpError("")
    try {
      const user = await confirmOtp(confirmResultRef.current, code)
      setIsSaving(true)
      const idToken = await user.getIdToken()
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idToken,
          profile: {
            fullName: personal.fullName.trim(),
            nic: personal.nic.trim().toUpperCase(),
            dateOfBirth: personal.dateOfBirth,
            gender: personal.gender,
            phone: e164,
            school: academic.school.trim(),
            grade: academic.grade,
            stream: needsStream ? academic.stream : null,
          },
        }),
      })
      if (!res.ok) throw new Error("registration-failed")
      router.push(redirectTo)
    } catch (err: unknown) {
      const errCode = (err as { code?: string })?.code ?? (err as Error)?.message ?? ""
      console.error("[register] verify error:", errCode, err)
      setOtpError(firebaseErrorMessage(errCode))
      setOtp(Array(OTP_LENGTH).fill(""))
      setTimeout(() => otpRefs.current[0]?.focus(), 50)
    } finally {
      setIsVerifying(false)
      setIsSaving(false)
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
    if (e.key === "Enter") { const c = otp.join(""); if (c.length === OTP_LENGTH) void verify(c) }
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

  const inputCls = "w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
  const selectCls = `${inputCls} appearance-none`

  function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
    return (
      <div>
        <label className="mb-1.5 block text-xs font-semibold text-slate-600">{label}</label>
        {children}
        {error && <p className="mt-1.5 text-xs text-red-500">{error}</p>}
      </div>
    )
  }

  const loginHref = redirectTo !== "/account"
    ? `/login?from=${encodeURIComponent(redirectTo)}`
    : "/login"

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-16">
      <Link href="/" className="mb-10 flex items-center gap-2.5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-800">
          <GraduationCap className="h-6 w-6 text-white" />
        </div>
        <span className="text-xl font-bold tracking-tight text-slate-900">John Doe</span>
      </Link>

      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8">
        {/* Progress */}
        <div className="mb-8">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Step {progressStep} of 3</span>
            <span className="text-xs text-slate-400">{STEP_LABELS[step]}</span>
          </div>
          <div className="h-1 w-full overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-slate-800 transition-all duration-300" style={{ width: `${(progressStep / 3) * 100}%` }} />
          </div>
        </div>

        {/* Personal */}
        {step === "personal" && (
          <>
            <div className="mb-6">
              <h1 className="text-xl font-bold text-slate-900">Personal Details</h1>
              <p className="mt-1 text-sm text-slate-500">Tell us a bit about yourself.</p>
            </div>
            <div className="space-y-4">
              <Field label="Full Name" error={personalErrors.fullName}>
                <input autoFocus type="text" className={inputCls} placeholder="Kamal Perera" value={personal.fullName} onChange={(e) => setPersonal((p) => ({ ...p, fullName: e.target.value }))} />
              </Field>
              <Field label="NIC Number" error={personalErrors.nic}>
                <input type="text" className={inputCls} placeholder="951234567V or 199512345678" value={personal.nic} onChange={(e) => setPersonal((p) => ({ ...p, nic: e.target.value }))} />
              </Field>
              <Field label="Date of Birth" error={personalErrors.dateOfBirth}>
                <input type="date" className={inputCls} value={personal.dateOfBirth} max={new Date().toISOString().split("T")[0]} onChange={(e) => setPersonal((p) => ({ ...p, dateOfBirth: e.target.value }))} />
              </Field>
              <Field label="Gender" error={personalErrors.gender}>
                <select className={selectCls} value={personal.gender} onChange={(e) => setPersonal((p) => ({ ...p, gender: e.target.value }))}>
                  <option value="">Select gender</option>
                  <option>Male</option>
                  <option>Female</option>
                  <option>Prefer not to say</option>
                </select>
              </Field>
            </div>
            <button onClick={() => { if (validatePersonal()) setStep("academic") }} className="mt-7 w-full rounded-xl bg-slate-800 py-3 text-sm font-semibold text-white transition-colors hover:bg-slate-700">
              Continue
            </button>
          </>
        )}

        {/* Academic */}
        {step === "academic" && (
          <>
            <div className="mb-6">
              <button onClick={() => setStep("personal")} className="mb-4 text-xs font-medium text-slate-500 transition-colors hover:text-slate-800">← Back</button>
              <h1 className="text-xl font-bold text-slate-900">Academic Details</h1>
              <p className="mt-1 text-sm text-slate-500">Help us place you in the right class.</p>
            </div>
            <div className="space-y-4">
              <Field label="School / Institution" error={academicErrors.school}>
                <input autoFocus type="text" className={inputCls} placeholder="Royal College, Colombo" value={academic.school} onChange={(e) => setAcademic((p) => ({ ...p, school: e.target.value }))} />
              </Field>
              <Field label="Grade / Year" error={academicErrors.grade}>
                <select className={selectCls} value={academic.grade} onChange={(e) => setAcademic((p) => ({ ...p, grade: e.target.value }))}>
                  <option value="">Select grade</option>
                  {GRADES.map((g) => <option key={g}>{g}</option>)}
                </select>
              </Field>
              {needsStream && (
                <Field label="Stream" error={academicErrors.stream}>
                  <select className={selectCls} value={academic.stream} onChange={(e) => setAcademic((p) => ({ ...p, stream: e.target.value }))}>
                    <option value="">Select stream</option>
                    {STREAMS.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </Field>
              )}
            </div>
            <button onClick={() => { if (validateAcademic()) setStep("phone") }} className="mt-7 w-full rounded-xl bg-slate-800 py-3 text-sm font-semibold text-white transition-colors hover:bg-slate-700">
              Continue
            </button>
          </>
        )}

        {/* Phone */}
        {step === "phone" && (
          <>
            <div className="mb-6">
              <button onClick={() => setStep("academic")} className="mb-4 text-xs font-medium text-slate-500 transition-colors hover:text-slate-800">← Back</button>
              <h1 className="text-xl font-bold text-slate-900">Verify Your Number</h1>
              <p className="mt-1 text-sm text-slate-500">We'll send a one-time code to confirm your identity.</p>
            </div>
            <Field label="Mobile Number" error={phoneError}>
              <input autoFocus type="tel" className={inputCls} placeholder="0712345678" maxLength={10} value={phone} onChange={(e) => setPhone(e.target.value.replace(/[^\d]/g, "").slice(0, 10))} onKeyDown={(e) => e.key === "Enter" && sendOtp(false)} />
            </Field>
            <button onClick={() => sendOtp(false)} disabled={isSending} className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-800 py-3 text-sm font-semibold text-white transition-colors hover:bg-slate-700 disabled:opacity-60">
              {isSending && <Loader2 className="h-4 w-4 animate-spin" />}
              {isSending ? "Sending…" : "Send code"}
            </button>
          </>
        )}

        {/* OTP */}
        {step === "otp" && (
          <>
            <button onClick={() => setStep("phone")} className="mb-5 text-xs font-medium text-slate-500 transition-colors hover:text-slate-800">← Change number</button>
            <div className="mb-6">
              <h1 className="text-xl font-bold text-slate-900">Enter the code</h1>
              <p className="mt-1 text-sm text-slate-500">Sent to <span className="font-semibold text-slate-700">{phone}</span></p>
            </div>
            <div className="mb-5 flex justify-between gap-2" onPaste={handleOtpPaste}>
              {otp.map((digit, i) => (
                <input key={i} ref={(el) => { otpRefs.current[i] = el }} type="text" inputMode="numeric" maxLength={2} value={digit} onChange={(e) => handleOtpChange(i, e.target.value)} onKeyDown={(e) => handleOtpKeyDown(i, e)} className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 text-center text-lg font-bold text-slate-900 outline-none transition-colors focus:border-slate-500 focus:ring-2 focus:ring-slate-100" />
              ))}
            </div>
            {otpError && <p className="mb-4 text-xs text-red-500">{otpError}</p>}
            <button onClick={() => verify(otp.join(""))} disabled={otp.join("").length !== OTP_LENGTH || isVerifying} className="mb-5 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-800 py-3 text-sm font-semibold text-white transition-colors hover:bg-slate-700 disabled:opacity-50">
              {isVerifying && <Loader2 className="h-4 w-4 animate-spin" />}
              {isSaving ? "Creating account…" : isVerifying ? "Verifying…" : "Verify & Create Account"}
            </button>
            <div className="text-center">
              {countdown > 0 ? (
                <p className="text-xs text-slate-400">Resend in <span className="tabular-nums font-medium text-slate-600">{countdown}s</span></p>
              ) : sendCount >= MAX_SENDS ? (
                <p className="text-xs text-slate-400">Maximum attempts reached.</p>
              ) : (
                <button onClick={() => sendOtp(true)} disabled={!canResend || isResending} className="text-xs font-medium text-slate-600 hover:text-slate-900 disabled:opacity-50">
                  {isResending ? <span className="flex items-center gap-1.5"><Loader2 className="h-3 w-3 animate-spin" />Resending…</span> : "Resend code"}
                </button>
              )}
            </div>
          </>
        )}
      </div>

      <p className="mt-6 text-xs text-slate-400">
        Already have an account?{" "}
        <Link href={loginHref} className="font-medium text-slate-700 hover:text-slate-900">Sign in</Link>
      </p>
    </div>
  )
}
