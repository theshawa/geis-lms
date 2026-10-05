"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState, useSyncExternalStore } from "react"
import { GraduationCap, Loader2 } from "lucide-react"

import { createSession, signInWithGoogle } from "@/lib/firebase/auth"

// Codes where the user simply backed out — no error message needed
const SILENT_ERRORS = new Set(["auth/popup-closed-by-user", "auth/cancelled-popup-request"])

function firebaseErrorMessage(code: string): string {
  switch (code) {
    case "auth/popup-blocked":
      return "Your browser blocked the sign-in popup. Allow popups for this site and try again."
    case "auth/network-request-failed":
      return "Network error. Check your connection and try again."
    case "auth/too-many-requests":
      return "Too many attempts. Please try again later."
    case "auth/unauthorized-domain":
    case "auth/operation-not-allowed":
      return "Google sign-in isn't available right now. Please contact support."
    default:
      return "Something went wrong. Please try again."
  }
}

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15A10.96 10.96 0 0 0 12 1 11 11 0 0 0 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z" />
    </svg>
  )
}

export default function LoginContent({ redirectTo }: { redirectTo: string }) {
  const router = useRouter()
  const [isSigningIn, setIsSigningIn] = useState(false)
  const [error, setError] = useState("")
  // Set by NavShell when a newer login on another device ended this session
  const sessionReplaced = useSyncExternalStore(
    () => () => {},
    () => new URLSearchParams(window.location.search).get("reason") === "session-replaced",
    () => false
  )

  async function handleGoogleSignIn() {
    setError("")
    setIsSigningIn(true)
    try {
      const user = await signInWithGoogle()
      const { hasProfile } = await createSession(user)
      // First-time Google users still need to fill in their student profile
      router.push(hasProfile ? redirectTo : `/register?from=${encodeURIComponent(redirectTo)}`)
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code ?? ""
      if (!SILENT_ERRORS.has(code)) {
        console.error("[google-auth] error:", code, err)
        setError(firebaseErrorMessage(code))
      }
      setIsSigningIn(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-16">
      <Link href="/" className="mb-10 flex items-center gap-2.5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-800">
          <GraduationCap className="h-6 w-6 text-white" />
        </div>
        <span className="text-xl font-bold tracking-tight text-slate-900">GEIS Online School</span>
      </Link>

      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-8">
        <div className="mb-7">
          <h1 className="text-xl font-bold text-slate-900">Sign in</h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Use your Google account to sign in or create a new student account.
          </p>
        </div>
        {sessionReplaced && (
          <p className="mb-5 rounded-xl bg-amber-50 px-4 py-3 text-xs text-amber-800">
            You were signed out because your account was signed in on another device.
          </p>
        )}
        <button
          onClick={handleGoogleSignIn}
          disabled={isSigningIn}
          className="flex w-full items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-60"
        >
          {isSigningIn ? <Loader2 className="h-4 w-4 animate-spin" /> : <GoogleIcon className="h-5 w-5" />}
          {isSigningIn ? "Signing in…" : "Continue with Google"}
        </button>
        {error && <p className="mt-3 text-xs text-red-500">{error}</p>}
        <p className="mt-6 text-center text-xs text-slate-400">
          New students will be asked for a few details after signing in.
        </p>
      </div>
    </div>
  )
}
