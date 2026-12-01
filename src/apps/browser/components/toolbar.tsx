"use client"

import { forwardRef, type MouseEvent, type ReactNode } from "react"
import { ArrowLeft, ArrowRight, EllipsisVertical, RotateCw, X } from "lucide-react"
import { useContextMenuStore } from "@/store/context-menu-store"
import { cn } from "@/lib/utils"
import type { Tab } from "../types"
import type { TabsApi } from "../use-tabs"
import { Omnibox, type OmniboxHandle } from "./omnibox"

function ToolbarButton({
  label,
  disabled,
  onClick,
  onContextMenu,
  children,
}: {
  label: string
  disabled?: boolean
  onClick?: (e: MouseEvent<HTMLButtonElement>) => void
  onContextMenu?: (e: MouseEvent<HTMLButtonElement>) => void
  children: ReactNode
}) {
  return (
    <button
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      onContextMenu={onContextMenu}
      className={cn(
        "flex size-[34px] shrink-0 items-center justify-center rounded-full text-cr-text-2 transition-colors duration-100",
        disabled ? "opacity-40" : "hover:bg-cr-hover active:bg-cr-pressed",
      )}
    >
      {children}
    </button>
  )
}

interface ToolbarProps {
  tab: Tab
  api: TabsApi
  incognito: boolean
  avatar: ReactNode
  onOpenMenu: (anchor: HTMLElement) => void
  onOpenProfile: (anchor: HTMLElement) => void
}

export const Toolbar = forwardRef<OmniboxHandle, ToolbarProps>(function Toolbar(
  { tab, api, incognito, avatar, onOpenMenu, onOpenProfile },
  omniboxRef,
) {
  const openMenu = useContextMenuStore((s) => s.open)
  const canGoBack = tab.index > 0
  const canGoForward = tab.index < tab.entries.length - 1

  // Right-click Back or Forward to jump several pages at once (Chrome also does this on long-press)
  const historyMenu = (direction: -1 | 1) => (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault()
    e.stopPropagation()
    const items = tab.entries
      .map((entry, i) => ({ entry, delta: i - tab.index }))
      .filter(({ delta }) => (direction === -1 ? delta < 0 : delta > 0))
    if (direction === -1) items.reverse()
    if (!items.length) return
    const r = e.currentTarget.getBoundingClientRect()
    openMenu(
      r.left,
      r.bottom + 4,
      items.map(({ entry, delta }) => ({ label: entry.title, onSelect: () => api.go(delta) })),
      e.currentTarget,
    )
  }

  return (
    <div className="relative z-20 flex h-[46px] shrink-0 items-center gap-1 bg-cr-toolbar px-2">
      <ToolbarButton label="Back" disabled={!canGoBack} onClick={() => api.go(-1)} onContextMenu={historyMenu(-1)}>
        <ArrowLeft className="size-[18px]" />
      </ToolbarButton>
      <ToolbarButton label="Forward" disabled={!canGoForward} onClick={() => api.go(1)} onContextMenu={historyMenu(1)}>
        <ArrowRight className="size-[18px]" />
      </ToolbarButton>
      {/* One button: Reload, or Stop while the page is loading */}
      {tab.loading ? (
        <ToolbarButton label="Stop loading this page" onClick={() => api.stop()}>
          <X className="size-[18px]" />
        </ToolbarButton>
      ) : (
        <ToolbarButton label="Reload this page" onClick={() => api.reload()}>
          <RotateCw className="size-4" />
        </ToolbarButton>
      )}

      <Omnibox ref={omniboxRef} tab={tab} incognito={incognito} onNavigate={(input) => api.navigate(input)} />

      <ToolbarButton label={incognito ? "Fire Window" : "You"} onClick={(e) => onOpenProfile(e.currentTarget)}>
        {avatar}
      </ToolbarButton>
      <ToolbarButton label="Open application menu" onClick={(e) => onOpenMenu(e.currentTarget)}>
        <EllipsisVertical className="size-[18px]" />
      </ToolbarButton>
    </div>
  )
})
