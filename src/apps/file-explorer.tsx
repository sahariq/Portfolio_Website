"use client"

import type React from "react"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpDown,
  ChevronDown,
  ChevronRight,
  CirclePlus,
  ClipboardPaste,
  Copy,
  Download,
  File,
  FileText,
  HardDrive,
  Home,
  ImageIcon,
  LayoutGrid,
  LayoutList,
  Monitor,
  Music,
  PanelRight,
  Pin,
  Plus,
  RotateCw,
  Scissors,
  Search,
  Share2,
  SquarePen,
  Trash2,
  Video,
  X,
} from "lucide-react"
import { apps } from "@/apps/registry"
import { VirtualFileSystem } from "@/apps/photo-viewer/lib/virtual-file-system"
import type { FileMetadata } from "@/apps/photo-viewer/lib/file-system-types"
import { useWindowFrame } from "@/components/os/window-frame"
import { profile } from "@/content/profile"
import { cn } from "@/lib/utils"
import { useContextMenuStore, type MenuEntry } from "@/store/context-menu-store"
import { useFileExplorerStore } from "@/store/file-explorer-store"
import { useWindowStore } from "@/store/window-store"
import type { WindowPayload } from "@/types/os"

// ---------------------------------------------------------------------------
// Paths and places
// ---------------------------------------------------------------------------

const HOME = "/Home"
const THIS_PC = "/"
const RECYCLE_BIN = "/Recycle Bin"

function normalizePath(path: string): string {
  const withLeadingSlash = `/${path.replace(/\\/g, "/")}`.replace(/\/+/g, "/")
  return withLeadingSlash.length > 1 ? withLeadingSlash.replace(/\/+$/, "") : withLeadingSlash
}

const pathFromPayload = (p?: WindowPayload) => (typeof p?.path === "string" ? p.path : undefined)

/** Where each app id that shares this component starts */
const START_PATHS: Record<string, string> = {
  "file-explorer": HOME,
  "my-computer": THIS_PC,
  "recycle-bin": RECYCLE_BIN,
}

// Windows gives its well-known folders their own coloured icons. These colours belong to
// the icons themselves (like the colours in a logo), so they are not theme tokens.
const KNOWN_FOLDERS: { name: string; icon: typeof Home; color: string }[] = [
  { name: "Desktop", icon: Monitor, color: "#4cc2ff" },
  { name: "Downloads", icon: Download, color: "#6ccb5f" },
  { name: "Documents", icon: FileText, color: "#9ab8e6" },
  { name: "Pictures", icon: ImageIcon, color: "#4cc2ff" },
  { name: "Music", icon: Music, color: "#f7894a" },
  { name: "Videos", icon: Video, color: "#b98cf2" },
]

const DRIVES = [
  { name: "Local Disk (C:)", path: "/C", used: 0.62, free: "178 GB free of 476 GB" },
  { name: "Data (D:)", path: "/D", used: 0.31, free: "642 GB free of 931 GB" },
]

function titleOf(path: string) {
  if (path === HOME) return "Home"
  if (path === THIS_PC) return "This PC"
  return DRIVES.find((d) => d.path === path)?.name ?? path.split("/").pop() ?? path
}

// ---------------------------------------------------------------------------
// Items
// ---------------------------------------------------------------------------

interface FileItem {
  id: string
  name: string
  kind: "folder" | "file" | "drive"
  path: string
  /** Raw values, kept for sorting */
  size?: number
  modified?: Date
  /** e.g. "Stored locally" on Home, or free space on a drive */
  subtitle?: string
  /** 0..1, drives only */
  used?: number
}

const TYPE_NAMES: Record<string, string> = {
  pdf: "PDF Document",
  txt: "Text Document",
  md: "Markdown Source File",
  png: "PNG File",
  jpg: "JPG File",
  jpeg: "JPEG File",
  gif: "GIF File",
  webp: "WEBP File",
  svg: "SVG Document",
  mp3: "MP3 File",
  wav: "WAV File",
  mp4: "MP4 File",
  json: "JSON Source File",
  zip: "Compressed (zipped) Folder",
}

const extensionOf = (name: string) => (name.includes(".") ? name.split(".").pop()!.toLowerCase() : "")

function typeName(item: FileItem) {
  if (item.kind === "folder") return "File folder"
  if (item.kind === "drive") return "Local Disk"
  const ext = extensionOf(item.name)
  return TYPE_NAMES[ext] ?? (ext ? `${ext.toUpperCase()} File` : "File")
}

// Explorer rounds sizes up to whole kilobytes: a 1-byte file is "1 KB"
const formatSize = (bytes?: number) => (bytes === undefined ? "" : `${Math.max(1, Math.ceil(bytes / 1024)).toLocaleString()} KB`)

