import { sanityFetch } from "@/sanity/lib/live"
import { categoriesQuery } from "@/sanity/lib/queries"
import NavShell from "./_components/nav-shell"
import type { NavCategory } from "@/app/_components/nav"

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const { data: categories } = (await sanityFetch({ query: categoriesQuery })) as { data: NavCategory[] }
  return <NavShell categories={categories}>{children}</NavShell>
}
