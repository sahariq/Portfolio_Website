"use client"

import { createContext, useContext, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from "react"

export type PaintTool = "pencil" | "brush" | "eraser" | "fill" | "picker" | "magnifier" | "line" | "rectangle" | "ellipse"

/**
 * Things only the canvas can do. The canvas fills this in when it mounts; menus and
 * toolbar buttons call it. A ref (rather than state) because registering the commands
 * should not re-render anything.
 */
export interface CanvasCommands {
  undo: () => void
  redo: () => void
  /** Wipe to white, as a new undoable step */
  clear: () => void
  /** Download the picture as a PNG */
  save: () => void
  /** Draw an image file onto the canvas */
  open: (file: File) => void
}

interface PaintState {
  tool: PaintTool
  setTool: (tool: PaintTool) => void
  color: string
  /** Also remembers the colour in `recentColors` */
  setColor: (color: string) => void
  recentColors: string[]
  size: number
  setSize: (size: number) => void
  /** 1..100 */
  opacity: number
  setOpacity: (opacity: number) => void
  fillShapes: boolean
  setFillShapes: (fill: boolean) => void
  /** Percent */
  zoom: number
  setZoom: (zoom: number) => void
  cursor: { x: number; y: number } | null
  setCursor: (cursor: { x: number; y: number } | null) => void
  /** Reported by the canvas, so Undo / Redo can grey out */
  history: { canUndo: boolean; canRedo: boolean }
  setHistory: (history: { canUndo: boolean; canRedo: boolean }) => void
  commands: MutableRefObject<CanvasCommands | null>
}

export const CANVAS_SIZE = { width: 1152, height: 648 }
export const ZOOM_STEPS = [25, 50, 75, 100, 150, 200, 300, 400]

// The classic Paint palette: two rows of ten
export const PALETTE = [
  "#000000", "#7f7f7f", "#880015", "#ed1c24", "#ff7f27", "#fff200", "#22b14c", "#00a2e8", "#3f48cc", "#a349a4",
  "#ffffff", "#c3c3c3", "#b97a57", "#ffaec9", "#ffc90e", "#efe4b0", "#b5e61d", "#99d9ea", "#7092be", "#c8bfe7",
]

const PaintContext = createContext<PaintState | null>(null)

export function PaintProvider({ children }: { children: ReactNode }) {
  const [tool, setTool] = useState<PaintTool>("brush")
  const [color, setColorState] = useState("#000000")
  const [recentColors, setRecentColors] = useState<string[]>([])
  const [size, setSize] = useState(6)
  const [opacity, setOpacity] = useState(100)
  const [fillShapes, setFillShapes] = useState(false)
  const [zoom, setZoom] = useState(100)
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null)
  const [history, setHistory] = useState({ canUndo: false, canRedo: false })
  const commands = useRef<CanvasCommands | null>(null)

  // useMemo: consumers re-render only when one of these values actually changes
  const value = useMemo<PaintState>(
    () => ({
      tool,
      setTool,
      color,
      setColor: (next) => {
        setColorState(next)
        // Custom colours are remembered; palette colours are already one click away
        if (!PALETTE.includes(next.toLowerCase())) {
          setRecentColors((prev) => [next, ...prev.filter((c) => c !== next)].slice(0, 10))
        }
      },
      recentColors,
      size,
      setSize,
      opacity,
      setOpacity,
      fillShapes,
      setFillShapes,
      zoom,
      setZoom,
      cursor,
      setCursor,
      history,
      setHistory,
      commands,
    }),
    [tool, color, recentColors, size, opacity, fillShapes, zoom, cursor, history],
  )

  return <PaintContext.Provider value={value}>{children}</PaintContext.Provider>
}

export function usePaint() {
  const context = useContext(PaintContext)
  if (!context) throw new Error("usePaint must be used within a PaintProvider")
  return context
}