const formatDate = (date?: Date) =>
  date ? `${date.toLocaleDateString()} ${date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}` : ""

function toItem(file: FileMetadata): FileItem {
  const date = new Date(file.modifiedDate)
  const isFolder = file.type === "directory"
  return {
    id: file.path,
    name: file.name,
    kind: isFolder ? "folder" : "file",
    path: normalizePath(file.path),
    size: isFolder ? undefined : file.size,
    modified: isNaN(date.getTime()) ? undefined : date,
  }
}

const homeItems: FileItem[] = KNOWN_FOLDERS.map((f) => ({
  id: `home-${f.name}`,
  name: f.name,
  kind: "folder",
  path: `/${f.name}`,
  subtitle: "Stored locally",
}))

const driveItems: FileItem[] = DRIVES.map((d) => ({ id: d.path, name: d.name, kind: "drive", path: d.path, subtitle: d.free, used: d.used }))

function ItemIcon({ item, className }: { item: Pick<FileItem, "name" | "kind">; className: string }) {
  if (item.kind === "drive") return <HardDrive className={cn(className, "text-fg-secondary")} strokeWidth={1.25} />
  if (item.kind === "folder") {
    const known = KNOWN_FOLDERS.find((f) => f.name === item.name)
    if (known) return <known.icon className={className} style={{ color: known.color }} strokeWidth={1.5} />
    return <img src="/icons/system/folder.png" alt="" className={cn(className, "object-contain")} draggable={false} />
  }
  const ext = extensionOf(item.name)
  if (ext === "pdf") return <FileText className={cn(className, "text-critical")} strokeWidth={1.25} />
  if (["png", "jpg", "jpeg", "gif", "webp", "svg"].includes(ext)) return <ImageIcon className={className} style={{ color: "#4cc2ff" }} strokeWidth={1.25} />
  if (["mp3", "wav", "flac", "m4a", "ogg"].includes(ext)) return <Music className={className} style={{ color: "#f7894a" }} strokeWidth={1.25} />
  if (["mp4", "webm", "mov"].includes(ext)) return <Video className={className} style={{ color: "#b98cf2" }} strokeWidth={1.25} />
  if (["txt", "md"].includes(ext)) return <FileText className={cn(className, "text-fg-secondary")} strokeWidth={1.25} />
  return <File className={cn(className, "text-fg-secondary")} strokeWidth={1.25} />
}

const EDIT_COMMANDS = [
  { label: "Cut", icon: Scissors },
  { label: "Copy", icon: Copy },
  { label: "Paste", icon: ClipboardPaste },
  { label: "Rename", icon: SquarePen },
  { label: "Share", icon: Share2 },
  { label: "Delete", icon: Trash2 },
]

type SortKey = "name" | "modified" | "type" | "size"
const SORT_LABELS: Record<SortKey, string> = { name: "Name", modified: "Date modified", type: "Type", size: "Size" }

// ---------------------------------------------------------------------------
// Small shared pieces
// ---------------------------------------------------------------------------

function IconButton({
  label,
  disabled,
  active,
  onClick,
  children,
}: {
  label: string
  disabled?: boolean
  active?: boolean
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void
  children: React.ReactNode
}) {
  return (
    <button
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex h-8 min-w-8 shrink-0 items-center justify-center gap-1.5 rounded-control px-2 text-caption outline-none transition-colors duration-100 focus-fluent",
        disabled ? "text-fg-disabled" : "text-fg hover:bg-subtle-hover active:bg-subtle-pressed",
        active && "bg-subtle-hover",
      )}
    >
      {children}
    </button>
  )
}

const Divider = () => <span className="mx-1 h-6 w-px shrink-0 bg-divider" />

// ---------------------------------------------------------------------------
// One tab's worth of Explorer
// ---------------------------------------------------------------------------

interface PaneProps {
  tabId: number
  initialPath: string
  /** Re-launching the window with a new folder (e.g. the Pictures icon) navigates the active tab */
  payload?: WindowPayload
  active: boolean
  onPathChange: (tabId: number, path: string) => void
  onOpenInNewTab: (path: string) => void
}

