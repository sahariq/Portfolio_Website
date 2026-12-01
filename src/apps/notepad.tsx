"use client"

import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react"
import { TitleBarTabs, tabAfterClosing } from "@/components/os/title-bar-tabs"
import { useWindowFrame } from "@/components/os/window-frame"
import { cn } from "@/lib/utils"
import { useContextMenuStore, type MenuEntry } from "@/store/context-menu-store"
import { useWindowStore } from "@/store/window-store"

interface NotepadProps {
  windowId?: string
  /** URL of a text file under /public to open, e.g. /files/Documents/Notes.txt */
  filePath?: string
}

interface Doc {
  id: number
  title: string
  content: string
  /** Set while a file is being fetched, or to the reason it couldn't be */
  status: "ready" | "loading" | string
}

function getCursor(el: HTMLTextAreaElement) {
  const lines = el.value.substring(0, el.selectionStart).split("\n")
  return { line: lines.length, column: lines[lines.length - 1].length + 1 }
}

const fileNameOf = (filePath: string) => decodeURIComponent(filePath.split("/").pop() ?? filePath)

// The surface the active tab, menu bar and editor share
const SURFACE = "var(--fl-solid-tertiary)"
const BASE_FONT_SIZE = 14

export function Notepad({ filePath }: NotepadProps) {
  const frame = useWindowFrame()
  const setWindowTitle = useWindowStore((s) => s.setWindowTitle)
  const openMenu = useContextMenuStore((s) => s.open)
  const nextId = useRef(1)
  const editorRef = useRef<HTMLTextAreaElement>(null)

  const [docs, setDocs] = useState<Doc[]>(() => [
    { id: 0, title: filePath ? fileNameOf(filePath) : "Untitled", content: "", status: filePath ? "loading" : "ready" },
  ])
  const [activeId, setActiveId] = useState(0)
  const [cursor, setCursor] = useState({ line: 1, column: 1 })
  const [wordWrap, setWordWrap] = useState(true)
  const [showStatusBar, setShowStatusBar] = useState(true)
  const [zoom, setZoom] = useState(100)

  const doc = docs.find((d) => d.id === activeId) ?? docs[0]
  const patch = useCallback((id: number, change: Partial<Doc>) => {
    setDocs((prev) => prev.map((d) => (d.id === id ? { ...d, ...change } : d)))
  }, [])

  // Load the file this window was opened with
  useEffect(() => {
    if (!filePath) return
    const controller = new AbortController()
    fetch(encodeURI(filePath), { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`Couldn't open ${fileNameOf(filePath)} (${res.status})`)
        return res.text()
      })
      .then((content) => patch(0, { content, status: "ready" }))
      .catch((err) => {
        if (!controller.signal.aborted) patch(0, { status: err instanceof Error ? err.message : "Failed to load file" })
      })
    return () => controller.abort()
  }, [filePath, patch])

  useEffect(() => {
    if (frame) setWindowTitle(frame.windowId, `${doc.title} - Notepad`)
  }, [doc.title, frame, setWindowTitle])

  // Switching tabs puts the cursor back in the text
  useEffect(() => {
    editorRef.current?.focus()
    if (editorRef.current) setCursor(getCursor(editorRef.current))
  }, [activeId])

  const addTab = () => {
    const id = nextId.current++
    setDocs((prev) => [...prev, { id, title: "Untitled", content: "", status: "ready" }])
    setActiveId(id)
  }

  const closeTab = (id: number) => {
    const next = tabAfterClosing(docs, id, activeId)
    if (next === null) return frame?.close()
    setActiveId(next)
    setDocs((prev) => prev.filter((d) => d.id !== id))
  }

  /** "Save as" in a web page means handing the visitor a download of the text. */
  const save = () => {
    const url = URL.createObjectURL(new Blob([doc.content], { type: "text/plain" }))
    const a = document.createElement("a")
    a.href = url
    a.download = /\.\w+$/.test(doc.title) ? doc.title : `${doc.title}.txt`
    a.click()
    URL.revokeObjectURL(url)
  }

  /** Replace the selection with `text`, like typing it */
  const insert = (text: string) => {
    const el = editorRef.current
    if (!el) return
    const content = doc.content.slice(0, el.selectionStart) + text + doc.content.slice(el.selectionEnd)
    const caret = el.selectionStart + text.length
    patch(doc.id, { content })
    // Wait for React to write the new text before moving the caret into it
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(caret, caret)
    })
  }

  const menus: Record<string, () => MenuEntry[]> = {
    File: () => [
      { label: "New tab", shortcut: "Ctrl+N", onSelect: addTab },
      { label: "Save as", shortcut: "Ctrl+S", onSelect: save },
      { type: "separator" },
      { label: "Close tab", shortcut: "Ctrl+W", onSelect: () => closeTab(doc.id) },
      { label: "Exit", onSelect: () => frame?.close() },
    ],
    Edit: () => [
      {
        label: "Select all",
        shortcut: "Ctrl+A",
        onSelect: () => {
          editorRef.current?.focus()
          editorRef.current?.select()
        },
      },
      {
        label: "Time/Date",
        shortcut: "F5",
        onSelect: () => insert(new Date().toLocaleString([], { hour: "numeric", minute: "2-digit", year: "numeric", month: "numeric", day: "numeric" })),
      },
    ],
    View: () => [
      {
        label: "Zoom",
        submenu: [
          { label: "Zoom in", shortcut: "Ctrl+Plus", disabled: zoom >= 500, onSelect: () => setZoom((z) => Math.min(500, z + 10)) },
          { label: "Zoom out", shortcut: "Ctrl+Minus", disabled: zoom <= 10, onSelect: () => setZoom((z) => Math.max(10, z - 10)) },
          { label: "Restore default zoom", shortcut: "Ctrl+0", onSelect: () => setZoom(100) },
        ],
      },
      { label: "Status bar", checked: showStatusBar, onSelect: () => setShowStatusBar(!showStatusBar) },
      { label: "Word wrap", checked: wordWrap, onSelect: () => setWordWrap(!wordWrap) },
    ],
  }

  const openMenuBelow = (name: string) => (e: MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    openMenu(r.left, r.bottom + 2, menus[name](), e.currentTarget)
  }

  const isLoading = doc.status === "loading"
  const error = doc.status !== "ready" && !isLoading ? doc.status : null

  return (
    <div
      className="flex h-full flex-col text-fg"
      onKeyDown={(e) => {
        // Only shortcuts the visitor's own browser lets a page handle
        if (e.key === "F5") insert(new Date().toLocaleString())
        else if (e.ctrlKey && e.key.toLowerCase() === "s") save()
        else if (e.ctrlKey && (e.key === "=" || e.key === "+")) setZoom((z) => Math.min(500, z + 10))
        else if (e.ctrlKey && e.key === "-") setZoom((z) => Math.max(10, z - 10))
        else if (e.ctrlKey && e.key === "0") setZoom(100)
        else return
        e.preventDefault()
      }}
    >
      <TitleBarTabs
        tabs={docs}
        activeId={doc.id}
        onSelect={setActiveId}
        onClose={closeTab}
        onAdd={addTab}
        activeColor={SURFACE}
      />

      <div className="flex min-h-0 flex-1 flex-col bg-solid-tertiary">
        <div className="flex h-9 shrink-0 select-none items-center px-1 text-body">
          {Object.keys(menus).map((name) => (
            <button
              key={name}
              onClick={openMenuBelow(name)}
              className="h-7 rounded-control px-2.5 outline-none hover:bg-subtle-hover active:bg-subtle-pressed focus-fluent"
            >
              {name}
            </button>
          ))}
        </div>

        <textarea
          ref={editorRef}
          value={doc.content}
          onChange={(e) => {
            patch(doc.id, { content: e.target.value })
            setCursor(getCursor(e.currentTarget))
          }}
          // onSelect also fires for arrow-key and mouse caret moves, which onChange alone would miss
          onSelect={(e) => setCursor(getCursor(e.currentTarget))}
          aria-label="Text editor"
          placeholder={isLoading ? "Loading…" : undefined}
          disabled={isLoading}
          spellCheck={false}
          wrap={wordWrap ? "soft" : "off"}
          style={{ fontSize: (BASE_FONT_SIZE * zoom) / 100 }}
          className={cn(
            "min-h-0 w-full flex-1 resize-none bg-transparent px-3 py-1 font-mono leading-normal text-fg outline-none select-text",
            !wordWrap && "overflow-x-auto whitespace-pre",
          )}
        />

        {showStatusBar && (
          <div className="flex h-7 shrink-0 select-none items-center border-t border-divider text-caption text-fg-secondary [&>span]:flex [&>span]:h-full [&>span]:items-center [&>span]:px-4">
            <span className="min-w-36">{error ?? `Ln ${cursor.line}, Col ${cursor.column}`}</span>
            <span className="border-l border-divider">{doc.content.length.toLocaleString()} characters</span>
            <span className="flex-1" />
            <span className="border-l border-divider">{zoom}%</span>
            <span className="border-l border-divider">Windows (CRLF)</span>
            <span className="border-l border-divider">UTF-8</span>
          </div>
        )}
      </div>
    </div>
  )
}
