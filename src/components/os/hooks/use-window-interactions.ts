"use client"

import { useCallback, useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from "react"
import { useWindowStore } from "@/store/window-store"
import type { SnapEdge, WindowState } from "@/types/os"

export const TASKBAR_HEIGHT = 48
/**
 * How close to a screen edge the cursor must be to trigger a snap. Small is fine: while the
 * button is held, browsers keep reporting the cursor after it leaves the page (as negative
 * or too-large coordinates), so flicking past the edge still counts.
 */
const SNAP_THRESHOLD = 6
/** Along an edge, this much at each end counts as a corner (quarter snap) */
const CORNER_SIZE = 120
/** The mouse must move this far before a press on the title bar becomes a drag */
const DRAG_THRESHOLD = 4

export type ResizeEdge = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw"
export type { SnapEdge }
/** Where a dragged window will land if released now */
export type SnapTarget = SnapEdge | "maximize"

/**
 * Windows 11's drag-to-snap zones, read from the cursor (not the window's edge, so it works
 * however wide the window is): top edge maximizes, side edges snap to a half, and the ends
 * of an edge snap to a quarter.
 */
export function snapTargetAt(x: number, y: number, viewportWidth: number, viewportHeight: number): SnapTarget | null {
  const atLeft = x <= SNAP_THRESHOLD
  const atRight = x >= viewportWidth - SNAP_THRESHOLD
  const atTop = y <= SNAP_THRESHOLD
  const nearTop = y <= CORNER_SIZE
  const nearBottom = y >= viewportHeight - CORNER_SIZE

  if (atLeft) return nearTop ? "top-left" : nearBottom ? "bottom-left" : "left"
  if (atRight) return nearTop ? "top-right" : nearBottom ? "bottom-right" : "right"
  if (atTop) {
    if (x <= CORNER_SIZE) return "top-left"
    if (x >= viewportWidth - CORNER_SIZE) return "top-right"
    return "maximize"
  }
  return null
}

interface DragSession {
  /** Where the press started; until the mouse moves DRAG_THRESHOLD px it's still just a click */
  startX: number
  startY: number
  started: boolean
  /** Cursor position inside the window, as a fraction, used when a maximized/snapped window restores */
  fractionX: number
  offsetY: number
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)

interface ResizeSession {
  edge: ResizeEdge
  x: number
  y: number
  width: number
  height: number
  winX: number
  winY: number
}

/**
 * Drag, resize and edge-snap behaviour for one window.
 * Gesture data lives in refs and the latest window is read through a ref, so the
 * document listeners are attached once per gesture instead of on every pixel moved.
 */
export function useWindowInteractions(win: WindowState, isMobile: boolean) {
  const focusWindow = useWindowStore((s) => s.focusWindow)
  const restoreWindow = useWindowStore((s) => s.restoreWindow)
  const snapWindow = useWindowStore((s) => s.snapWindow)
  const maximizeWindow = useWindowStore((s) => s.maximizeWindow)
  const closeSnapAssist = useWindowStore((s) => s.closeSnapAssist)
  const updateWindowPosition = useWindowStore((s) => s.updateWindowPosition)
  const updateWindowSize = useWindowStore((s) => s.updateWindowSize)

  const winRef = useRef(win)
  useEffect(() => {
    winRef.current = win
  })

  const dragRef = useRef<DragSession | null>(null)
  const resizeRef = useRef<ResizeSession | null>(null)
  const snapRef = useRef<SnapTarget | null>(null)

  const [isDragging, setIsDragging] = useState(false)
  const [isResizing, setIsResizing] = useState(false)
  const [previewSnap, setPreviewSnapState] = useState<SnapTarget | null>(null)

  const setPreviewSnap = useCallback((edge: SnapTarget | null) => {
    if (snapRef.current === edge) return
    snapRef.current = edge
    setPreviewSnapState(edge)
  }, [])

  useEffect(() => {
    if (!isDragging && !isResizing) return

    const onMove = (e: MouseEvent) => {
      const w = winRef.current
      const viewportWidth = window.innerWidth
      const viewportHeight = window.innerHeight - TASKBAR_HEIGHT

      const d = dragRef.current
      if (isDragging && d) {
        if (!d.started) {
          if (Math.hypot(e.clientX - d.startX, e.clientY - d.startY) < DRAG_THRESHOLD) return
          d.started = true
          closeSnapAssist()
          // Only now does a maximized or snapped window pop back to its normal size, so a plain
          // click (or the first half of a double-click) on its title bar leaves it alone.
          if (w.isMaximized || w.snapEdge) restoreWindow(w.id)
        }

        // The window always follows the cursor, even over a snap zone, like Windows does.
        // w.width/height are the floating size (snapping and maximizing never change them), and
        // the fraction keeps the cursor over the same spot of the title bar after a restore.
        const { width, height } = w
        updateWindowPosition(
          w.id,
          clamp(e.clientX - d.fractionX * width, 0, Math.max(0, viewportWidth - width)),
          clamp(e.clientY - d.offsetY, 0, Math.max(0, viewportHeight - height)),
        )
        setPreviewSnap(snapTargetAt(e.clientX, e.clientY, viewportWidth, viewportHeight))
      }

      const r = resizeRef.current
      if (isResizing && r) {
        const deltaX = e.clientX - r.x
        const deltaY = e.clientY - r.y
        let width = r.width
        let height = r.height
        let x = r.winX
        let y = r.winY

        if (r.edge.includes("e")) width = Math.max(w.minWidth, r.width + deltaX)
        if (r.edge.includes("w")) {
          width = Math.max(w.minWidth, r.width - deltaX)
          x = r.winX + (r.width - width)
        }
        if (r.edge.includes("s")) height = Math.max(w.minHeight, r.height + deltaY)
        if (r.edge.includes("n")) {
          height = Math.max(w.minHeight, r.height - deltaY)
          y = r.winY + (r.height - height)
        }

        width = Math.min(width, viewportWidth)
        height = Math.min(height, viewportHeight)
        x = clamp(x, 0, Math.max(0, viewportWidth - width))
        y = clamp(y, 0, Math.max(0, viewportHeight - height))

        updateWindowSize(w.id, width, height)
        if (r.edge.includes("w") || r.edge.includes("n")) updateWindowPosition(w.id, x, y)
      }
    }

    const onUp = () => {
      const target = snapRef.current
      if (isDragging && dragRef.current?.started && target) {
        if (target === "maximize") maximizeWindow(winRef.current.id)
        else snapWindow(winRef.current.id, target, { assist: true })
      }
      dragRef.current = null
      resizeRef.current = null
      setPreviewSnap(null)
      setIsDragging(false)
      setIsResizing(false)
    }

    document.addEventListener("mousemove", onMove)
    document.addEventListener("mouseup", onUp)
    document.body.style.userSelect = "none"
    return () => {
      document.removeEventListener("mousemove", onMove)
      document.removeEventListener("mouseup", onUp)
      document.body.style.userSelect = ""
    }
  }, [isDragging, isResizing, setPreviewSnap, snapWindow, maximizeWindow, restoreWindow, closeSnapAssist, updateWindowPosition, updateWindowSize])

  const onTitleBarMouseDown = useCallback(
    (e: ReactMouseEvent) => {
      if (isMobile) return
      if ((e.target as HTMLElement).closest(".window-controls")) return
      // Only the left button drags. Right-click opens the title bar menu, so it must
      // not start a drag (or un-maximize the window, which it used to).
      if (e.button !== 0) {
        focusWindow(win.id)
        return
      }
      e.preventDefault()
      focusWindow(win.id)

      // Measure the window as drawn (maximized and snapped windows are sized by CSS, not by
      // win.x/width), and remember where in it the cursor is.
      const frame = (e.currentTarget as HTMLElement).closest<HTMLElement>("[data-window-frame]")
      const rect = frame?.getBoundingClientRect() ?? { left: win.x, top: win.y, width: win.width }
      dragRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        started: false,
        fractionX: rect.width > 0 ? (e.clientX - rect.left) / rect.width : 0.5,
        offsetY: e.clientY - rect.top,
      }
      setIsDragging(true)
    },
    [focusWindow, isMobile, win],
  )

  const onResizeStart = useCallback(
    (e: ReactMouseEvent, edge: ResizeEdge) => {
      if (e.button !== 0) return
      e.preventDefault()
      e.stopPropagation()
      focusWindow(win.id)
      resizeRef.current = {
        edge,
        x: e.clientX,
        y: e.clientY,
        width: win.width,
        height: win.height,
        winX: win.x,
        winY: win.y,
      }
      setIsResizing(true)
    },
    [focusWindow, win],
  )

  return { isDragging, isResizing, previewSnap, onTitleBarMouseDown, onResizeStart }
}

