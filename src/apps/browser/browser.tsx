"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { Flame, X } from "lucide-react"
import { apps } from "@/apps/registry"
import { useWindowFrame } from "@/components/os/window-frame"
import { profile } from "@/content/profile"
import { useContextMenuStore, type MenuEntry } from "@/store/context-menu-store"
import { useWindowStore } from "@/store/window-store"
import type { WindowPayload } from "@/types/os"
import { useBrowserStore } from "./browser-store"
import { BookmarksBar } from "./components/bookmarks-bar"
import { FindBar } from "./components/find-bar"
import type { OmniboxHandle } from "./components/omnibox"
import { TabStrip } from "./components/tab-strip"
import { Toolbar } from "./components/toolbar"
import { WebView, type BridgeMessage, type WebViewHandle } from "./components/web-view"
import {
  BookmarksPage,
  DownloadPage,
  DownloadsPage,
  ErrorPage,
  HistoryPage,
  ImagePage,
  NewTabPage,
  SourcePage,
  VersionPage,
} from "./pages"
import type { Tab } from "./types"
import { currentEntry, useTabs } from "./use-tabs"
import { NEW_TAB_URL, SEARCH_ENGINE, isInternal, isViewSource } from "./url"

interface BrowserProps {
  windowId: string
  /** { url } opens that address; { incognito: true } makes this an Incognito window */
  payload?: WindowPayload
}

interface KeyLike {
  key: string
  ctrlKey: boolean
  altKey: boolean
  shiftKey: boolean
}

const openExternally = (url: string) => window.open(url, "_blank", "noopener,noreferrer")

