"use client"

import { useRouter } from "next/navigation"
import { useCallback, useEffect, useRef, useState } from "react"
import {
  BookOpen, Calendar, Check, ChevronRight, GraduationCap,
  Loader2, Pencil, Phone, School, Shield, User, X,
} from "lucide-react"
import {
  PhoneAuthProvider,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  updatePhoneNumber,
  type ConfirmationResult,
} from "firebase/auth"
import Link from "next/link"
import { auth } from "@/lib/firebase/client"
import { useEnrollments, type EnrollmentStatus } from "@/app/(public)/_components/enrollments-context"

// ── Types ─────────────────────────────────────────────────────────────────────

type Profile = {
  fullName?: string; nic?: string; dateOfBirth?: string; gender?: string
  phone?: string; school?: string; grade?: string; stream?: string | null; role?: string
}

type EditMode = "personal" | "academic" | "phone" | null

// ── Constants ─────────────────────────────────────────────────────────────────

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

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatDate(iso?: string) {
  if (!iso) return "—"
  try { return new Date(iso).toLocaleDateString("en-LK", { year: "numeric", month: "long", day: "numeric" }) }
  catch { return iso }
}

function formatPhone(e164?: string) {
  if (!e164) return "—"
  return e164.startsWith("+94") ? "0" + e164.slice(3) : e164
}

function isValidNIC(v: string) {
  return /^\d{9}[VXvx]$/.test(v) || /^\d{12}$/.test(v)
}

function firebaseMsg(code: string) {
  switch (code) {
    case "auth/invalid-phone-number": return "Enter a valid phone number."
    case "auth/too-many-requests": return "Too many attempts. Try again later."
    case "auth/invalid-verification-code": return "Incorrect code. Try again."
    case "auth/code-expired": return "Code expired. Request a new one."
    case "auth/requires-recent-login": return "Please sign out and sign in again to change your number."
    default: return "Something went wrong. Please try again."
  }
}

// ── Shared input styles ───────────────────────────────────────────────────────

const inputCls = "w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
const selectCls = `${inputCls} appearance-none`

// ── Main component ────────────────────────────────────────────────────────────

const ENROLLMENT_STATUS_CONFIG: Record<EnrollmentStatus, { label: string; cls: string }> = {
  pending:   { label: "Pending Review", cls: "bg-amber-100 text-amber-700" },
  active:    { label: "Enrolled",       cls: "bg-emerald-100 text-emerald-700" },
  rejected:  { label: "Not Approved",   cls: "bg-red-100 text-red-600" },
  expired:   { label: "Access Expired", cls: "bg-slate-100 text-slate-500" },
  cancelled: { label: "Cancelled",      cls: "bg-slate-100 text-slate-500" },
}

