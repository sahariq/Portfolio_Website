"use client"

import { useState } from "react"
import { Desktop } from "@/components/os/desktop"
import { MobileHome } from "@/components/mobile/mobile-home"

// Below the `lg` breakpoint (1024px) visitors get the single-column mobile page.
// The switch is pure CSS so the server render is correct and nothing flashes on load.
// "Open desktop version" lets small-screen visitors opt into the desktop UI anyway.
export function HomeShell() {
  const [forceDesktop, setForceDesktop] = useState(false)

  return (
    <>
      {!forceDesktop && (
        <div className="lg:hidden">
          <MobileHome onOpenDesktop={() => setForceDesktop(true)} />
        </div>
      )}
      <div className={forceDesktop ? undefined : "hidden lg:block"}>
        <Desktop />
      </div>
    </>
  )
}
