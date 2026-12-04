"use client"

import { useWindowStore } from "@/store/window-store"
import { useSettingsStore, type DesktopIconSize, type DesktopSortBy } from "@/store/settings-store"
import { useSystemSounds } from "@/components/os/hooks/use-system-sounds"
import { apps, desktopIcons } from "@/apps/registry"
import { DesktopIcon, ICON_METRICS } from "./desktop-icon"
import { Window } from "./window"
import { SnapAssist } from "./snap"
import { Taskbar } from "./taskbar"
import { ContextMenu, useContextMenu } from "./context-menu"
import type { MenuEntry } from "@/store/context-menu-store"
import { TASKBAR_HEIGHT } from "@/components/os/hooks/use-window-interactions"
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react"
import { ArrowUpDown, FileText, LayoutGrid, Monitor, Paintbrush, Plus, RefreshCw, Terminal } from "lucide-react"
import type { DesktopIconData } from "@/types/os"

const GRID_GAP = 8
const GRID_PADDING = 12

// Read the viewport height in a way that's safe during server rendering (useSyncExternalStore
// needs a server value) and stays in sync when the browser is resized.
const subscribeResize = (cb: () => void) => {
  window.addEventListener("resize", cb)
  return () => window.removeEventListener("resize", cb)
}
const useViewportHeight = () =>
  useSyncExternalStore(subscribeResize, () => window.innerHeight, () => 800)

/**
 * Where each icon goes. "default" keeps the hand-placed grid from the registry; sorting
 * fills columns top-to-bottom, then left-to-right, like Windows does.
 */
function layoutIcons(icons: DesktopIconData[], size: DesktopIconSize, sortBy: DesktopSortBy, viewportHeight: number) {
  const cell = ICON_METRICS[size].cell + GRID_GAP
  const place = (row: number, col: number) => ({ x: GRID_PADDING + col * cell, y: GRID_PADDING + row * cell })

  if (sortBy === "default") {
    return icons.map((icon) => ({ icon, ...place(icon.gridPosition.row, icon.gridPosition.col) }))
  }

  const sorted = [...icons].sort((a, b) =>
    sortBy === "name"
      ? a.title.localeCompare(b.title)
      : a.appId.localeCompare(b.appId) || a.title.localeCompare(b.title),
  )
  const rowsPerColumn = Math.max(1, Math.floor((viewportHeight - TASKBAR_HEIGHT - GRID_PADDING * 2 + GRID_GAP) / cell))
  return sorted.map((icon, i) => ({ icon, ...place(i % rowsPerColumn, Math.floor(i / rowsPerColumn)) }))
}

