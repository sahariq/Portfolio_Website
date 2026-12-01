"use client"

import type { MouseEvent, ReactNode } from "react"
import {
  Brush,
  Circle,
  Eraser,
  Minus,
  PaintBucket,
  Pencil,
  Pipette,
  Plus,
  Redo2,
  Save,
  Slash,
  Square,
  Undo2,
  ZoomIn,
} from "lucide-react"
import { useWindowFrame } from "@/components/os/window-frame"
import { cn } from "@/lib/utils"
import { useContextMenuStore, type MenuEntry } from "@/store/context-menu-store"
import { PaintCanvas } from "./paint-canvas"
import { CANVAS_SIZE, PALETTE, PaintProvider, ZOOM_STEPS, usePaint, type PaintTool } from "./paint-context"

const TOOLS: { id: PaintTool; label: string; key: string; icon: typeof Brush }[] = [
  { id: "pencil", label: "Pencil", key: "P", icon: Pencil },
  { id: "fill", label: "Fill", key: "G", icon: PaintBucket },
  { id: "eraser", label: "Eraser", key: "E", icon: Eraser },
  { id: "picker", label: "Colour picker", key: "I", icon: Pipette },
  { id: "magnifier", label: "Magnifier", key: "M", icon: ZoomIn },
  { id: "brush", label: "Brush", key: "B", icon: Brush },
]

const SHAPES: { id: PaintTool; label: string; key: string; icon: typeof Brush }[] = [
  { id: "line", label: "Line", key: "L", icon: Slash },
  { id: "rectangle", label: "Rectangle", key: "R", icon: Square },
  { id: "ellipse", label: "Oval", key: "O", icon: Circle },
]

/** One labelled section of the ribbon, e.g. "Tools" */
function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex h-full shrink-0 flex-col items-center justify-between border-r border-divider px-3 pb-1 pt-2 last:border-r-0">
      <div className="flex flex-1 items-center gap-2">{children}</div>
      <span className="text-caption text-fg-secondary">{label}</span>
    </div>
  )
}

function IconButton({
  label,
  active,
  disabled,
  onClick,
  children,
}: {
  label: string
  active?: boolean
  disabled?: boolean
  onClick: (e: MouseEvent<HTMLButtonElement>) => void
  children: ReactNode
}) {
  return (
    <button
      aria-label={label}
      aria-pressed={active}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-control border outline-none transition-colors duration-100 focus-fluent",
        disabled ? "border-transparent text-fg-disabled" : "hover:bg-subtle-hover active:bg-subtle-pressed",
        // The selected tool gets a faint accent fill and outline, as in Paint
        active ? "border-brand/60 bg-brand-subtle" : "border-transparent",
      )}
    >
      {children}
    </button>
  )
}

