"use client"

import type { WindowPayload } from "@/types/os"
import type React from "react"
import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react"
import { ChevronLeft, ChevronRight, Power, Search, User } from "lucide-react"
import { useWindowStore } from "@/store/window-store"
import { apps } from "@/apps/registry"
import { profile, projects } from "@/content/profile"
import { cn } from "@/lib/utils"

export interface StartMenuRef {
  focusSearch: () => void
}

interface StartMenuProps {
  isOpen: boolean
  onClose: () => void
  divRef?: React.RefObject<HTMLDivElement | null>
}

/** Anything Start can launch: an app, optionally with a subtitle (Recommended, search results). */
interface StartItem {
  key: string
  appId: string
  title: string
  icon: string
  subtitle?: string
  /** Launch data, e.g. { projectId } to open a project's own page */
  payload?: WindowPayload
}

// Only apps that actually have a window to open. The order is the order of the Pinned grid.
const PINNED_IDS = [
  "about",
  "projects",
  "pdf",
  "file-explorer",
  "browser",
  "terminal",
  "notepad",
  "photos",
  "paint",
  "settings",
  "my-computer",
  "recycle-bin",
]

const appItem = (id: string, title?: string): StartItem => ({
  key: `app-${id}`,
  appId: id,
  title: title ?? apps[id].title,
  icon: apps[id].icon,
})

const pinnedItems: StartItem[] = PINNED_IDS.filter((id) => apps[id]).map((id) =>
  id === "pdf" ? appItem(id, "Resume") : appItem(id),
)

const allItems = [...pinnedItems].sort((a, b) => a.title.localeCompare(b.title))

// "Recommended" in Windows 11 lists recent files. Here it's the things a visitor should
// see first: the résumé and the featured projects, straight from the portfolio content.
const recommendedItems: StartItem[] = [
  { key: "rec-resume", appId: "pdf", title: "Resume.pdf", icon: apps.pdf.icon, subtitle: "Recently added" },
  ...projects
    .filter((p) => p.featured)
    .slice(0, 4)
    .map((p) => ({
      key: `rec-${p.id}`,
      appId: "projects",
      payload: { projectId: p.id },
      // "Aegis — AI-Driven Threat Detection…" becomes "Aegis"
      title: p.title.split(/\s[—–-]\s/)[0],
      icon: p.icon ?? apps.projects.icon,
      subtitle: p.period,
    })),
  { key: "rec-about", appId: "about", title: "About Me", icon: apps.about.icon, subtitle: profile.headline },
].slice(0, 6)

// What the search box looks through: every app, plus every project by name and tech stack.
const searchIndex: (StartItem & { haystack: string })[] = [
  ...allItems.map((item) => ({ ...item, subtitle: "App", haystack: item.title.toLowerCase() })),
  ...projects.map((p) => ({
    key: `search-${p.id}`,
    appId: "projects",
    payload: { projectId: p.id },
    title: p.title,
    icon: p.icon ?? apps.projects.icon,
    subtitle: "Project",
    haystack: `${p.title} ${p.stack.join(" ")}`.toLowerCase(),
  })),
]

// Shared look of every clickable thing in Start: transparent until hovered
const itemClass =
  "rounded-control outline-none transition-colors duration-100 hover:bg-subtle-hover active:bg-subtle-pressed focus-fluent"

function SectionHeader({ title, action }: { title: string; action?: React.ReactNode }) {
  return (
    <div className="flex h-8 items-center justify-between px-8">
      <h3 className="text-body-strong">{title}</h3>
      {action}
    </div>
  )
}

function ChipButton({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className="flex h-6 items-center gap-1 rounded-control border border-stroke-control bg-control px-2 text-caption outline-none transition-colors duration-100 hover:bg-control-hover active:bg-control-pressed focus-fluent"
    >
      {children}
    </button>
  )
}

/** A row with a 32px icon, a title and a subtitle: used by Recommended, All apps and search. */
function ListRow({ item, onOpen }: { item: StartItem; onOpen: (appId: string, payload?: WindowPayload) => void }) {
  return (
    <button onClick={() => onOpen(item.appId, item.payload)} className={cn(itemClass, "flex h-14 w-full items-center gap-3 px-3 text-left")}>
      <img src={item.icon} alt="" className="h-8 w-8 shrink-0 object-contain" draggable={false} />
      <span className="min-w-0">
        <span className="block truncate text-body">{item.title}</span>
        {item.subtitle && <span className="block truncate text-caption text-fg-secondary">{item.subtitle}</span>}
      </span>
    </button>
  )
}

