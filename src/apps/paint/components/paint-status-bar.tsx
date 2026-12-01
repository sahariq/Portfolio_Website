"use client"

import { usePaint } from "@/apps/paint/paint-context"

export function PaintStatusBar() {
  const { cursorPos, canvasSize, zoom } = usePaint()

  return (
    <div className="flex items-center justify-between border-t border-divider bg-solid-secondary px-3 py-1 text-xs text-fg-tertiary">
      <div className="flex items-center gap-4">
        <span>
          Pos: {cursorPos.x}, {cursorPos.y}
        </span>
        <span>
          Size: {canvasSize.width} x {canvasSize.height}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <span>{zoom}%</span>
      </div>
    </div>
  )
}
