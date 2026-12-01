"use client"

import { useEffect, useMemo, useState } from "react"
import { ArrowLeft, ChevronLeft, ChevronRight, ImageIcon, RotateCw, ZoomIn, ZoomOut } from "lucide-react"
import { VirtualFileSystem } from "@/apps/photo-viewer/lib/virtual-file-system"
import { cn } from "@/lib/utils"

// Photos: a gallery of everything under Pictures, and a viewer for one image at a time.
//
// The files themselves live in public/files (served at /files/...). The folder listing comes
// from the same VirtualFileSystem that File Explorer uses, so both apps always agree.

interface Photo {
  name: string
  /** Where the browser can load it from, e.g. /files/Pictures/Trip/a.jpg */
  url: string
  /** The folder it is in, e.g. "Trip", used as the gallery heading */
  album: string
}

const IMAGE_EXT = /\.(png|jpe?g|gif|webp|avif)$/i
const GALLERY_ROOT = "/Pictures"

// Each path segment is encoded separately so spaces and "&" in names survive, but "/" does not get encoded
const toUrl = (virtualPath: string) => `/files${virtualPath.split("/").map(encodeURIComponent).join("/")}`

/** Images in a folder, plus those one level down (albums). */
async function loadPhotos(folder: string, includeSubfolders: boolean): Promise<Photo[]> {
  const vfs = new VirtualFileSystem()
  const entries = await vfs.listFiles(folder)
  const album = folder.split("/").pop() || "Pictures"
  const here = entries.filter((f) => f.type !== "directory" && IMAGE_EXT.test(f.name)).map((f) => ({ name: f.name, url: toUrl(f.path), album }))
  if (!includeSubfolders) return here
  const nested = await Promise.all(entries.filter((f) => f.type === "directory").map((dir) => loadPhotos(dir.path, false)))
  return [...here, ...nested.flat()]
}

function ToolButton({ label, disabled, onClick, children }: { label: string; disabled?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex size-8 items-center justify-center rounded-control outline-none transition-colors duration-100 focus-fluent",
        disabled ? "text-fg-disabled" : "hover:bg-subtle-hover active:bg-subtle-pressed",
      )}
    >
      {children}
    </button>
  )
}

interface PhotosProps {
  /** URL of an image to open straight away, e.g. /files/Pictures/Trip/a.jpg (from File Explorer) */
  file?: string
}

