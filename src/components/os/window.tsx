"use client"

import { memo, useCallback, useEffect, useMemo, useState, type CSSProperties } from "react"
import { Minus, Square, X, Copy } from "lucide-react"
import { useWindowStore } from "@/store/window-store"
import { useSettingsStore } from "@/store/settings-store"
import { useSystemSounds } from "@/components/os/hooks/use-system-sounds"
import { useIsMobile } from "@/hooks/use-mobile"
import {
  TASKBAR_HEIGHT,
  useConstrainToViewport,
  useWindowInteractions,
  type ResizeEdge,
  type SnapEdge,
} from "@/components/os/hooks/use-window-interactions"
import { AppRenderer } from "@/apps/app-renderer"
import { AppErrorBoundary } from "./app-error-boundary"
import { useContextMenu } from "./context-menu"
import { WindowFrameContext, type WindowFrame } from "./window-frame"
import { apps } from "@/apps/registry"
import type { MenuEntry } from "@/store/context-menu-store"
import { cn } from "@/lib/utils"
import type { WindowState } from "@/types/os"

interface WindowProps {
  win: WindowState
}

const FULL_SCREEN: CSSProperties = {
  top: 0,
  left: 0,
  width: "100%",
  height: `calc(100dvh - ${TASKBAR_HEIGHT}px)`,
}

const SNAP_STYLES: Record<SnapEdge, CSSProperties> = {
  left: { ...FULL_SCREEN, width: "50%" },
  right: { ...FULL_SCREEN, left: "50%", width: "50%" },
  top: FULL_SCREEN,
}

const RESIZE_HANDLES: { edge: ResizeEdge; className: string }[] = [
  { edge: "n", className: "top-0 left-2 right-2 h-1 cursor-n-resize" },
  { edge: "s", className: "bottom-0 left-2 right-2 h-1 cursor-s-resize" },
  { edge: "w", className: "left-0 top-2 bottom-2 w-1 cursor-w-resize" },
  { edge: "e", className: "right-0 top-2 bottom-2 w-1 cursor-e-resize" },
  { edge: "nw", className: "top-0 left-0 h-2 w-2 cursor-nw-resize" },
  { edge: "ne", className: "top-0 right-0 h-2 w-2 cursor-ne-resize" },
  { edge: "sw", className: "bottom-0 left-0 h-2 w-2 cursor-sw-resize" },
  { edge: "se", className: "bottom-0 right-0 h-2 w-2 cursor-se-resize" },
]

function getWindowStyle(
  win: WindowState,
  isMobile: boolean,
  minimizeTarget: { x: number; y: number } | null,
): CSSProperties {
  const zIndex = win.zIndex

  if (isMobile) return { ...FULL_SCREEN, zIndex, borderRadius: 0 }

  if (minimizeTarget) {
    const translateX = minimizeTarget.x - (win.x + win.width / 2)
    const translateY = minimizeTarget.y - (win.y + win.height / 2)
    return {
      top: win.y,
      left: win.x,
      width: win.width,
      height: win.height,
      zIndex,
      transform: `translate(${translateX}px, ${translateY}px) scale(0.1)`,
      opacity: 0,
      transition: "transform 200ms ease-in, opacity 200ms ease-in",
    }
  }

  if (win.isMaximized) return { ...FULL_SCREEN, zIndex, borderRadius: 0 }
  if (win.snapEdge) return { ...SNAP_STYLES[win.snapEdge], zIndex }
  return { top: win.y, left: win.x, width: win.width, height: win.height, zIndex }
}

// Caption buttons use the "subtle" fill: invisible at rest, a faint wash on hover/press
const controlClass =
  "items-center justify-center text-fg hover:bg-subtle-hover active:bg-subtle-pressed active:text-fg-secondary transition-colors duration-100"