export function Desktop() {
  const windows = useWindowStore((s) => s.windows)
  const setStartMenuOpen = useWindowStore((s) => s.setStartMenuOpen)
  const openWindow = useWindowStore((s) => s.openWindow)
  const { playOpen } = useSystemSounds()

  const iconSize = useSettingsStore((s) => s.desktopIconSize)
  const showIcons = useSettingsStore((s) => s.showDesktopIcons)
  const sortBy = useSettingsStore((s) => s.desktopSortBy)
  const brightness = useSettingsStore((s) => s.brightness)
  const nightLight = useSettingsStore((s) => s.nightLight)
  const viewportHeight = useViewportHeight()

  const positioned = useMemo(
    () => layoutIcons(desktopIcons, iconSize, sortBy, viewportHeight),
    [iconSize, sortBy, viewportHeight],
  )

  // "Refresh" in Windows just makes the icons blink. That brief flicker is what tells
  // people it worked, so we reproduce it.
  const [refreshing, setRefreshing] = useState(false)
  const refreshTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(refreshTimer.current), [])

  // Welcome screen: open About Me on first load so visitors don't land on an empty wallpaper
  // and have to guess what to click. It's sized and centred to fit the screen, because the
  // registry size is a fixed pixel value and laptops vary a lot.
  // openWindow reuses an existing About window, so React's double-run of effects in
  // development (Strict Mode) can't open two.
  useEffect(() => {
    const store = useWindowStore.getState()
    if (store.windows.length > 0) return
    store.openWindow(apps.about)
    const win = useWindowStore.getState().windows.find((w) => w.appId === "about")
    if (!win) return
    const margin = 24
    const availableHeight = window.innerHeight - TASKBAR_HEIGHT
    const width = Math.max(win.minWidth, Math.min(win.width, window.innerWidth - margin * 2))
    const height = Math.max(win.minHeight, Math.min(win.height, availableHeight - margin * 2))
    store.updateWindowSize(win.id, width, height)
    store.updateWindowPosition(
      win.id,
      Math.max(0, Math.round((window.innerWidth - width) / 2)),
      Math.max(0, Math.round((availableHeight - height) / 2)),
    )
  }, [])

  const prevWindowCountRef = useRef(windows.length)

  useEffect(() => {
    // Play sound when a new window is opened
    if (windows.length > prevWindowCountRef.current) {
      playOpen()
    }
    prevWindowCountRef.current = windows.length
  }, [windows.length, playOpen])

  const getDesktopMenu = useCallback((): MenuEntry[] => {
    const settings = useSettingsStore.getState()
    const sizeItem = (label: string, size: DesktopIconSize): MenuEntry => ({
      label,
      checked: settings.desktopIconSize === size,
      checkStyle: "radio",
      onSelect: () => settings.setDesktopIconSize(size),
    })
    const sortItem = (label: string, value: DesktopSortBy): MenuEntry => ({
      label,
      checked: settings.desktopSortBy === value,
      checkStyle: "radio",
      onSelect: () => settings.setDesktopSortBy(value),
    })
    return [
      {
        label: "View",
        icon: LayoutGrid,
        submenu: [
          sizeItem("Large icons", "large"),
          sizeItem("Medium icons", "medium"),
          sizeItem("Small icons", "small"),
          { type: "separator" },
          {
            label: "Show desktop icons",
            checked: settings.showDesktopIcons,
            onSelect: () => settings.setShowDesktopIcons(!settings.showDesktopIcons),
          },
        ],
      },
      {
        label: "Sort by",
        icon: ArrowUpDown,
        submenu: [sortItem("Name", "name"), sortItem("Item type", "type"), sortItem("Default order", "default")],
      },
      {
        label: "Refresh",
        icon: RefreshCw,
        onSelect: () => {
          setRefreshing(true)
          clearTimeout(refreshTimer.current)
          refreshTimer.current = setTimeout(() => setRefreshing(false), 150)
        },
      },
      { type: "separator" },
      {
        label: "New",
        icon: Plus,
        submenu: [{ label: "Text Document", icon: FileText, onSelect: () => openWindow(apps.notepad) }],
      },
      { type: "separator" },
      { label: "Open in Terminal", icon: Terminal, onSelect: () => openWindow(apps.terminal) },
      { type: "separator" },
      { label: "Display settings", icon: Monitor, onSelect: () => openWindow(apps.settings) },
      { label: "Personalize", icon: Paintbrush, onSelect: () => openWindow(apps.settings) },
    ]
  }, [openWindow])

  const onDesktopContextMenu = useContextMenu(getDesktopMenu)

  return (
    <div
      className="relative h-[100dvh] w-screen overflow-hidden select-none"
      onClick={() => setStartMenuOpen(false)}
      suppressHydrationWarning
    >
      {/* Desktop wallpaper - Image background - served from /public folder */}
      <img
        src="/images/wallpaper.jpg"
        alt=""
        aria-hidden="true"
        draggable={false}
        className="absolute inset-0 w-full h-full object-cover z-0 select-none pointer-events-none"
      />

      {/* Desktop icons. This layer is also the "empty desktop" that gets the right-click menu.
          Windows are siblings of it, so right-clicks inside apps never reach this handler. */}
      <div className="absolute inset-0 pb-12" onContextMenu={onDesktopContextMenu} suppressHydrationWarning>
        {showIcons &&
          !refreshing &&
          positioned.map(({ icon, x, y }) => <DesktopIcon key={icon.id} icon={icon} x={x} y={y} size={iconSize} />)}
      </div>

      {/* Windows */}
      {windows.map((win) => (
        <Window key={win.id} win={win} />
      ))}

      <SnapAssist />

      {/* Taskbar */}
      <Taskbar />

      <ContextMenu />

      {/* Screen-wide effects from Quick Settings. They sit above everything but ignore the
          pointer, so they tint the picture without getting in the way of clicks. */}
      {nightLight && <div className="pointer-events-none fixed inset-0 z-[20000] bg-[#ff8a00] opacity-20 mix-blend-multiply" />}
      {brightness < 100 && (
        // Never fully black: at 0 the desktop is dim but still usable
        <div className="pointer-events-none fixed inset-0 z-[20000] bg-black" style={{ opacity: (1 - brightness / 100) * 0.7 }} />
      )}
    </div>
  )
}
