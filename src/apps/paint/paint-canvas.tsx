"use client"

import { useEffect, useRef, type PointerEvent } from "react"
import { CANVAS_SIZE, ZOOM_STEPS, usePaint } from "./paint-context"

interface Point {
  x: number
  y: number
}

const MAX_HISTORY = 30
const WHITE = "#ffffff"

function hexToRgb(hex: string): [number, number, number] {
  const value = hex.replace("#", "")
  const full = value.length === 3 ? [...value].map((c) => c + c).join("") : value
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as [number, number, number]
}

/**
 * Bucket fill. Starting from one pixel, repaint every connected pixel of the same colour.
 * Pixels are tracked as plain numbers in a typed array (not {x, y} objects): the canvas has
 * about 750,000 pixels, and creating an object for each would stall the page.
 */
function floodFill(ctx: CanvasRenderingContext2D, start: Point, hex: string, alpha: number) {
  const { width, height } = ctx.canvas
  const image = ctx.getImageData(0, 0, width, height)
  const data = image.data
  const x0 = Math.min(width - 1, Math.max(0, Math.floor(start.x)))
  const y0 = Math.min(height - 1, Math.max(0, Math.floor(start.y)))
  const at = (y0 * width + x0) * 4
  const target = [data[at], data[at + 1], data[at + 2]]
  const [r, g, b] = hexToRgb(hex)
  // Blend the fill with what's there, so opacity works for fills too
  const fill = target.map((channel, i) => Math.round([r, g, b][i] * alpha + channel * (1 - alpha)))
  if (fill.every((channel, i) => channel === target[i])) return false

  const matches = (i: number) => data[i] === target[0] && data[i + 1] === target[1] && data[i + 2] === target[2]
  const stack = new Int32Array(width * height)
  let top = 0
  stack[top++] = y0 * width + x0
  while (top > 0) {
    const pixel = stack[--top]
    const i = pixel * 4
    if (!matches(i)) continue
    data[i] = fill[0]
    data[i + 1] = fill[1]
    data[i + 2] = fill[2]
    data[i + 3] = 255
    const x = pixel % width
    // Guard the stack: a pixel can be pushed by several neighbours before it is painted
    if (top + 4 >= stack.length) continue
    if (x > 0) stack[top++] = pixel - 1
    if (x < width - 1) stack[top++] = pixel + 1
    if (pixel >= width) stack[top++] = pixel - width
    if (pixel < width * (height - 1)) stack[top++] = pixel + width
  }
  ctx.putImageData(image, 0, 0)
  return true
}

