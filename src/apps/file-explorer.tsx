"use client"

import type React from "react"

import { useState, useRef, useEffect, useMemo } from "react"
import { useWindowStore } from "@/store/window-store"
import { apps } from "@/apps/registry"
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ArrowUp,
  Search,
  LayoutGrid,
  List,
  Folder,
  FileText,
  ImageIcon,
  Music,
  Video,
  File,
  HardDrive,
  Monitor,
  Download,
  Star,
  Trash2,
  FolderOpen,
  Pencil,
  Info,
  Copy,
  Scissors,
  Clipboard,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { VirtualFileSystem } from "@/apps/photo-viewer/lib/virtual-file-system"
import type { FileMetadata } from "@/apps/photo-viewer/lib/file-system-types"
import { useFileExplorerStore } from "@/store/file-explorer-store"
import type { WindowPayload } from "@/types/os"

function normalizeExplorerPath(path: string): string {
  const withForwardSlashes = path.replace(/\\/g, "/")
  const withLeadingSlash = withForwardSlashes.startsWith("/") ? withForwardSlashes : `/${withForwardSlashes}`
  const normalized = withLeadingSlash.replace(/\/+/g, "/")
  return normalized.length > 1 ? normalized.replace(/\/+$/, "") : normalized
}

const pathFromPayload = (p?: WindowPayload) => (typeof p?.path === "string" ? (p.path as string) : undefined)

const QUICK_ACCESS_IDS = ["desktop", "downloads", "documents", "pictures", "music", "videos"]

function sidebarIdForPath(path: string): string | null {
  const first = path.split("/").filter(Boolean)[0]?.toLowerCase()
  return first && QUICK_ACCESS_IDS.includes(first) ? first : null
}

const AUDIO_EXT = /\.(mp3|wav|flac|m4a|ogg)$/i

function iconFor(file: FileMetadata) {
  if (file.type === "directory") return Folder
  if (file.type === "image") return ImageIcon
  if (file.type === "video") return Video
  if (file.type === "document") return FileText
  if (AUDIO_EXT.test(file.name)) return Music
  return File
}

interface FileItem {
  id: string
  name: string
  type: "folder" | "file" | "drive"
  icon: typeof Folder
  modified?: string
  size?: string
  path?: string
  metadata?: FileMetadata
}

const INITIAL_HOME_PATH = "/Home"

const initialHomeItems: FileItem[] = [
  { id: "home-desktop", name: "Desktop", type: "folder", icon: Monitor, path: "/Desktop" },
  { id: "home-documents", name: "Documents", type: "folder", icon: Folder, path: "/Documents" },
  { id: "home-downloads", name: "Downloads", type: "folder", icon: Download, path: "/Downloads" },
  { id: "home-pictures", name: "Pictures", type: "folder", icon: ImageIcon, path: "/Pictures" },
  { id: "home-music", name: "Music", type: "folder", icon: Music, path: "/Music" },
  { id: "home-videos", name: "Videos", type: "folder", icon: Video, path: "/Videos" },
]

const quickAccessItems: FileItem[] = [
  { id: "desktop", name: "Desktop", type: "folder", icon: Monitor },
  { id: "downloads", name: "Downloads", type: "folder", icon: Download },
  { id: "documents", name: "Documents", type: "folder", icon: Folder },
  { id: "pictures", name: "Pictures", type: "folder", icon: ImageIcon },
  { id: "music", name: "Music", type: "folder", icon: Music },
  { id: "videos", name: "Videos", type: "folder", icon: Video },
]

const thisPCItems: FileItem[] = [
  { id: "c-drive", name: "Local Disk (C:)", type: "drive", icon: HardDrive },
  { id: "d-drive", name: "Data (D:)", type: "drive", icon: HardDrive },
]

interface FileExplorerProps {
  appId: string
  /** Launch data from the window. `payload.path` selects the starting folder. */
  payload?: WindowPayload
}

interface ContextMenuProps {
  x: number
  y: number
  item: FileItem | null
  onClose: () => void
  onAction: (action: string) => void
}

