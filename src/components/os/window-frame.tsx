"use client"

import { createContext, useContext, type MouseEvent, type ReactNode } from "react"

/**
 * What a window offers the app inside it.
 *
 * Most apps ignore this: the window draws their title bar for them. An app whose registry
 * entry sets `customTitleBar` (Chrome, whose tabs live *in* the title bar) gets no title bar
 * and uses these pieces to build its own: a drag handler for the empty area, and the
 * ready-made minimize / maximize / close buttons.
 */
export interface WindowFrame {
  windowId: string
  /** Is this the focused window? Apps dim their chrome when it isn't. */
  isActive: boolean
  /** True when the app must draw the title bar itself */
  customTitleBar: boolean
  /** Put on the draggable area's onMouseDown */
  onDragStart: (e: MouseEvent) => void
  /** Put on the draggable area's onDoubleClick */
  onToggleMaximize: () => void
  /** Right-click system menu (Restore / Minimize / Maximize / Close) */
  onTitleBarContextMenu: (e: MouseEvent<HTMLElement>) => void
  /** The caption buttons, ready to place at the right edge */
  controls: ReactNode
  close: () => void
}

export const WindowFrameContext = createContext<WindowFrame | null>(null)

export function useWindowFrame() {
  return useContext(WindowFrameContext)
}
