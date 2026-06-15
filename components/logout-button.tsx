"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { signOutUser } from "@/lib/firebase/auth"

export function LogoutButton() {
  const router = useRouter()
  const [busy, setBusy] = useState(false)

  async function handleLogout() {
    setBusy(true)
    await signOutUser()
    router.replace("/login")
  }

  return (
    <Button variant="outline" disabled={busy} onClick={handleLogout}>
      {busy ? "Signing out…" : "Sign out"}
    </Button>
  )
}
