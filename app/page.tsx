import { LogoutButton } from "@/components/logout-button"
import { requireUser } from "@/lib/firebase/session"

export default async function Page() {
  const user = await requireUser("/login")

  return (
    <div className="flex min-h-svh flex-col p-6">
      <header className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">Dashboard</h1>
        <LogoutButton />
      </header>
      <main className="mt-8 space-y-1">
        <p className="text-sm text-muted-foreground">Signed in as</p>
        <p className="font-mono text-sm">{user.phone_number ?? user.uid}</p>
      </main>
    </div>
  )
}
