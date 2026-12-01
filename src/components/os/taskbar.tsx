"use client"

import type React from "react"

import { useState, useRef, useEffect } from "react"
import { useWindowStore } from "@/store/window-store"
import { useSystemSounds } from "@/components/os/hooks/use-system-sounds"
import { StartMenu, type StartMenuRef } from "./start-menu"
import { pinnedApps, apps } from "@/apps/registry"
import { useStartMenu } from "@/components/os/hooks/use-start-menu"
import { cn } from "@/lib/utils"
import { Search, ChevronUp, Wifi, Volume2, Battery, MessageSquare, X, Monitor, Settings, FolderOpen, Terminal } from "lucide-react"
import { useContextMenu } from "./context-menu"
import type { MenuEntry } from "@/store/context-menu-store"
import type { AppDefinition } from "@/types/os"

function ClockStandard() {
  const [time, setTime] = useState<Date | null>(null)

  useEffect(() => {
    setTime(new Date())
    const timer = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  if (!time) return null

  const timeString = time.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  })

  const dateString = `${time.getMonth() + 1}/${time.getDate()}/${time.getFullYear()}`

  return (
    <div className="flex flex-col items-end justify-center text-caption text-fg select-none">
      <span>{timeString}</span>
      <span>{dateString}</span>
    </div>
  )
}

