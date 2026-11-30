import type { Metadata } from "next"
import type { ReactNode } from "react"
import { Toaster } from "sonner"

export const metadata: Metadata = {
  title: "Admin",
  // Keep the dashboard out of search results. This is not security (the password
  // is), it just avoids advertising that the page exists.
  robots: { index: false, follow: false },
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  // The root layout sets `overflow-hidden` on <body> for the desktop UI,
  // so the admin area gets its own scroll container.
  return (
    <div className="h-dvh overflow-y-auto bg-background text-foreground">
      {children}
      <Toaster theme="dark" position="bottom-right" richColors closeButton />
    </div>
  )
}
