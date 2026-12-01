"use client"

import type React from "react"

import { useState, useRef, useEffect, useCallback } from "react"
import { useWindowStore } from "@/store/window-store"
import { useSystemSounds } from "@/components/os/hooks/use-system-sounds"
import { StartMenu, type StartMenuRef } from "./start-menu"
import { pinnedApps, apps } from "@/apps/registry"
import { useStartMenu } from "@/components/os/hooks/use-start-menu"
import { cn } from "@/lib/utils"
import { Search, ChevronUp, Wifi, Volume2, BatteryMedium, X, Monitor, Settings, FolderOpen, Terminal } from "lucide-react"
import { useContextMenu } from "./context-menu"
import { CalendarFlyout, QuickSettings } from "./taskbar-flyouts"
import type { MenuEntry } from "@/store/context-menu-store"
import type { AppDefinition } from "@/types/os"

// Every taskbar button: a 40px rounded square that is transparent until hovered
const buttonClass =
  "flex h-10 items-center justify-center rounded-control outline-none transition-colors duration-100 hover:bg-subtle-hover active:bg-subtle-pressed focus-fluent"

function Clock() {
  // null until mounted: the server doesn't know the visitor's time zone, so rendering a
  // time there would not match what the browser renders (a "hydration mismatch").
  const [time, setTime] = useState<Date | null>(null)

  useEffect(() => {
    setTime(new Date())
    const timer = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  if (!time) return null

  return (
    <div className="flex flex-col items-end text-caption text-fg">
      <span>{time.toLocaleTimeString([], { hour: "numeric", minute: "2-digit", hour12: true })}</span>
      <span>{`${time.getMonth() + 1}/${time.getDate()}/${time.getFullYear()}`}</span>
    </div>
  )
}

function Tooltip({ children, label }: { children: React.ReactNode; label: string }) {
  const [show, setShow] = useState(false)

  return (
    <div className="relative" onMouseEnter={() => setShow(true)} onMouseLeave={() => setShow(false)} suppressHydrationWarning>
      {children}
      {show && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 px-2 py-1 acrylic text-fg text-caption rounded-control whitespace-nowrap border border-stroke-flyout shadow-tooltip pointer-events-none z-[10000]">
          {label}
        </div>
      )}
    </div>
  )
}

/** The Windows 11 Start logo: four flat squares in the accent colour. */
function StartLogo() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6 fill-brand" aria-hidden="true">
      <rect x="2" y="2" width="9.5" height="9.5" rx="0.75" />
      <rect x="12.5" y="2" width="9.5" height="9.5" rx="0.75" />
      <rect x="2" y="12.5" width="9.5" height="9.5" rx="0.75" />
      <rect x="12.5" y="12.5" width="9.5" height="9.5" rx="0.75" />
    </svg>
  )
}

function TaskbarIconButton({
  onClick,
  onContextMenu,
  label,
  isActive,
  hasIndicator,
  children,
  className,
  dataWindowId,
}: {
  onClick: () => void
  onContextMenu?: React.MouseEventHandler<HTMLButtonElement>
  label: string
  isActive?: boolean
  hasIndicator?: boolean
  children: React.ReactNode
  className?: string
  dataWindowId?: string
}) {
  return (
    <Tooltip label={label}>
      <button
        onClick={onClick}
        onContextMenu={onContextMenu}
        data-window-id={dataWindowId}
        className={cn(buttonClass, "relative w-10 shrink-0", isActive && "bg-subtle-hover", className)}
        aria-label={label}
      >
        {children}
        {hasIndicator && (
          <div
            className={cn(
              // Windows 11 running indicator: a short pill that widens and takes the
              // accent colour when the app is focused
              "absolute bottom-0 left-1/2 h-[3px] -translate-x-1/2 rounded-full transition-all duration-200 ease-fluent-decelerate",
              isActive ? "w-4 bg-brand" : "w-1.5 bg-fg-tertiary",
            )}
          />
        )}
      </button>
    </Tooltip>
  )
}

/** Right-click menu for one taskbar app button (pinned app or open window). */
function useTaskbarAppMenu(app: AppDefinition | undefined, windowIds: string[]) {
  const { playClose } = useSystemSounds()
  const getItems = (): MenuEntry[] => {
    const { openWindow, closeWindow } = useWindowStore.getState()
    const items: MenuEntry[] = []
    // Like a Windows jump list: the app's name launches (or focuses) it
    if (app) items.push({ label: app.title, onSelect: () => openWindow(app) })
    if (windowIds.length > 0) {
      if (items.length) items.push({ type: "separator" })
      items.push({
        label: windowIds.length > 1 ? "Close all windows" : "Close window",
        icon: X,
        onSelect: () => {
          playClose()
          windowIds.forEach(closeWindow)
        },
      })
    }
    return items
  }
  return useContextMenu(getItems)
}