/** Keeps a floating window inside the viewport, including after the browser is resized. */
export function useConstrainToViewport(win: WindowState, isMobile: boolean) {
  const updateWindowPosition = useWindowStore((s) => s.updateWindowPosition)
  const updateWindowSize = useWindowStore((s) => s.updateWindowSize)

  const winRef = useRef(win)
  useEffect(() => {
    winRef.current = win
  })

  const skip = isMobile || win.isMaximized || win.snapEdge !== null || win.isMinimized

  useEffect(() => {
    if (skip) return

    const constrain = () => {
      const w = winRef.current
      const viewportWidth = window.innerWidth
      const viewportHeight = window.innerHeight - TASKBAR_HEIGHT

      const width = Math.min(w.width, viewportWidth)
      const height = Math.min(w.height, viewportHeight)
      const x = clamp(w.x, 0, Math.max(0, viewportWidth - width))
      const y = clamp(w.y, 0, Math.max(0, viewportHeight - height))

      if (width !== w.width || height !== w.height) updateWindowSize(w.id, width, height)
      if (x !== w.x || y !== w.y) updateWindowPosition(w.id, x, y)
    }

    constrain()
    window.addEventListener("resize", constrain)
    return () => window.removeEventListener("resize", constrain)
  }, [skip, updateWindowPosition, updateWindowSize])
}
