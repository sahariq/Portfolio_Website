"use client"

import { create } from "zustand"
import type { WindowState, AppDefinition, WindowPayload, SnapEdge } from "@/types/os"

interface WindowStore {
  windows: WindowState[]
  activeWindowId: string | null
  highestZIndex: number
  startMenuOpen: boolean
  /** Snap Assist: the empty half waiting to be filled after a window snapped to the other one */
  snapAssist: SnapEdge | null

  openWindow: (app: AppDefinition, payload?: WindowPayload) => void
  closeWindow: (id: string) => void
  minimizeWindow: (id: string) => void
  /** "Show the desktop" */
  minimizeAll: () => void
  maximizeWindow: (id: string) => void
  restoreWindow: (id: string) => void
  focusWindow: (id: string) => void
  /** Shown in the title bar and the taskbar tooltip, e.g. "Wikipedia - DuckDuckGo" */
  setWindowTitle: (id: string, title: string) => void
  updateWindowPosition: (id: string, x: number, y: number) => void
  updateWindowSize: (id: string, width: number, height: number) => void
  /** Snap to a half or quarter. With `assist`, a half-snap offers the other windows for the opposite half. */
  snapWindow: (id: string, edge: SnapEdge, options?: { assist?: boolean }) => void
  closeSnapAssist: () => void
  setStartMenuOpen: (open: boolean) => void
  toggleStartMenu: () => void
  getWindowById: (id: string) => WindowState | undefined
}

// Topmost visible window, used to hand focus over when one closes/minimizes
function topWindowId(windows: WindowState[]): string | null {
  const visible = windows.filter((w) => !w.isMinimized)
  if (visible.length === 0) return null
  return visible.reduce((a, b) => (b.zIndex > a.zIndex ? b : a)).id
}

export const useWindowStore = create<WindowStore>((set, get) => ({
  windows: [],
  activeWindowId: null,
  highestZIndex: 100,
  startMenuOpen: false,
  snapAssist: null,

  openWindow: (app, payload) => {
    const { windows, highestZIndex } = get()
    const existing = windows.find((w) => w.appId === app.id && !app.allowMultiple)

    if (existing) {
      // Reuse the window with fresh launch data (a new object, so apps notice every re-launch)
      if (payload) {
        set((s) => ({
          windows: s.windows.map((w) => (w.id === existing.id ? { ...w, payload: { ...payload } } : w)),
        }))
      }
      get().focusWindow(existing.id)
      return
    }

    const id = `window-${Date.now()}-${Math.random().toString(36).slice(2)}`
    const newZIndex = highestZIndex + 1
    const offset = (windows.length % 10) * 30

    set({
      windows: [
        ...windows,
        {
          id,
          appId: app.id,
          title: app.title,
          icon: app.icon,
          x: app.defaultX ?? 100 + offset,
          y: app.defaultY ?? 50 + offset,
          width: app.defaultWidth ?? 800,
          height: app.defaultHeight ?? 600,
          minWidth: app.minWidth ?? 400,
          minHeight: app.minHeight ?? 300,
          isMinimized: false,
          isMaximized: false,
          zIndex: newZIndex,
          snapEdge: null,
          payload,
        },
      ],
      activeWindowId: id,
      highestZIndex: newZIndex,
    })
  },

  closeWindow: (id) => {
    set((state) => {
      const windows = state.windows.filter((w) => w.id !== id)
      return {
        windows,
        snapAssist: windows.length > 1 ? state.snapAssist : null,
        activeWindowId: state.activeWindowId === id ? topWindowId(windows) : state.activeWindowId,
      }
    })
  },

  minimizeWindow: (id) => {
    set((state) => {
      const windows = state.windows.map((w) => (w.id === id ? { ...w, isMinimized: true } : w))
      return {
        windows,
        activeWindowId: state.activeWindowId === id ? topWindowId(windows) : state.activeWindowId,
      }
    })
  },

  setWindowTitle: (id, title) => {
    set((state) => {
      // Returning the same state object when nothing changed avoids re-rendering every window
      if (state.windows.find((w) => w.id === id)?.title === title) return state
      return { windows: state.windows.map((w) => (w.id === id ? { ...w, title } : w)) }
    })
  },

  minimizeAll: () => {
    set((state) => ({
      windows: state.windows.map((w) => (w.isMinimized ? w : { ...w, isMinimized: true })),
      activeWindowId: null,
    }))
  },

  maximizeWindow: (id) => {
    get().focusWindow(id)
    set((state) => ({
      windows: state.windows.map((w) =>
        w.id === id ? { ...w, isMaximized: true, isMinimized: false, snapEdge: null } : w,
      ),
    }))
  },

  restoreWindow: (id) => {
    get().focusWindow(id)
    set((state) => ({
      windows: state.windows.map((w) =>
        w.id === id ? { ...w, isMaximized: false, isMinimized: false, snapEdge: null } : w,
      ),
    }))
  },

  focusWindow: (id) => {
    const newZIndex = get().highestZIndex + 1
    set((state) => ({
      windows: state.windows.map((w) => (w.id === id ? { ...w, zIndex: newZIndex, isMinimized: false } : w)),
      activeWindowId: id,
      highestZIndex: newZIndex,
    }))
  },

  updateWindowPosition: (id, x, y) => {
    set((state) => ({
      windows: state.windows.map((w) => (w.id === id ? { ...w, x, y, snapEdge: null } : w)),
    }))
  },

  updateWindowSize: (id, width, height) => {
    set((state) => ({
      windows: state.windows.map((w) => (w.id === id ? { ...w, width, height } : w)),
    }))
  },

  snapWindow: (id, edge, options) => {
    get().focusWindow(id)
    set((state) => ({
      windows: state.windows.map((w) => (w.id === id ? { ...w, snapEdge: edge, isMaximized: false } : w)),
      snapAssist: null,
    }))

    // Snap Assist, like Windows 11: snap one window to a half and the other half offers your
    // remaining windows, so two clicks put them side by side. Skipped when the other half is
    // already taken or there's nothing to offer.
    if (!options?.assist || (edge !== "left" && edge !== "right")) return
    const opposite = edge === "left" ? "right" : "left"
    const others = get().windows.filter((w) => w.id !== id)
    const halfTaken = others.some((w) => w.snapEdge === opposite && !w.isMinimized)
    if (others.length > 0 && !halfTaken) set({ snapAssist: opposite })
  },

  closeSnapAssist: () => set({ snapAssist: null }),

  setStartMenuOpen: (open) => set({ startMenuOpen: open }),
  toggleStartMenu: () => set((state) => ({ startMenuOpen: !state.startMenuOpen })),

  getWindowById: (id) => get().windows.find((w) => w.id === id),
}))