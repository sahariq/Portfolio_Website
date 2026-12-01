"use client"

import { create } from "zustand"
import type { ComponentType } from "react"

// One global right-click menu for the whole desktop, like the OS has.
// Anything (desktop, icons, title bars, taskbar) opens it by passing a list of items;
// <ContextMenu /> in desktop.tsx draws whatever is in here.

export type MenuEntry =
  | {
      type?: "item"
      label: string
      icon?: ComponentType<{ className?: string }>
      shortcut?: string
      /** Bold, like the default action ("Open") in a real Windows menu */
      isDefault?: boolean
      disabled?: boolean
      /** Shows a check (checkbox) or dot (radio) */
      checked?: boolean
      checkStyle?: "check" | "radio"
      onSelect?: () => void
      submenu?: MenuEntry[]
    }
  | { type: "separator" }

interface ContextMenuState {
  menu: { x: number; y: number; items: MenuEntry[]; returnFocus: HTMLElement | null } | null
  open: (x: number, y: number, items: MenuEntry[], returnFocus?: HTMLElement | null) => void
  close: () => void
}

export const useContextMenuStore = create<ContextMenuState>((set) => ({
  menu: null,
  open: (x, y, items, returnFocus = null) => set({ menu: { x, y, items, returnFocus } }),
  close: () => set({ menu: null }),
}))
