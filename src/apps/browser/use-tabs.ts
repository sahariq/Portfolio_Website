"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { useBrowserStore } from "./browser-store"
import type { FetchResult, NavEntry, Page, Tab } from "./types"
import { NEW_TAB_URL, fallbackTitle, isInternal, isViewSource, resolveInput } from "./url"

// All tab and navigation state for one Chrome window.
//
// The model is the same one real browsers use: every tab owns a list of history entries and
// an index into it. Navigating cuts off everything after the index and appends; Back and
// Forward only move the index. That is why going back and then clicking a link makes the
// "forward" pages disappear.

let nextId = 0
const newId = () => `tab-${Date.now().toString(36)}-${nextId++}`

function createTab(url: string): Tab {
  return {
    id: newId(),
    entries: [{ url, title: fallbackTitle(url) }],
    index: 0,
    loading: false,
    page: isInternal(url) ? { kind: "internal" } : null,
    zoom: 1,
    loadId: 0,
  }
}

export const currentEntry = (tab: Tab): NavEntry => tab.entries[tab.index]

/** Chrome's zoom steps */
const ZOOM_LEVELS = [0.25, 0.33, 0.5, 0.67, 0.75, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3, 4, 5]

interface LoadOptions {
  /** Add to duck://history? False for back/forward and reloads. */
  record?: boolean
  /** Reload: skip the in-memory page cache */
  fresh?: boolean
}

