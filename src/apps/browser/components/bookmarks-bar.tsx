"use client"

import { useContextMenuStore } from "@/store/context-menu-store"
import { useBrowserStore } from "../browser-store"
import { Favicon } from "./favicon"

interface BookmarksBarProps {
  onOpen: (url: string, newTab?: boolean) => void
}

export function BookmarksBar({ onOpen }: BookmarksBarProps) {
  const bookmarks = useBrowserStore((s) => s.bookmarks)
  const removeBookmark = useBrowserStore((s) => s.removeBookmark)
  const toggleBar = useBrowserStore((s) => s.toggleBookmarksBar)
  const openMenu = useContextMenuStore((s) => s.open)

  return (
    <div
      className="flex h-[34px] shrink-0 items-center gap-0.5 overflow-hidden bg-cr-toolbar px-2 pb-1.5 text-[12px]"
      onContextMenu={(e) => {
        e.preventDefault()
        e.stopPropagation()
        openMenu(
          e.clientX,
          e.clientY,
          [{ label: "Show bookmarks bar", checked: true, shortcut: "Ctrl+Shift+B", onSelect: toggleBar }],
          null,
        )
      }}
    >
      {bookmarks.length === 0 && (
        <span className="px-2 text-cr-text-3">For quick access, place your bookmarks here on the bookmarks bar.</span>
      )}
      {bookmarks.map((b) => (
        <button
          key={b.id}
          title={`${b.title}\n${b.url}`}
          onClick={(e) => onOpen(b.url, e.ctrlKey || e.metaKey)}
          // Middle-click opens in a new tab
          onAuxClick={(e) => e.button === 1 && onOpen(b.url, true)}
          onContextMenu={(e) => {
            e.preventDefault()
            e.stopPropagation()
            openMenu(
              e.clientX,
              e.clientY,
              [
                { label: "Open in new tab", onSelect: () => onOpen(b.url, true) },
                { type: "separator" },
                { label: "Delete", onSelect: () => removeBookmark(b.id) },
              ],
              e.currentTarget,
            )
          }}
          className="flex h-7 max-w-[160px] shrink-0 items-center gap-2 rounded-full px-2 text-cr-text hover:bg-cr-hover active:bg-cr-pressed"
        >
          <Favicon url={b.url} src={b.favicon} />
          <span className="truncate">{b.title}</span>
        </button>
      ))}
    </div>
  )
}