export function Photos({ file }: PhotosProps) {
  const [photos, setPhotos] = useState<Photo[]>([])
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading")
  /** Index of the open photo, or null while showing the gallery */
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const [zoom, setZoom] = useState(1)
  const [rotation, setRotation] = useState(0)

  // Opened on a file: show that file's folder. Opened from Start: show all of Pictures.
  useEffect(() => {
    let cancelled = false
    const folder = file ? decodeURIComponent(file).replace(/^\/files/, "").replace(/\/[^/]*$/, "") : GALLERY_ROOT
    setStatus("loading")
    loadPhotos(folder, !file)
      .then((list) => {
        if (cancelled) return
        setPhotos(list)
        const at = file ? list.findIndex((p) => decodeURIComponent(p.url) === decodeURIComponent(file)) : -1
        setOpenIndex(at === -1 ? null : at)
        setStatus("ready")
      })
      .catch(() => !cancelled && setStatus("error"))
    // The cleanup flag stops a slow, outdated request from overwriting a newer one
    return () => {
      cancelled = true
    }
  }, [file])

  const open = (index: number | null) => {
    setOpenIndex(index)
    setZoom(1)
    setRotation(0)
  }
  const step = (delta: number) => openIndex !== null && open((openIndex + delta + photos.length) % photos.length)

  const albums = useMemo(() => {
    const groups = new Map<string, { photo: Photo; index: number }[]>()
    photos.forEach((photo, index) => groups.set(photo.album, [...(groups.get(photo.album) ?? []), { photo, index }]))
    return [...groups]
  }, [photos])

  const current = openIndex === null ? null : photos[openIndex]

  // ---- gallery ----
  if (!current) {
    return (
      <div className="h-full overflow-y-auto bg-solid-secondary p-6 text-fg">
        <h1 className="mb-4 text-subtitle">Gallery</h1>
        {status !== "ready" || photos.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-20 text-fg-secondary">
            <ImageIcon className="size-12" strokeWidth={1} />
            <p className="text-body">
              {status === "loading" ? "Loading your photos…" : status === "error" ? "Couldn't load the Pictures folder." : "There are no photos in Pictures yet."}
            </p>
          </div>
        ) : (
          albums.map(([album, items]) => (
            <section key={album} className="mb-6">
              <h2 className="mb-2 text-body-strong">{album}</h2>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-1">
                {items.map(({ photo, index }) => (
                  <button
                    key={photo.url}
                    title={photo.name}
                    onClick={() => open(index)}
                    className="aspect-[16/10] overflow-hidden rounded-control outline-none ring-brand transition hover:ring-2 focus-fluent"
                  >
                    <img src={photo.url} alt={photo.name} loading="lazy" className="size-full object-cover" draggable={false} />
                  </button>
                ))}
              </div>
            </section>
          ))
        )}
      </div>
    )
  }

  // ---- viewer ----
  return (
    <div
      className="flex h-full flex-col bg-solid-secondary text-fg outline-none"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") step(1)
        else if (e.key === "ArrowLeft") step(-1)
        else if (e.key === "Escape") open(null)
        else if (e.key === "+" || e.key === "=") setZoom((z) => Math.min(4, z + 0.25))
        else if (e.key === "-") setZoom((z) => Math.max(0.25, z - 0.25))
      }}
    >
      <div className="flex h-12 shrink-0 items-center gap-1 px-2">
        <ToolButton label="Back to gallery" onClick={() => open(null)}>
          <ArrowLeft className="size-4" strokeWidth={1.5} />
        </ToolButton>
        <span className="min-w-0 flex-1 truncate px-2 text-body">{current.name}</span>
        <ToolButton label="Zoom out" disabled={zoom <= 0.25} onClick={() => setZoom((z) => Math.max(0.25, z - 0.25))}>
          <ZoomOut className="size-4" strokeWidth={1.5} />
        </ToolButton>
        <button
          title="Reset zoom"
          onClick={() => setZoom(1)}
          className="h-8 w-14 rounded-control text-caption outline-none hover:bg-subtle-hover focus-fluent"
        >
          {Math.round(zoom * 100)}%
        </button>
        <ToolButton label="Zoom in" disabled={zoom >= 4} onClick={() => setZoom((z) => Math.min(4, z + 0.25))}>
          <ZoomIn className="size-4" strokeWidth={1.5} />
        </ToolButton>
        <ToolButton label="Rotate" onClick={() => setRotation((r) => r + 90)}>
          <RotateCw className="size-4" strokeWidth={1.5} />
        </ToolButton>
      </div>

      <div className="group relative min-h-0 flex-1 overflow-hidden">
        <div className="flex size-full items-center justify-center p-4">
          <img
            key={current.url}
            src={current.url}
            alt={current.name}
            draggable={false}
            style={{ transform: `scale(${zoom}) rotate(${rotation}deg)` }}
            className="max-h-full max-w-full rounded-control object-contain shadow-flyout transition-transform duration-200 ease-fluent-decelerate animate-in fade-in"
          />
        </div>
        {/* Previous / next appear when the pointer is over the photo */}
        {photos.length > 1 &&
          ([
            [-1, "Previous", "left-3", ChevronLeft],
            [1, "Next", "right-3", ChevronRight],
          ] as const).map(([delta, label, side, Icon]) => (
            <button
              key={label}
              aria-label={label}
              onClick={() => step(delta)}
              className={cn(
                "acrylic absolute top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-control border border-stroke-flyout opacity-0 outline-none transition-opacity duration-150 focus-fluent focus-visible:opacity-100 group-hover:opacity-100",
                side,
              )}
            >
              <Icon className="size-4" />
            </button>
          ))}
      </div>

      {/* Filmstrip */}
      {photos.length > 1 && (
        <div className="flex h-16 shrink-0 items-center justify-center gap-1 overflow-x-auto border-t border-divider px-3">
          {photos.map((photo, index) => (
            <button
              key={photo.url}
              title={photo.name}
              onClick={() => open(index)}
              className={cn(
                "h-11 w-16 shrink-0 overflow-hidden rounded-control outline-none transition focus-fluent",
                index === openIndex ? "ring-2 ring-brand" : "opacity-60 hover:opacity-100",
              )}
            >
              <img src={photo.url} alt="" loading="lazy" className="size-full object-cover" draggable={false} />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
