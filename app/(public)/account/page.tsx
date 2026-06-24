import { redirect } from "next/navigation"
import { getCurrentUser } from "@/lib/firebase/session"
import { getDocument } from "@/lib/firebase/firestore"
import AccountView from "./_components/account-view"

export default async function AccountPage() {
  const user = await getCurrentUser()
  if (!user) redirect("/login")

  const profile = await getDocument<Record<string, unknown>>(`users/${user.uid}`)
  if (!profile) redirect("/register")

  return <AccountView uid={user.uid} profile={profile} />
}
