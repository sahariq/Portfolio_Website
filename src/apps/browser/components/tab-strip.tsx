"use client"

import { useRef, type MouseEvent as ReactMouseEvent } from "react"
import { ChevronDown, Plus, X } from "lucide-react"
import { useWindowFrame } from "@/components/os/window-frame"
import { useContextMenuStore, type MenuEntry } from "@/store/context-menu-store"
import { cn } from "@/lib/utils"
import type { Tab } from "../types"
import { currentEntry, type TabsApi } from "../use-tabs"
import { Favicon } from "./favicon"

const stop = (e: ReactMouseEvent) => e.stopPropagation()

/** Chrome's loading throbber: a spinning arc in the accent colour */
function Throbber() {
  return <span className="size-4 shrink-0 animate-spin rounded-full border-2 border-cr-accent border-t-transparent" />
}

interface TabStripProps {
  api: TabsApi
  incognito: boolean
  onCloseTab: (ids: string[]) => void
}

export function TabStrip({ api, incognito, onCloseTab }: TabStripProps) {
  const frame = useWindowFrame()
  const openMenu = useContextMenuStore((s) => s.open)
  const { tabs, activeTab, setActiveId, openTab, duplicateTab, reload, moveTab } = api
  const stripRef = useRef<HTMLDivElement>(null)

  const tabMenu = (tab: Tab, index: number): MenuEntry[] => [
    { label: "New tab to the right", onSelect: () => openTab(undefined, { afterId: tab.id }) },
    { type: "separator" },
    { label: "Reload", shortcut: "Ctrl+R", onSelect: () => reload(tab.id) },
    { label: "Duplicate", onSelect: () => duplicateTab(tab.id) },
    { type: "separator" },
    { label: "Close", shortcut: "Ctrl+W", onSelect: () => onCloseTab([tab.id]) },
    {
      label: "Close other tabs",
      disabled: tabs.length === 1,
      onSelect: () => onCloseTab(tabs.filter((t) => t.id !== tab.id).map((t) => t.id)),
    },
    {
      label: "Close tabs to the right",
      disabled: index === tabs.length - 1,
      onSelect: () => onCloseTab(tabs.slice(index + 1).map((t) => t.id)),
    },
  ]

  // Drag a tab sideways to reorder it. The tab under the cursor swaps places as you cross it.
  const startDrag = (e: ReactMouseEvent, tabId: string) => {
    if (e.button !== 0) return
    const startX = e.clientX
    let dragging = false
    const onMove = (ev: MouseEvent) => {
      if (!dragging && Math.abs(ev.clientX - startX) < 6) return
      dragging = true
      const els = Array.from(stripRef.current?.querySelectorAll<HTMLElement>("[data-tab-id]") ?? [])
      const over = els.findIndex((el) => {
        const r = el.getBoundingClientRect()
        return ev.clientX >= r.left && ev.clientX < r.right
      })
      if (over !== -1) moveTab(tabId, over)
    }
    const onUp = () => {
      document.removeEventListener("mousemove", onMove)
      document.removeEventListener("mouseup", onUp)
    }
    document.addEventListener("mousemove", onMove)
    document.addEventListener("mouseup", onUp)
  }

  return (
    // The whole strip is the window's title bar: empty space drags the window
    <div
      className={cn(
        "flex h-[41px] shrink-0 items-end transition-colors duration-150",
        frame && !frame.isActive ? "bg-cr-frame-inactive" : "bg-cr-frame",
      )}
      onMouseDown={frame?.onDragStart}
      onDoubleClick={frame?.onToggleMaximize}
      onContextMenu={frame?.onTitleBarContextMenu}
    >
      {/* Tab search: lists every open tab */}
      <button
        aria-label="Search tabs"
        onMouseDown={stop}
        onDoubleClick={stop}
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect()
          openMenu(
            r.left,
            r.bottom + 4,
            tabs.map((t) => ({
              label: currentEntry(t).title,
              checked: t.id === activeTab.id || undefined,
              onSelect: () => setActiveId(t.id),
            })),
            e.currentTarget,
          )
        }}
        className="mb-[7px] ml-2 mr-1 flex size-7 shrink-0 items-center justify-center rounded-lg text-cr-text-2 hover:bg-cr-hover active:bg-cr-pressed"
      >
        <ChevronDown className="size-4" />
      </button>

      <div ref={stripRef} role="tablist" className="flex h-[34px] min-w-0 items-end pl-1">
        {tabs.map((tab, index) => {
          const active = tab.id === activeTab.id
          const entry = currentEntry(tab)
          const nextIsActive = tabs[index + 1]?.id === activeTab.id
          return (
            <div
              key={tab.id}
              role="tab"
              aria-selected={active}
              data-tab-id={tab.id}
              title={entry.title}
              onMouseDown={(e) => {
                e.stopPropagation()
                // Middle-click closes; preventDefault stops the browser's auto-scroll cursor
                if (e.button === 1) return e.preventDefault()
                if (e.button === 0) setActiveId(tab.id)
                startDrag(e, tab.id)
              }}
              onAuxClick={(e) => e.button === 1 && onCloseTab([tab.id])}
              onDoubleClick={stop}
              onContextMenu={(e) => {
                e.preventDefault()
                e.stopPropagation()
                openMenu(e.clientX, e.clientY, tabMenu(tab, index), e.currentTarget)
              }}
              className={cn(
                "group relative flex h-[34px] w-[240px] min-w-0 shrink items-center gap-2 px-3 text-[12px]",
                active
                  ? // The active tab is the same colour as the toolbar and flows into it. The two
                    // pseudo-elements are the small outward curves at its feet: each is a
                    // transparent box with one rounded corner whose shadow paints the gap.
                    "z-10 rounded-t-[10px] bg-cr-toolbar text-cr-text before:pointer-events-none before:absolute before:bottom-0 before:-left-[10px] before:size-[10px] before:rounded-br-[10px] before:shadow-[5px_5px_0_5px_var(--cr-toolbar)] after:pointer-events-none after:absolute after:bottom-0 after:-right-[10px] after:size-[10px] after:rounded-bl-[10px] after:shadow-[-5px_5px_0_5px_var(--cr-toolbar)]"
                  : "text-cr-text-2",
              )}
            >
              {/* Inactive tabs get a floating rounded highlight on hover, not a tab shape */}
              {!active && (
                <span className="pointer-events-none absolute inset-x-[2px] bottom-[5px] top-0 rounded-[10px] transition-colors duration-100 group-hover:bg-cr-hover" />
              )}
              <span className="relative flex shrink-0">
                {tab.loading ? <Throbber /> : <Favicon url={entry.url} src={tab.favicon} />}
              </span>
              {/* The title fades out at the edge instead of ending in "…", as in Chrome */}
              <span className="relative min-w-0 flex-1 overflow-hidden whitespace-nowrap [mask-image:linear-gradient(to_right,black_calc(100%-20px),transparent)]">
                {entry.title}
              </span>
              <button
                aria-label="Close tab"
                onMouseDown={stop}
                onClick={(e) => {
                  e.stopPropagation()
                  onCloseTab([tab.id])
                }}
                className={cn(
                  "relative flex size-4 shrink-0 items-center justify-center rounded-full hover:bg-cr-pressed",
                  !active && "opacity-0 group-hover:opacity-100",
                )}
              >
                <X className="size-3" strokeWidth={2.25} />
              </button>
              {/* Hairline between two inactive tabs */}
              {!active && !nextIsActive && index < tabs.length - 1 && (
                <span className="pointer-events-none absolute -right-px top-[9px] h-4 w-px bg-cr-divider group-hover:opacity-0" />
              )}
            </div>
          )
        })}
      </div>

      <button
        aria-label="New tab"
        title="New tab"
        onMouseDown={stop}
        onDoubleClick={stop}
        onClick={() => openTab()}
        className="mb-[7px] ml-2 flex size-7 shrink-0 items-center justify-center rounded-full text-cr-text-2 hover:bg-cr-hover active:bg-cr-pressed"
      >
        <Plus className="size-4" />
      </button>

      {/* Drag area, then the window's own minimize / maximize / close buttons */}
      <div className="min-w-8 flex-1 self-stretch" />
      {incognito && <span className="mb-[11px] mr-2 shrink-0 text-[12px] text-cr-text-2">Fire Window</span>}
      <div className="self-start" onMouseDown={stop} onDoubleClick={stop}>
        {frame?.customTitleBar && frame.controls}
      </div>
    </div>
  )
}