export const StartMenu = forwardRef<StartMenuRef, StartMenuProps>(function StartMenu({ isOpen, onClose, divRef }, ref) {
  const openWindow = useWindowStore((s) => s.openWindow)
  const searchRef = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState("")
  const [view, setView] = useState<"pinned" | "all">("pinned")

  useImperativeHandle(ref, () => ({ focusSearch: () => searchRef.current?.focus() }))

  // Start always opens on the Pinned page with the cursor in the search box,
  // so you can press the Start button and just start typing, as in Windows.
  useEffect(() => {
    if (!isOpen) return
    setQuery("")
    setView("pinned")
    searchRef.current?.focus()
  }, [isOpen])

  const handleOpen = useCallback(
    (appId: string, payload?: WindowPayload) => {
      const app = apps[appId]
      if (!app) return
      openWindow(app, payload)
      onClose()
    },
    [openWindow, onClose],
  )

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q ? searchIndex.filter((item) => item.haystack.includes(q)).slice(0, 8) : []
  }, [query])

  if (!isOpen) return null

  const searching = query.trim().length > 0

  return (
    // Outer div positions, inner div animates. Both would otherwise fight over `transform`.
    <div ref={divRef} className="fixed bottom-[60px] left-1/2 z-[9998] -translate-x-1/2">
      <div
        role="dialog"
        aria-label="Start"
        className={cn(
          "flex h-[680px] max-h-[calc(100dvh-72px)] w-[642px] max-w-[calc(100vw-24px)] flex-col overflow-hidden",
          "acrylic rounded-overlay border border-stroke-surface text-fg shadow-flyout select-none",
          "animate-in fade-in slide-in-from-bottom-8 duration-200 ease-fluent-decelerate",
        )}
      >
        {/* Search */}
        <div className="px-8 pb-4 pt-8">
          <label className="flex h-9 cursor-text items-center gap-3 rounded-full border border-stroke-control bg-control px-4 transition-colors duration-100 hover:bg-control-hover focus-within:border-b-brand focus-within:bg-control-input-active">
            <Search className="h-4 w-4 shrink-0 text-fg-secondary" />
            <input
              ref={searchRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && results[0]) handleOpen(results[0].appId, results[0].payload)
              }}
              placeholder="Search for apps and projects"
              aria-label="Search"
              className="w-full bg-transparent text-body outline-none placeholder:text-fg-secondary"
            />
          </label>
        </div>

        {/* Body: search results, the full app list, or Pinned + Recommended */}
        <div className="min-h-0 flex-1 overflow-y-auto pb-4">
          {searching ? (
            <>
              <SectionHeader title="Best match" />
              <div className="px-6 pt-1">
                {results.length > 0 ? (
                  results.map((item) => <ListRow key={item.key} item={item} onOpen={handleOpen} />)
                ) : (
                  <p className="px-3 py-6 text-body text-fg-secondary">No results for “{query.trim()}”</p>
                )}
              </div>
            </>
          ) : view === "all" ? (
            <>
              <SectionHeader
                title="All"
                action={
                  <ChipButton onClick={() => setView("pinned")}>
                    <ChevronLeft className="h-3 w-3" />
                    Back
                  </ChipButton>
                }
              />
              <div className="px-6 pt-1">
                {allItems.map((item) => (
                  <ListRow key={item.key} item={item} onOpen={handleOpen} />
                ))}
              </div>
            </>
          ) : (
            <>
              <SectionHeader
                title="Pinned"
                action={
                  <ChipButton onClick={() => setView("all")}>
                    All
                    <ChevronRight className="h-3 w-3" />
                  </ChipButton>
                }
              />
              <div className="grid grid-cols-6 px-6 pt-1">
                {pinnedItems.map((item) => (
                  <button
                    key={item.key}
                    onClick={() => handleOpen(item.appId)}
                    className={cn(itemClass, "flex h-[84px] flex-col items-center justify-center gap-1.5 px-1")}
                  >
                    <img src={item.icon} alt="" className="h-8 w-8 object-contain" draggable={false} />
                    <span className="w-full truncate text-center text-caption">{item.title}</span>
                  </button>
                ))}
              </div>

              <div className="pt-6">
                <SectionHeader title="Recommended" />
                <div className="grid grid-cols-2 gap-x-2 px-6 pt-1">
                  {recommendedItems.map((item) => (
                    <ListRow key={item.key} item={item} onOpen={handleOpen} />
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer: account on the left, power on the right, on a slightly darker strip */}
        <div className="flex h-16 shrink-0 items-center justify-between border-t border-divider bg-black/20 px-12">
          <button onClick={() => handleOpen("about")} className={cn(itemClass, "flex h-10 items-center gap-3 px-3")}>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-control-hover">
              <User className="h-4 w-4" />
            </span>
            <span className="text-caption">{profile.name}</span>
          </button>
          <button onClick={onClose} aria-label="Power" className={cn(itemClass, "flex h-10 w-10 items-center justify-center")}>
            <Power className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  )
})
