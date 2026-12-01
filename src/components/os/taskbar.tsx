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
    <div className="flex flex-col items-center justify-center text-[11px] leading-tight text-white/90 font-sans tracking-tight select-none">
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
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1 bg-[#2d2d2d] text-white/90 text-[11px] rounded-[2px] whitespace-nowrap border border-white/10 shadow-lg pointer-events-none z-[10000]">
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
          "relative flex h-full w-12 items-center justify-center transition-colors duration-75 shrink-0",
          "hover:bg-white/10 active:bg-white/20",
          isActive && "bg-white/10",
          className,
        )}
        aria-label={label}
      >
        {children}
        {hasIndicator && (
          <div
            className={cn(
              "absolute bottom-0 left-1 right-1 h-[2px] transition-all",
              isActive ? "bg-[#0078d7]" : "bg-white/50",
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
        className="fixed bottom-0 left-0 right-0 h-10 bg-[#10141d] border-t border-white/5 flex items-center justify-between z-[9999] select-none text-white text-xs"
        suppressHydrationWarning
      >
        {/* Left Section: Start + Search + Cortana + Task View + Apps */}
        <div className="flex items-center h-full flex-1 min-w-0" suppressHydrationWarning>
          
          {/* Windows Start Button */}
          <button
            data-start-button
            onContextMenu={onStartContextMenu}
            onClick={() => {
              playClick()
              toggleStartMenu()
            }}
            className={cn(
              "flex h-full w-12 items-center justify-center transition-colors hover:bg-white/10 active:bg-white/20 shrink-0",
              startMenuOpen && "bg-[#0078d7]"
            )}
            aria-label="Start"
          >
            <img 
              src="/icons/system/windows-logo-white.png" 
              alt="Start" 
              className="h-4 w-4 object-contain" 
            />
          </button>

          {/* Windows 10 White Search Input Box */}
          <div className="hidden sm:flex items-center h-full w-[240px] bg-white text-slate-800 px-3 gap-2 shrink-0">
            <Search className="h-4 w-4 text-slate-500 shrink-0" />
            <input
              type="text"
              placeholder="Type here to search"
              onFocus={() => {
                if (!startMenuOpen) {
                  toggleStartMenu()
                  setTimeout(() => {
                    startMenuRef.current?.focusSearch()
                  }, 50)
                }
              }}
              className="bg-transparent border-none outline-none text-xs text-slate-800 placeholder-slate-500 w-full font-normal"
            />
          </div>

          {/* Cortana Icon Button */}
          <button 
            aria-label="Cortana"
            onClick={playClick}
            className="flex h-full w-10 items-center justify-center hover:bg-white/10 transition-colors shrink-0"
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
            className="flex h-full w-10 items-center justify-center hover:bg-white/10 transition-colors shrink-0"
          >
            <svg viewBox="0 0 16 16" className="h-4 w-4 fill-white">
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
        <div className="flex items-center h-full shrink-0 gap-0.5 px-1" suppressHydrationWarning>
          
          <button aria-label="Show hidden icons" className="h-full px-1.5 hover:bg-white/10 transition-colors flex items-center justify-center">
            <ChevronUp className="h-3.5 w-3.5 text-white/90" />
          </button>

          <button aria-label="Wi-Fi" className="h-full px-1.5 hover:bg-white/10 transition-colors flex items-center justify-center">
            <Wifi className="h-3.5 w-3.5 text-white/90" />
          </button>

          <button aria-label="Volume" className="h-full px-1.5 hover:bg-white/10 transition-colors flex items-center justify-center">
            <Volume2 className="h-3.5 w-3.5 text-white/90" />
          </button>

          <button aria-label="Battery" className="h-full px-1.5 hover:bg-white/10 transition-colors flex items-center justify-center">
            <Battery className="h-3.5 w-3.5 text-white/90" />
          </button>

          {/* Clock */}
          <div className="h-full px-2 hover:bg-white/10 transition-colors flex items-center justify-center cursor-default">
            <ClockStandard />
          </div>

          {/* Action Center / Notifications */}
          <button aria-label="Action Center" className="h-full px-2 hover:bg-white/10 transition-colors flex items-center justify-center">
            <MessageSquare className="h-3.5 w-3.5 text-white/90" />
          </button>

          {/* Show Desktop Sliver */}
          <div 
            title="Peek at desktop"
            className="h-full w-[4px] border-l border-white/20 hover:bg-white/30 transition-colors cursor-pointer ml-0.5"
          />
        </div>

      </div>
    </>
  )
}