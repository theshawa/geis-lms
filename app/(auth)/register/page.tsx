import RegisterContent from "./_components/register-content"

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string }>
}) {
  const { from } = await searchParams
  const redirectTo = from && from.startsWith("/") ? from : "/account"
  return <RegisterContent redirectTo={redirectTo} />
}
