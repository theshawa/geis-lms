"use client"

import { useEffect, useState } from "react"
import { usePathname, useRouter } from "next/navigation"
import { onAuthStateChanged, type User } from "firebase/auth"
import { CheckCircle, Clock, Loader2, ShieldCheck, X } from "lucide-react"
import Link from "next/link"
import { auth } from "@/lib/firebase/client"
import { useEnrollments } from "@/app/(public)/_components/enrollments-context"

type Course = {
  _id: string
  title: string
  slug: string
  isFree: boolean
  enrollmentPeriod?: number | null
}

type Props = {
  course: Course
  isOpen: boolean
  onClose: () => void
}

export default function EnrollModal({ course, isOpen, onClose }: Props) {
  const pathname = usePathname()
  const router = useRouter()
  const { refresh } = useEnrollments()
  const [user, setUser] = useState<User | null | undefined>(undefined)
  const [agreed, setAgreed] = useState(false)
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  // From the server, in case the course changed after this page loaded
  const [isActive, setIsActive] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => setUser(u ?? null))
    return unsub
  }, [])

  // Lock scroll and handle Escape key when open
  useEffect(() => {
    if (!isOpen) return
    document.body.style.overflow = "hidden"
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose() }
    window.addEventListener("keydown", onKey)
    return () => {
      document.body.style.overflow = ""
      window.removeEventListener("keydown", onKey)
    }
  }, [isOpen, onClose])

  // Reset form state when closed
  useEffect(() => {
    if (!isOpen) {
      setAgreed(false)
      setSuccess(false)
      setError("")
    }
  }, [isOpen])

  if (!isOpen) return null

  async function handleEnroll() {
    if (!agreed) return
    setLoading(true)
    setError("")
    try {
      const res = await fetch("/api/enroll", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // The server looks up price and access period itself
        body: JSON.stringify({ courseId: course._id }),
      })
      if (!res.ok) {
        const data = await res.json()
        // Signed in with Google but never finished registration
        if (res.status === 404 && data.error === "Profile not found") {
          router.push(`/register?from=${encodeURIComponent(pathname)}`)
          return
        }
        setError(
          data.error === "Already enrolled"
            ? "You have already submitted an enrollment for this course."
            : (data.error ?? "Enrollment failed. Please try again.")
        )
        return
      }
      const { status } = await res.json()
      setIsActive(status === "active")
      setSuccess(true)
    } catch {
      setError("Something went wrong. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const encodedPath = encodeURIComponent(pathname)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />

      {/* Panel */}
      <div className="relative w-full max-w-md rounded-2xl bg-white shadow-2xl">
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="p-6 sm:p-8">
          {success ? (
            /* ── Success ─────────────────────────────────────── */
            <div className="text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-green-100">
                <CheckCircle className="h-7 w-7 text-green-600" />
              </div>
              <h2 className="text-lg font-bold text-slate-900">
                {isActive ? "You're enrolled!" : "Request submitted!"}
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                {isActive
                  ? "Your enrollment is active. Welcome to the course!"
                  : "Your request has been received. The instructor will review it and let you know."}
              </p>
              <button
                onClick={() => { refresh(); onClose() }}
                className="mt-6 w-full rounded-xl bg-slate-800 py-3 text-sm font-semibold text-white transition-colors hover:bg-slate-700"
              >
                Done
              </button>
            </div>
          ) : user === undefined ? (
            /* ── Loading auth ─────────────────────────────────── */
            <div className="flex items-center justify-center py-10">
              <Loader2 className="h-6 w-6 animate-spin text-slate-300" />
            </div>
          ) : user === null ? (
            /* ── Not signed in ───────────────────────────────── */
            <div className="text-center">
              <h2 className="mb-2 text-lg font-bold text-slate-900">Sign in to enroll</h2>
              <p className="mb-6 text-sm text-slate-500">
                You need to be signed in to enroll in{" "}
                <span className="font-semibold text-slate-700">{course.title}</span>.
              </p>
              <Link
                href={`/login?from=${encodedPath}`}
                className="mb-3 block w-full rounded-xl bg-slate-800 py-3 text-center text-sm font-semibold text-white transition-colors hover:bg-slate-700"
              >
                Sign in
              </Link>
              <Link
                href={`/register?from=${encodedPath}`}
                className="block w-full rounded-xl border border-slate-200 py-3 text-center text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
              >
                Create an account
              </Link>
            </div>
          ) : (
            /* ── Enroll form ─────────────────────────────────── */
            <>
              <h2 className="mb-0.5 text-lg font-bold text-slate-900">Enroll in course</h2>
              <p className="mb-5 text-sm text-slate-500 line-clamp-2">{course.title}</p>

              {/* Course type info */}
              <div
                className={`mb-5 flex items-start gap-3 rounded-xl p-4 ${
                  course.isFree ? "bg-emerald-50" : "bg-amber-50"
                }`}
              >
                {course.isFree ? (
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                ) : (
                  <Clock className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                )}
                <div>
                  <p
                    className={`text-sm font-semibold ${
                      course.isFree ? "text-emerald-800" : "text-amber-800"
                    }`}
                  >
                    {course.isFree ? "Free for everyone" : "Requires admin approval"}
                  </p>
                  <p
                    className={`mt-0.5 text-xs leading-relaxed ${
                      course.isFree ? "text-emerald-700" : "text-amber-700"
                    }`}
                  >
                    {course.isFree
                      ? "Your enrollment will be activated immediately after confirming."
                      : "Your request will be sent to the instructor for review. You'll be notified once a decision is made."}
                  </p>
                </div>
              </div>

              {course.enrollmentPeriod && (
                <p className="mb-5 text-xs text-slate-500">
                  Access period:{" "}
                  <span className="font-semibold text-slate-700">
                    {course.enrollmentPeriod} month{course.enrollmentPeriod !== 1 ? "s" : ""}
                  </span>
                </p>
              )}

              {/* Terms */}
              <div className="mb-5 max-h-36 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-600">
                <p className="mb-2 font-semibold text-slate-700">Terms &amp; Policies</p>
                <ul className="list-disc space-y-1.5 pl-4">
                  <li>Attend classes regularly and respect the learning environment.</li>
                  <li>Course materials are for personal, non-commercial learning only.</li>
                  <li>Treat the instructor and fellow students with respect at all times.</li>
                  {!course.isFree && (
                    <li>Access to course content is granted only after instructor approval.</li>
                  )}
                  {course.enrollmentPeriod && (
                    <li>
                      Enrollment access expires {course.enrollmentPeriod} month
                      {course.enrollmentPeriod !== 1 ? "s" : ""} from the enrollment date.
                    </li>
                  )}
                  <li>The instructor reserves the right to revoke enrollment for misconduct.</li>
                </ul>
              </div>

              {/* Agreement */}
              <label className="mb-5 flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 accent-slate-800"
                />
                <span className="select-none text-xs text-slate-600">
                  I have read and agree to the enrollment terms and policies above.
                </span>
              </label>

              {error && (
                <p className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-xs text-red-600">{error}</p>
              )}

              <button
                onClick={() => void handleEnroll()}
                disabled={!agreed || loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-800 py-3 text-sm font-semibold text-white transition-colors hover:bg-slate-700 disabled:opacity-50"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                {loading
                  ? "Submitting…"
                  : course.isFree
                    ? "Enroll Now"
                    : "Submit Request"}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
