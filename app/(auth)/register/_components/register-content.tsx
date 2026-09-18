"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { GraduationCap, Loader2 } from "lucide-react"

import { signOutUser } from "@/lib/firebase/auth"

const GRADES = [
  "Grade 6", "Grade 7", "Grade 8", "Grade 9", "Grade 10",
  "Grade 11 (O/L)", "Grade 12 (A/L — 1st Year)", "Grade 13 (A/L — 2nd Year)",
  "O/L Repeat", "A/L Repeat", "Other",
]
const AL_GRADES = new Set(["Grade 12 (A/L — 1st Year)", "Grade 13 (A/L — 2nd Year)", "A/L Repeat"])
const STREAMS = ["Science", "Commerce", "Arts", "Technology"]

type Step = "personal" | "academic"
type PersonalInfo = { fullName: string; nic: string; dateOfBirth: string; gender: string; phone: string }
type AcademicInfo = { school: string; grade: string; stream: string }

const STEP_LABELS: Record<Step, string> = {
  personal: "Personal Details",
  academic: "Academic Details",
}

function isValidNIC(v: string) {
  return /^\d{9}[VXvx]$/.test(v) || /^\d{12}$/.test(v)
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

export default function RegisterContent({
  redirectTo,
  email,
  defaultName,
}: {
  redirectTo: string
  email: string
  defaultName: string
}) {
  const router = useRouter()
  const [step, setStep] = useState<Step>("personal")

  const [personal, setPersonal] = useState<PersonalInfo>({ fullName: defaultName, nic: "", dateOfBirth: "", gender: "", phone: "" })
  const [academic, setAcademic] = useState<AcademicInfo>({ school: "", grade: "", stream: "" })
  const [personalErrors, setPersonalErrors] = useState<Partial<PersonalInfo>>({})
  const [academicErrors, setAcademicErrors] = useState<Partial<AcademicInfo>>({})

  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState("")

  const phoneDigits = personal.phone.replace(/\D/g, "")
  const needsStream = AL_GRADES.has(academic.grade)
  const progressStep = step === "personal" ? 1 : 2

  function validatePersonal(): boolean {
    const errs: Partial<PersonalInfo> = {}
    if (!personal.fullName.trim() || personal.fullName.trim().length < 3)
      errs.fullName = "Full name must be at least 3 characters."
    if (!isValidNIC(personal.nic.trim()))
      errs.nic = "Enter a valid NIC (e.g. 951234567V or 199512345678)."
    if (!personal.dateOfBirth) errs.dateOfBirth = "Date of birth is required."
    if (!personal.gender) errs.gender = "Please select a gender."
    if (phoneDigits.length !== 10 || !phoneDigits.startsWith("0"))
      errs.phone = "Enter a valid 10-digit mobile number (e.g. 0712345678)."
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

  async function submit() {
    if (!validateAcademic() || isSaving) return
    setIsSaving(true)
    setSaveError("")
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile: {
            fullName: personal.fullName.trim(),
            nic: personal.nic.trim().toUpperCase(),
            dateOfBirth: personal.dateOfBirth,
            gender: personal.gender,
            phone: `+94${phoneDigits.slice(1)}`,
            school: academic.school.trim(),
            grade: academic.grade,
            stream: needsStream ? academic.stream : null,
          },
        }),
      })
      // 409 = profile was already created (e.g. double submit) — safe to continue
      if (!res.ok && res.status !== 409) {
        if (res.status === 401) {
          router.push(`/login?from=${encodeURIComponent(redirectTo)}`)
          return
        }
        throw new Error("registration-failed")
      }
      router.push(redirectTo)
    } catch (err: unknown) {
      console.error("[register] save error:", err)
      setSaveError("Failed to save your profile. Please try again.")
      setIsSaving(false)
    }
  }

  async function switchAccount() {
    await signOutUser()
    router.push(`/login?from=${encodeURIComponent(redirectTo)}`)
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-16">
      <Link href="/" className="mb-10 flex items-center gap-2.5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-800">
          <GraduationCap className="h-6 w-6 text-white" />
        </div>
        <span className="text-xl font-bold tracking-tight text-slate-900">
          GEIS Online School
        </span>
      </Link>

      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8">
        {/* Progress */}
        <div className="mb-8">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Step {progressStep} of 2
            </span>
            <span className="text-xs text-slate-400">{STEP_LABELS[step]}</span>
          </div>
          <div className="h-1 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-slate-800 transition-all duration-300"
              style={{ width: `${(progressStep / 2) * 100}%` }}
            />
          </div>
        </div>

        {/* Personal */}
        {step === "personal" && (
          <>
            <div className="mb-6">
              <h1 className="text-xl font-bold text-slate-900">
                Personal Details
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Tell us a bit about yourself.
              </p>
            </div>
            <div className="space-y-4">
              <Field label="Full Name" error={personalErrors.fullName}>
                <input
                  autoFocus
                  type="text"
                  className={inputCls}
                  placeholder="Kamal Perera"
                  value={personal.fullName}
                  onChange={(e) =>
                    setPersonal((p) => ({ ...p, fullName: e.target.value }))
                  }
                />
              </Field>
              <Field label="NIC Number" error={personalErrors.nic}>
                <input
                  type="text"
                  className={inputCls}
                  placeholder="951234567V or 199512345678"
                  value={personal.nic}
                  onChange={(e) =>
                    setPersonal((p) => ({ ...p, nic: e.target.value }))
                  }
                />
              </Field>
              <Field label="Date of Birth" error={personalErrors.dateOfBirth}>
                <input
                  type="date"
                  className={inputCls}
                  value={personal.dateOfBirth}
                  max={new Date().toISOString().split("T")[0]}
                  onChange={(e) =>
                    setPersonal((p) => ({ ...p, dateOfBirth: e.target.value }))
                  }
                />
              </Field>
              <Field label="Gender" error={personalErrors.gender}>
                <select
                  className={selectCls}
                  value={personal.gender}
                  onChange={(e) =>
                    setPersonal((p) => ({ ...p, gender: e.target.value }))
                  }
                >
                  <option value="">Select gender</option>
                  <option>Male</option>
                  <option>Female</option>
                  <option>Prefer not to say</option>
                </select>
              </Field>
              <Field label="Mobile Number" error={personalErrors.phone}>
                <input
                  type="tel"
                  className={inputCls}
                  placeholder="0712345678"
                  maxLength={10}
                  value={personal.phone}
                  onChange={(e) =>
                    setPersonal((p) => ({
                      ...p,
                      phone: e.target.value.replace(/[^\d]/g, "").slice(0, 10),
                    }))
                  }
                />
              </Field>
            </div>
            <button
              onClick={() => {
                if (validatePersonal()) setStep("academic")
              }}
              className="mt-7 w-full rounded-xl bg-slate-800 py-3 text-sm font-semibold text-white transition-colors hover:bg-slate-700"
            >
              Continue
            </button>
          </>
        )}

        {/* Academic */}
        {step === "academic" && (
          <>
            <div className="mb-6">
              <button
                onClick={() => setStep("personal")}
                className="mb-4 text-xs font-medium text-slate-500 transition-colors hover:text-slate-800"
              >
                ← Back
              </button>
              <h1 className="text-xl font-bold text-slate-900">
                Academic Details
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Help us place you in the right class.
              </p>
            </div>
            <div className="space-y-4">
              <Field label="School / Institution" error={academicErrors.school}>
                <input
                  autoFocus
                  type="text"
                  className={inputCls}
                  placeholder="Royal College, Colombo"
                  value={academic.school}
                  onChange={(e) =>
                    setAcademic((p) => ({ ...p, school: e.target.value }))
                  }
                />
              </Field>
              <Field label="Grade / Year" error={academicErrors.grade}>
                <select
                  className={selectCls}
                  value={academic.grade}
                  onChange={(e) =>
                    setAcademic((p) => ({ ...p, grade: e.target.value }))
                  }
                >
                  <option value="">Select grade</option>
                  {GRADES.map((g) => (
                    <option key={g}>{g}</option>
                  ))}
                </select>
              </Field>
              {needsStream && (
                <Field label="Stream" error={academicErrors.stream}>
                  <select
                    className={selectCls}
                    value={academic.stream}
                    onChange={(e) =>
                      setAcademic((p) => ({ ...p, stream: e.target.value }))
                    }
                  >
                    <option value="">Select stream</option>
                    {STREAMS.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </Field>
              )}
            </div>
            {saveError && (
              <p className="mt-4 text-xs text-red-500">{saveError}</p>
            )}
            <button
              onClick={submit}
              disabled={isSaving}
              className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-800 py-3 text-sm font-semibold text-white transition-colors hover:bg-slate-700 disabled:opacity-60"
            >
              {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
              {isSaving ? "Creating account…" : "Create account"}
            </button>
          </>
        )}
      </div>

      {email && (
        <p className="mt-6 text-xs text-slate-400">
          Signed in as{" "}
          <span className="font-medium text-slate-600">{email}</span>
          {" · "}
          <button
            onClick={switchAccount}
            className="font-medium text-slate-700 hover:text-slate-900"
          >
            Use a different account
          </button>
        </p>
      )}
    </div>
  )
}
