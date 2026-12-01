"use client"

import { create } from "zustand"
import { persist } from "zustand/middleware"
import { profile, projects } from "@/content/profile"
import type { Bookmark, HistoryItem } from "./types"

// The "Chrome profile": what survives closing the window (and, via localStorage, the visit).
// Open tabs are NOT here: like Chrome with default settings, a new window starts fresh.
//
// It is one store shared by every Chrome window, so a bookmark added in one window shows up
// in the others immediately, as in the real browser.

const MAX_HISTORY = 500

const favicon = (url: string) => new URL("/favicon.ico", url).toString()
const bookmark = (title: string, url: string): Bookmark => ({ id: url, title, url, favicon: favicon(url) })

// The bookmarks bar doubles as the portfolio's link list: these are the places a visitor
// should go, taken from the same content file as the rest of the site.
const defaultBookmarks: Bookmark[] = [
  bookmark("GitHub", profile.links.github),
  ...projects
    .filter((p) => p.featured && p.github)
    .slice(0, 3)
    .map((p) => bookmark(p.title.split(/\s[—–-]\s/)[0], p.github!)),
  bookmark("Wikipedia", "https://en.wikipedia.org/wiki/Main_Page"),
  bookmark("MDN Web Docs", "https://developer.mozilla.org/en-US/"),
]

interface BrowserStore {
  bookmarks: Bookmark[]
  history: HistoryItem[]
  showBookmarksBar: boolean
  addBookmark: (b: Omit<Bookmark, "id">) => void
  updateBookmark: (id: string, title: string) => void
  removeBookmark: (id: string) => void
  addHistory: (item: Omit<HistoryItem, "id" | "time">) => void
  removeHistory: (id: string) => void
  clearHistory: () => void
  toggleBookmarksBar: () => void
}

export const useBrowserStore = create<BrowserStore>()(
  persist(
    (set) => ({
      bookmarks: defaultBookmarks,
      history: [],
      showBookmarksBar: true,
      addBookmark: (b) =>
        set((s) => (s.bookmarks.some((x) => x.url === b.url) ? s : { bookmarks: [...s.bookmarks, { ...b, id: b.url }] })),
      updateBookmark: (id, title) =>
        set((s) => ({ bookmarks: s.bookmarks.map((b) => (b.id === id ? { ...b, title } : b)) })),
      removeBookmark: (id) => set((s) => ({ bookmarks: s.bookmarks.filter((b) => b.id !== id) })),
      addHistory: (item) =>
        set((s) => {
          const now = Date.now()
          // Reloading or bouncing back to the same page within a few seconds isn't a new visit
          const last = s.history[0]
          if (last && last.url === item.url && now - last.time < 5000) return s
          const entry: HistoryItem = { ...item, id: `${now}-${Math.random().toString(36).slice(2, 8)}`, time: now }
          return { history: [entry, ...s.history].slice(0, MAX_HISTORY) }
        }),
      removeHistory: (id) => set((s) => ({ history: s.history.filter((h) => h.id !== id) })),
      clearHistory: () => set({ history: [] }),
      toggleBookmarksBar: () => set((s) => ({ showBookmarksBar: !s.showBookmarksBar })),
    }),
    {
      name: "chrome-profile",
      // Bump `version` whenever saved data needs changing: `migrate` then runs once for every
      // visitor who still has the older shape in their browser's localStorage.
      version: 1,
      migrate: (saved) => {
        const state = saved as Partial<BrowserStore>
        // v1: LinkedIn shows only a login wall in this browser, so its default bookmark was dropped
        return { ...state, bookmarks: (state.bookmarks ?? defaultBookmarks).filter((b) => !/(^|\.)linkedin\.com$/.test(new URL(b.url).hostname)) }
      },
    },
  ),
)