export default function AccountView({ uid, profile }: { uid: string; profile: Record<string, unknown> }) {
  const router = useRouter()
  const p = profile as Profile
  const { enrollments } = useEnrollments()

  const [editMode, setEditMode] = useState<EditMode>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState("")

  // Personal form state
  const [pForm, setPForm] = useState({
    fullName: p.fullName ?? "",
    nic: p.nic ?? "",
    dateOfBirth: p.dateOfBirth ?? "",
    gender: p.gender ?? "",
  })
  const [pErrors, setPErrors] = useState<Partial<typeof pForm>>({})

  // Academic form state
  const [aForm, setAForm] = useState({
    school: p.school ?? "",
    grade: p.grade ?? "",
    stream: p.stream ?? "",
  })
  const [aErrors, setAErrors] = useState<Partial<typeof aForm>>({})
  const needsStream = AL_GRADES.has(aForm.grade)

  function openEdit(mode: EditMode) {
    setSaveError("")
    // Reset forms to current profile values
    setPForm({ fullName: p.fullName ?? "", nic: p.nic ?? "", dateOfBirth: p.dateOfBirth ?? "", gender: p.gender ?? "" })
    setAForm({ school: p.school ?? "", grade: p.grade ?? "", stream: p.stream ?? "" })
    setEditMode(mode)
  }

  function cancelEdit() {
    setEditMode(null)
    setSaveError("")
    setPErrors({})
    setAErrors({})
  }

  // ── Save personal ──────────────────────────────────────────────
  async function savePersonal() {
    const errs: Partial<typeof pForm> = {}
    if (!pForm.fullName.trim() || pForm.fullName.trim().length < 3) errs.fullName = "At least 3 characters."
    if (!isValidNIC(pForm.nic.trim())) errs.nic = "Invalid NIC format."
    if (!pForm.dateOfBirth) errs.dateOfBirth = "Required."
    if (!pForm.gender) errs.gender = "Required."
    setPErrors(errs)
    if (Object.keys(errs).length) return

    setIsSaving(true)
    setSaveError("")
    try {
      const res = await fetch("/api/account/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...pForm, nic: pForm.nic.trim().toUpperCase(), fullName: pForm.fullName.trim() }),
      })
      if (!res.ok) throw new Error()
      router.refresh()
      setEditMode(null)
    } catch {
      setSaveError("Failed to save. Please try again.")
    } finally {
      setIsSaving(false)
    }
  }

  // ── Save academic ──────────────────────────────────────────────
  async function saveAcademic() {
    const errs: Partial<typeof aForm> = {}
    if (!aForm.school.trim() || aForm.school.trim().length < 2) errs.school = "Required."
    if (!aForm.grade) errs.grade = "Required."
    if (needsStream && !aForm.stream) errs.stream = "Required."
    setAErrors(errs)
    if (Object.keys(errs).length) return

    setIsSaving(true)
    setSaveError("")
    try {
      const res = await fetch("/api/account/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          school: aForm.school.trim(),
          grade: aForm.grade,
          stream: needsStream ? aForm.stream : null,
        }),
      })
      if (!res.ok) throw new Error()
      router.refresh()
      setEditMode(null)
    } catch {
      setSaveError("Failed to save. Please try again.")
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 pt-28">
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Welcome */}
        <div className="mb-8 flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-800">
            <User className="h-7 w-7 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{p.fullName ?? "My Account"}</h1>
            <p className="mt-0.5 text-sm text-slate-500">
              {p.role === "student" ? "Student" : p.role ?? "Member"}
            </p>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            {/* ── Personal Info ── */}
            <section className="rounded-2xl border border-slate-200 bg-white">
              <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
                <h2 className="font-semibold text-slate-900">Personal Information</h2>
                {editMode !== "personal" && editMode !== "phone" && (
                  <button
                    onClick={() => openEdit("personal")}
                    className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
                  >
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </button>
                )}
              </div>

              {editMode === "personal" ? (
                <div className="px-6 py-5">
                  <div className="space-y-4">
                    <FormField label="Full Name" error={pErrors.fullName}>
                      <input type="text" className={inputCls} value={pForm.fullName}
                        onChange={(e) => setPForm((f) => ({ ...f, fullName: e.target.value }))} />
                    </FormField>
                    <FormField label="NIC Number" error={pErrors.nic}>
                      <input type="text" className={inputCls} placeholder="951234567V or 199512345678" value={pForm.nic}
                        onChange={(e) => setPForm((f) => ({ ...f, nic: e.target.value }))} />
                    </FormField>
                    <FormField label="Date of Birth" error={pErrors.dateOfBirth}>
                      <input type="date" className={inputCls} value={pForm.dateOfBirth}
                        max={new Date().toISOString().split("T")[0]}
                        onChange={(e) => setPForm((f) => ({ ...f, dateOfBirth: e.target.value }))} />
                    </FormField>
                    <FormField label="Gender" error={pErrors.gender}>
                      <select className={selectCls} value={pForm.gender}
                        onChange={(e) => setPForm((f) => ({ ...f, gender: e.target.value }))}>
                        <option value="">Select gender</option>
                        <option>Male</option>
                        <option>Female</option>
                        <option>Prefer not to say</option>
                      </select>
                    </FormField>
                  </div>
                  {saveError && <p className="mt-3 text-xs text-red-500">{saveError}</p>}
                  <div className="mt-5 flex items-center gap-3">
                    <button onClick={savePersonal} disabled={isSaving}
                      className="flex items-center gap-2 rounded-xl bg-slate-800 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-700 disabled:opacity-60">
                      {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                      {isSaving ? "Saving…" : "Save changes"}
                    </button>
                    <button onClick={cancelEdit} className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50">
                      <X className="h-4 w-4" /> Cancel
                    </button>
                  </div>
                </div>
              ) : editMode === "phone" ? (
                <PhoneChangeFlow
                  uid={uid}
                  onDone={() => { setEditMode(null); router.refresh() }}
                  onCancel={() => setEditMode(null)}
                />
              ) : (
                <ul className="divide-y divide-slate-100">
                  <InfoRow icon={<User className="h-4 w-4" />} label="Full Name" value={p.fullName} />
                  <InfoRow icon={<Shield className="h-4 w-4" />} label="NIC" value={p.nic} />
                  <InfoRow icon={<Calendar className="h-4 w-4" />} label="Date of Birth" value={formatDate(p.dateOfBirth)} />
                  <InfoRow icon={<User className="h-4 w-4" />} label="Gender" value={p.gender} />
                  <li className="flex items-center gap-4 px-6 py-4">
                    <span className="shrink-0 text-slate-400"><Phone className="h-4 w-4" /></span>
                    <span className="w-32 shrink-0 text-xs font-semibold text-slate-500">Phone</span>
                    <span className="flex-1 text-sm text-slate-800">{formatPhone(p.phone)}</span>
                    <button
                      onClick={() => openEdit("phone")}
                      className="flex items-center gap-1 text-xs font-medium text-slate-500 transition-colors hover:text-slate-800"
                    >
                      <Pencil className="h-3 w-3" /> Change
                    </button>
                  </li>
                </ul>
              )}
            </section>

            {/* ── Academic Info ── */}
            <section className="rounded-2xl border border-slate-200 bg-white">
              <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
                <h2 className="font-semibold text-slate-900">Academic Information</h2>
                {editMode !== "academic" && (
                  <button
                    onClick={() => openEdit("academic")}
                    className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
                  >
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </button>
                )}
              </div>

              {editMode === "academic" ? (
                <div className="px-6 py-5">
                  <div className="space-y-4">
                    <FormField label="School / Institution" error={aErrors.school}>
                      <input type="text" className={inputCls} placeholder="Royal College, Colombo" value={aForm.school}
                        onChange={(e) => setAForm((f) => ({ ...f, school: e.target.value }))} />
                    </FormField>
                    <FormField label="Grade / Year" error={aErrors.grade}>
                      <select className={selectCls} value={aForm.grade}
                        onChange={(e) => setAForm((f) => ({ ...f, grade: e.target.value }))}>
                        <option value="">Select grade</option>
                        {GRADES.map((g) => <option key={g}>{g}</option>)}
                      </select>
                    </FormField>
                    {needsStream && (
                      <FormField label="Stream" error={aErrors.stream}>
                        <select className={selectCls} value={aForm.stream}
                          onChange={(e) => setAForm((f) => ({ ...f, stream: e.target.value }))}>
                          <option value="">Select stream</option>
                          {STREAMS.map((s) => <option key={s}>{s}</option>)}
                        </select>
                      </FormField>
                    )}
                  </div>
                  {saveError && <p className="mt-3 text-xs text-red-500">{saveError}</p>}
                  <div className="mt-5 flex items-center gap-3">
                    <button onClick={saveAcademic} disabled={isSaving}
                      className="flex items-center gap-2 rounded-xl bg-slate-800 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-700 disabled:opacity-60">
                      {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                      {isSaving ? "Saving…" : "Save changes"}
                    </button>
                    <button onClick={cancelEdit} className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50">
                      <X className="h-4 w-4" /> Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  <InfoRow icon={<School className="h-4 w-4" />} label="School" value={p.school} />
                  <InfoRow icon={<GraduationCap className="h-4 w-4" />} label="Grade" value={p.grade} />
                  {p.stream && (
                    <InfoRow icon={<GraduationCap className="h-4 w-4" />} label="Stream" value={p.stream} />
                  )}
                </ul>
              )}
            </section>
          </div>

          {/* ── Courses ── */}
          <div>
            <section className="rounded-2xl border border-slate-200 bg-white">
              <div className="border-b border-slate-100 px-6 py-4">
                <h2 className="font-semibold text-slate-900">
                  My Courses
                  {enrollments.length > 0 && (
                    <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">
                      {enrollments.length}
                    </span>
                  )}
                </h2>
              </div>

              {enrollments.length === 0 ? (
                <div className="flex flex-col items-center px-6 py-12 text-center">
                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100">
                    <BookOpen className="h-6 w-6 text-slate-400" />
                  </div>
                  <p className="text-sm font-medium text-slate-500">No enrollments yet</p>
                  <p className="mt-1 text-xs text-slate-400">Your enrolled courses will appear here.</p>
                  <Link href="/courses" className="mt-5 inline-block rounded-xl bg-slate-800 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-slate-700">
                    Browse Courses
                  </Link>
                </div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {enrollments.map((e) => {
                    const cfg = ENROLLMENT_STATUS_CONFIG[e.status]
                    return (
                      <li key={e.id} className="px-6 py-4">
                        <div className="flex items-start justify-between gap-3">
                          <p className="text-sm font-semibold leading-snug text-slate-800">
                            {e.courseTitle || "Course"}
                          </p>
                          <span className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-semibold ${cfg.cls}`}>
                            {cfg.label}
                          </span>
                        </div>
                        {e.status === "active" && e.expiresAt && (
                          <p className="mt-1 flex items-center gap-1 text-xs text-slate-400">
                            <Calendar className="h-3 w-3" />
                            Access until {formatDate(e.expiresAt)}
                          </p>
                        )}
                        {e.status === "pending" && (
                          <p className="mt-1 text-xs text-slate-400">
                            Submitted {e.requestedAt ? formatDate(e.requestedAt) : "—"}
                          </p>
                        )}
                        {e.status === "rejected" && e.rejectionReason && (
                          <p className="mt-1 text-xs text-red-400">{e.rejectionReason}</p>
                        )}
                      </li>
                    )
                  })}
                </ul>
              )}
            </section>
          </div>
        </div>
      </main>
    </div>
  )
}

// ── Phone change flow ─────────────────────────────────────────────────────────

function PhoneChangeFlow({ uid, onDone, onCancel }: {
  uid: string
  onDone: () => void
  onCancel: () => void
}) {
  const [step, setStep] = useState<"input" | "otp">("input")
  const [newPhone, setNewPhone] = useState("")
  const [isSending, setIsSending] = useState(false)
  const [phoneError, setPhoneError] = useState("")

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
      setCountdown((c) => { if (c <= 1) { clearInterval(timerRef.current!); return 0 } return c - 1 })
    }, 1000)
  }, [])

  const digits = newPhone.replace(/\D/g, "")
  const e164 = `+94${digits.slice(1)}`
  const canResend = countdown === 0 && sendCount < MAX_SENDS && !isResending

  async function sendOtp(isResend = false) {
    setPhoneError("")
    setOtpError("")
    if (digits.length !== 10 || !digits.startsWith("0")) {
      setPhoneError("Enter a valid 10-digit mobile number.")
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
      isResend ? setOtpError(firebaseMsg(code)) : setPhoneError(firebaseMsg(code))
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
      // Build credential from verification ID + code without signing in
      const credential = PhoneAuthProvider.credential(confirmResultRef.current.verificationId, code)
      // Update current user's phone in Firebase Auth
      await updatePhoneNumber(auth.currentUser!, credential)
      // Update Firestore via server
      const res = await fetch("/api/account/update-phone", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: e164 }),
      })
      if (!res.ok) throw new Error("server-error")
      onDone()
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code ?? (err as Error)?.message ?? ""
      setOtpError(firebaseMsg(code))
      setOtp(Array(OTP_LENGTH).fill(""))
      setTimeout(() => otpRefs.current[0]?.focus(), 50)
    } finally {
      setIsVerifying(false)
    }
  }

  function handleOtpChange(index: number, value: string) {
    const digit = value.replace(/\D/g, "").slice(-1)
    const next = [...otp]; next[index] = digit; setOtp(next)
    if (digit && index < OTP_LENGTH - 1) otpRefs.current[index + 1]?.focus()
    const full = next.join(""); if (full.length === OTP_LENGTH) void verify(full)
  }

  function handleOtpKeyDown(index: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !otp[index] && index > 0) otpRefs.current[index - 1]?.focus()
    if (e.key === "Enter") { const c = otp.join(""); if (c.length === OTP_LENGTH) void verify(c) }
  }

  function handlePaste(e: React.ClipboardEvent) {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, OTP_LENGTH)
    if (pasted.length === OTP_LENGTH) {
      e.preventDefault(); setOtp(pasted.split(""))
      otpRefs.current[OTP_LENGTH - 1]?.focus(); void verify(pasted)
    }
  }

  return (
    <div className="px-6 py-5">
      {/* Step breadcrumb */}
      <div className="mb-5 flex items-center gap-2 text-xs text-slate-400">
        <span className={step === "input" ? "font-semibold text-slate-700" : ""}>New number</span>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className={step === "otp" ? "font-semibold text-slate-700" : ""}>Verify code</span>
      </div>

      {step === "input" && (
        <>
          <p className="mb-4 text-sm text-slate-500">Enter the new mobile number you want to use.</p>
          <FormField label="New Mobile Number" error={phoneError}>
            <input
              autoFocus
              type="tel"
              className={inputCls}
              placeholder="0712345678"
              maxLength={10}
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value.replace(/[^\d]/g, "").slice(0, 10))}
              onKeyDown={(e) => e.key === "Enter" && sendOtp(false)}
            />
          </FormField>
          <div className="mt-5 flex items-center gap-3">
            <button onClick={() => sendOtp(false)} disabled={isSending}
              className="flex items-center gap-2 rounded-xl bg-slate-800 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-700 disabled:opacity-60">
              {isSending && <Loader2 className="h-4 w-4 animate-spin" />}
              {isSending ? "Sending…" : "Send code"}
            </button>
            <button onClick={onCancel} className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50">
              <X className="h-4 w-4" /> Cancel
            </button>
          </div>
        </>
      )}

      {step === "otp" && (
        <>
          <p className="mb-4 text-sm text-slate-500">
            Enter the 6-digit code sent to{" "}
            <span className="font-semibold text-slate-700">{newPhone}</span>
          </p>
          <div className="mb-4 flex justify-between gap-2" onPaste={handlePaste}>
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
          {otpError && <p className="mb-3 text-xs text-red-500">{otpError}</p>}
          <div className="mb-4 flex items-center gap-3">
            <button onClick={() => verify(otp.join(""))} disabled={otp.join("").length !== OTP_LENGTH || isVerifying}
              className="flex items-center gap-2 rounded-xl bg-slate-800 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-700 disabled:opacity-50">
              {isVerifying && <Loader2 className="h-4 w-4 animate-spin" />}
              {isVerifying ? "Verifying…" : "Verify & Update"}
            </button>
            <button onClick={onCancel} className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50">
              <X className="h-4 w-4" /> Cancel
            </button>
          </div>
          <div>
            {countdown > 0 ? (
              <p className="text-xs text-slate-400">Resend in <span className="tabular-nums font-medium text-slate-600">{countdown}s</span></p>
            ) : sendCount >= MAX_SENDS ? (
              <p className="text-xs text-slate-400">Max attempts reached.</p>
            ) : (
              <div className="flex items-center gap-3">
                <button onClick={() => sendOtp(true)} disabled={!canResend || isResending}
                  className="text-xs font-medium text-slate-600 hover:text-slate-900 disabled:opacity-50">
                  {isResending ? <span className="flex items-center gap-1.5"><Loader2 className="h-3 w-3 animate-spin" />Resending…</span> : "Resend code"}
                </button>
                <span className="text-slate-300">|</span>
                <button onClick={() => { setStep("input"); setOtp(Array(OTP_LENGTH).fill("")); setOtpError("") }}
                  className="text-xs font-medium text-slate-600 hover:text-slate-900">
                  Change number
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}

// ── Shared sub-components ─────────────────────────────────────────────────────

function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value?: string }) {
  return (
    <li className="flex items-center gap-4 px-6 py-4">
      <span className="shrink-0 text-slate-400">{icon}</span>
      <span className="w-32 shrink-0 text-xs font-semibold text-slate-500">{label}</span>
      <span className="text-sm text-slate-800">{value || "—"}</span>
    </li>
  )
}

function FormField({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-semibold text-slate-600">{label}</label>
      {children}
      {error && <p className="mt-1.5 text-xs text-red-500">{error}</p>}
    </div>
  )
}