function PinnedAppButton(props: Omit<React.ComponentProps<typeof TaskbarIconButton>, "onContextMenu"> & {
  app: AppDefinition
  windowIds: string[]
}) {
  const { app, windowIds, ...rest } = props
  return <TaskbarIconButton {...rest} onContextMenu={useTaskbarAppMenu(app, windowIds)} />
}

function WindowButton(props: Omit<React.ComponentProps<typeof TaskbarIconButton>, "onContextMenu"> & {
  appId: string
  windowId: string
}) {
  const { appId, windowId, ...rest } = props
  return <TaskbarIconButton {...rest} onContextMenu={useTaskbarAppMenu(apps[appId], [windowId])} />
}

export function Taskbar() {
  const { windows, activeWindowId, focusWindow, minimizeWindow, openWindow } = useWindowStore()
  const minimizeAll = useWindowStore((s) => s.minimizeAll)
  const { isOpen: startMenuOpen, open: openStartMenu, toggle: toggleStartMenu, close: closeStartMenu, menuRef } = useStartMenu()
  const { playClick } = useSystemSounds()
  const startMenuRef = useRef<StartMenuRef>(null)
  // Only one flyout is open at a time, so one piece of state covers both
  const [flyout, setFlyout] = useState<"quick" | "calendar" | null>(null)
  const closeFlyout = useCallback(() => setFlyout(null), [])

  // Start focuses its own search box when it opens; if it's already open, focus it directly.
  const openSearch = () => {
    if (startMenuOpen) startMenuRef.current?.focusSearch()
    else openStartMenu()
  }

  // Right-click on empty taskbar space
  const onTaskbarContextMenu = useContextMenu(() => [
    { label: "Show the desktop", icon: Monitor, onSelect: minimizeAll },
    { type: "separator" },
    { label: "Taskbar settings", icon: Settings, onSelect: () => openWindow(apps.settings) },
  ])

  // Right-click on Start: a cut-down version of the Windows "Win+X" power-user menu
  const onStartContextMenu = useContextMenu(() => [
    { label: "Terminal", icon: Terminal, onSelect: () => openWindow(apps.terminal) },
    { type: "separator" },
    { label: "Settings", icon: Settings, onSelect: () => openWindow(apps.settings) },
    { label: "File Explorer", icon: FolderOpen, onSelect: () => openWindow(apps["file-explorer"]) },
    { label: "Search", icon: Search, onSelect: openSearch },
    { type: "separator" },
    { label: "Desktop", icon: Monitor, onSelect: minimizeAll },
  ])

  const handleTaskbarItemClick = (windowId: string, isMinimized: boolean) => {
    playClick()
    if (activeWindowId === windowId && !isMinimized) {
      minimizeWindow(windowId)
    } else {
      focusWindow(windowId)
    }
  }

  const handlePinnedAppClick = (appId: string) => {
    playClick()
    const existingWindow = windows.find((w) => w.appId === appId)
    if (existingWindow) {
      if (activeWindowId === existingWindow.id && !existingWindow.isMinimized) {
        minimizeWindow(existingWindow.id)
      } else {
        focusWindow(existingWindow.id)
      }
    } else {
      const app = apps[appId]
      if (app) {
        openWindow(app)
      }
    }
    closeStartMenu()
  }

  const getWindowIdForApp = (appId: string) => {
    const win = windows.find((w) => w.appId === appId)
    return win?.id
  }

  return (
    <>
      <StartMenu ref={startMenuRef} divRef={menuRef} isOpen={startMenuOpen} onClose={closeStartMenu} />
      {flyout === "quick" && <QuickSettings onClose={closeFlyout} />}
      {flyout === "calendar" && <CalendarFlyout onClose={closeFlyout} />}

      {/* Three columns, 1fr | auto | 1fr: the equal outer columns keep the middle one
          centred on the screen no matter how wide the system tray is. */}
      <div
        data-taskbar
        onContextMenu={onTaskbarContextMenu}
        className="fixed bottom-0 left-0 right-0 z-[9999] grid h-12 grid-cols-[1fr_auto_1fr] items-center mica-alt border-t border-divider text-fg text-caption select-none"
        suppressHydrationWarning
      >
        {/* Left: empty (Windows 11 puts Widgets here) */}
        <div />

        {/* Centre: Start, Search, pinned and running apps */}
        <div className="flex min-w-0 items-center gap-1 px-2">
          <Tooltip label="Start">
            <button
              data-start-button
              onContextMenu={onStartContextMenu}
              onClick={() => {
                playClick()
                toggleStartMenu()
              }}
              className={cn(buttonClass, "w-10 shrink-0", startMenuOpen && "bg-subtle-hover")}
              aria-label="Start"
              aria-expanded={startMenuOpen}
            >
              <StartLogo />
            </button>
          </Tooltip>

          {/* Search pill: opens Start with the cursor in its search box */}
          <button
            data-search-button
            onClick={() => {
              playClick()
              openSearch()
            }}
            className="hidden h-8 w-[200px] shrink-0 items-center gap-2 rounded-full border border-stroke-control bg-control px-3 text-body text-fg-secondary outline-none transition-colors duration-100 hover:bg-control-hover active:bg-control-pressed focus-fluent xl:flex"
          >
            <Search className="h-4 w-4 shrink-0" />
            Search
          </button>

          {pinnedApps.map((app) => {
            const appWindows = windows.filter((w) => w.appId === app.id)
            const hasOpenWindows = appWindows.length > 0
            const isActive = appWindows.some((w) => w.id === activeWindowId && !w.isMinimized)

            return (
              <PinnedAppButton
                key={app.id}
                app={app}
                windowIds={appWindows.map((w) => w.id)}
                onClick={() => handlePinnedAppClick(app.id)}
                label={app.title}
                isActive={isActive}
                hasIndicator={hasOpenWindows}
                dataWindowId={getWindowIdForApp(app.id)}
              >
                <img src={app.icon || "/icons/system/placeholder.svg"} alt="" className="h-6 w-6 object-contain" draggable={false} />
              </PinnedAppButton>
            )
          })}

          {windows
            .filter((win) => !pinnedApps.some((p) => p.id === win.appId))
            .map((win) => {
              const isActive = activeWindowId === win.id && !win.isMinimized

              return (
                <WindowButton
                  key={win.id}
                  appId={win.appId}
                  windowId={win.id}
                  onClick={() => handleTaskbarItemClick(win.id, win.isMinimized)}
                  label={win.title}
                  isActive={isActive}
                  hasIndicator={true}
                  dataWindowId={win.id}
                >
                  <img src={win.icon || "/icons/system/placeholder.svg"} alt="" className="h-6 w-6 object-contain" draggable={false} />
                </WindowButton>
              )
            })}
        </div>

        {/* Right: system tray */}
        <div className="flex h-full items-center justify-end gap-1" suppressHydrationWarning>
          <button aria-label="Show hidden icons" className={cn(buttonClass, "w-8")}>
            <ChevronUp className="h-4 w-4" strokeWidth={1.5} />
          </button>

          {/* Network, volume and battery share one button in Windows 11 (it opens Quick Settings) */}
          <button
            data-flyout-toggle
            aria-label="Network, volume, battery"
            aria-expanded={flyout === "quick"}
            onClick={() => setFlyout(flyout === "quick" ? null : "quick")}
            className={cn(buttonClass, "gap-2 px-2", flyout === "quick" && "bg-subtle-hover")}
          >
            <Wifi className="h-4 w-4" strokeWidth={1.5} />
            <Volume2 className="h-4 w-4" strokeWidth={1.5} />
            <BatteryMedium className="h-4 w-4" strokeWidth={1.5} />
          </button>

          <button
            data-flyout-toggle
            aria-label="Date and time"
            aria-expanded={flyout === "calendar"}
            onClick={() => setFlyout(flyout === "calendar" ? null : "calendar")}
            className={cn(buttonClass, "px-2", flyout === "calendar" && "bg-subtle-hover")}
          >
            <Clock />
          </button>

          {/* Show desktop: the sliver at the far edge */}
          <button
            aria-label="Show desktop"
            title="Show desktop"
            onClick={minimizeAll}
            className="ml-1 h-full w-2 border-l border-transparent outline-none transition-colors duration-100 hover:border-divider hover:bg-subtle-hover"
          />
        </div>
      </div>
    </>
  )
}
