"use client"

import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react"
import { Clock, Globe, Info, Lock, Search, SlidersHorizontal, Star, TriangleAlert } from "lucide-react"
import { cn } from "@/lib/utils"
import { useBrowserStore } from "../browser-store"
import type { Tab } from "../types"
import { currentEntry } from "../use-tabs"
import { NEW_TAB_URL, SEARCH_ENGINE, displayParts, editableUrl, hostOf, isInternal, isSearchInput, resolveInput } from "../url"

export interface OmniboxHandle {
  focus: () => void
}

interface Suggestion {
  kind: "search" | "url" | "history" | "bookmark"
  /** What Enter navigates to */
  target: string
  primary: string
  secondary?: string
}

const SUGGESTION_ICONS = { search: Search, url: Globe, history: Clock, bookmark: Star }

/** Closes a bubble when you click anywhere outside it */
function useDismiss(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      // The button that opened the bubble toggles it itself
      if ((e.target as Element).closest?.("[data-bubble-toggle]")) return
      if (!ref.current?.contains(e.target as Node)) close()
    }
    document.addEventListener("pointerdown", onDown, true)
    return () => document.removeEventListener("pointerdown", onDown, true)
  }, [open, close])
  return ref
}

const bubbleClass =
  "absolute top-[calc(100%+6px)] z-50 w-[320px] rounded-xl border border-cr-divider bg-cr-popup p-4 text-[13px] text-cr-text shadow-[0_4px_16px_rgba(0,0,0,0.5)]"

interface OmniboxProps {
  tab: Tab
  incognito: boolean
  onNavigate: (input: string) => void
}