export function useTabs({ initialUrl, incognito }: { initialUrl?: string; incognito: boolean }) {
  const [tabs, setTabs] = useState<Tab[]>(() => [createTab(initialUrl ?? NEW_TAB_URL)])
  const [activeId, setActiveId] = useState(() => tabs[0].id)

  // Refs mirror the state so callbacks can read the latest value without being recreated
  // on every change (which would re-render every tab and toolbar button each time).
  const tabsRef = useRef(tabs)
  const activeIdRef = useRef(activeId)
  useEffect(() => {
    tabsRef.current = tabs
    activeIdRef.current = activeId
  })

  const aborts = useRef(new Map<string, AbortController>())
  // Pages already fetched in this window, so Back and Forward are instant
  const cache = useRef(new Map<string, FetchResult>())

  const patch = useCallback((id: string, change: (tab: Tab) => Tab) => {
    setTabs((prev) => prev.map((t) => (t.id === id ? change(t) : t)))
  }, [])

  const setEntry = (tab: Tab, entry: Partial<NavEntry>): NavEntry[] =>
    tab.entries.map((e, i) => (i === tab.index ? { ...e, ...entry } : e))

  /** Fetch `url` and show it in the tab. Does not touch the history list: callers do that first. */
  const load = useCallback(
    async (tabId: string, url: string, { record = true, fresh = false }: LoadOptions = {}) => {
      aborts.current.get(tabId)?.abort()
      aborts.current.delete(tabId)

      if (isInternal(url)) {
        patch(tabId, (t) => ({ ...t, loading: false, page: { kind: "internal" }, favicon: undefined, loadId: t.loadId + 1 }))
        return
      }

      const viewSource = isViewSource(url)
      const target = viewSource ? url.slice("view-source:".length) : url
      const endpoint = `/api/browser/fetch?url=${encodeURIComponent(target)}${viewSource ? "&raw=1" : ""}`

      const controller = new AbortController()
      aborts.current.set(tabId, controller)
      patch(tabId, (t) => ({ ...t, loading: true }))

      let result: FetchResult
      try {
        const cached = fresh ? undefined : cache.current.get(url)
        result = cached ?? ((await (await fetch(endpoint, { signal: controller.signal })).json()) as FetchResult)
      } catch (err) {
        if (controller.signal.aborted) return // superseded by a newer navigation, or Stop was pressed
        // The request never reached our own server: the visitor is offline
        result = { error: String(err), code: "ERR_INTERNET_DISCONNECTED" }
      }
      if (controller.signal.aborted) return
      aborts.current.delete(tabId)

      if (result.kind === "html" || result.kind === "source") {
        cache.current.set(url, result)
        if (cache.current.size > 30) cache.current.delete(cache.current.keys().next().value!)
      }

      let page: Page
      let title = fallbackTitle(url)
      let finalUrl = url
      let favicon: string | undefined
      if (result.kind === "html") {
        page = { kind: "html", html: result.html, needsJavaScript: result.needsJavaScript }
        finalUrl = result.finalUrl // after redirects
        title = result.title || fallbackTitle(finalUrl)
        favicon = result.favicon
      } else if (result.kind === "source") {
        page = { kind: "source", source: result.source }
      } else if (result.kind === "other") {
        page = result.contentType.startsWith("image/") ? { kind: "image" } : { kind: "download", contentType: result.contentType }
        title = target.split("/").pop()?.split("?")[0] || title
      } else {
        page = { kind: "error", code: result.code || "ERR_FAILED" }
      }

      patch(tabId, (t) => ({
        ...t,
        loading: false,
        page,
        favicon,
        loadId: t.loadId + 1,
        entries: setEntry(t, { url: finalUrl, title }),
      }))

      if (record && !incognito && result.kind === "html") {
        useBrowserStore.getState().addHistory({ url: finalUrl, title, favicon })
      }
    },
    [incognito, patch],
  )

  // Load the first tab's page if the window was opened on a URL
  useEffect(() => {
    const first = tabsRef.current[0]
    if (!isInternal(currentEntry(first).url)) void load(first.id, currentEntry(first).url)
    const pending = aborts.current
    return () => pending.forEach((c) => c.abort())
    // Runs once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /** Go to an address or search (whatever was typed) in a tab. */
  const navigate = useCallback(
    (input: string, tabId = activeIdRef.current) => {
      const url = resolveInput(input)
      if (!url) return
      patch(tabId, (t) => ({
        ...t,
        entries: [...t.entries.slice(0, t.index + 1), { url, title: fallbackTitle(url) }],
        index: t.index + 1,
      }))
      void load(tabId, url)
    },
    [load, patch],
  )

  /** Back (-1), forward (+1), or a jump to any entry from the long-press history menu. */
  const go = useCallback(
    (delta: number, tabId = activeIdRef.current) => {
      const tab = tabsRef.current.find((t) => t.id === tabId)
      if (!tab) return
      const index = tab.index + delta
      if (index < 0 || index >= tab.entries.length) return
      patch(tabId, (t) => ({ ...t, index }))
      void load(tabId, tab.entries[index].url, { record: false })
    },
    [load, patch],
  )

  const reload = useCallback(
    (tabId = activeIdRef.current) => {
      const tab = tabsRef.current.find((t) => t.id === tabId)
      if (tab) void load(tabId, currentEntry(tab).url, { record: false, fresh: true })
    },
    [load],
  )

  const stop = useCallback(
    (tabId = activeIdRef.current) => {
      aborts.current.get(tabId)?.abort()
      aborts.current.delete(tabId)
      patch(tabId, (t) => ({ ...t, loading: false }))
    },
    [patch],
  )

  /** Same-page "#section" link: the address changes but nothing reloads. */
  const setHash = useCallback(
    (url: string, tabId = activeIdRef.current) => {
      patch(tabId, (t) => ({
        ...t,
        entries: [...t.entries.slice(0, t.index + 1), { url, title: currentEntry(t).title }],
        index: t.index + 1,
      }))
    },
    [patch],
  )

  const setTitle = useCallback(
    (tabId: string, title: string) => {
      if (title) patch(tabId, (t) => (currentEntry(t).title === title ? t : { ...t, entries: setEntry(t, { title }) }))
    },
    [patch],
  )

  /** Open a tab. New tabs go right after the tab that opened them, as in Chrome. */
  const openTab = useCallback(
    (input?: string, { background = false, afterId }: { background?: boolean; afterId?: string } = {}) => {
      const url = (input && resolveInput(input)) || NEW_TAB_URL
      const tab = createTab(url)
      setTabs((prev) => {
        const at = afterId ? prev.findIndex((t) => t.id === afterId) : -1
        return at === -1 ? [...prev, tab] : [...prev.slice(0, at + 1), tab, ...prev.slice(at + 1)]
      })
      if (!background) setActiveId(tab.id)
      if (!isInternal(url)) void load(tab.id, url)
      return tab.id
    },
    [load],
  )

  /** Returns false when that was the last tab, so the caller can close the window. */
  const closeTabs = useCallback((ids: string[]) => {
    const prev = tabsRef.current
    const remaining = prev.filter((t) => !ids.includes(t.id))
    ids.forEach((id) => {
      aborts.current.get(id)?.abort()
      aborts.current.delete(id)
    })
    if (remaining.length === 0) return false
    if (ids.includes(activeIdRef.current)) {
      // Chrome activates the tab to the right of the one closed, or the last tab
      const closedAt = prev.findIndex((t) => t.id === activeIdRef.current)
      const next = prev.slice(closedAt + 1).find((t) => !ids.includes(t.id)) ?? remaining[remaining.length - 1]
      setActiveId(next.id)
    }
    setTabs(remaining)
    return true
  }, [])

  const duplicateTab = useCallback(
    (tabId: string) => {
      const tab = tabsRef.current.find((t) => t.id === tabId)
      if (tab) openTab(currentEntry(tab).url, { afterId: tabId })
    },
    [openTab],
  )

  const moveTab = useCallback((tabId: string, toIndex: number) => {
    setTabs((prev) => {
      const from = prev.findIndex((t) => t.id === tabId)
      if (from === -1 || from === toIndex) return prev
      const next = [...prev]
      const [moved] = next.splice(from, 1)
      next.splice(toIndex, 0, moved)
      return next
    })
  }, [])

  /** direction: +1 zoom in, -1 zoom out, 0 reset */
  const zoom = useCallback(
    (direction: number, tabId = activeIdRef.current) => {
      patch(tabId, (t) => {
        if (direction === 0) return { ...t, zoom: 1 }
        const at = ZOOM_LEVELS.findIndex((z) => Math.abs(z - t.zoom) < 0.001)
        const next = ZOOM_LEVELS[Math.min(ZOOM_LEVELS.length - 1, Math.max(0, (at === -1 ? 7 : at) + direction))]
        return { ...t, zoom: next }
      })
    },
    [patch],
  )

  const activeTab = tabs.find((t) => t.id === activeId) ?? tabs[0]

  return {
    tabs,
    activeTab,
    setActiveId,
    navigate,
    go,
    reload,
    stop,
    setHash,
    setTitle,
    openTab,
    closeTabs,
    duplicateTab,
    moveTab,
    zoom,
  }
}

export type TabsApi = ReturnType<typeof useTabs>