function ContextMenu({ x, y, item, onClose, onAction }: ContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose()
      }
    }
    window.addEventListener("mousedown", handleClickOutside)
    return () => window.removeEventListener("mousedown", handleClickOutside)
  }, [onClose])

  const menuItems = item
    ? [
        { id: "open", label: "Open", icon: FolderOpen },
        { id: "divider1", divider: true },
        { id: "cut", label: "Cut", icon: Scissors, shortcut: "Ctrl+X" },
        { id: "copy", label: "Copy", icon: Copy, shortcut: "Ctrl+C" },
        { id: "divider2", divider: true },
        { id: "rename", label: "Rename", icon: Pencil },
        { id: "delete", label: "Delete", icon: Trash2, shortcut: "Del" },
        { id: "divider3", divider: true },
        { id: "properties", label: "Properties", icon: Info },
      ]
    : [
        { id: "paste", label: "Paste", icon: Clipboard, shortcut: "Ctrl+V" },
        { id: "divider1", divider: true },
        { id: "refresh", label: "Refresh", icon: ArrowUp },
        { id: "properties", label: "Properties", icon: Info },
      ]

  return (
    <div
      ref={menuRef}
      className="fixed z-[9999] min-w-[220px] py-1.5 bg-[#2b2b2b] border border-white/10 rounded-lg shadow-xl shadow-black/40"
      style={{ left: x, top: y }}
    >
      {menuItems.map((menuItem) =>
        menuItem.divider ? (
          <div key={menuItem.id} className="my-1.5 mx-3 h-px bg-white/10" />
        ) : (
          <button
            key={menuItem.id}
            onClick={() => {
              onAction(menuItem.id)
              onClose()
            }}
            className="flex items-center gap-3 w-full px-3 py-1.5 text-left hover:bg-white/8 transition-colors group"
          >
            {menuItem.icon && <menuItem.icon className="h-4 w-4 text-white/60 group-hover:text-white/80" />}
            <span className="flex-1 text-[13px] text-white/90">{menuItem.label}</span>
            {menuItem.shortcut && <span className="text-[11px] text-white/40">{menuItem.shortcut}</span>}
          </button>
        ),
      )}
    </div>
  )
}