export function Browser({ windowId, payload }: BrowserProps) {
  const incognito = payload?.incognito === true
  const initialUrl = typeof payload?.url === "string" ? payload.url : undefined

  const frame = useWindowFrame()
  const api = useTabs({ initialUrl, incognito })
  const { tabs, activeTab } = api
  const entry = currentEntry(activeTab)

  const openWindow = useWindowStore((s) => s.openWindow)
  const setWindowTitle = useWindowStore((s) => s.setWindowTitle)
  const openMenu = useContextMenuStore((s) => s.open)
  const showBookmarksBar = useBrowserStore((s) => s.showBookmarksBar)

  const omniboxRef = useRef<OmniboxHandle>(null)
  const views = useRef(new Map<string, WebViewHandle>())
  const activeView = () => views.current.get(activeTab.id)

  const [findOpen, setFindOpen] = useState(false)
  const [findResult, setFindResult] = useState<{ active: number; count: number } | null>(null)
  const [hoverUrl, setHoverUrl] = useState<string | null>(null)
  /** A yellow-ish notice under the toolbar, tied to one page load */
  const [infobar, setInfobar] = useState<{ key: string; text: string } | null>(null)
  const [dismissed, setDismissed] = useState<string | null>(null)

  // The taskbar tooltip reads the window title, like "Wikipedia - DuckDuckGo"
  useEffect(() => {
    setWindowTitle(windowId, `${entry.title} - DuckDuckGo`)
  }, [entry.title, setWindowTitle, windowId])

  // Find and the status bubble belong to the page that was showing
  const pageKey = `${activeTab.id}-${activeTab.loadId}`
  useEffect(() => {
    setFindOpen(false)
    setFindResult(null)
    setHoverUrl(null)
  }, [pageKey])

  const closeTabs = useCallback(
    (ids: string[]) => {
      // Closing the last tab closes the window
      if (!api.closeTabs(ids)) frame?.close()
    },
    [api, frame],
  )

  const open = useCallback(
    (input: string, newTab = false) => (newTab ? void api.openTab(input, { afterId: activeTab.id }) : api.navigate(input)),
    [api, activeTab.id],
  )

  const closeFind = useCallback(() => {
    setFindOpen(false)
    setFindResult(null)
    views.current.get(activeTab.id)?.post({ type: "find-clear" })
  }, [activeTab.id])

  const toggleBookmark = useCallback(() => {
    if (entry.url === NEW_TAB_URL) return
    const store = useBrowserStore.getState()
    const existing = store.bookmarks.find((b) => b.url === entry.url)
    if (existing) store.removeBookmark(existing.id)
    else store.addBookmark({ title: entry.title, url: entry.url, favicon: activeTab.favicon })
  }, [activeTab.favicon, entry.title, entry.url])

  const viewSource = useCallback(() => {
    if (!isInternal(entry.url) && !isViewSource(entry.url)) api.openTab(`view-source:${entry.url}`, { afterId: activeTab.id })
  }, [api, activeTab.id, entry.url])

  /**
   * Keyboard shortcuts. Returns true if the key was handled.
   * Called for keys pressed in the browser UI and for keys the page forwards from its frame.
   * (Ctrl+T, Ctrl+W and Ctrl+N are reserved by the visitor's real browser and never arrive.)
   */
  const handleKey = useCallback(
    (e: KeyLike) => {
      const key = e.key.toLowerCase()
      if (e.ctrlKey) {
        if (key === "l") omniboxRef.current?.focus()
        else if (key === "r") api.reload()
        else if (key === "f") setFindOpen(true)
        else if (key === "d") toggleBookmark()
        else if (key === "h") api.openTab("duck://history/")
        else if (key === "j") api.openTab("duck://downloads/")
        else if (key === "u") viewSource()
        else if (key === "b" && e.shiftKey) useBrowserStore.getState().toggleBookmarksBar()
        else if (key === "=" || key === "+") api.zoom(1)
        else if (key === "-") api.zoom(-1)
        else if (key === "0") api.zoom(0)
        else return false
        return true
      }
      if (e.altKey) {
        if (key === "arrowleft") api.go(-1)
        else if (key === "arrowright") api.go(1)
        else if (key === "home") api.navigate(NEW_TAB_URL)
        else if (key === "d") omniboxRef.current?.focus()
        else return false
        return true
      }
      if (key === "f5") api.reload()
      else if (key === "f6") omniboxRef.current?.focus()
      else if (key === "f3") setFindOpen(true)
      else if (key === "escape") {
        if (findOpen) closeFind()
        else if (activeTab.loading) api.stop()
        else return false
      } else return false
      return true
    },
    [activeTab.loading, api, closeFind, findOpen, toggleBookmark, viewSource],
  )

  // ---- menus ----

  const zoomPercent = `${Math.round(activeTab.zoom * 100)}%`

  /** The ⋮ menu */
  const appMenu = (): MenuEntry[] => {
    const store = useBrowserStore.getState()
    return [
      { label: "New tab", shortcut: "Ctrl+T", onSelect: () => api.openTab() },
      { label: "New window", shortcut: "Ctrl+N", onSelect: () => openWindow(apps.browser) },
      { label: "New Fire Window", shortcut: "Ctrl+Shift+N", onSelect: () => openWindow(apps.browser, { incognito: true }) },
      { type: "separator" },
      {
        label: "History",
        submenu: [
          { label: "History", shortcut: "Ctrl+H", onSelect: () => api.openTab("duck://history/") },
          ...(store.history.length && !incognito ? [{ type: "separator" } as MenuEntry] : []),
          ...(incognito ? [] : store.history.slice(0, 8).map((h): MenuEntry => ({ label: h.title, onSelect: () => api.openTab(h.url) }))),
        ],
      },
      { label: "Downloads", shortcut: "Ctrl+J", onSelect: () => api.openTab("duck://downloads/") },
      {
        label: "Bookmarks and lists",
        submenu: [
          { label: "Bookmark this tab…", shortcut: "Ctrl+D", disabled: entry.url === NEW_TAB_URL, onSelect: toggleBookmark },
          { label: "Show bookmarks bar", shortcut: "Ctrl+Shift+B", checked: store.showBookmarksBar, onSelect: store.toggleBookmarksBar },
          { label: "Bookmark manager", onSelect: () => api.openTab("duck://bookmarks/") },
          ...(store.bookmarks.length ? [{ type: "separator" } as MenuEntry] : []),
          ...store.bookmarks.map((b): MenuEntry => ({ label: b.title, onSelect: () => api.navigate(b.url) })),
        ],
      },
      { type: "separator" },
      {
        label: `Zoom (${zoomPercent})`,
        submenu: [
          { label: "Zoom in", shortcut: "Ctrl++", onSelect: () => api.zoom(1) },
          { label: "Zoom out", shortcut: "Ctrl+-", onSelect: () => api.zoom(-1) },
          { label: "Reset", shortcut: "Ctrl+0", disabled: activeTab.zoom === 1, onSelect: () => api.zoom(0) },
        ],
      },
      { label: "Find…", shortcut: "Ctrl+F", disabled: activeTab.page?.kind !== "html", onSelect: () => setFindOpen(true) },
      { label: "View page source", shortcut: "Ctrl+U", disabled: activeTab.page?.kind !== "html", onSelect: viewSource },
      {
        label: "Open in your browser",
        disabled: isInternal(entry.url),
        onSelect: () => openExternally(entry.url.replace(/^view-source:/, "")),
      },
      { type: "separator" },
      { label: "About DuckDuckGo", onSelect: () => api.openTab("duck://version/") },
      { type: "separator" },
      { label: "Exit", onSelect: () => frame?.close() },
    ]
  }

  const profileMenu = (): MenuEntry[] =>
    incognito
      ? [{ label: "Fire Window", disabled: true }, { type: "separator" }, { label: "Close Fire Window", onSelect: () => frame?.close() }]
      : [
          { label: profile.name, disabled: true },
          { label: profile.email, disabled: true },
          { type: "separator" },
          { label: "About me", onSelect: () => openWindow(apps.about) },
        ]

  /** Right-click inside a page. The bridge reports what was under the cursor. */
  const pageMenu = (m: Extract<BridgeMessage, { type: "context-menu" }>): MenuEntry[] => {
    const copy = (text: string) => void navigator.clipboard?.writeText(text)
    const items: MenuEntry[] = []
    const { linkUrl, imageUrl, selection } = m
    if (linkUrl) {
      items.push(
        { label: "Open link in new tab", onSelect: () => api.openTab(linkUrl, { background: true, afterId: activeTab.id }) },
        { label: "Open link in new window", onSelect: () => openWindow(apps.browser, { url: linkUrl }) },
        { label: "Open link in Fire Window", onSelect: () => openWindow(apps.browser, { url: linkUrl, incognito: true }) },
        { type: "separator" },
        { label: "Copy link address", onSelect: () => copy(linkUrl) },
      )
    }
    if (imageUrl) {
      if (items.length) items.push({ type: "separator" })
      items.push(
        { label: "Open image in new tab", onSelect: () => api.openTab(imageUrl, { afterId: activeTab.id }) },
        { label: "Copy image address", onSelect: () => copy(imageUrl) },
      )
    }
    if (selection) {
      if (items.length) items.push({ type: "separator" })
      const short = selection.length > 30 ? `${selection.slice(0, 30)}…` : selection
      items.push(
        { label: "Copy", shortcut: "Ctrl+C", onSelect: () => copy(selection) },
        { label: `Search ${SEARCH_ENGINE.name} for “${short}”`, onSelect: () => api.openTab(selection, { afterId: activeTab.id }) },
      )
    }
    if (!items.length) {
      items.push(
        { label: "Back", shortcut: "Alt+Left Arrow", disabled: activeTab.index === 0, onSelect: () => api.go(-1) },
        { label: "Forward", shortcut: "Alt+Right Arrow", disabled: activeTab.index >= activeTab.entries.length - 1, onSelect: () => api.go(1) },
        { label: "Reload", shortcut: "Ctrl+R", onSelect: () => api.reload() },
        { type: "separator" },
        { label: "View page source", shortcut: "Ctrl+U", onSelect: viewSource },
      )
    }
    return items
  }

  const anchorMenu = (anchor: HTMLElement, items: MenuEntry[]) => {
    const r = anchor.getBoundingClientRect()
    // Roughly right-aligned under the button; the menu itself clamps to the screen
    openMenu(Math.max(8, r.right - 280), r.bottom + 4, items, anchor)
  }

  // ---- messages from the page ----

  const onBridge = (tab: Tab, m: BridgeMessage) => {
    if (m.type === "ready") return api.setTitle(tab.id, m.title)
    if (tab.id !== activeTab.id) return // background tabs can't steer the window
    switch (m.type) {
      case "navigate":
        if (m.newTab) api.openTab(m.url, { background: m.background, afterId: tab.id })
        else api.navigate(m.url, tab.id)
        break
      case "hash":
        api.setHash(m.url, tab.id)
        break
      case "hover":
        setHoverUrl(m.url)
        break
      case "open-external":
        openExternally(m.url)
        break
      case "form-blocked":
        setDismissed(null)
        setInfobar({ key: pageKey, text: "This form sends data to the site, which the demo browser doesn't do." })
        break
      case "context-menu": {
        const r = views.current.get(tab.id)?.rect()
        if (r) openMenu(r.left + m.x, r.top + m.y, pageMenu(m), null)
        break
      }
      case "key":
        handleKey(m)
        break
      case "find-result":
        setFindResult({ active: m.active, count: m.count })
        break
    }
  }

  // The notice to show right now, if any
  const page = activeTab.page
  const notice =
    infobar?.key === pageKey
      ? infobar.text
      : page?.kind === "html" && page.needsJavaScript
        ? "This page is built with JavaScript, which the demo browser doesn't run, so it may look empty."
        : null
  const showNotice = notice && dismissed !== pageKey

  const avatar = incognito ? (
    <Flame className="size-[18px]" />
  ) : (
    <img src="/images/profile.jpeg" alt="" className="size-6 rounded-full object-cover" draggable={false} />
  )

  const renderPage = (tab: Tab) => {
    const url = currentEntry(tab).url
    const p = tab.page
    if (!p) return null
    switch (p.kind) {
      case "html":
        return (
          <WebView
            // A new key per load remounts the frame, so Reload really reloads
            key={tab.loadId}
            ref={(handle) => {
              if (handle) views.current.set(tab.id, handle)
              else views.current.delete(tab.id)
            }}
            html={p.html}
            zoom={tab.zoom}
            onMessage={(m) => onBridge(tab, m)}
          />
        )
      case "internal":
        if (url === NEW_TAB_URL) return <NewTabPage incognito={incognito} onNavigate={open} />
        if (url === "duck://history/") return <HistoryPage onNavigate={open} />
        if (url === "duck://bookmarks/") return <BookmarksPage onNavigate={open} />
        if (url === "duck://downloads/") return <DownloadsPage />
        if (url === "duck://version/") return <VersionPage />
        if (url === "about:blank") return <div className="h-full bg-white" />
        return <ErrorPage code="ERR_INVALID_URL" url={url} onReload={() => api.reload(tab.id)} />
      case "image":
        return <ImagePage url={url} />
      case "download":
        return <DownloadPage url={url} contentType={p.contentType} />
      case "source":
        return <SourcePage source={p.source} />
      case "error":
        return <ErrorPage code={p.code} url={url} onReload={() => api.reload(tab.id)} />
    }
  }

  return (
    <div
      className="chrome-theme flex h-full select-none flex-col bg-cr-toolbar"
      data-incognito={incognito}
      onKeyDown={(e) => {
        if (handleKey(e)) {
          e.preventDefault()
          e.stopPropagation()
        }
      }}
    >
      <TabStrip api={api} incognito={incognito} onCloseTab={closeTabs} />
      <Toolbar
        ref={omniboxRef}
        tab={activeTab}
        api={api}
        incognito={incognito}
        avatar={avatar}
        onOpenMenu={(anchor) => anchorMenu(anchor, appMenu())}
        onOpenProfile={(anchor) => anchorMenu(anchor, profileMenu())}
      />
      {showBookmarksBar && <BookmarksBar onOpen={open} />}

      {showNotice && (
        <div className="flex min-h-9 shrink-0 items-center gap-3 border-t border-cr-divider bg-cr-toolbar px-4 py-1.5 text-[13px]">
          <span className="min-w-0 flex-1">{notice}</span>
          {!isInternal(entry.url) && (
            <button onClick={() => openExternally(entry.url)} className="shrink-0 rounded-full px-3 py-1 text-cr-accent hover:bg-cr-hover">
              Open in your browser
            </button>
          )}
          <button aria-label="Dismiss" onClick={() => setDismissed(pageKey)} className="flex size-7 shrink-0 items-center justify-center rounded-full hover:bg-cr-hover">
            <X className="size-4" />
          </button>
        </div>
      )}

      {/* Every tab's page stays mounted (hidden when inactive), so switching tabs keeps
          scroll position and doesn't reload: background tabs stay alive, as in Chrome. */}
      <div className="relative min-h-0 flex-1 border-t border-cr-divider bg-cr-toolbar">
        {tabs.map((tab) => (
          <div key={tab.id} className={tab.id === activeTab.id ? "absolute inset-0" : "hidden"}>
            {renderPage(tab)}
          </div>
        ))}

        {findOpen && page?.kind === "html" && (
          <FindBar
            result={findResult}
            onFind={(query) => activeView()?.post({ type: "find", query })}
            onStep={(backwards) => activeView()?.post({ type: "find", backwards })}
            onClose={closeFind}
          />
        )}

        {/* Status bubble: where a hovered link goes */}
        {hoverUrl && (
          <div className="pointer-events-none absolute bottom-0 left-0 z-20 max-w-[60%] truncate rounded-tr-md border-r border-t border-cr-divider bg-cr-popup px-2 py-0.5 text-[12px] text-cr-text-2">
            {hoverUrl}
          </div>
        )}
      </div>
    </div>
  )
}
