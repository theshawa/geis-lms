"use client"

import { createContext, useContext, useEffect, useState } from "react"
import { onAuthStateChanged, type User } from "firebase/auth"
import { signOutUser } from "@/lib/firebase/auth"
import { auth } from "@/lib/firebase/client"
import Nav from "@/app/_components/nav"
import Footer from "@/app/_components/footer"
import type { NavCategory } from "@/app/_components/nav"
import { EnrollmentsProvider } from "./enrollments-context"

// ── Dark-nav context ────────────────────────────────────────────────────────

type NavDarkCtx = { setDark: (v: boolean) => void }
const NavDarkContext = createContext<NavDarkCtx>({ setDark: () => {} })

export function useSetNavDark(dark: boolean) {
  const { setDark } = useContext(NavDarkContext)
  useEffect(() => {
    setDark(dark)
    return () => setDark(false)
  }, [dark, setDark])
}

// ── Component ────────────────────────────────────────────────────────────────

export default function NavShell({
  categories,
  children,
}: {
  categories: NavCategory[]
  children: React.ReactNode
}) {
  const [dark, setDark] = useState(false)
  // undefined = auth loading, null = signed out, User = signed in
  const [user, setUser] = useState<User | null | undefined>(undefined)

  useEffect(() => {
    return onAuthStateChanged(auth, (u) => setUser(u ?? null))
  }, [])

  // Another device logging in replaces this session, so check periodically and on tab focus
  useEffect(() => {
    if (!user) return

    async function checkSession() {
      try {
        const res = await fetch("/api/auth/session", { cache: "no-store" })
        const { active } = (await res.json()) as { active: boolean }
        if (!active) {
          await signOutUser()
          window.location.href = "/login?reason=session-replaced"
        }
      } catch {
        // Network blip: try again on the next tick
      }
    }

    const id = setInterval(checkSession, 30_000)
    window.addEventListener("focus", checkSession)
    return () => {
      clearInterval(id)
      window.removeEventListener("focus", checkSession)
    }
  }, [user])

  return (
    <NavDarkContext.Provider value={{ setDark }}>
      <EnrollmentsProvider user={user}>
        <Nav categories={categories} dark={dark} user={user} />
        {children}
        <Footer />
      </EnrollmentsProvider>
    </NavDarkContext.Provider>
  )
}
