"use client"

import type { CSSProperties, MouseEvent, ReactNode } from "react"
import { Plus, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { useWindowFrame } from "./window-frame"

export interface TitleBarTab {
  id: string | number
  title: string
  icon?: ReactNode
}

interface TitleBarTabsProps<T extends TitleBarTab> {
  tabs: T[]
  activeId: T["id"]
  onSelect: (id: T["id"]) => void
  onClose: (id: T["id"]) => void
  /** Omit to hide the "+" button */
  onAdd?: () => void
  addLabel?: string
  /**
   * Any CSS colour: the background of the active tab. It should match whatever sits directly
   * below the strip (a toolbar, the editor…), so the tab reads as part of that surface.
   */
  activeColor: string
  /** Extra controls between the "+" and the drag area, e.g. Terminal's profile dropdown */
  children?: ReactNode
  className?: string
}

const stop = (e: MouseEvent) => e.stopPropagation()

/**
 * The Windows 11 tab strip that File Explorer, Notepad and Terminal put in their title bar.
 *
 * The strip *is* the title bar: its empty area drags the window, double-click maximizes,
 * and the window's own minimize / maximize / close buttons are placed at the right.
 * Use it in apps whose registry entry sets `customTitleBar`.
 */
export function TitleBarTabs<T extends TitleBarTab>({
  tabs,
  activeId,
  onSelect,
  onClose,
  onAdd,
  addLabel = "Add new tab",
  activeColor,
  children,
  className,
}: TitleBarTabsProps<T>) {
  const frame = useWindowFrame()

  return (
    <div
      className={cn("flex h-10 shrink-0 items-end", className)}
      // A CSS variable lets the Tailwind classes below use a colour chosen at runtime
      style={{ "--tab-color": activeColor } as CSSProperties}
      onMouseDown={frame?.onDragStart}
      onDoubleClick={frame?.onToggleMaximize}
      onContextMenu={frame?.onTitleBarContextMenu}
    >
      <div role="tablist" className="flex h-8 min-w-0 items-end pl-2">
        {tabs.map((tab) => {
          const isActive = tab.id === activeId
          return (
            <div
              key={tab.id}
              role="tab"
              aria-selected={isActive}
              title={tab.title}
              onMouseDown={(e) => {
                e.stopPropagation()
                // preventDefault on middle-click stops the browser's auto-scroll cursor
                if (e.button === 1) return e.preventDefault()
                if (e.button === 0) onSelect(tab.id)
              }}
              // Middle-click closes a tab
              onAuxClick={(e) => e.button === 1 && onClose(tab.id)}
              onDoubleClick={stop}
              className={cn(
                "group relative flex h-8 w-60 min-w-0 shrink items-center gap-2 rounded-t-overlay pl-3 pr-1.5 text-caption",
                isActive
                  ? // The active tab flows into the surface below it. The two pseudo-elements are
                    // the small outward curves at its feet: each is an empty box with one rounded
                    // corner, whose offset shadow paints the gap in the tab's colour.
                    "z-10 bg-(--tab-color) before:pointer-events-none before:absolute before:bottom-0 before:-left-2 before:size-2 before:rounded-br-[8px] before:shadow-[4px_4px_0_4px_var(--tab-color)] after:pointer-events-none after:absolute after:bottom-0 after:-right-2 after:size-2 after:rounded-bl-[8px] after:shadow-[-4px_4px_0_4px_var(--tab-color)]"
                  : "text-fg-secondary hover:bg-subtle-hover",
              )}
            >
              {tab.icon && <span className="flex shrink-0">{tab.icon}</span>}
              <span className="min-w-0 flex-1 truncate">{tab.title}</span>
              <button
                aria-label="Close tab"
                onMouseDown={stop}
                onClick={(e) => {
                  e.stopPropagation()
                  onClose(tab.id)
                }}
                className="flex size-6 shrink-0 items-center justify-center rounded-control outline-none hover:bg-subtle-hover active:bg-subtle-pressed"
              >
                <X className="size-3.5" strokeWidth={1.5} />
              </button>
            </div>
          )
        })}
      </div>

      <div className="mb-1 ml-2 flex shrink-0 items-center gap-0.5" onMouseDown={stop} onDoubleClick={stop}>
        {onAdd && (
          <button
            aria-label={addLabel}
            title={addLabel}
            onClick={onAdd}
            className="flex size-7 items-center justify-center rounded-control outline-none hover:bg-subtle-hover active:bg-subtle-pressed"
          >
            <Plus className="size-4" strokeWidth={1.5} />
          </button>
        )}
        {children}
      </div>

      {/* Drag area, then the caption buttons */}
      <div className="min-w-8 flex-1 self-stretch" />
      <div className="self-start" onMouseDown={stop} onDoubleClick={stop}>
        {frame?.customTitleBar && frame.controls}
      </div>
    </div>
  )
}

/**
 * Tab bookkeeping shared by those apps: which tab becomes active when one closes.
 * Returns null when the last tab was closed (the caller closes the window).
 */
export function tabAfterClosing<T extends { id: string | number }>(tabs: T[], closingId: T["id"], activeId: T["id"]): T["id"] | null {
  const remaining = tabs.filter((t) => t.id !== closingId)
  if (remaining.length === 0) return null
  if (closingId !== activeId) return activeId
  // Windows activates the tab to the right of the one closed, or the new last tab
  const closedAt = tabs.findIndex((t) => t.id === closingId)
  return (tabs[closedAt + 1] ?? remaining[remaining.length - 1]).id
}
