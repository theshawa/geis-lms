import LoginContent from "./_components/login-content"

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string }>
}) {
  const { from } = await searchParams
  const redirectTo = from && from.startsWith("/") ? from : "/account"
  return <LoginContent redirectTo={redirectTo} />
}
