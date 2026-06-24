import { client } from "@/sanity/lib/client"
import { categoriesQuery } from "@/sanity/lib/queries"
import NavShell from "./_components/nav-shell"
import type { NavCategory } from "@/app/_components/nav"

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const categories = await client.fetch<NavCategory[]>(categoriesQuery)
  return <NavShell categories={categories}>{children}</NavShell>
}
