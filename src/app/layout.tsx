
import type React from "react"
import type { Metadata, Viewport } from "next"
import { Inter } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import "./globals.css"
import { profile } from "@/content/profile"

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" })


const title = `${profile.name} | ${profile.headline}`
const description =
  "Full Stack AI Engineer building production web apps and LLM/RAG systems with React, Vue, Next.js, Node.js, FastAPI and Python. Explore my projects, experience and resume in an interactive Windows-style desktop."

export const metadata: Metadata = {
  metadataBase: new URL(profile.links.portfolio),
  title,
  description,
  authors: [{ name: profile.name, url: profile.links.linkedin }],
  keywords: [
    profile.name,
    "Full Stack Engineer",
    "AI Engineer",
    "Software Engineer",
    "React",
    "Next.js",
    "TypeScript",
    "FastAPI",
    "LLM",
    "RAG",
    "Portfolio",
  ],
  openGraph: {
    type: "website",
    url: "/",
    siteName: `${profile.name} Portfolio`,
    title,
    description,
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#1f1f1f",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.variable} font-sans antialiased overflow-hidden`} suppressHydrationWarning>
        {children}
        <Analytics />
      </body>
    </html>
  )
}
