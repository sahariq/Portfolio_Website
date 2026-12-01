"use client"

// Pages Chrome draws itself rather than loading from the web: the new tab page, the
// duck:// pages, error pages, and the viewers for images and page source.

import { useMemo, useState, type ReactNode } from "react"
import { Download, Flame, Search, Trash2, X } from "lucide-react"
import { profile } from "@/content/profile"
import { useBrowserStore } from "./browser-store"
import { Favicon } from "./components/favicon"
import { SEARCH_ENGINE, hostOf } from "./url"

type Navigate = (input: string, newTab?: boolean) => void

// ---------------------------------------------------------------------------
// New tab
// ---------------------------------------------------------------------------

export function NewTabPage({ incognito, onNavigate }: { incognito: boolean; onNavigate: Navigate }) {
  const bookmarks = useBrowserStore((s) => s.bookmarks)
  const [query, setQuery] = useState("")

  if (incognito) {
    return (
      <div className="flex h-full flex-col items-center overflow-y-auto bg-cr-toolbar px-6 pt-[12vh] text-cr-text">
        <Flame className="mb-6 size-20 text-cr-text-2" strokeWidth={1.25} />
        <h1 className="mb-4 text-[28px] font-normal">Fire Window</h1>
        <p className="max-w-[560px] text-[14px] leading-6 text-cr-text-2">
          Pages you view in this window won&apos;t be added to the browser history or shown as suggestions in the
          address bar. Bookmarks you create are still kept.
        </p>
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col items-center overflow-y-auto bg-cr-toolbar px-6 pt-[10vh]">
      <img src="/icons/apps/duckduckgo.png" alt="DuckDuckGo" className="mb-8 size-24" draggable={false} />
      <form
        className="flex h-[46px] w-full max-w-[560px] items-center gap-3 rounded-full bg-cr-omnibox px-5 focus-within:bg-cr-popup focus-within:shadow-[0_2px_8px_rgba(0,0,0,0.5)] hover:bg-cr-omnibox-hover"
        onSubmit={(e) => {
          e.preventDefault()
          if (query.trim()) onNavigate(query)
        }}
      >
        <Search className="size-4 shrink-0 text-cr-text-2" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={`Search ${SEARCH_ENGINE.name} or type a URL`}
          aria-label="Search"
          className="h-full min-w-0 flex-1 bg-transparent text-[16px] text-cr-text outline-none placeholder:text-cr-text-2"
        />
      </form>

      {/* Shortcuts: Chrome shows your most visited sites; here, the bookmarks */}
      <div className="mt-8 grid w-full max-w-[560px] grid-cols-4 gap-y-2 sm:grid-cols-5">
        {bookmarks.slice(0, 10).map((b) => (
          <button
            key={b.id}
            title={b.url}
            onClick={(e) => onNavigate(b.url, e.ctrlKey || e.metaKey)}
            onAuxClick={(e) => e.button === 1 && onNavigate(b.url, true)}
            className="flex h-[112px] flex-col items-center justify-center gap-3 rounded-lg px-2 hover:bg-cr-hover"
          >
            <span className="flex size-12 items-center justify-center rounded-full bg-cr-omnibox">
              <Favicon url={b.url} src={b.favicon} className="size-6" />
            </span>
            <span className="w-full truncate text-center text-[12px] text-cr-text">{b.title}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// duck:// pages
// ---------------------------------------------------------------------------

/** The shared layout of Chrome's settings-style pages: a title bar, then a centred column */
function WebUiPage({ title, toolbar, children }: { title: string; toolbar?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex h-full flex-col bg-cr-page text-[13px] text-cr-text">
      <div className="flex h-14 shrink-0 items-center gap-6 border-b border-cr-divider px-6">
        <h1 className="w-40 shrink-0 text-[22px] font-normal">{title}</h1>
        {toolbar}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
        <div className="mx-auto max-w-[680px]">{children}</div>
      </div>
    </div>
  )
}

function EmptyState({ children }: { children: ReactNode }) {
  return <p className="py-16 text-center text-[14px] text-cr-text-3">{children}</p>
}

const cardClass = "overflow-hidden rounded-lg bg-cr-card shadow-[0_1px_2px_rgba(0,0,0,0.3)]"

export function HistoryPage({ onNavigate }: { onNavigate: Navigate }) {
  const history = useBrowserStore((s) => s.history)
  const removeHistory = useBrowserStore((s) => s.removeHistory)
  const clearHistory = useBrowserStore((s) => s.clearHistory)
  const [query, setQuery] = useState("")

  // Group visits under a heading per day, newest first
  const days = useMemo(() => {
    const q = query.trim().toLowerCase()
    const groups = new Map<string, typeof history>()
    for (const item of history) {
      if (q && !item.title.toLowerCase().includes(q) && !item.url.toLowerCase().includes(q)) continue
      const day = new Date(item.time).toLocaleDateString(undefined, { weekday: "long", year: "numeric", month: "long", day: "numeric" })
      groups.set(day, [...(groups.get(day) ?? []), item])
    }
    return [...groups]
  }, [history, query])

  const today = new Date().toLocaleDateString(undefined, { weekday: "long", year: "numeric", month: "long", day: "numeric" })

  return (
    <WebUiPage
      title="History"
      toolbar={
        <label className="flex h-9 max-w-[560px] flex-1 items-center gap-3 rounded-full bg-cr-card px-4">
          <Search className="size-4 text-cr-text-2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search history"
            className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-cr-text-3"
          />
        </label>
      }
    >
      {history.length > 0 && (
        <button onClick={clearHistory} className="mb-4 flex items-center gap-2 rounded-full px-3 py-1.5 text-cr-link hover:bg-cr-hover">
          <Trash2 className="size-4" />
          Delete browsing data
        </button>
      )}
      {days.length === 0 && (
        <EmptyState>{history.length ? "No search results found" : "Your browsing history appears here"}</EmptyState>
      )}
      {days.map(([day, items]) => (
        <section key={day} className={`${cardClass} mb-4`}>
          <h2 className="px-5 pb-2 pt-4 text-[14px] font-medium">{day === today ? `Today - ${day}` : day}</h2>
          {items.map((item) => (
            <div key={item.id} className="group flex h-10 items-center gap-4 px-5 hover:bg-cr-hover">
              <span className="w-16 shrink-0 text-cr-text-3">
                {new Date(item.time).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}
              </span>
              <Favicon url={item.url} src={item.favicon} />
              <button onClick={() => onNavigate(item.url)} className="min-w-0 truncate text-left hover:underline">
                {item.title}
              </button>
              <span className="shrink-0 text-cr-text-3">{hostOf(item.url)}</span>
              <button
                aria-label="Remove from history"
                onClick={() => removeHistory(item.id)}
                className="ml-auto flex size-7 shrink-0 items-center justify-center rounded-full opacity-0 hover:bg-cr-pressed group-hover:opacity-100"
              >
                <X className="size-4" />
              </button>
            </div>
          ))}
          <div className="h-2" />
        </section>
      ))}
    </WebUiPage>
  )
}

export function BookmarksPage({ onNavigate }: { onNavigate: Navigate }) {
  const bookmarks = useBrowserStore((s) => s.bookmarks)
  const removeBookmark = useBrowserStore((s) => s.removeBookmark)

  return (
    <WebUiPage title="Bookmarks">
      {bookmarks.length === 0 ? (
        <EmptyState>To bookmark a page, select the star in the address bar</EmptyState>
      ) : (
        <section className={`${cardClass} py-2`}>
          {bookmarks.map((b) => (
            <div key={b.id} className="group flex h-10 items-center gap-4 px-5 hover:bg-cr-hover">
              <Favicon url={b.url} src={b.favicon} />
              <button onClick={() => onNavigate(b.url)} className="min-w-0 shrink-0 truncate text-left hover:underline">
                {b.title}
              </button>
              <span className="min-w-0 truncate text-cr-text-3">{b.url}</span>
              <button
                aria-label="Delete bookmark"
                onClick={() => removeBookmark(b.id)}
                className="ml-auto flex size-7 shrink-0 items-center justify-center rounded-full opacity-0 hover:bg-cr-pressed group-hover:opacity-100"
              >
                <X className="size-4" />
              </button>
            </div>
          ))}
        </section>
      )}
    </WebUiPage>
  )
}

export function DownloadsPage() {
  return (
    <WebUiPage title="Downloads">
      <div className="flex flex-col items-center py-16 text-cr-text-3">
        <Download className="mb-4 size-16" strokeWidth={1} />
        <p className="text-[14px]">Files you download appear here</p>
      </div>
    </WebUiPage>
  )
}

export function VersionPage() {
  const rows: [string, string][] = [
    ["DuckDuckGo", "1.0 (Portfolio Build) (64-bit)"],
    ["OS", "Windows 11 (Portfolio Edition)"],
    ["Rendering", "Pages are fetched by the portfolio's server and shown as script-free snapshots"],
    ["User Agent", typeof navigator === "undefined" ? "" : navigator.userAgent],
    ["Built with", "Next.js, React, TypeScript, Tailwind CSS"],
    ["Profile Path", `C:\\Users\\${profile.name.split(" ")[0]}\\AppData\\Local\\DuckDuckGo\\User Data\\Default`],
  ]
  return (
    <WebUiPage title="About Version">
      <table className="w-full border-separate border-spacing-y-2 text-[13px]">
        <tbody>
          {rows.map(([label, value]) => (
            <tr key={label}>
              <th className="w-36 whitespace-nowrap pr-6 text-right align-top font-medium text-cr-text-2">{label}:</th>
              <td className="select-text break-all">{value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </WebUiPage>
  )
}

// ---------------------------------------------------------------------------
// Error page
// ---------------------------------------------------------------------------

function errorText(code: string, url: string): { title: string; message: ReactNode } {
  const host = <strong className="font-medium text-cr-text">{hostOf(url)}</strong>
  if (code === "ERR_INTERNET_DISCONNECTED")
    return { title: "No internet", message: "Try checking the network cables, modem and router, or reconnecting to Wi-Fi." }
  if (code === "ERR_NAME_NOT_RESOLVED") return { title: "This site can’t be reached", message: <>Check if there is a typo in {host}.</> }
  if (code === "ERR_CONNECTION_REFUSED") return { title: "This site can’t be reached", message: <>{host} refused to connect.</> }
  if (code === "ERR_TIMED_OUT" || code === "ERR_CONNECTION_TIMED_OUT")
    return { title: "This site can’t be reached", message: <>{host} took too long to respond.</> }
  if (code === "ERR_CONNECTION_RESET") return { title: "This site can’t be reached", message: "The connection was reset." }
  if (code === "ERR_TOO_MANY_REDIRECTS") return { title: "This page isn’t working", message: <>{host} redirected you too many times.</> }
  if (code === "ERR_BLOCKED_BY_ADMINISTRATOR")
    return { title: "This site is blocked", message: <>{host} is on a private network, which this browser isn&apos;t allowed to open.</> }
  if (code.startsWith("ERR_CERT"))
    return { title: "Your connection is not private", message: <>The security certificate for {host} could not be verified.</> }
  return {
    title: "This site can’t be reached",
    message: <>The webpage at {host} might be temporarily down or it may have moved permanently to a new web address.</>,
  }
}

export function ErrorPage({ code, url, onReload }: { code: string; url: string; onReload: () => void }) {
  const { title, message } = errorText(code, url)
  return (
    <div className="h-full overflow-y-auto bg-cr-page px-6 text-cr-text-3">
      <div className="mx-auto max-w-[600px] pt-[14vh]">
        {/* A plain "broken page" icon */}
        <svg viewBox="0 0 48 48" className="mb-10 size-[72px]" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
          <path d="M10 4h20l8 8v32H10z" />
          <path d="M30 4v8h8" />
          <path d="M19 22v3M29 22v3M18 35c3-4 9-4 12 0" strokeLinecap="round" />
        </svg>
        <h1 className="mb-4 text-[24px] font-medium text-cr-text">{title}</h1>
        <p className="mb-4 text-[15px] leading-6">{message}</p>
        <p className="mb-10 text-[12px] uppercase tracking-wide">{code}</p>
        <button onClick={onReload} className="h-9 rounded-full bg-cr-link px-5 text-[13px] font-medium text-[#202124] hover:brightness-110">
          Reload
        </button>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Viewers
// ---------------------------------------------------------------------------

/** A bare image URL: centred on near-black, as Chrome shows it */
export function ImagePage({ url }: { url: string }) {
  return (
    <div className="flex h-full items-center justify-center overflow-auto bg-[#0e0e0e]">
      <img src={url} alt="" referrerPolicy="no-referrer" className="max-h-full max-w-full object-contain" />
    </div>
  )
}

/** Real Chrome would download these. A web page can't save files for you, so offer the real thing. */
export function DownloadPage({ url, contentType }: { url: string; contentType: string }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 bg-cr-page px-6 text-center text-cr-text-3">
      <Download className="size-14" strokeWidth={1} />
      <p className="text-[15px] text-cr-text">This file can&apos;t be shown in the demo browser</p>
      <p className="text-[13px]">Type: {contentType.split(";")[0] || "unknown"}</p>
      <a href={url} target="_blank" rel="noopener noreferrer" className="flex h-9 items-center rounded-full bg-cr-link px-5 text-[13px] font-medium text-[#202124] hover:brightness-110">
        Open in your browser
      </a>
    </div>
  )
}

export function SourcePage({ source }: { source: string }) {
  const [wrap, setWrap] = useState(false)
  // Very large pages are cut off: tens of thousands of DOM rows would freeze the tab
  const lines = useMemo(() => source.split("\n").slice(0, 5000), [source])
  return (
    <div className="h-full overflow-auto bg-cr-page font-mono text-[12px] leading-[18px] text-cr-text">
      <label className="sticky left-0 top-0 z-10 flex h-8 items-center gap-2 border-b border-cr-divider bg-cr-page px-3 font-sans text-cr-text-2">
        <input type="checkbox" checked={wrap} onChange={(e) => setWrap(e.target.checked)} />
        Line wrap
      </label>
      <table className="select-text border-collapse">
        <tbody>
          {lines.map((line, i) => (
            <tr key={i}>
              <td className="select-none whitespace-nowrap px-3 text-right align-top text-cr-text-3">{i + 1}</td>
              <td className={wrap ? "whitespace-pre-wrap break-all pr-3" : "whitespace-pre pr-3"}>{line}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
