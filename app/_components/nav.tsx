"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { ChevronDown, ClipboardCheck, LogOut, User } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import type { User as FirebaseUser } from "firebase/auth"
import { signOutUser } from "@/lib/firebase/auth"
import BrandLogo from "@/components/brand-logo"

export type NavCategory = {
  _id: string
  title: string
  slug: string
}

const MAX_VISIBLE = 3

export default function Nav({
  categories = [],
  dark = false,
  user,
}: {
  categories?: NavCategory[]
  dark?: boolean
  user?: FirebaseUser | null | undefined
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [isSigningOut, setIsSigningOut] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const accountRef = useRef<HTMLDivElement>(null)

  const visible = categories.slice(0, MAX_VISIBLE)
  const hidden = categories.slice(MAX_VISIBLE)

  useEffect(() => {
    function onMouseDown(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) setOpen(false)
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) setAccountOpen(false)
    }
    document.addEventListener("mousedown", onMouseDown)
    return () => document.removeEventListener("mousedown", onMouseDown)
  }, [])

  useEffect(() => {
    function onScroll() { setScrolled(window.scrollY > 20) }
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  const light = scrolled || !dark

  async function handleSignOut() {
    setIsSigningOut(true)
    setAccountOpen(false)
    try {
      await signOutUser()
      router.push("/login")
    } finally {
      setIsSigningOut(false)
    }
  }

  const linkCls = `rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
    light
      ? "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
      : "text-slate-300 hover:bg-white/10 hover:text-white"
  }`

  return (
    <div className="fixed top-4 z-50 flex w-full justify-center px-4">
      <header
        className={`flex h-14 w-full max-w-7xl items-center justify-between rounded-2xl px-5 transition-all duration-300 sm:px-6 ${
          scrolled
            ? "border border-slate-200 bg-white/90 backdrop-blur-md"
            : "border border-transparent bg-transparent"
        }`}
      >
        {/* Logo */}
        <Link href="/" className="flex shrink-0 items-center" aria-label="GEIS Online School home">
          <BrandLogo size="sm" tone={light ? "dark" : "light"} />
        </Link>

        {/* Nav links */}
        <nav className="hidden items-center gap-0.5 md:flex">
          {visible.map((cat) => (
            <Link
              key={cat._id}
              href={`/courses/${cat.slug}`}
              className={linkCls}
            >
              {cat.title}
            </Link>
          ))}

          {hidden.length > 0 && (
            <div ref={dropdownRef} className="relative">
              <button
                onClick={() => setOpen((o) => !o)}
                className={`flex items-center gap-1 ${linkCls}`}
              >
                More
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-150 ${open ? "rotate-180" : ""}`}
                />
              </button>
              {open && (
                <div className="absolute top-full left-0 mt-2 min-w-48 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                  {hidden.map((cat) => (
                    <Link
                      key={cat._id}
                      href={`/courses/${cat.slug}`}
                      onClick={() => setOpen(false)}
                      className="block px-4 py-2.5 text-sm text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
                    >
                      {cat.title}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          <Link href="/schedule" className={linkCls}>
            Class Schedule
          </Link>
        </nav>

        {/* Auth area */}
        <div className="flex shrink-0 items-center gap-3">
          {/* loading state — render nothing to avoid flash */}
          {user === undefined ? null : user === null ? (
            <>
              <Link
                href="/login"
                className={`text-sm font-medium transition-colors ${light ? "text-slate-600 hover:text-slate-900" : "text-slate-300 hover:text-white"}`}
              >
                Login
              </Link>
              <Link
                href="/register"
                className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${"bg-gold-400 text-slate-900 hover:bg-gold-300"}`}
              >
                Register
              </Link>
            </>
          ) : (
            <div ref={accountRef} className="relative">
              <button
                onClick={() => setAccountOpen((o) => !o)}
                className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                  light
                    ? "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    : "text-slate-300 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${light ? "bg-slate-200 text-slate-700" : "bg-white/20 text-white"}`}
                >
                  <User className="h-3.5 w-3.5" />
                </span>
                My Account
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-150 ${accountOpen ? "rotate-180" : ""}`}
                />
              </button>

              {accountOpen && (
                <div className="absolute top-full right-0 mt-2 min-w-44 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                  <Link
                    href="/account"
                    onClick={() => setAccountOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-3 text-sm text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
                  >
                    <User className="h-4 w-4 text-slate-400" />
                    My Account
                  </Link>
                  <Link
                    href="/results"
                    onClick={() => setAccountOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-3 text-sm text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
                  >
                    <ClipboardCheck className="h-4 w-4 text-slate-400" />
                    My Results
                  </Link>
                  <div className="border-t border-slate-100" />
                  <button
                    onClick={handleSignOut}
                    disabled={isSigningOut}
                    className="flex w-full items-center gap-2.5 px-4 py-3 text-sm text-slate-600 transition-colors hover:bg-slate-50 hover:text-red-600 disabled:opacity-50"
                  >
                    <LogOut className="h-4 w-4 text-slate-400" />
                    {isSigningOut ? "Signing out…" : "Sign out"}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </header>
    </div>
  )
}
