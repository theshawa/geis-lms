import type { Metadata, Viewport } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { SanityLive } from "@/sanity/lib/live"

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
})

export const metadata: Metadata = {
  title: { default: "GEIS Online School", template: "%s | GEIS Online School" },
  description: "GEIS Online School by Isuru Samarakoon — expert English tuition for school students and lifelong learners.",
}

export const viewport: Viewport = {
  themeColor: "#01184e",
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={inter.variable}>
      <body>
        {children}
        <SanityLive />
      </body>
    </html>
  )
}