export function FileExplorer({ appId, payload }: FileExplorerProps) {
  const openWindow = useWindowStore((s) => s.openWindow)
  const setCachedDirectory = useFileExplorerStore((state) => state.setCachedDirectory)
  const clearCachedDirectory = useFileExplorerStore((state) => state.clearCachedDirectory)
  const vfsRef = useRef<VirtualFileSystem | null>(null)
  const requestIdRef = useRef(0)

  const mapFilesToItems = (files: FileMetadata[]): FileItem[] => {
    return files.map((file, index) => {
      const icon = file.type === "directory" ? Folder : iconFor(file)

      let modified = ""
      if (file.modifiedDate) {
        let dateObj = file.modifiedDate
        if (typeof dateObj === "string") {
          const parsed = new Date(dateObj)
          if (!isNaN(parsed.getTime())) dateObj = parsed
        }
        if (dateObj instanceof Date && !isNaN(dateObj.getTime())) {
          modified = dateObj.toLocaleDateString()
        }
      }

      return {
        id: `${file.path}-${index}`,
        name: file.name,
        type: file.type === "directory" ? "folder" : "file",
        icon,
        modified,
        size: file.size ? `${(file.size / 1024).toFixed(1)} KB` : "",
        path: normalizeExplorerPath(file.path),
        metadata: file,
      }
    })
  }
  
  const getInitialPath = () => {
    if (appId === "my-computer") return "/"
    if (appId === "file-explorer") return INITIAL_HOME_PATH
    if (appId === "projects") return "/projects"
    // Normalize drive/folder names for Windows-style drives and common folders
    if (appId === "c-drive") return "/C"
    if (appId === "d-drive") return "/D"
    if (appId === "desktop") return "/Desktop"
    if (appId === "downloads") return "/Downloads"
    if (appId === "documents") return "/Documents"
    if (appId === "pictures") return "/Pictures"
    if (appId === "music") return "/Music"
    if (appId === "videos") return "/Videos"
    return "/"
  }
  
  const initialPath = normalizeExplorerPath(pathFromPayload(payload) ?? getInitialPath())
  const [currentPath, setCurrentPath] = useState(initialPath)
  const [pathHistory, setPathHistory] = useState<string[]>([initialPath])
  const [historyIndex, setHistoryIndex] = useState(0)
  const [viewMode, setViewMode] = useState<"grid" | "list">("list")
  const [selectedItem, setSelectedItem] = useState<string | null>(null)
  const [quickAccessExpanded, setQuickAccessExpanded] = useState(true)
  const [thisPCExpanded, setThisPCExpanded] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; item: FileItem | null } | null>(null)
  const [sidebarSelectedId, setSidebarSelectedId] = useState<string | null>(sidebarIdForPath(initialPath))
  const [loadedContent, setLoadedContent] = useState<FileItem[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  
  // Initialize VirtualFileSystem
  useEffect(() => {
    if (!vfsRef.current) {
      vfsRef.current = new VirtualFileSystem()
    }
  }, [])
  
  // Load directory contents when the path changes.
  // Search is filtered at render time (below), so typing never triggers a refetch.
  useEffect(() => {
    const normalizedPath = normalizeExplorerPath(currentPath)
    setLoadError(null)

    if (normalizedPath === INITIAL_HOME_PATH) {
      setLoadedContent(initialHomeItems)
      setIsLoading(false)
      return
    }

    const vfs = (vfsRef.current ??= new VirtualFileSystem())
    const requestId = ++requestIdRef.current
    const cached = useFileExplorerStore.getState().directoryCache[normalizedPath]

    // Show cached contents instantly, then refresh from the server
    setLoadedContent(cached ? mapFilesToItems(cached) : [])
    setIsLoading(!cached)

    vfs
      .listFiles(normalizedPath)
      .then((files) => {
        if (requestId !== requestIdRef.current) return // stale response from an earlier path
        // Only cache non-empty results so an empty/failed response can't pin a folder as empty
        if (files.length > 0) setCachedDirectory(normalizedPath, files)
        else clearCachedDirectory(normalizedPath)
        setLoadedContent(mapFilesToItems(files))
      })
      .catch((error) => {
        if (requestId !== requestIdRef.current) return
        console.error("Failed to load directory:", error)
        setLoadError("Couldn't load this folder.")
      })
      .finally(() => {
        if (requestId === requestIdRef.current) setIsLoading(false)
      })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPath, reloadKey])

  const currentContent = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return q ? loadedContent.filter((item) => item.name.toLowerCase().includes(q)) : loadedContent
  }, [loadedContent, searchQuery])

  const navigateTo = (path: string) => {
    const normalizedPath = normalizeExplorerPath(path)
    const newHistory = [...pathHistory.slice(0, historyIndex + 1), normalizedPath]
    setPathHistory(newHistory)
    setHistoryIndex(newHistory.length - 1)
    setCurrentPath(normalizedPath)
    setSelectedItem(null)
    setSearchQuery("")
  }

  // When this window is re-launched with a new payload (e.g. the Pictures icon),
  // navigate there instead of staying on the old folder.
  const handledPayloadRef = useRef(payload)
  useEffect(() => {
    if (payload === handledPayloadRef.current) return
    handledPayloadRef.current = payload
    const target = pathFromPayload(payload)
    if (target) {
      navigateTo(target)
      setSidebarSelectedId(sidebarIdForPath(target))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payload])

  const goBack = () => {
    if (historyIndex > 0) {
      setHistoryIndex(historyIndex - 1)
      setCurrentPath(pathHistory[historyIndex - 1])
    }
  }

  const goForward = () => {
    if (historyIndex < pathHistory.length - 1) {
      setHistoryIndex(historyIndex + 1)
      setCurrentPath(pathHistory[historyIndex + 1])
    }
  }

  const goUp = () => {
    if (currentPath !== "/") {
      const parentPath = currentPath.substring(0, currentPath.lastIndexOf('/')) || '/'
      navigateTo(parentPath)
    }
  }

  const handleItemDoubleClick = (item: FileItem) => {
    const itemPath = item.path ?? ""
    if (item.type === "folder") {
      navigateTo(item.path || item.name)
    } else if (item.name.toLowerCase().endsWith(".txt")) {
      // Notepad fetches a URL, and files are served from /public/files
      openWindow(apps.notepad, { filePath: `/files${itemPath}` })
    } else if (item.name.toLowerCase().endsWith(".pdf")) {
      // Files are served from /public/files, so virtual path /Documents/x.pdf -> /files/Documents/x.pdf
      openWindow(apps.pdf, { file: `/files${itemPath}` })
    }
  }

  const handleSidebarClick = (id: string, name: string) => {
    setSidebarSelectedId(id)
    navigateTo(id === "c-drive" ? "/C" : id === "d-drive" ? "/D" : `/${name}`)
  }

  const handleContextMenu = (e: React.MouseEvent, item: FileItem | null) => {
    e.preventDefault()
    setContextMenu({ x: e.clientX, y: e.clientY, item })
    if (item) setSelectedItem(item.id)
  }

  // Clear BOTH caches (the store's and the VirtualFileSystem's own) before reloading,
  // otherwise "refresh" just re-serves the same stale listing.
  const reloadDirectory = () => {
    const normalized = normalizeExplorerPath(currentPath)
    vfsRef.current?.invalidateCache(normalized)
    clearCachedDirectory(normalized)
    setReloadKey((k) => k + 1)
  }

  const handleContextAction = (action: string) => {
    if (action === "refresh") reloadDirectory()
    // Other actions (cut/copy/rename/delete) are demo-only for now
  }

  const pathSegments = currentPath === "/" ? ["This PC"] : ["This PC", ...currentPath.split('/').filter(s => s.length > 0)]

  const getSegmentPath = (index: number): string => {
    if (index === 0) return "/"
    const segmentPath = `/${pathSegments.slice(1, index + 1).join("/")}`
    return normalizeExplorerPath(segmentPath)
  }

  return (
    <div className="flex flex-col h-full bg-[#191919] text-white select-none">
      <div className="flex items-center gap-1 px-2 h-[46px] bg-[#202020] border-b border-white/[0.06]">
        {/* Navigation buttons - round icon style */}
        <div className="flex items-center gap-0.5 mr-1">
          <button
            onClick={goBack}
            disabled={historyIndex === 0}
            className={cn(
              "w-8 h-8 flex items-center justify-center rounded-full transition-colors",
              historyIndex === 0
                ? "text-white/25 cursor-not-allowed"
                : "text-white/70 hover:bg-white/8 active:bg-white/12",
            )}
          >
            <ChevronLeft className="h-[18px] w-[18px]" />
          </button>
          <button
            onClick={goForward}
            disabled={historyIndex >= pathHistory.length - 1}
            className={cn(
              "w-8 h-8 flex items-center justify-center rounded-full transition-colors",
              historyIndex >= pathHistory.length - 1
                ? "text-white/25 cursor-not-allowed"
                : "text-white/70 hover:bg-white/8 active:bg-white/12",
            )}
          >
            <ChevronRight className="h-[18px] w-[18px]" />
          </button>
          <button
            onClick={goUp}
            disabled={currentPath === "/"}
            className={cn(
              "w-8 h-8 flex items-center justify-center rounded-full transition-colors",
              currentPath === "/"
                ? "text-white/25 cursor-not-allowed"
                : "text-white/70 hover:bg-white/8 active:bg-white/12",
            )}
          >
            <ArrowUp className="h-[18px] w-[18px]" />
          </button>
        </div>

        <div className="flex-1 flex items-center h-8 bg-[#1a1a1a] rounded-md border border-white/[0.08] px-2.5 gap-1.5 min-w-0">
          <Folder className="h-4 w-4 text-yellow-500/90 shrink-0" />
          <div className="flex items-center gap-0.5 text-[13px] min-w-0 overflow-hidden">
            {pathSegments.map((segment, index) => (
              <div key={index} className="flex items-center gap-0.5 min-w-0">
                {index > 0 && <ChevronRight className="h-3 w-3 text-white/30 shrink-0" />}
                <button
                  onClick={() => navigateTo(getSegmentPath(index))}
                  className={cn(
                    "px-1 py-0.5 rounded hover:bg-white/8 transition-colors truncate",
                    index === pathSegments.length - 1 ? "text-white/90" : "text-white/60",
                  )}
                >
                  {segment}
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center w-52 h-8 bg-[#1a1a1a] rounded-md border border-white/[0.08] px-2.5 gap-2 ml-2">
          <Search className="h-4 w-4 text-white/40 shrink-0" />
          <input
            type="text"
            placeholder={`Search ${pathSegments[pathSegments.length - 1]}`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="flex-1 bg-transparent text-[13px] text-white/90 placeholder:text-white/40 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-0.5 ml-2 p-0.5 bg-[#1a1a1a] rounded-md border border-white/[0.08]">
          <button
            onClick={() => setViewMode("list")}
            className={cn(
              "w-7 h-7 flex items-center justify-center rounded transition-colors",
              viewMode === "list" ? "bg-white/12 text-white/90" : "text-white/50 hover:text-white/70 hover:bg-white/6",
            )}
          >
            <List className="h-4 w-4" />
          </button>
          <button
            onClick={() => setViewMode("grid")}
            className={cn(
              "w-7 h-7 flex items-center justify-center rounded transition-colors",
              viewMode === "grid" ? "bg-white/12 text-white/90" : "text-white/50 hover:text-white/70 hover:bg-white/6",
            )}
          >
            <LayoutGrid className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        <div className="w-52 bg-[#1e1e1e] border-r border-white/[0.06] overflow-y-auto shrink-0 py-1">
          {/* Quick Access section */}
          <div className="px-2 py-1.5">
            <button
              onClick={() => setQuickAccessExpanded(!quickAccessExpanded)}
              className="flex items-center gap-2 w-full px-2 py-1 rounded hover:bg-white/6 transition-colors"
            >
              <ChevronDown
                className={cn("h-3.5 w-3.5 text-white/50 transition-transform", !quickAccessExpanded && "-rotate-90")}
              />
              <Star className="h-4 w-4 text-yellow-500/90" />
              <span className="text-[11px] font-medium text-white/50 uppercase tracking-wide">Quick access</span>
            </button>

            {quickAccessExpanded && (
              <div className="mt-0.5 space-y-0.5">
                {quickAccessItems.map((item) => {
                  const Icon = item.icon
                  const isSelected = sidebarSelectedId === item.id
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleSidebarClick(item.id, item.name)}
                      className={cn(
                        "flex items-center gap-2.5 w-full pl-7 pr-2 py-1.5 rounded-md text-left transition-colors relative",
                        isSelected ? "bg-white/10" : "hover:bg-white/6",
                      )}
                    >
                      {isSelected && (
                        <div className="absolute left-1 top-1/2 -translate-y-1/2 w-[3px] h-4 bg-[#60cdff] rounded-full" />
                      )}
                      <Icon className={cn("h-4 w-4 shrink-0", isSelected ? "text-white/90" : "text-white/60")} />
                      <span className={cn("text-[13px] truncate", isSelected ? "text-white" : "text-white/80")}>
                        {item.name}
                      </span>
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {/* This PC section */}
          <div className="px-2 py-1.5 mt-1">
            <button
              onClick={() => setThisPCExpanded(!thisPCExpanded)}
              className="flex items-center gap-2 w-full px-2 py-1 rounded hover:bg-white/6 transition-colors"
            >
              <ChevronDown
                className={cn("h-3.5 w-3.5 text-white/50 transition-transform", !thisPCExpanded && "-rotate-90")}
              />
              <Monitor className="h-4 w-4 text-white/70" />
              <span className="text-[11px] font-medium text-white/50 uppercase tracking-wide">This PC</span>
            </button>

            {thisPCExpanded && (
              <div className="mt-0.5 space-y-0.5">
                {thisPCItems.map((item) => {
                  const Icon = item.icon
                  const isSelected = sidebarSelectedId === item.id
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleSidebarClick(item.id, item.name)}
                      className={cn(
                        "flex items-center gap-2.5 w-full pl-7 pr-2 py-1.5 rounded-md text-left transition-colors relative",
                        isSelected ? "bg-white/10" : "hover:bg-white/6",
                      )}
                    >
                      {isSelected && (
                        <div className="absolute left-1 top-1/2 -translate-y-1/2 w-[3px] h-4 bg-[#60cdff] rounded-full" />
                      )}
                      <Icon className={cn("h-4 w-4 shrink-0", isSelected ? "text-white/90" : "text-white/60")} />
                      <span className={cn("text-[13px] truncate", isSelected ? "text-white" : "text-white/80")}>
                        {item.name}
                      </span>
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        <div
          className="flex-1 flex flex-col overflow-hidden bg-[#191919]"
          onContextMenu={(e) => handleContextMenu(e, null)}
        >
          {viewMode === "list" ? (
            <div className="flex-1 overflow-auto">
              <div className="sticky top-0 flex items-center h-8 px-3 bg-[#1e1e1e] border-b border-white/[0.06] text-[12px] font-medium text-white/50">
                <span className="flex-1 min-w-[200px]">Name</span>
                <span className="w-36 px-2">Date modified</span>
                <span className="w-24 px-2 text-right">Size</span>
              </div>

              <div className="p-1">
                {currentContent.map((item) => {
                  const Icon = item.icon
                  const isSelected = selectedItem === item.id
                  return (
                    <button
                      key={item.id}
                      onClick={() => setSelectedItem(item.id)}
                      onDoubleClick={() => handleItemDoubleClick(item)}
                      onContextMenu={(e) => handleContextMenu(e, item)}
                      className={cn(
                        "flex items-center w-full h-9 px-3 rounded text-left transition-colors group",
                        isSelected ? "bg-[#0078d4]/25" : "hover:bg-white/[0.04]",
                      )}
                    >
                      <div className="flex items-center gap-3 flex-1 min-w-[200px]">
                        <div className="w-6 h-6 flex items-center justify-center shrink-0">
                          <Icon
                            className={cn("h-5 w-5", item.type === "folder" ? "text-yellow-500/90" : "text-white/60")}
                          />
                        </div>
                        <span className="text-[13px] text-white/90 truncate">{item.name}</span>
                      </div>
                      <span className="w-36 px-2 text-[12px] text-white/50">{item.modified || "—"}</span>
                      <span className="w-24 px-2 text-[12px] text-white/50 text-right">{item.size || "—"}</span>
                      <div className="absolute left-3 right-3 bottom-0 h-px bg-white/[0.04] opacity-0 group-hover:opacity-100 transition-opacity" />
                    </button>
                  )
                })}
              </div>
            </div>
          ) : (
            /* Grid view */
            <div className="flex-1 overflow-auto p-3">
              <div className="grid grid-cols-[repeat(auto-fill,minmax(90px,1fr))] gap-1">
                {currentContent.map((item) => {
                  const Icon = item.icon
                  const isSelected = selectedItem === item.id
                  return (
                    <button
                      key={item.id}
                      onClick={() => setSelectedItem(item.id)}
                      onDoubleClick={() => handleItemDoubleClick(item)}
                      onContextMenu={(e) => handleContextMenu(e, item)}
                      className={cn(
                        "flex flex-col items-center gap-1 p-2 rounded-lg transition-colors",
                        isSelected ? "bg-[#0078d4]/25" : "hover:bg-white/[0.04]",
                      )}
                    >
                      <div className="w-12 h-12 flex items-center justify-center">
                        <Icon
                          className={cn("h-10 w-10", item.type === "folder" ? "text-yellow-500/90" : "text-white/60")}
                          strokeWidth={1}
                        />
                      </div>
                      <span className="text-[12px] text-white/90 text-center line-clamp-2 leading-tight">
                        {item.name}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {currentContent.length === 0 && (
            <div className="flex-1 flex flex-col items-center justify-center text-white/30">
              <Folder className="h-20 w-20 mb-3" strokeWidth={0.75} />
              {isLoading ? (
                <span className="text-sm">Loading…</span>
              ) : loadError ? (
                <>
                  <span className="text-sm">{loadError}</span>
                  <button
                    onClick={reloadDirectory}
                    className="mt-3 rounded-md border border-white/15 px-3 py-1 text-[13px] text-white/70 hover:bg-white/10"
                  >
                    Try again
                  </button>
                </>
              ) : (
                <span className="text-sm">{searchQuery ? "No items match your search" : "This folder is empty"}</span>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between h-7 px-3 bg-[#202020] border-t border-white/[0.06] text-[12px] text-white/50">
        <span>{currentContent.length} items</span>
        {selectedItem && <span>1 item selected</span>}
      </div>

      {/* Context menu */}
      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          item={contextMenu.item}
          onClose={() => setContextMenu(null)}
          onAction={handleContextAction}
        />
      )}
    </div>
  )
}