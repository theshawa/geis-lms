import { Inter } from "next/font/google"
import "./globals.css"
import { SanityLive } from "@/sanity/lib/live"

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
})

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
