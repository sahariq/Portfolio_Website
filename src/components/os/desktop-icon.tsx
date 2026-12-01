"use client"

import { useState, useCallback } from "react"
import { Download, ExternalLink } from "lucide-react"
import { useWindowStore } from "@/store/window-store"
import type { DesktopIconSize } from "@/store/settings-store"
import type { MenuEntry } from "@/store/context-menu-store"
import { apps } from "@/apps/registry"
import { profile } from "@/content/profile"
import type { DesktopIconData } from "@/types/os"
import { cn } from "@/lib/utils"
import { useContextMenu } from "./context-menu"

/** Cell and image size for each View → icon size option. */
export const ICON_METRICS: Record<DesktopIconSize, { cell: number; image: number }> = {
  small: { cell: 64, image: 24 },
  medium: { cell: 80, image: 36 },
  large: { cell: 104, image: 56 },
}

interface DesktopIconProps {
  icon: DesktopIconData
  x: number
  y: number
  size: DesktopIconSize
}

export function DesktopIcon({ icon, x, y, size }: DesktopIconProps) {
  const { openWindow, setStartMenuOpen } = useWindowStore()
  const [isSelected, setIsSelected] = useState(false)
  const { cell, image } = ICON_METRICS[size]

  const open = useCallback(() => {
    const app = apps[icon.appId]
    if (app) {
      openWindow(app, icon.payload)
      setStartMenuOpen(false)
    }
  }, [icon.appId, icon.payload, openWindow, setStartMenuOpen])

  const getMenu = useCallback((): MenuEntry[] => {
    const items: MenuEntry[] = [{ label: "Open", icon: ExternalLink, isDefault: true, onSelect: open }]
    if (icon.appId === "pdf") {
      items.push({
        label: "Download",
        icon: Download,
        onSelect: () => {
          // A temporary <a download> is the standard way to trigger a file download from JS.
          const a = document.createElement("a")
          a.href = profile.resumeFile
          a.download = ""
          a.click()
        },
      })
    }
    return items
  }, [icon.appId, open])

  const onContextMenu = useContextMenu(getMenu)

  return (
    <button
      className={cn(
        "absolute flex flex-col items-center justify-center gap-1 p-2 rounded-md transition-colors",
        "focus:outline-none focus-visible:ring-2 focus-visible:ring-white/30",
        isSelected ? "bg-white/15" : "hover:bg-white/10",
      )}
      style={{ top: y, left: x, width: cell, height: cell }}
      onClick={() => setIsSelected(true)}
      onDoubleClick={open}
      onContextMenu={(e) => {
        // Right-clicking an icon selects it first, as in Windows
        e.currentTarget.focus()
        setIsSelected(true)
        onContextMenu(e)
      }}
      onBlur={(e) => {
        // Stay highlighted while focus is in this icon's own right-click menu
        if ((e.relatedTarget as Element | null)?.closest("[data-context-menu]")) return
        setIsSelected(false)
      }}
      suppressHydrationWarning
    >
      <div className="flex items-center justify-center" style={{ height: image + 4, width: image + 4 }}>
        <img
          src={icon.icon}
          alt=""
          className="object-contain drop-shadow-md"
          style={{ height: image, width: image }}
          draggable={false}
        />
      </div>
      <span
        className={cn(
          "text-white text-center leading-tight line-clamp-2 drop-shadow-md font-normal",
          size === "small" ? "text-[10px]" : "text-[11px]",
        )}
      >
        {icon.title}
      </span>
    </button>
  )
}