function Slider({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <label className="flex items-center gap-2 text-caption">
      <span className="w-12 text-fg-secondary">{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-24 accent-(--fl-accent)"
      />
      <span className="w-8 text-right tabular-nums">{value}</span>
    </label>
  )
}

function PaintWindow() {
  const paint = usePaint()
  const frame = useWindowFrame()
  const openMenu = useContextMenuStore((s) => s.open)
  const { tool, setTool, color, setColor, zoom, setZoom, history, commands } = paint

  const stepZoom = (direction: number) => {
    const at = ZOOM_STEPS.indexOf(zoom)
    setZoom(ZOOM_STEPS[Math.min(ZOOM_STEPS.length - 1, Math.max(0, (at === -1 ? 3 : at) + direction))])
  }

  const menus: Record<string, () => MenuEntry[]> = {
    File: () => [
      { label: "New", shortcut: "Ctrl+N", onSelect: () => commands.current?.clear() },
      // The hidden file input lives next to the canvas
      { label: "Open", shortcut: "Ctrl+O", onSelect: () => document.getElementById("paint-open-file")?.click() },
      { label: "Save", shortcut: "Ctrl+S", onSelect: () => commands.current?.save() },
      { type: "separator" },
      { label: "Exit", onSelect: () => frame?.close() },
    ],
    Edit: () => [
      { label: "Undo", shortcut: "Ctrl+Z", disabled: !history.canUndo, onSelect: () => commands.current?.undo() },
      { label: "Redo", shortcut: "Ctrl+Y", disabled: !history.canRedo, onSelect: () => commands.current?.redo() },
      { type: "separator" },
      { label: "Clear canvas", onSelect: () => commands.current?.clear() },
    ],
    View: () => [
      { label: "Zoom in", shortcut: "Ctrl+Plus", disabled: zoom >= 400, onSelect: () => stepZoom(1) },
      { label: "Zoom out", shortcut: "Ctrl+Minus", disabled: zoom <= 25, onSelect: () => stepZoom(-1) },
      { label: "100%", shortcut: "Ctrl+0", onSelect: () => setZoom(100) },
    ],
  }

  return (
    <div
      className="flex h-full select-none flex-col text-fg outline-none"
      // tabIndex makes the app focusable, so its shortcuts only fire while Paint is in use
      // (a listener on `window` would switch tools while you type in another app)
      tabIndex={-1}
      onPointerDown={(e) => e.currentTarget.focus({ preventScroll: true })}
      onKeyDown={(e) => {
        if ((e.target as HTMLElement).tagName === "INPUT") return
        const key = e.key.toLowerCase()
        if (e.ctrlKey || e.metaKey) {
          if (key === "z") (e.shiftKey ? commands.current?.redo : commands.current?.undo)?.()
          else if (key === "y") commands.current?.redo()
          else if (key === "s") commands.current?.save()
          else if (key === "=" || key === "+") stepZoom(1)
          else if (key === "-") stepZoom(-1)
          else if (key === "0") setZoom(100)
          else return
          return e.preventDefault()
        }
        const match = [...TOOLS, ...SHAPES].find((t) => t.key.toLowerCase() === key)
        if (match) setTool(match.id)
      }}
    >
      {/* Menus, with Save / Undo / Redo beside them as in Windows 11 Paint */}
      <div className="flex h-10 shrink-0 items-center gap-0.5 px-1 text-body">
        {Object.keys(menus).map((name) => (
          <button
            key={name}
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect()
              openMenu(r.left, r.bottom + 2, menus[name](), e.currentTarget)
            }}
            className="h-8 rounded-control px-2.5 outline-none hover:bg-subtle-hover active:bg-subtle-pressed focus-fluent"
          >
            {name}
          </button>
        ))}
        <span className="mx-1 h-5 w-px bg-divider" />
        <IconButton label="Save (Ctrl+S)" onClick={() => commands.current?.save()}>
          <Save className="size-4" strokeWidth={1.5} />
        </IconButton>
        <IconButton label="Undo (Ctrl+Z)" disabled={!history.canUndo} onClick={() => commands.current?.undo()}>
          <Undo2 className="size-4" strokeWidth={1.5} />
        </IconButton>
        <IconButton label="Redo (Ctrl+Y)" disabled={!history.canRedo} onClick={() => commands.current?.redo()}>
          <Redo2 className="size-4" strokeWidth={1.5} />
        </IconButton>
      </div>

      {/* Ribbon */}
      <div className="mx-2 mb-2 flex h-[104px] shrink-0 overflow-x-auto rounded-overlay border border-stroke-card bg-layer">
        <Group label="Tools">
          <div className="grid grid-cols-3 gap-0.5">
            {TOOLS.map((t) => (
              <IconButton key={t.id} label={`${t.label} (${t.key})`} active={tool === t.id} onClick={() => setTool(t.id)}>
                <t.icon className="size-4" strokeWidth={1.5} />
              </IconButton>
            ))}
          </div>
        </Group>

        <Group label="Shapes">
          <div className="flex flex-col gap-1">
            <div className="flex gap-0.5">
              {SHAPES.map((t) => (
                <IconButton key={t.id} label={`${t.label} (${t.key})`} active={tool === t.id} onClick={() => setTool(t.id)}>
                  <t.icon className="size-4" strokeWidth={1.5} />
                </IconButton>
              ))}
            </div>
            <label className="flex items-center gap-1.5 px-1 text-caption">
              <input
                type="checkbox"
                checked={paint.fillShapes}
                onChange={(e) => paint.setFillShapes(e.target.checked)}
                className="accent-(--fl-accent)"
              />
              Fill
            </label>
          </div>
        </Group>

        <Group label="Brush">
          <div className="flex flex-col gap-2">
            <Slider label="Size" value={paint.size} min={1} max={64} onChange={paint.setSize} />
            <Slider label="Opacity" value={paint.opacity} min={5} max={100} onChange={paint.setOpacity} />
          </div>
        </Group>

        <Group label="Colours">
          {/* The current colour, larger, then the palette */}
          <span
            className="size-9 shrink-0 rounded-full border-2 border-fg ring-1 ring-stroke-surface"
            style={{ backgroundColor: color }}
            title={`Current colour ${color}`}
          />
          <div className="grid grid-cols-10 gap-1">
            {PALETTE.map((swatch) => (
              <button
                key={swatch}
                aria-label={`Colour ${swatch}`}
                title={swatch}
                onClick={() => setColor(swatch)}
                style={{ backgroundColor: swatch }}
                className={cn(
                  "size-5 rounded-full border border-stroke-surface outline-none transition-transform hover:scale-110 focus-fluent",
                  color.toLowerCase() === swatch && "ring-2 ring-fg",
                )}
              />
            ))}
            {/* A third row: colours you mixed yourself */}
            {paint.recentColors.map((swatch) => (
              <button
                key={swatch}
                aria-label={`Colour ${swatch}`}
                title={swatch}
                onClick={() => setColor(swatch)}
                style={{ backgroundColor: swatch }}
                className="size-5 rounded-full border border-stroke-surface outline-none transition-transform hover:scale-110 focus-fluent"
              />
            ))}
          </div>
          <label
            title="Edit colours"
            className="relative flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[conic-gradient(red,yellow,lime,aqua,blue,magenta,red)] outline-none focus-within:ring-2 focus-within:ring-fg"
          >
            <Plus className="size-4 text-white drop-shadow-[0_1px_1px_black]" />
            {/* The browser's own colour picker, invisible but clickable over the wheel */}
            <input
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              aria-label="Edit colours"
              className="absolute inset-0 cursor-pointer opacity-0"
            />
          </label>
        </Group>
      </div>

      <PaintCanvas />

      {/* Status bar */}
      <div className="flex h-7 shrink-0 items-center gap-4 border-t border-divider px-3 text-caption text-fg-secondary">
        <span className="w-28 tabular-nums">{paint.cursor ? `${paint.cursor.x}, ${paint.cursor.y}px` : ""}</span>
        <span className="tabular-nums">
          {CANVAS_SIZE.width} × {CANVAS_SIZE.height}px
        </span>
        <span className="flex-1" />
        <span className="w-10 text-right tabular-nums">{zoom}%</span>
        <button aria-label="Zoom out" disabled={zoom <= 25} onClick={() => stepZoom(-1)} className="flex size-5 items-center justify-center rounded-control hover:bg-subtle-hover disabled:text-fg-disabled">
          <Minus className="size-3.5" />
        </button>
        <input
          type="range"
          min={0}
          max={ZOOM_STEPS.length - 1}
          value={Math.max(0, ZOOM_STEPS.indexOf(zoom))}
          onChange={(e) => setZoom(ZOOM_STEPS[Number(e.target.value)])}
          aria-label="Zoom"
          className="-mx-2 w-24 accent-(--fl-accent)"
        />
        <button aria-label="Zoom in" disabled={zoom >= 400} onClick={() => stepZoom(1)} className="flex size-5 items-center justify-center rounded-control hover:bg-subtle-hover disabled:text-fg-disabled">
          <Plus className="size-3.5" />
        </button>
      </div>
    </div>
  )
}

export function Paint() {
  return (
    <PaintProvider>
      <PaintWindow />
    </PaintProvider>
  )
}
