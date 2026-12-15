import { redirect } from "next/navigation"

import { getDocument } from "@/lib/firebase/firestore"
import { getCurrentUser } from "@/lib/firebase/session"
import { safeRedirect } from "@/lib/safe-redirect"
import RegisterContent from "./_components/register-content"

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string }>
}) {
  const { from } = await searchParams
  const redirectTo = safeRedirect(from)

  // Registration happens after Google sign-in, so a session is required
  const user = await getCurrentUser()
  if (!user) redirect(`/login?from=${encodeURIComponent(redirectTo)}`)

  const profile = await getDocument(`users/${user.uid}`)
  if (profile) redirect(redirectTo)

  return (
    <RegisterContent
      redirectTo={redirectTo}
      email={user.email ?? ""}
      defaultName={typeof user.name === "string" ? user.name : ""}
    />
  )
}
