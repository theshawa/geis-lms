import { redirect } from "next/navigation"
import { getCurrentUser } from "@/lib/firebase/session"
import { getDocument } from "@/lib/firebase/firestore"
import AccountView from "./_components/account-view"

export default async function AccountPage() {
  const user = await getCurrentUser()
  if (!user) redirect("/login")

  const profile = await getDocument<Record<string, unknown>>(`users/${user.uid}`)
  if (!profile) redirect("/register")

  // Profiles created before email was stored fall back to the session's Google email
  return <AccountView profile={{ ...profile, email: profile.email ?? user.email ?? null }} />
}
