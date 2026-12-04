"use client"

import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react"
import { createPortal } from "react-dom"
import { useWindowStore } from "@/store/window-store"
import { useSettingsStore } from "@/store/settings-store"
import { TASKBAR_HEIGHT, type SnapTarget } from "@/components/os/hooks/use-window-interactions"
import { cn } from "@/lib/utils"
import type { SnapEdge } from "@/types/os"

// Windows 11 snapping, in three parts:
//   SnapPreview        the frosted placeholder shown while you drag a window over a snap zone
//   SnapLayoutsFlyout  the layout picker that drops down when you hover the maximize button
//   SnapAssist         after snapping to one half, the other half offers your remaining windows

const SCREEN_HEIGHT = `calc(100dvh - ${TASKBAR_HEIGHT}px)`
const HALF_HEIGHT = `calc((100dvh - ${TASKBAR_HEIGHT}px) / 2)`

/** Where each zone sits on screen. Percentages, so snapped windows follow browser resizes for free. */
export const ZONE_STYLES: Record<SnapTarget, CSSProperties> = {
  maximize: { top: 0, left: 0, width: "100%", height: SCREEN_HEIGHT },
  left: { top: 0, left: 0, width: "50%", height: SCREEN_HEIGHT },
  right: { top: 0, left: "50%", width: "50%", height: SCREEN_HEIGHT },
  "top-left": { top: 0, left: 0, width: "50%", height: HALF_HEIGHT },
  "top-right": { top: 0, left: "50%", width: "50%", height: HALF_HEIGHT },
  "bottom-left": { top: HALF_HEIGHT, left: 0, width: "50%", height: HALF_HEIGHT },
  "bottom-right": { top: HALF_HEIGHT, left: "50%", width: "50%", height: HALF_HEIGHT },
}

/** Drag preview: an acrylic placeholder inset from the zone's edges, as Windows draws it. */
export function SnapPreview({ target }: { target: SnapTarget }) {
  const animationsEnabled = useSettingsStore((s) => s.animationsEnabled)
  return (
    <div className="fixed pointer-events-none z-[9998] p-2" style={ZONE_STYLES[target]}>
      <div
        className={cn(
          "h-full w-full acrylic border border-stroke-surface rounded-overlay shadow-flyout",
          // The preview glides between zones instead of jumping
          animationsEnabled && "animate-in fade-in zoom-in-95 duration-150",
        )}
      />
    </div>
  )
}

// ---------------------------------------------------------------------------------------------
// Snap Layouts

/** Each layout is a mini screen split into zones, laid out with CSS grid areas. */
const LAYOUTS: { label: string; columns: string; rows: string; zones: { edge: SnapEdge; area: string }[] }[] = [
  {
    label: "Side by side",
    columns: "1fr 1fr",
    rows: "1fr",
    zones: [
      { edge: "left", area: "1 / 1 / 2 / 2" },
      { edge: "right", area: "1 / 2 / 2 / 3" },
    ],
  },
  {
    label: "Half and two quarters",
    columns: "1fr 1fr",
    rows: "1fr 1fr",
    zones: [
      { edge: "left", area: "1 / 1 / 3 / 2" },
      { edge: "top-right", area: "1 / 2 / 2 / 3" },
      { edge: "bottom-right", area: "2 / 2 / 3 / 3" },
    ],
  },
  {
    label: "Four quarters",
    columns: "1fr 1fr",
    rows: "1fr 1fr",
    zones: [
      { edge: "top-left", area: "1 / 1 / 2 / 2" },
      { edge: "top-right", area: "1 / 2 / 2 / 3" },
      { edge: "bottom-left", area: "2 / 1 / 3 / 2" },
      { edge: "bottom-right", area: "2 / 2 / 3 / 3" },
    ],
  },
]

const ZONE_LABELS: Record<SnapEdge, string> = {
  left: "left half",
  right: "right half",
  "top-left": "top-left quarter",
  "top-right": "top-right quarter",
  "bottom-left": "bottom-left quarter",
  "bottom-right": "bottom-right quarter",
}

const OPEN_DELAY = 400
const CLOSE_DELAY = 200

/**
 * Wraps the maximize button. Hovering it for a moment drops down the Snap Layouts picker.
 * The delay matters: without it the flyout would flash every time the pointer crosses the
 * button on its way to Close.
 */