export function PaintCanvas() {
  const paint = usePaint()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Pointer handlers run many times a second. They read the current settings from this ref,
  // so they never work with a stale colour or tool from an earlier render.
  const settings = useRef(paint)
  useEffect(() => {
    settings.current = paint
  })

  // Undo history: full snapshots of the picture, and where we are among them
  const snapshots = useRef<ImageData[]>([])
  const position = useRef(-1)
  // The stroke or shape in progress
  const gesture = useRef<{ last: Point; start: Point; base: ImageData | null } | null>(null)

  const context = () => canvasRef.current?.getContext("2d", { willReadFrequently: true }) ?? null

  const reportHistory = () =>
    settings.current.setHistory({ canUndo: position.current > 0, canRedo: position.current < snapshots.current.length - 1 })

  /** Record the picture as it is now as a new undo step. */
  const commit = () => {
    const ctx = context()
    if (!ctx) return
    // Doing something new after an undo discards the steps that were undone
    const kept = snapshots.current.slice(Math.max(0, position.current + 2 - MAX_HISTORY), position.current + 1)
    snapshots.current = [...kept, ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height)]
    position.current = snapshots.current.length - 1
    reportHistory()
  }

  const travel = (delta: number) => {
    const next = position.current + delta
    const ctx = context()
    if (!ctx || next < 0 || next >= snapshots.current.length) return
    position.current = next
    ctx.putImageData(snapshots.current[next], 0, 0)
    reportHistory()
  }

  const wipe = () => {
    const ctx = context()
    if (!ctx) return
    ctx.globalAlpha = 1
    ctx.fillStyle = WHITE
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
  }

  // Start with a white page (the first undo step), and hand the canvas commands to the app
  useEffect(() => {
    wipe()
    commit()
    const commands = settings.current.commands
    commands.current = {
      undo: () => travel(-1),
      redo: () => travel(1),
      clear: () => {
        wipe()
        commit()
      },
      save: () => {
        const a = document.createElement("a")
        a.href = canvasRef.current?.toDataURL("image/png") ?? ""
        a.download = "Untitled.png"
        a.click()
      },
      open: (file) => {
        const url = URL.createObjectURL(file)
        const image = new Image()
        image.onload = () => {
          const ctx = context()
          if (ctx) {
            wipe()
            // Shrink to fit, never enlarge
            const scale = Math.min(1, ctx.canvas.width / image.width, ctx.canvas.height / image.height)
            ctx.drawImage(image, 0, 0, image.width * scale, image.height * scale)
            commit()
          }
          URL.revokeObjectURL(url)
        }
        image.src = url
      },
    }
    return () => {
      commands.current = null
    }
    // Runs once: everything it uses is a ref or reads the latest settings through one
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /** Convert a pointer position on screen to a pixel on the canvas (they differ when zoomed). */
  const pointOf = (e: PointerEvent<HTMLCanvasElement>): Point => {
    const rect = e.currentTarget.getBoundingClientRect()
    return {
      x: ((e.clientX - rect.left) * e.currentTarget.width) / rect.width,
      y: ((e.clientY - rect.top) * e.currentTarget.height) / rect.height,
    }
  }

  const applyStroke = (ctx: CanvasRenderingContext2D) => {
    const { tool, color, size, opacity } = settings.current
    ctx.lineCap = tool === "pencil" ? "square" : "round"
    ctx.lineJoin = "round"
    ctx.lineWidth = tool === "pencil" ? Math.max(1, Math.round(size / 3)) : tool === "eraser" ? size * 2 : size
    // The eraser paints the page colour, as Paint's does
    ctx.strokeStyle = ctx.fillStyle = tool === "eraser" ? WHITE : color
    ctx.globalAlpha = tool === "eraser" ? 1 : opacity / 100
  }

  const drawShape = (ctx: CanvasRenderingContext2D, from: Point, to: Point) => {
    const { tool, fillShapes } = settings.current
    const base = gesture.current?.base
    // Redraw from the picture as it was when the drag began, so only the final shape remains
    if (base) ctx.putImageData(base, 0, 0)
    applyStroke(ctx)
    ctx.beginPath()
    if (tool === "line") {
      ctx.moveTo(from.x, from.y)
      ctx.lineTo(to.x, to.y)
    } else if (tool === "rectangle") {
      ctx.rect(from.x, from.y, to.x - from.x, to.y - from.y)
    } else {
      ctx.ellipse((from.x + to.x) / 2, (from.y + to.y) / 2, Math.abs(to.x - from.x) / 2, Math.abs(to.y - from.y) / 2, 0, 0, Math.PI * 2)
    }
    if (fillShapes && tool !== "line") ctx.fill()
    ctx.stroke()
  }

  const isShape = () => ["line", "rectangle", "ellipse"].includes(settings.current.tool)

  const onPointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    const ctx = context()
    if (!ctx || e.button === 1) return
    const point = pointOf(e)
    const s = settings.current

    if (s.tool === "picker") {
      const [r, g, b] = ctx.getImageData(Math.floor(point.x), Math.floor(point.y), 1, 1).data
      s.setColor(`#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`)
      s.setTool("brush") // Paint switches back to drawing once a colour is picked
      return
    }
    if (s.tool === "magnifier") {
      // Left-click zooms in, right-click (or Shift) zooms out
      const out = e.button === 2 || e.shiftKey
      const at = ZOOM_STEPS.indexOf(s.zoom)
      s.setZoom(ZOOM_STEPS[Math.min(ZOOM_STEPS.length - 1, Math.max(0, (at === -1 ? 3 : at) + (out ? -1 : 1)))])
      return
    }
    if (e.button !== 0) return
    if (s.tool === "fill") {
      if (floodFill(ctx, point, s.color, s.opacity / 100)) commit()
      return
    }

    // Keep receiving this pointer's events even if it leaves the canvas mid-stroke
    e.currentTarget.setPointerCapture(e.pointerId)
    gesture.current = { last: point, start: point, base: isShape() ? ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height) : null }
    if (!isShape()) {
      // A click without a drag still leaves a dot
      applyStroke(ctx)
      ctx.beginPath()
      ctx.moveTo(point.x, point.y)
      ctx.lineTo(point.x + 0.01, point.y)
      ctx.stroke()
    }
  }

  const onPointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    const point = pointOf(e)
    settings.current.setCursor({ x: Math.round(point.x), y: Math.round(point.y) })
    const ctx = context()
    const g = gesture.current
    if (!ctx || !g) return
    if (isShape()) return drawShape(ctx, g.start, point)
    applyStroke(ctx)
    ctx.beginPath()
    ctx.moveTo(g.last.x, g.last.y)
    ctx.lineTo(point.x, point.y)
    ctx.stroke()
    g.last = point
  }

  const endGesture = () => {
    if (!gesture.current) return
    gesture.current = null
    commit()
  }

  const { zoom, tool } = paint

  return (
    <div className="min-h-0 flex-1 overflow-auto bg-solid-secondary p-3">
      <canvas
        ref={canvasRef}
        width={CANVAS_SIZE.width}
        height={CANVAS_SIZE.height}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endGesture}
        onPointerCancel={endGesture}
        onPointerLeave={() => paint.setCursor(null)}
        onContextMenu={(e) => e.preventDefault()}
        className={`block touch-none bg-white shadow-card ${tool === "magnifier" ? "cursor-zoom-in" : "cursor-crosshair"}`}
        style={{ width: (CANVAS_SIZE.width * zoom) / 100, height: (CANVAS_SIZE.height * zoom) / 100 }}
      />
      {/* Hidden picker for File > Open */}
      <input
        ref={fileInputRef}
        id="paint-open-file"
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) paint.commands.current?.open(file)
          e.target.value = "" // so choosing the same file again still fires onChange
        }}
      />
    </div>
  )
}
