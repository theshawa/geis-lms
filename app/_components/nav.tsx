"use client"

import Link from "next/link"
import { GraduationCap } from "lucide-react"

export default function Nav() {
  return (
    <header className="sticky top-0 z-40 border-b border-gray-100 bg-white/80 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gray-900">
            <GraduationCap className="h-5 w-5 text-white" />
          </div>
          <span className="text-base font-bold tracking-tight text-gray-900">John Doe</span>
        </Link>

        <nav className="hidden items-center gap-7 md:flex">
          <Link href="/courses" className="text-sm font-medium text-gray-500 transition-colors hover:text-gray-900">
            Courses
          </Link>
          <Link href="#" className="text-sm font-medium text-gray-500 transition-colors hover:text-gray-900">
            Community
          </Link>
          <Link href="#" className="text-sm font-medium text-gray-500 transition-colors hover:text-gray-900">
            About
          </Link>
        </nav>

        <div className="flex items-center gap-3">
          <Link href="/login" className="text-sm font-medium text-gray-600 transition-colors hover:text-gray-900">
            Log in
          </Link>
          <Link
            href="/signup"
            className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-gray-700"
          >
            Sign up free
          </Link>
        </div>
      </div>
    </header>
  )
}