export function SnapLayoutsTrigger({ windowId, children }: { windowId: string; children: ReactNode }) {
  const snapWindow = useWindowStore((s) => s.snapWindow)
  const [anchor, setAnchor] = useState<DOMRect | null>(null)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const scheduleOpen = useCallback(() => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      const rect = wrapperRef.current?.getBoundingClientRect()
      if (rect) setAnchor(rect)
    }, OPEN_DELAY)
  }, [])
  const scheduleClose = useCallback(() => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setAnchor(null), CLOSE_DELAY)
  }, [])
  const keepOpen = useCallback(() => clearTimeout(timer.current), [])
  const close = useCallback(() => {
    clearTimeout(timer.current)
    setAnchor(null)
  }, [])

  useEffect(() => () => clearTimeout(timer.current), [])

  useEffect(() => {
    if (!anchor) return
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close()
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [anchor, close])

  const flyoutWidth = 3 * 84 + 2 * 8 + 2 * 12
  // Centred under the button, but never off the right edge of the screen
  const left = anchor
    ? Math.min(anchor.left + anchor.width / 2 - flyoutWidth / 2, window.innerWidth - flyoutWidth - 8)
    : 0

  return (
    <div
      ref={wrapperRef}
      className="flex"
      onMouseEnter={scheduleOpen}
      onMouseLeave={scheduleClose}
      // Clicking maximize means the user wanted maximize, not the picker
      onMouseDown={close}
    >
      {children}
      {anchor &&
        createPortal(
          <div
            role="menu"
            aria-label="Snap layouts"
            className="acrylic fixed z-[10040] flex gap-2 rounded-overlay border border-stroke-flyout p-3 shadow-flyout animate-in fade-in slide-in-from-top-1 duration-150"
            style={{ top: anchor.bottom + 6, left: Math.max(8, left), width: flyoutWidth }}
            onMouseEnter={keepOpen}
            onMouseLeave={scheduleClose}
            // React events bubble through portals along the *component* tree, so without this a
            // press here would reach the wrapper (closing the flyout before the click lands) and
            // the title bar (starting a window drag).
            onMouseDown={(e) => e.stopPropagation()}
          >
            {LAYOUTS.map((layout) => (
              <div
                key={layout.label}
                title={layout.label}
                className="grid h-[52px] w-[84px] gap-[3px] rounded-control border border-stroke-control bg-control p-[3px]"
                style={{ gridTemplateColumns: layout.columns, gridTemplateRows: layout.rows }}
              >
                {layout.zones.map((zone) => (
                  <button
                    key={zone.edge}
                    role="menuitem"
                    aria-label={`${layout.label}: snap to ${ZONE_LABELS[zone.edge]}`}
                    style={{ gridArea: zone.area }}
                    className="rounded-[3px] bg-subtle-hover hover:bg-brand transition-colors duration-100"
                    onClick={() => {
                      close()
                      snapWindow(windowId, zone.edge, { assist: true })
                    }}
                  />
                ))}
              </div>
            ))}
          </div>,
          document.body,
        )}
    </div>
  )
}

// ---------------------------------------------------------------------------------------------
// Snap Assist

/**
 * Fills the empty half after a snap. Each card is one of your other windows: pick one and
 * it snaps alongside. Clicking anywhere else, or Escape, dismisses it, as in Windows.
 */
export function SnapAssist() {
  const zone = useWindowStore((s) => s.snapAssist)
  const windows = useWindowStore((s) => s.windows)
  const activeId = useWindowStore((s) => s.activeWindowId)
  const snapWindow = useWindowStore((s) => s.snapWindow)
  const closeSnapAssist = useWindowStore((s) => s.closeSnapAssist)

  useEffect(() => {
    if (!zone) return
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeSnapAssist()
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [zone, closeSnapAssist])

  if (!zone) return null
  // Offer every window except the one just snapped, which snapping always focuses
  const candidates = windows.filter((w) => w.id !== activeId)
  if (candidates.length === 0) return null

  return (
    <>
      {/* Click-away layer. Sits above windows but below the taskbar, which stays usable. */}
      <div className="fixed inset-0 z-[9990]" onMouseDown={closeSnapAssist} />
      <div className="fixed z-[9991] p-2" style={ZONE_STYLES[zone]}>
        <div className="acrylic h-full w-full overflow-auto rounded-overlay border border-stroke-surface p-6 shadow-flyout animate-in fade-in zoom-in-[0.98] duration-150">
          <p className="mb-4 text-body text-fg-secondary">Choose a window to snap here</p>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-3">
            {candidates.map((w) => (
              <button
                key={w.id}
                onClick={() => snapWindow(w.id, zone)}
                className="group flex flex-col overflow-hidden rounded-overlay border border-stroke-card bg-card-fill text-left hover:bg-control-hover focus-visible:outline-2 focus-visible:outline-brand transition-colors"
              >
                <div className="flex items-center gap-2 px-3 py-2">
                  <img src={w.icon} alt="" className="h-4 w-4 shrink-0 object-contain" />
                  <span className="truncate text-caption text-fg">{w.title}</span>
                </div>
                {/* Stand-in for the live thumbnail Windows shows: the app's icon, large */}
                <div className="flex h-24 items-center justify-center bg-solid-base/60 group-hover:bg-solid-base/40">
                  <img src={w.icon} alt="" className="h-10 w-10 object-contain opacity-80" />
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </>
  )
}