function Tooltip({ children, label }: { children: React.ReactNode; label: string }) {
  const [show, setShow] = useState(false)

  return (
    <div className="relative h-full" onMouseEnter={() => setShow(true)} onMouseLeave={() => setShow(false)} suppressHydrationWarning>
      {children}
      {show && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 acrylic text-fg text-caption rounded-control whitespace-nowrap border border-stroke-flyout shadow-tooltip pointer-events-none z-[10000]">
          {label}
        </div>
      )}
    </div>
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
        className={cn(
          "relative flex h-10 w-10 mx-0.5 items-center justify-center rounded-control transition-colors duration-100 shrink-0",
          "hover:bg-subtle-hover active:bg-subtle-pressed",
          isActive && "bg-subtle-hover",
          className,
        )}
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
  const { isOpen: startMenuOpen, toggle: toggleStartMenu, close: closeStartMenu, menuRef } = useStartMenu()
  const { playClick } = useSystemSounds()
  const startMenuRef = useRef<StartMenuRef>(null)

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
    {
      label: "Search",
      icon: Search,
      onSelect: () => {
        if (!startMenuOpen) toggleStartMenu()
        setTimeout(() => startMenuRef.current?.focusSearch(), 50)
      },
    },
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

      <div 
        data-taskbar
        onContextMenu={(e) => {
          // Text fields (the search box) keep the browser's own Cut/Copy/Paste menu
          if ((e.target as HTMLElement).closest("input, textarea")) return
          onTaskbarContextMenu(e)
        }}
        className="fixed bottom-0 left-0 right-0 h-12 mica-alt border-t border-divider flex items-center justify-between z-[9999] select-none text-fg text-caption"
        suppressHydrationWarning
      >
        {/* Left Section: Start + Search + Cortana + Task View + Apps */}
        <div className="flex items-center h-full flex-1 min-w-0 pl-1" suppressHydrationWarning>
          
          {/* Windows Start Button */}
          <button
            data-start-button
            onContextMenu={onStartContextMenu}
            onClick={() => {
              playClick()
              toggleStartMenu()
            }}
            className={cn(
              "flex h-10 w-10 mx-0.5 items-center justify-center rounded-control transition-colors duration-100 shrink-0",
              "hover:bg-subtle-hover active:bg-subtle-pressed",
              startMenuOpen && "bg-subtle-hover"
            )}
            aria-label="Start"
          >
            <img 
              src="/icons/system/windows-logo-white.png" 
              alt="Start" 
              className="h-4 w-4 object-contain" 
            />
          </button>

          {/* Search box: the Windows 11 pill */}
          <div className="hidden sm:flex items-center h-8 w-[220px] mx-1 rounded-full bg-control border border-stroke-control hover:bg-control-hover focus-within:bg-control-input-active px-3 gap-2 shrink-0 transition-colors duration-100">
            <Search className="h-4 w-4 text-fg-secondary shrink-0" />
            <input
              type="text"
              placeholder="Search"
              onFocus={() => {
                if (!startMenuOpen) {
                  toggleStartMenu()
                  setTimeout(() => {
                    startMenuRef.current?.focusSearch()
                  }, 50)
                }
              }}
              className="bg-transparent border-none outline-none text-body text-fg placeholder:text-fg-secondary w-full"
            />
          </div>

          {/* Cortana Icon Button */}
          <button 
            aria-label="Cortana"
            onClick={playClick}
            className="flex h-10 w-10 mx-0.5 items-center justify-center rounded-control hover:bg-subtle-hover active:bg-subtle-pressed transition-colors duration-100 shrink-0"
          >
            <img 
              src="/icons/system/cortana.png" 
              alt="Cortana" 
              className="h-4 w-4 object-contain" 
            />
          </button>

          {/* Task View Icon Button */}
          <button 
            aria-label="Task View"
            onClick={playClick}
            className="flex h-10 w-10 mx-0.5 items-center justify-center rounded-control hover:bg-subtle-hover active:bg-subtle-pressed transition-colors duration-100 shrink-0"
          >
            <svg viewBox="0 0 16 16" className="h-4 w-4 fill-fg">
              <path d="M1 2.5A1.5 1.5 0 0 1 2.5 1h11A1.5 1.5 0 0 1 15 2.5v11a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 1 13.5v-11zM2.5 2a.5.5 0 0 0-.5.5v11a.5.5 0 0 0 .5.5h11a.5.5 0 0 0 .5-.5v-11a.5.5 0 0 0-.5-.5h-11z" />
              <path d="M4 4h3v8H4V4zm5 0h3v8H9V4z" />
            </svg>
          </button>

          {/* App Icons Container */}
          <div className="flex h-full items-center overflow-x-auto">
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
                  <img src={app.icon || "/icons/system/placeholder.svg"} alt={app.title} className="h-5 w-5 object-contain" />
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
                    <img src={win.icon || "/icons/system/placeholder.svg"} alt={win.title} className="h-5 w-5 object-contain" />
                  </WindowButton>
                )
              })}
          </div>
        </div>

        {/* Right Section: System Tray */}
        <div className="flex items-center h-full shrink-0 gap-0.5 pl-1" suppressHydrationWarning>
          
          <button aria-label="Show hidden icons" className="h-10 px-2 rounded-control hover:bg-subtle-hover active:bg-subtle-pressed transition-colors duration-100 flex items-center justify-center">
            <ChevronUp className="h-3.5 w-3.5 text-fg" />
          </button>

          <button aria-label="Wi-Fi" className="h-10 px-2 rounded-control hover:bg-subtle-hover active:bg-subtle-pressed transition-colors duration-100 flex items-center justify-center">
            <Wifi className="h-3.5 w-3.5 text-fg" />
          </button>

          <button aria-label="Volume" className="h-10 px-2 rounded-control hover:bg-subtle-hover active:bg-subtle-pressed transition-colors duration-100 flex items-center justify-center">
            <Volume2 className="h-3.5 w-3.5 text-fg" />
          </button>

          <button aria-label="Battery" className="h-10 px-2 rounded-control hover:bg-subtle-hover active:bg-subtle-pressed transition-colors duration-100 flex items-center justify-center">
            <Battery className="h-3.5 w-3.5 text-fg" />
          </button>

          {/* Clock */}
          <div className="h-10 px-2 rounded-control hover:bg-subtle-hover transition-colors duration-100 flex items-center justify-center cursor-default">
            <ClockStandard />
          </div>

          {/* Action Center / Notifications */}
          <button aria-label="Action Center" className="h-10 px-2 rounded-control hover:bg-subtle-hover active:bg-subtle-pressed transition-colors duration-100 flex items-center justify-center">
            <MessageSquare className="h-3.5 w-3.5 text-fg" />
          </button>

          {/* Show Desktop Sliver */}
          <div 
            title="Peek at desktop"
            className="h-full w-[6px] border-l border-divider hover:bg-subtle-hover transition-colors cursor-pointer ml-1"
          />
        </div>

      </div>
    </>
  )
}