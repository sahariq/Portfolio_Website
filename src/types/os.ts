export type WindowPayload = Record<string, unknown>

/**
 * The screen regions a window can snap to, as in Windows 11: two halves and four quarters.
 * "Full screen" is not a snap zone: dragging to the top edge maximizes the window instead,
 * so the maximize button and double-click keep working the same way afterwards.
 */
export type SnapEdge = "left" | "right" | "top-left" | "top-right" | "bottom-left" | "bottom-right"

export interface WindowState {
  id: string
  appId: string
  title: string
  icon: string
  x: number
  y: number
  width: number
  height: number
  minWidth: number
  minHeight: number
  isMinimized: boolean
  isMaximized: boolean
  zIndex: number
  snapEdge: SnapEdge | null
  /** Per-window launch data, e.g. { path: "/Pictures" } for the file explorer */
  payload?: WindowPayload
}

export interface AppDefinition {
  id: string
  title: string
  icon: string
  defaultWidth?: number
  defaultHeight?: number
  defaultX?: number
  defaultY?: number
  minWidth?: number
  minHeight?: number
  allowMultiple?: boolean
  /** The app draws its own title bar (see components/os/window-frame.tsx) */
  customTitleBar?: boolean
}

export interface DesktopIconData {
  id: string
  title: string
  icon: string
  appId: string
  gridPosition: { row: number; col: number }
  description?: string
  /** Passed to openWindow so one app can open at different places */
  payload?: WindowPayload
}