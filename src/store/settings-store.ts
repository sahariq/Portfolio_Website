"use client"

import { create } from "zustand"
import { persist } from "zustand/middleware"

export type DesktopIconSize = "small" | "medium" | "large"
export type DesktopSortBy = "default" | "name" | "type"

interface SettingsStore {
  soundsEnabled: boolean
  animationsEnabled: boolean
  /** Desktop right-click → View / Sort by */
  desktopIconSize: DesktopIconSize
  showDesktopIcons: boolean
  desktopSortBy: DesktopSortBy
  setSoundsEnabled: (enabled: boolean) => void
  setAnimationsEnabled: (enabled: boolean) => void
  setDesktopIconSize: (size: DesktopIconSize) => void
  setShowDesktopIcons: (show: boolean) => void
  setDesktopSortBy: (sortBy: DesktopSortBy) => void
}

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set) => ({
      soundsEnabled: true,
      animationsEnabled: true,
      desktopIconSize: "medium",
      showDesktopIcons: true,
      desktopSortBy: "default",
      setSoundsEnabled: (enabled) => set({ soundsEnabled: enabled }),
      setAnimationsEnabled: (enabled) => set({ animationsEnabled: enabled }),
      setDesktopIconSize: (desktopIconSize) => set({ desktopIconSize }),
      setShowDesktopIcons: (showDesktopIcons) => set({ showDesktopIcons }),
      setDesktopSortBy: (desktopSortBy) => set({ desktopSortBy }),
    }),
    {
      name: "os-settings",
    },
  ),
)