function WindowInner({ win }: WindowProps) {
  const closeWindow = useWindowStore((s) => s.closeWindow)
  const minimizeWindow = useWindowStore((s) => s.minimizeWindow)
  const maximizeWindow = useWindowStore((s) => s.maximizeWindow)
  const restoreWindow = useWindowStore((s) => s.restoreWindow)
  const focusWindow = useWindowStore((s) => s.focusWindow)
  const isActive = useWindowStore((s) => s.activeWindowId === win.id)

  const animationsEnabled = useSettingsStore((s) => s.animationsEnabled)
  const { playClose, playMinimize, playMaximize } = useSystemSounds()
  const isMobile = useIsMobile()

  const { isDragging, isResizing, previewSnap, onTitleBarMouseDown, onResizeStart } = useWindowInteractions(
    win,
    isMobile,
  )
  useConstrainToViewport(win, isMobile)

  const [isOpening, setIsOpening] = useState(true)
  const [minimizeTarget, setMinimizeTarget] = useState<{ x: number; y: number } | null>(null)
  const isMinimizing = minimizeTarget !== null

  useEffect(() => {
    if (!animationsEnabled) {
      setIsOpening(false)
      return
    }
    const timer = setTimeout(() => setIsOpening(false), 200)
    return () => clearTimeout(timer)
  }, [animationsEnabled])

  const handleMinimize = useCallback(() => {
    playMinimize()

    if (!animationsEnabled) {
      minimizeWindow(win.id)
      return
    }

    // Animate towards this window's taskbar button, or the middle of the taskbar as a fallback
    const rect = document.querySelector(`[data-window-id="${win.id}"]`)?.getBoundingClientRect()
    setMinimizeTarget(
      rect
        ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
        : { x: window.innerWidth / 2, y: window.innerHeight - 24 },
    )
    setTimeout(() => {
      minimizeWindow(win.id)
      setMinimizeTarget(null)
    }, 200)
  }, [animationsEnabled, minimizeWindow, playMinimize, win.id])

  const handleClose = useCallback(() => {
    playClose()
    closeWindow(win.id)
  }, [closeWindow, playClose, win.id])

  const handleMaximizeToggle = useCallback(() => {
    playMaximize()
    if (win.isMaximized) restoreWindow(win.id)
    else maximizeWindow(win.id)
  }, [maximizeWindow, playMaximize, restoreWindow, win.id, win.isMaximized])

  // Right-click the title bar: the classic Windows "system menu".
  const getTitleBarMenu = useCallback((): MenuEntry[] => {
    const isFloatingNow = !win.isMaximized && !win.snapEdge
    return [
      {
        label: "Restore",
        icon: Copy,
        disabled: isFloatingNow,
        onSelect: () => {
          playMaximize()
          restoreWindow(win.id)
        },
      },
      { label: "Minimize", icon: Minus, onSelect: handleMinimize },
      {
        label: "Maximize",
        icon: Square,
        disabled: win.isMaximized,
        onSelect: () => {
          playMaximize()
          maximizeWindow(win.id)
        },
      },
      { type: "separator" },
      // No "Alt+F4" hint: a web page can't catch it, so pressing it would close the browser.
      { label: "Close", icon: X, onSelect: handleClose },
    ]
  }, [handleClose, handleMinimize, maximizeWindow, playMaximize, restoreWindow, win.id, win.isMaximized, win.snapEdge])

  const onTitleBarContextMenu = useContextMenu(getTitleBarMenu)

  // Minimized windows stay mounted (just hidden) so apps keep their state:
  // unsaved Notepad text, terminal history, the Explorer's current folder.
  const hidden = win.isMinimized && !isMinimizing
  const isFloating = !win.isMaximized && !win.snapEdge
  const canResize = !isMobile && isFloating

  // Apps like Chrome draw their own title bar (its tabs live there). On mobile every window
  // keeps the standard one, which is where the only Close button is.
  const customTitleBar = !!apps[win.appId]?.customTitleBar && !isMobile

  const controls = (
    <div className="window-controls flex items-center shrink-0">
      <button
        onClick={handleMinimize}
        className={cn(controlClass, isMobile ? "hidden" : "flex h-8 w-[46px]")}
        aria-label="Minimize"
      >
        <Minus className="h-4 w-4" strokeWidth={1} />
      </button>
      <button
        onClick={handleMaximizeToggle}
        className={cn(controlClass, isMobile ? "hidden" : "flex h-8 w-[46px]")}
        aria-label={win.isMaximized ? "Restore" : "Maximize"}
      >
        {win.isMaximized || win.snapEdge ? (
          <Copy className="h-3 w-3 rotate-180" strokeWidth={1.25} />
        ) : (
          <Square className="h-2.5 w-2.5" strokeWidth={1.25} />
        )}
      </button>
      <button
        onClick={handleClose}
        className={cn(
          "flex items-center justify-center text-fg transition-colors duration-100",
          isMobile ? "h-11 w-11" : "h-8 w-[46px]",
          "hover:bg-close-hover hover:text-white active:bg-close-hover/90",
        )}
        aria-label="Close"
      >
        <X className="h-4 w-4" strokeWidth={1} />
      </button>
    </div>
  )

  const frame = useMemo<WindowFrame>(
    () => ({
      windowId: win.id,
      isActive,
      customTitleBar,
      onDragStart: onTitleBarMouseDown,
      onToggleMaximize: handleMaximizeToggle,
      onTitleBarContextMenu,
      controls,
      close: handleClose,
    }),
    // `controls` is rebuilt every render; the values it depends on are listed instead
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [win.id, win.isMaximized, win.snapEdge, isActive, customTitleBar, onTitleBarMouseDown, handleMaximizeToggle, onTitleBarContextMenu, handleClose, handleMinimize],
  )

  return (
    <>
      {previewSnap && (
        <div
          className={cn(
            "fixed pointer-events-none z-[9998]",
            // Windows 11 snap preview: a frosted placeholder, inset from the screen edges
            "acrylic border border-stroke-surface rounded-overlay m-2",
            animationsEnabled && "animate-in fade-in zoom-in-95 duration-150",
            previewSnap === "left" && "top-0 left-0 w-[calc(50%-16px)] h-[calc(100dvh-64px)]",
            previewSnap === "right" && "top-0 right-0 w-[calc(50%-16px)] h-[calc(100dvh-64px)]",
            previewSnap === "top" && "top-0 left-0 w-[calc(100%-16px)] h-[calc(100dvh-64px)]",
          )}
        />
      )}

      <div
        role="group"
        aria-label={win.title}
        className={cn(
          "absolute flex flex-col overflow-hidden",
          "border border-stroke-surface",
          // Like Windows 11: the focused window gets Mica and a deep shadow; unfocused
          // windows fall back to a flat solid colour and a shallower shadow.
          isActive ? "mica shadow-window" : "bg-solid-base shadow-window-inactive",
          isFloating && "rounded-overlay",
          hidden && "hidden",
          animationsEnabled && isOpening && "animate-in fade-in zoom-in-[0.98] duration-200",
          // No transitions while dragging or resizing, for performance
          !isDragging && !isResizing && !isMinimizing && "transition-shadow duration-200",
        )}
        style={getWindowStyle(win, isMobile, minimizeTarget)}
        onMouseDown={() => {
          if (!isActive) focusWindow(win.id)
        }}
      >
        {/* Title bar */}
        {!customTitleBar && (
          <div
            className={cn(
              "window-titlebar flex items-center justify-between select-none shrink-0",
              // No background of its own: the window's Mica runs through the title bar
              isMobile ? "h-11" : "h-8",
            )}
            onMouseDown={onTitleBarMouseDown}
            onDoubleClick={handleMaximizeToggle}
            onContextMenu={onTitleBarContextMenu}
          >
            <div className="flex items-center gap-3 pl-3 pr-2 min-w-0">
              <img src={win.icon} alt="" className="h-4 w-4 object-contain shrink-0" />
              <span className={cn("text-caption truncate", isActive ? "text-fg" : "text-fg-tertiary")}>{win.title}</span>
            </div>

            {controls}
          </div>
        )}

        {/* Content */}
        <div className="flex-1 overflow-hidden">
          <WindowFrameContext.Provider value={frame}>
            <AppErrorBoundary appTitle={win.title} onClose={handleClose}>
              <AppRenderer appId={win.appId} windowId={win.id} payload={win.payload} />
            </AppErrorBoundary>
          </WindowFrameContext.Provider>
        </div>

        {canResize &&
          RESIZE_HANDLES.map(({ edge, className }) => (
            <div
              key={edge}
              className={cn("absolute", className)}
              onMouseDown={(e) => onResizeStart(e, edge)}
            />
          ))}
      </div>
    </>
  )
}

// Only the window that actually changed re-renders while another one is dragged
export const Window = memo(WindowInner)