function ExplorerPane({ tabId, initialPath, payload, active, onPathChange, onOpenInNewTab }: PaneProps) {
  const openWindow = useWindowStore((s) => s.openWindow)
  const openMenu = useContextMenuStore((s) => s.open)
  const setCachedDirectory = useFileExplorerStore((s) => s.setCachedDirectory)
  const clearCachedDirectory = useFileExplorerStore((s) => s.clearCachedDirectory)
  const vfsRef = useRef<VirtualFileSystem | null>(null)
  const requestIdRef = useRef(0)

  // Back/Forward work like a browser tab: a list of visited folders and a position in it
  const [history, setHistory] = useState([initialPath])
  const [historyIndex, setHistoryIndex] = useState(0)
  const path = history[historyIndex]

  const [view, setView] = useState<"details" | "icons">("details")
  const [sort, setSort] = useState<{ key: SortKey; ascending: boolean }>({ key: "name", ascending: true })
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [search, setSearch] = useState("")
  const [showDetails, setShowDetails] = useState(false)
  const [pcExpanded, setPcExpanded] = useState(true)
  const [loaded, setLoaded] = useState<FileItem[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => onPathChange(tabId, path), [tabId, path, onPathChange])

  // Load the folder whenever the path changes. Search filters at render time, so typing never refetches.
  useEffect(() => {
    setLoadError(null)
    if (path === HOME || path === RECYCLE_BIN) {
      setLoaded(path === HOME ? homeItems : [])
      setIsLoading(false)
      return
    }

    const vfs = (vfsRef.current ??= new VirtualFileSystem())
    const requestId = ++requestIdRef.current
    const cached = useFileExplorerStore.getState().directoryCache[path]

    // Show cached contents instantly, then refresh from the server
    setLoaded(cached ? cached.map(toItem) : [])
    setIsLoading(!cached)

    vfs
      .listFiles(path)
      .then((files) => {
        if (requestId !== requestIdRef.current) return // a stale response from an earlier folder
        // Only cache non-empty results so an empty/failed response can't pin a folder as empty
        if (files.length > 0) setCachedDirectory(path, files)
        else clearCachedDirectory(path)
        setLoaded(files.map(toItem))
      })
      .catch((error) => {
        if (requestId !== requestIdRef.current) return
        console.error("Failed to load directory:", error)
        setLoadError("Couldn't load this folder.")
      })
      .finally(() => {
        if (requestId === requestIdRef.current) setIsLoading(false)
      })
  }, [path, reloadKey, setCachedDirectory, clearCachedDirectory])

  const navigateTo = useCallback(
    (target: string) => {
      const next = normalizePath(target)
      setHistory((h) => [...h.slice(0, historyIndex + 1), next])
      setHistoryIndex(historyIndex + 1)
      setSelectedId(null)
      setSearch("")
    },
    [historyIndex],
  )

  const step = (delta: number) => {
    setHistoryIndex(historyIndex + delta)
    setSelectedId(null)
  }

  const handledPayloadRef = useRef(payload)
  useEffect(() => {
    if (!active || payload === handledPayloadRef.current) return
    handledPayloadRef.current = payload
    const target = pathFromPayload(payload)
    if (target) navigateTo(target)
  }, [active, payload, navigateTo])

  // Clear BOTH caches (the store's and the VirtualFileSystem's own) before reloading,
  // otherwise Refresh just re-serves the same stale listing.
  const refresh = () => {
    vfsRef.current?.invalidateCache(path)
    clearCachedDirectory(path)
    setReloadKey((k) => k + 1)
  }

  const items = useMemo(() => {
    const q = search.trim().toLowerCase()
    const filtered = q ? loaded.filter((item) => item.name.toLowerCase().includes(q)) : loaded
    if (path === HOME) return filtered // Home keeps Windows' fixed order
    const value = (item: FileItem) =>
      sort.key === "size" ? (item.size ?? -1) : sort.key === "modified" ? (item.modified?.getTime() ?? 0) : sort.key === "type" ? typeName(item) : ""
    return [...filtered].sort((a, b) => {
      // Folders always come before files, whichever way the list is sorted
      if ((a.kind === "folder") !== (b.kind === "folder")) return a.kind === "folder" ? -1 : 1
      const va = value(a)
      const vb = value(b)
      const primary = typeof va === "number" ? va - (vb as number) : va.localeCompare(vb as string)
      const result = primary || a.name.localeCompare(b.name, undefined, { numeric: true })
      return sort.ascending ? result : -result
    })
  }, [loaded, search, sort, path])

  const selected = items.find((i) => i.id === selectedId) ?? driveItems.find((d) => d.id === selectedId) ?? null

  const open = (item: FileItem) => {
    const name = item.name.toLowerCase()
    if (item.kind !== "file") navigateTo(item.path)
    // Files are served from /public/files, so /Documents/x.pdf lives at /files/Documents/x.pdf
    else if (name.endsWith(".txt") || name.endsWith(".md")) openWindow(apps.notepad, { filePath: `/files${item.path}` })
    else if (name.endsWith(".pdf")) openWindow(apps.pdf, { file: `/files${item.path}` })
  }

  // ---- menus ----

  const viewItems = (): MenuEntry[] => [
    { label: "Large icons", checked: view === "icons", checkStyle: "radio", onSelect: () => setView("icons") },
    { label: "Details", checked: view === "details", checkStyle: "radio", onSelect: () => setView("details") },
  ]
  const sortItems = (): MenuEntry[] => [
    ...(Object.keys(SORT_LABELS) as SortKey[]).map(
      (key): MenuEntry => ({ label: SORT_LABELS[key], checked: sort.key === key, checkStyle: "radio", onSelect: () => setSort({ ...sort, key }) }),
    ),
    { type: "separator" },
    { label: "Ascending", checked: sort.ascending, checkStyle: "radio", onSelect: () => setSort({ ...sort, ascending: true }) },
    { label: "Descending", checked: !sort.ascending, checkStyle: "radio", onSelect: () => setSort({ ...sort, ascending: false }) },
  ]

  const dropdown = (items: () => MenuEntry[]) => (e: React.MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    openMenu(r.left, r.bottom + 4, items(), e.currentTarget)
  }

  const itemMenu = (e: React.MouseEvent<HTMLElement>, item: FileItem) => {
    e.preventDefault()
    e.stopPropagation()
    setSelectedId(item.id)
    // Windows shows paths with a drive letter and backslashes
    const windowsPath = `C:\\Users\\${profile.name.split(" ")[0]}${item.path.replace(/\//g, "\\")}`
    openMenu(
      e.clientX,
      e.clientY,
      [
        { label: "Open", isDefault: true, onSelect: () => open(item) },
        ...(item.kind === "file" ? [] : [{ label: "Open in new tab", onSelect: () => onOpenInNewTab(item.path) } as MenuEntry]),
        { type: "separator" },
        { label: "Copy as path", icon: Copy, shortcut: "Ctrl+Shift+C", onSelect: () => void navigator.clipboard?.writeText(`"${windowsPath}"`) },
        { type: "separator" },
        { label: "Properties", shortcut: "Alt+Enter", onSelect: () => setShowDetails(true) },
      ],
      e.currentTarget,
    )
  }

  const backgroundMenu = (e: React.MouseEvent<HTMLElement>) => {
    e.preventDefault()
    setSelectedId(null)
    openMenu(
      e.clientX,
      e.clientY,
      [
        { label: "View", icon: LayoutGrid, submenu: viewItems() },
        { label: "Sort by", icon: ArrowUpDown, submenu: sortItems() },
        { label: "Refresh", icon: RotateCw, onSelect: refresh },
        { type: "separator" },
        { label: "Properties", shortcut: "Alt+Enter", onSelect: () => setShowDetails(true) },
      ],
      null,
    )
  }

  // ---- breadcrumb ----

  const crumbs: { label: string; path: string }[] =
    path === HOME
      ? [{ label: "Home", path: HOME }]
      : path === RECYCLE_BIN
        ? [{ label: "Recycle Bin", path: RECYCLE_BIN }]
        : [
            { label: "This PC", path: THIS_PC },
            ...path
              .split("/")
              .filter(Boolean)
              .map((_, i, parts) => {
                const p = `/${parts.slice(0, i + 1).join("/")}`
                return { label: titleOf(p), path: p }
              }),
          ]

  const canGoUp = path !== THIS_PC && path !== HOME && path !== RECYCLE_BIN
  const selectionProps = (item: FileItem) => ({
    onClick: (e: React.MouseEvent) => {
      e.stopPropagation()
      setSelectedId(item.id)
    },
    onDoubleClick: () => open(item),
    onContextMenu: (e: React.MouseEvent<HTMLElement>) => itemMenu(e, item),
  })

  const tileClass = (item: FileItem) =>
    cn(
      "flex items-center gap-3 rounded-control border p-2 text-left outline-none transition-colors duration-100 focus-fluent",
      selectedId === item.id ? "border-brand/40 bg-brand-subtle" : "border-transparent hover:bg-subtle-hover",
    )

  const SectionTitle = ({ children }: { children: React.ReactNode }) => (
    <h2 className="mb-1 flex items-center gap-2 px-1 text-body-strong">
      <ChevronDown className="size-3.5 text-fg-secondary" />
      {children}
    </h2>
  )

  const emptyMessage = isLoading ? "Working on it…" : (loadError ?? (search ? "No items match your search." : "This folder is empty."))

  return (
    <div className={cn("flex min-h-0 flex-1 flex-col", !active && "hidden")}>
      {/* Navigation row: Back / Forward / Up / Refresh, address, search */}
      <div className="flex h-12 shrink-0 items-center gap-1 bg-solid-quarternary px-2">
        <IconButton label="Back" disabled={historyIndex === 0} onClick={() => step(-1)}>
          <ArrowLeft className="size-4" strokeWidth={1.5} />
        </IconButton>
        <IconButton label="Forward" disabled={historyIndex >= history.length - 1} onClick={() => step(1)}>
          <ArrowRight className="size-4" strokeWidth={1.5} />
        </IconButton>
        <IconButton label="Up" disabled={!canGoUp} onClick={() => navigateTo(path.slice(0, path.lastIndexOf("/")) || THIS_PC)}>
          <ArrowUp className="size-4" strokeWidth={1.5} />
        </IconButton>
        <IconButton label="Refresh" onClick={refresh}>
          <RotateCw className="size-3.5" strokeWidth={1.5} />
        </IconButton>

        <div className="ml-1 flex h-8 min-w-0 flex-1 items-center gap-0.5 overflow-hidden rounded-control bg-control px-2 text-body">
          <span className="mr-1 flex shrink-0">
            {path === HOME ? <Home className="size-4" strokeWidth={1.5} /> : <Monitor className="size-4" strokeWidth={1.5} />}
          </span>
          <ChevronRight className="size-3 shrink-0 text-fg-secondary" />
          {crumbs.map((crumb, i) => (
            <span key={crumb.path} className="flex min-w-0 items-center gap-0.5">
              {i > 0 && <ChevronRight className="size-3 shrink-0 text-fg-secondary" />}
              <button
                onClick={() => navigateTo(crumb.path)}
                className="truncate rounded-control px-1.5 py-0.5 outline-none hover:bg-subtle-hover active:bg-subtle-pressed focus-fluent"
              >
                {crumb.label}
              </button>
            </span>
          ))}
        </div>

        <label className="ml-1 flex h-8 w-56 shrink-0 cursor-text items-center gap-2 rounded-control border border-transparent border-b-stroke-control-strong bg-control px-3 transition-colors duration-100 hover:bg-control-hover focus-within:border-b-brand focus-within:bg-control-input-active">
          <input
            type="text"
            placeholder={`Search ${titleOf(path)}`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="min-w-0 flex-1 bg-transparent text-body outline-none placeholder:text-fg-secondary"
          />
          <Search className="size-3.5 shrink-0 text-fg-secondary" />
        </label>
      </div>

      {/* Command bar. The file system here is read-only, so the editing commands stay
          disabled (as they are in Windows when you can't change a folder) rather than
          looking clickable and doing nothing. */}
      <div className="flex h-12 shrink-0 items-center gap-0.5 border-b border-divider bg-solid-quarternary px-2">
        <IconButton label="New" disabled>
          <CirclePlus className="size-4" strokeWidth={1.5} />
          New
          <ChevronDown className="size-3" />
        </IconButton>
        <Divider />
        {EDIT_COMMANDS.map(({ label, icon: Icon }) => (
          <IconButton key={label} label={label} disabled>
            <Icon className="size-4" strokeWidth={1.5} />
          </IconButton>
        ))}
        <Divider />
        <IconButton label="Sort" onClick={dropdown(sortItems)}>
          <ArrowUpDown className="size-4" strokeWidth={1.5} />
          Sort
          <ChevronDown className="size-3" />
        </IconButton>
        <IconButton label="View" onClick={dropdown(viewItems)}>
          <LayoutList className="size-4" strokeWidth={1.5} />
          View
          <ChevronDown className="size-3" />
        </IconButton>
        <span className="flex-1" />
        <IconButton label="Details pane" active={showDetails} onClick={() => setShowDetails(!showDetails)}>
          <PanelRight className="size-4" strokeWidth={1.5} />
          Details
        </IconButton>
      </div>

      <div className="flex min-h-0 flex-1 bg-solid-secondary">
        {/* Navigation pane */}
        <nav className="w-52 shrink-0 overflow-y-auto border-r border-divider px-1 py-2 text-body" aria-label="Navigation pane">
          {[
            { label: "Home", target: HOME, icon: <Home className="size-4" strokeWidth={1.5} />, indent: false, pinned: false },
            null,
            ...KNOWN_FOLDERS.map((f) => ({
              label: f.name,
              target: `/${f.name}`,
              icon: <ItemIcon item={{ name: f.name, kind: "folder" }} className="size-4" />,
              indent: false,
              pinned: true,
            })),
            null,
            { label: "This PC", target: THIS_PC, icon: <Monitor className="size-4 text-brand" strokeWidth={1.5} />, indent: false, pinned: false },
            ...(pcExpanded
              ? DRIVES.map((d) => ({
                  label: d.name,
                  target: d.path,
                  icon: <HardDrive className="size-4 text-fg-secondary" strokeWidth={1.5} />,
                  indent: true,
                  pinned: false,
                }))
              : []),
          ].map((entry, i) =>
            entry === null ? (
              <div key={`sep-${i}`} className="mx-2 my-2 h-px bg-divider" />
            ) : (
              <button
                key={entry.target}
                onClick={() => navigateTo(entry.target)}
                onContextMenu={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  openMenu(
                    e.clientX,
                    e.clientY,
                    [
                      { label: "Open", isDefault: true, onSelect: () => navigateTo(entry.target) },
                      { label: "Open in new tab", onSelect: () => onOpenInNewTab(entry.target) },
                    ],
                    e.currentTarget,
                  )
                }}
                className={cn(
                  "relative flex h-8 w-full items-center gap-2 rounded-control pr-2 text-left outline-none transition-colors duration-100 focus-fluent",
                  entry.indent ? "pl-11" : "pl-7",
                  path === entry.target ? "bg-subtle-hover" : "hover:bg-subtle-hover active:bg-subtle-pressed",
                )}
              >
                {path === entry.target && <span className="absolute left-0 top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-full bg-brand" />}
                {entry.target === THIS_PC && (
                  <span
                    role="button"
                    aria-label={pcExpanded ? "Collapse" : "Expand"}
                    onClick={(e) => {
                      e.stopPropagation()
                      setPcExpanded(!pcExpanded)
                    }}
                    className="absolute left-1.5 flex size-4 items-center justify-center rounded-control hover:bg-control-hover"
                  >
                    <ChevronRight className={cn("size-3 text-fg-secondary transition-transform", pcExpanded && "rotate-90")} />
                  </span>
                )}
                <span className="flex shrink-0">{entry.icon}</span>
                <span className="min-w-0 flex-1 truncate">{entry.label}</span>
                {entry.pinned && <Pin className="size-3 shrink-0 rotate-45 text-fg-tertiary" />}
              </button>
            ),
          )}
        </nav>

        {/* Files */}
        <div className="flex min-w-0 flex-1 flex-col" onClick={() => setSelectedId(null)} onContextMenu={backgroundMenu}>
          {path === HOME && !search ? (
            <div className="min-h-0 flex-1 overflow-y-auto p-4">
              <SectionTitle>Quick access</SectionTitle>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-1">
                {items.map((item) => (
                  <button key={item.id} {...selectionProps(item)} className={tileClass(item)}>
                    <ItemIcon item={item} className="size-9 shrink-0" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-body">{item.name}</span>
                      <span className="block truncate text-caption text-fg-secondary">{item.subtitle}</span>
                    </span>
                    <Pin className="size-3 shrink-0 rotate-45 text-fg-tertiary" />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="min-h-0 flex-1 overflow-auto">
              {/* This PC lists the drives above its folders */}
              {path === THIS_PC && !search && (
                <div className="px-4 pt-4">
                  <SectionTitle>Devices and drives</SectionTitle>
                  <div className="mb-4 grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-1">
                    {driveItems.map((drive) => (
                      <button key={drive.id} {...selectionProps(drive)} className={tileClass(drive)}>
                        <ItemIcon item={drive} className="size-10 shrink-0" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-body">{drive.name}</span>
                          <span className="my-1 block h-3.5 border border-stroke-surface bg-control">
                            <span className="block h-full bg-brand" style={{ width: `${(drive.used ?? 0) * 100}%` }} />
                          </span>
                          <span className="block truncate text-caption text-fg-secondary">{drive.subtitle}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                  <SectionTitle>Folders</SectionTitle>
                </div>
              )}

              {items.length === 0 ? (
                <p className="px-6 py-10 text-center text-body text-fg-secondary">
                  {emptyMessage}
                  {loadError && (
                    <button onClick={refresh} className="ml-2 text-fg-accent hover:underline">
                      Try again
                    </button>
                  )}
                </p>
              ) : view === "details" ? (
                <table className="w-full border-separate border-spacing-0 text-caption">
                  <thead className="sticky top-0 z-10 bg-solid-secondary">
                    <tr>
                      {(Object.keys(SORT_LABELS) as SortKey[]).map((key) => (
                        <th
                          key={key}
                          className={cn("h-7 border-b border-divider p-0 font-normal", key === "name" ? "w-auto" : key === "size" ? "w-24" : "w-40")}
                        >
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              // Clicking the sorted column flips its direction; another column sorts by it
                              setSort({ key, ascending: sort.key === key ? !sort.ascending : true })
                            }}
                            className={cn(
                              "flex h-7 w-full items-center gap-1 border-r border-divider px-3 text-fg-secondary outline-none hover:bg-subtle-hover",
                              key === "size" && "justify-end",
                            )}
                          >
                            {SORT_LABELS[key]}
                            {sort.key === key && (sort.ascending ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />)}
                          </button>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item) => (
                      <tr
                        key={item.id}
                        tabIndex={0}
                        {...selectionProps(item)}
                        onKeyDown={(e) => e.key === "Enter" && open(item)}
                        className={cn(
                          "h-8 outline-none [&>td:first-child]:rounded-l-control [&>td:last-child]:rounded-r-control",
                          selectedId === item.id ? "[&>td]:bg-brand-subtle" : "hover:[&>td]:bg-subtle-hover",
                        )}
                      >
                        <td className="max-w-0 px-3">
                          <span className="flex items-center gap-2">
                            <ItemIcon item={item} className="size-4 shrink-0" />
                            <span className="truncate text-body">{item.name}</span>
                          </span>
                        </td>
                        <td className="truncate px-3 text-fg-secondary">{formatDate(item.modified)}</td>
                        <td className="truncate px-3 text-fg-secondary">{typeName(item)}</td>
                        <td className="px-3 text-right text-fg-secondary">{formatSize(item.size)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="grid grid-cols-[repeat(auto-fill,minmax(104px,1fr))] gap-1 p-3">
                  {items.map((item) => (
                    <button key={item.id} {...selectionProps(item)} className={cn(tileClass(item), "flex-col gap-1 text-center")}>
                      <ItemIcon item={item} className="size-14" />
                      <span className="line-clamp-2 w-full break-words text-caption">{item.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Details pane */}
        {showDetails && (
          <aside className="w-60 shrink-0 overflow-y-auto border-l border-divider p-4 text-caption">
            <div className="mb-4 flex flex-col items-center gap-3 text-center">
              <ItemIcon item={selected ?? { name: titleOf(path), kind: "folder" }} className="size-20" />
              <div className="break-all text-body-strong">{selected ? selected.name : `${titleOf(path)} (${items.length} items)`}</div>
            </div>
            {selected ? (
              <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-2">
                <dt className="text-fg-secondary">Type</dt>
                <dd>{typeName(selected)}</dd>
                {selected.size !== undefined && (
                  <>
                    <dt className="text-fg-secondary">Size</dt>
                    <dd>{formatSize(selected.size)}</dd>
                  </>
                )}
                {selected.modified && (
                  <>
                    <dt className="text-fg-secondary">Date modified</dt>
                    <dd>{formatDate(selected.modified)}</dd>
                  </>
                )}
                {selected.subtitle && (
                  <>
                    <dt className="text-fg-secondary">Status</dt>
                    <dd>{selected.subtitle}</dd>
                  </>
                )}
              </dl>
            ) : (
              <p className="text-center text-fg-secondary">Select a single file to get more information.</p>
            )}
          </aside>
        )}
      </div>

      {/* Status bar */}
      <div className="flex h-6 shrink-0 items-center gap-3 border-t border-divider bg-solid-secondary px-3 text-caption text-fg-secondary">
        <span>
          {items.length} {items.length === 1 ? "item" : "items"}
        </span>
        {selected && (
          <>
            <span className="h-3 w-px bg-divider" />
            <span>1 item selected{selected.size !== undefined && `  ${formatSize(selected.size)}`}</span>
          </>
        )}
        <span className="flex-1" />
        {(
          [
            ["details", "Details", LayoutList],
            ["icons", "Large icons", LayoutGrid],
          ] as const
        ).map(([mode, label, Icon]) => (
          <button
            key={mode}
            aria-label={label}
            title={label}
            onClick={() => setView(mode)}
            className={cn(
              "flex size-5 items-center justify-center rounded-[2px] border outline-none hover:bg-subtle-hover",
              view === mode ? "border-brand/60 bg-brand-subtle text-fg" : "border-transparent",
            )}
          >
            <Icon className="size-3.5" strokeWidth={1.5} />
          </button>
        ))}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// The window: a tab strip in the title bar, and one pane per tab
// ---------------------------------------------------------------------------

interface FileExplorerProps {
  appId: string
  /** Launch data from the window. `payload.path` selects the starting folder. */
  payload?: WindowPayload
}

interface ExplorerTab {
  id: number
  initialPath: string
}

const stop = (e: React.MouseEvent) => e.stopPropagation()

export function FileExplorer({ appId, payload }: FileExplorerProps) {
  const frame = useWindowFrame()
  const setWindowTitle = useWindowStore((s) => s.setWindowTitle)
  const nextId = useRef(1)

  const [tabs, setTabs] = useState<ExplorerTab[]>(() => [
    { id: 0, initialPath: normalizePath(pathFromPayload(payload) ?? START_PATHS[appId] ?? THIS_PC) },
  ])
  const [activeId, setActiveId] = useState(0)
  /** Each tab's current folder, reported by its pane, for the tab labels */
  const [paths, setPaths] = useState<Record<number, string>>({})

  const activePath = paths[activeId] ?? tabs.find((t) => t.id === activeId)?.initialPath ?? HOME
  useEffect(() => {
    if (frame) setWindowTitle(frame.windowId, `${titleOf(activePath)} - File Explorer`)
  }, [activePath, frame, setWindowTitle])

  const addTab = useCallback((path: string = HOME) => {
    const id = nextId.current++
    setTabs((prev) => [...prev, { id, initialPath: normalizePath(path) }])
    setActiveId(id)
  }, [])

  const closeTab = (id: number) => {
    const remaining = tabs.filter((t) => t.id !== id)
    // Closing the last tab closes the window
    if (remaining.length === 0) return frame?.close()
    if (id === activeId) {
      const closedAt = tabs.findIndex((t) => t.id === id)
      setActiveId((tabs[closedAt + 1] ?? remaining[remaining.length - 1]).id)
    }
    setTabs(remaining)
  }

  // useCallback keeps this the same function between renders, so the panes' effects
  // only re-run when their folder actually changes
  const reportPath = useCallback(
    (id: number, path: string) => setPaths((prev) => (prev[id] === path ? prev : { ...prev, [id]: path })),
    [],
  )

  return (
    <div className="flex h-full select-none flex-col text-fg">
      {/* Tab strip. It doubles as the title bar: its empty area drags the window. */}
      <div
        className="flex h-10 shrink-0 items-end"
        onMouseDown={frame?.onDragStart}
        onDoubleClick={frame?.onToggleMaximize}
        onContextMenu={frame?.onTitleBarContextMenu}
      >
        <div role="tablist" className="flex h-8 min-w-0 items-end pl-2">
          {tabs.map((tab) => {
            const tabPath = paths[tab.id] ?? tab.initialPath
            const isActive = tab.id === activeId
            return (
              <div
                key={tab.id}
                role="tab"
                aria-selected={isActive}
                title={titleOf(tabPath)}
                onMouseDown={(e) => {
                  e.stopPropagation()
                  if (e.button === 1) return e.preventDefault()
                  if (e.button === 0) setActiveId(tab.id)
                }}
                // Middle-click closes a tab
                onAuxClick={(e) => e.button === 1 && closeTab(tab.id)}
                onDoubleClick={stop}
                className={cn(
                  "group relative flex h-8 w-60 min-w-0 shrink items-center gap-2 rounded-t-overlay pl-3 pr-1.5 text-caption",
                  isActive
                    ? // The active tab is the colour of the toolbar below and flows into it. The
                      // pseudo-elements are the small outward curves at its feet.
                      "z-10 bg-solid-quarternary before:pointer-events-none before:absolute before:bottom-0 before:-left-2 before:size-2 before:rounded-br-[8px] before:shadow-[4px_4px_0_4px_var(--fl-solid-quarternary)] after:pointer-events-none after:absolute after:bottom-0 after:-right-2 after:size-2 after:rounded-bl-[8px] after:shadow-[-4px_4px_0_4px_var(--fl-solid-quarternary)]"
                    : "text-fg-secondary hover:bg-subtle-hover",
                )}
              >
                <span className="flex shrink-0">
                  {tabPath === HOME ? (
                    <Home className="size-4" strokeWidth={1.5} />
                  ) : tabPath === THIS_PC ? (
                    <Monitor className="size-4 text-brand" strokeWidth={1.5} />
                  ) : tabPath === RECYCLE_BIN ? (
                    <Trash2 className="size-4" strokeWidth={1.5} />
                  ) : (
                    <ItemIcon item={{ name: titleOf(tabPath), kind: tabPath.lastIndexOf("/") === 0 && /^\/[CD]$/.test(tabPath) ? "drive" : "folder" }} className="size-4" />
                  )}
                </span>
                <span className="min-w-0 flex-1 truncate">{titleOf(tabPath)}</span>
                <button
                  aria-label="Close tab"
                  onMouseDown={stop}
                  onClick={(e) => {
                    e.stopPropagation()
                    closeTab(tab.id)
                  }}
                  className="flex size-6 shrink-0 items-center justify-center rounded-control outline-none hover:bg-subtle-hover active:bg-subtle-pressed"
                >
                  <X className="size-3.5" strokeWidth={1.5} />
                </button>
              </div>
            )
          })}
        </div>
        <button
          aria-label="Add new tab"
          title="Add new tab"
          onMouseDown={stop}
          onDoubleClick={stop}
          onClick={() => addTab()}
          className="mb-1 ml-2 flex size-7 shrink-0 items-center justify-center rounded-control outline-none hover:bg-subtle-hover active:bg-subtle-pressed"
        >
          <Plus className="size-4" strokeWidth={1.5} />
        </button>
        <div className="min-w-8 flex-1 self-stretch" />
        <div className="self-start" onMouseDown={stop} onDoubleClick={stop}>
          {frame?.customTitleBar && frame.controls}
        </div>
      </div>

      {tabs.map((tab) => (
        <ExplorerPane
          key={tab.id}
          initialPath={tab.initialPath}
          payload={payload}
          active={tab.id === activeId}
          tabId={tab.id}
          onPathChange={reportPath}
          onOpenInNewTab={addTab}
        />
      ))}
    </div>
  )
}
