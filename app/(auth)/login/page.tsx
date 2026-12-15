import { safeRedirect } from "@/lib/safe-redirect"
import LoginContent from "./_components/login-content"

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string }>
}) {
  const { from } = await searchParams
  return <LoginContent redirectTo={safeRedirect(from)} />
}