export const Omnibox = forwardRef<OmniboxHandle, OmniboxProps>(function Omnibox({ tab, incognito, onNavigate }, ref) {
  const url = currentEntry(tab).url
  const inputRef = useRef<HTMLInputElement>(null)
  const [focused, setFocused] = useState(false)
  const [text, setText] = useState("")
  /** Has the user typed since focusing? Suggestions only appear once they have. */
  const [dirty, setDirty] = useState(false)
  const [selected, setSelected] = useState(0)
  const [bubble, setBubble] = useState<"site" | "bookmark" | null>(null)

  const bookmarks = useBrowserStore((s) => s.bookmarks)
  const history = useBrowserStore((s) => s.history)
  const addBookmark = useBrowserStore((s) => s.addBookmark)
  const updateBookmark = useBrowserStore((s) => s.updateBookmark)
  const removeBookmark = useBrowserStore((s) => s.removeBookmark)
  const bookmarked = bookmarks.find((b) => b.url === url)

  const closeBubble = () => setBubble(null)
  const bubbleRef = useDismiss(bubble !== null, closeBubble)

  useImperativeHandle(ref, () => ({ focus: () => inputRef.current?.focus() }))

  // A new tab starts with the cursor in the address bar, ready to type
  useEffect(() => {
    if (url === NEW_TAB_URL) inputRef.current?.focus()
    else if (document.activeElement === inputRef.current) inputRef.current?.blur()
    setBubble(null)
    // Only when the tab or its page changes
  }, [tab.id, url])

  const suggestions = useMemo<Suggestion[]>(() => {
    const q = text.trim()
    if (!focused || !dirty || !q) return []
    const lower = q.toLowerCase()
    const first: Suggestion = isSearchInput(q)
      ? { kind: "search", target: q, primary: q, secondary: `${SEARCH_ENGINE.name} Search` }
      : { kind: "url", target: q, primary: q.replace(/^https?:\/\//, "") }

    const seen = new Set<string>([resolveInput(q) ?? ""])
    const matches: Suggestion[] = []
    const consider = (kind: "bookmark" | "history", item: { url: string; title: string }) => {
      if (seen.has(item.url) || matches.length >= 6) return
      const [host, rest] = displayParts(item.url)
      if (!`${host}${rest}`.toLowerCase().includes(lower) && !item.title.toLowerCase().includes(lower)) return
      seen.add(item.url)
      matches.push({ kind, target: item.url, primary: item.title, secondary: `${host}${rest}` })
    }
    bookmarks.forEach((b) => consider("bookmark", b))
    if (!incognito) history.forEach((h) => consider("history", h))
    return [first, ...matches]
  }, [text, focused, dirty, bookmarks, history, incognito])

  const open = suggestions.length > 0
  const [host, rest] = displayParts(url)

  const commit = (input: string) => {
    inputRef.current?.blur()
    onNavigate(input)
  }

  // The icon at the left edge says what kind of page this is
  const secure = url.replace(/^view-source:/, "").startsWith("https://")
  const siteChip = focused || url === NEW_TAB_URL ? (
    <Search className="mx-[9px] size-4 shrink-0 text-cr-text-2" />
  ) : isInternal(url) ? (
    <span className="ml-1 flex h-[26px] shrink-0 items-center gap-1.5 rounded-full bg-cr-toolbar px-2 text-[12px]">
      <img src="/icons/apps/duckduckgo.png" alt="" className="size-3.5" />
      DuckDuckGo
    </span>
  ) : (
    <button
      data-bubble-toggle
      aria-label="View site information"
      title="View site information"
      onMouseDown={(e) => e.preventDefault()}
      onClick={() => setBubble(bubble === "site" ? null : "site")}
      className={cn(
        "ml-1 flex h-[26px] shrink-0 items-center gap-1.5 rounded-full bg-cr-toolbar text-[12px] hover:brightness-125",
        secure ? "w-[26px] justify-center" : "px-2.5",
      )}
    >
      {secure ? (
        <SlidersHorizontal className="size-3.5" />
      ) : (
        <>
          <TriangleAlert className="size-3.5" />
          Not secure
        </>
      )}
    </button>
  )

  return (
    <div className="relative min-w-0 flex-1">
      <div
        className={cn(
          "flex h-[34px] items-center text-[14px] transition-colors duration-100",
          open
            ? "rounded-t-[17px] bg-cr-popup"
            : focused
              ? "rounded-full bg-cr-popup outline outline-2 -outline-offset-2 outline-cr-accent"
              : "rounded-full bg-cr-omnibox hover:bg-cr-omnibox-hover",
        )}
        onClick={() => inputRef.current?.focus()}
      >
        {siteChip}
        <div className="relative ml-1.5 h-full min-w-0 flex-1">
          <input
            ref={inputRef}
            type="text"
            spellCheck={false}
            autoComplete="off"
            aria-label="Address and search bar"
            placeholder={`Search ${SEARCH_ENGINE.name} or type a URL`}
            value={focused ? text : ""}
            onChange={(e) => {
              setText(e.target.value)
              setDirty(true)
              setSelected(0)
            }}
            onFocus={(e) => {
              setFocused(true)
              setDirty(false)
              setText(editableUrl(url))
              // Chrome selects the whole address on focus, so typing replaces it
              const el = e.currentTarget
              requestAnimationFrame(() => el.select())
            }}
            onBlur={() => setFocused(false)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                const pick = open && selected > 0 ? suggestions[selected].target : text
                if (pick.trim()) commit(pick)
              } else if (e.key === "ArrowDown" && open) {
                e.preventDefault()
                setSelected((selected + 1) % suggestions.length)
              } else if (e.key === "ArrowUp" && open) {
                e.preventDefault()
                setSelected((selected - 1 + suggestions.length) % suggestions.length)
              } else if (e.key === "Escape") {
                // First Escape restores the address, the second one leaves the box
                e.stopPropagation()
                if (dirty) {
                  setText(editableUrl(url))
                  setDirty(false)
                  requestAnimationFrame(() => inputRef.current?.select())
                } else inputRef.current?.blur()
              }
            }}
            className={cn(
              "h-full w-full bg-transparent text-cr-text outline-none placeholder:text-cr-text-2",
              // While unfocused the formatted address below is shown instead of the raw text
              !focused && host && "placeholder:text-transparent",
            )}
          />
          {!focused && host && (
            <div className="pointer-events-none absolute inset-0 flex items-center overflow-hidden whitespace-nowrap">
              <span className="text-cr-text">{host}</span>
              <span className="text-cr-text-3">{rest}</span>
            </div>
          )}
        </div>

        {url !== NEW_TAB_URL && !focused && (
          <button
            data-bubble-toggle
            aria-label={bookmarked ? "Edit bookmark for this tab" : "Bookmark this tab"}
            title={bookmarked ? "Edit bookmark for this tab" : "Bookmark this tab"}
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => {
              e.stopPropagation()
              if (!bookmarked) addBookmark({ title: currentEntry(tab).title, url, favicon: tab.favicon })
              setBubble(bubble === "bookmark" ? null : "bookmark")
            }}
            className="mr-1 flex size-[26px] shrink-0 items-center justify-center rounded-full hover:bg-cr-hover active:bg-cr-pressed"
          >
            <Star className={cn("size-4", bookmarked ? "fill-cr-accent text-cr-accent" : "text-cr-text-2")} />
          </button>
        )}
      </div>

      {/* Suggestions: visually one box with the address bar above it */}
      {open && (
        <div
          role="listbox"
          className="absolute inset-x-0 top-full z-50 rounded-b-[17px] bg-cr-popup pb-2 pt-1 shadow-[0_8px_12px_rgba(0,0,0,0.45)]"
        >
          {suggestions.map((s, i) => {
            const Icon = SUGGESTION_ICONS[s.kind]
            return (
              <div
                key={`${s.kind}-${s.target}`}
                role="option"
                aria-selected={i === selected}
                // preventDefault keeps focus in the input, so the click isn't lost to a blur
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setSelected(i)}
                onClick={() => commit(s.target)}
                className={cn(
                  "mr-4 flex h-9 items-center gap-3 rounded-r-full pl-3 pr-4 text-[14px]",
                  i === selected && "bg-cr-hover",
                )}
              >
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-cr-toolbar">
                  <Icon className="size-3.5 text-cr-text-2" />
                </span>
                <span className="truncate">
                  {s.primary}
                  {s.secondary && (
                    <span className={s.kind === "search" ? "text-cr-text-3" : "text-cr-link"}> - {s.secondary}</span>
                  )}
                </span>
              </div>
            )
          })}
        </div>
      )}

      {bubble === "site" && (
        <div ref={bubbleRef} className={cn(bubbleClass, "left-0")}>
          <div className="mb-3 text-[14px] font-medium">{hostOf(url)}</div>
          <div className="flex items-start gap-3 py-1.5">
            <Lock className="mt-0.5 size-4 shrink-0 text-cr-text-2" />
            <div>
              <div>Connection is secure</div>
              <div className="text-[12px] text-cr-text-3">
                This page was fetched over HTTPS by the portfolio&apos;s server and is shown here as a snapshot.
              </div>
            </div>
          </div>
          <div className="flex items-start gap-3 py-1.5">
            <Info className="mt-0.5 size-4 shrink-0 text-cr-text-2" />
            <div>
              <div>JavaScript is blocked</div>
              <div className="text-[12px] text-cr-text-3">
                Sites can&apos;t run scripts inside this demo browser, so some pages look simpler than usual.
              </div>
            </div>
          </div>
        </div>
      )}

      {bubble === "bookmark" && bookmarked && (
        <div ref={bubbleRef} className={cn(bubbleClass, "right-0")}>
          <div className="mb-3 text-[15px] font-medium">Bookmark added</div>
          <label className="mb-4 flex items-center gap-3">
            <span className="text-cr-text-2">Name</span>
            <input
              autoFocus
              value={bookmarked.title}
              onChange={(e) => updateBookmark(bookmarked.id, e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && closeBubble()}
              className="h-8 min-w-0 flex-1 rounded-md bg-cr-omnibox px-2 outline-none focus:outline-2 focus:outline-cr-accent"
            />
          </label>
          <div className="flex justify-end gap-2">
            <button
              onClick={() => {
                removeBookmark(bookmarked.id)
                closeBubble()
              }}
              className="h-8 rounded-full border border-cr-divider px-4 text-cr-accent hover:bg-cr-hover"
            >
              Remove
            </button>
            <button onClick={closeBubble} className="h-8 rounded-full bg-cr-accent px-4 font-medium text-cr-on-accent hover:brightness-110">
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  )
})
