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
  /** Quick Settings sliders and toggle. volume and brightness are 0..100 */
  volume: number
  brightness: number
  nightLight: boolean
  setSoundsEnabled: (enabled: boolean) => void
  setAnimationsEnabled: (enabled: boolean) => void
  setDesktopIconSize: (size: DesktopIconSize) => void
  setShowDesktopIcons: (show: boolean) => void
  setDesktopSortBy: (sortBy: DesktopSortBy) => void
  setVolume: (volume: number) => void
  setBrightness: (brightness: number) => void
  setNightLight: (on: boolean) => void
}

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set) => ({
      soundsEnabled: true,
      animationsEnabled: true,
      desktopIconSize: "medium",
      showDesktopIcons: true,
      desktopSortBy: "default",
      volume: 70,
      brightness: 100,
      nightLight: false,
      setSoundsEnabled: (enabled) => set({ soundsEnabled: enabled }),
      setAnimationsEnabled: (enabled) => set({ animationsEnabled: enabled }),
      setDesktopIconSize: (desktopIconSize) => set({ desktopIconSize }),
      setShowDesktopIcons: (showDesktopIcons) => set({ showDesktopIcons }),
      setDesktopSortBy: (desktopSortBy) => set({ desktopSortBy }),
      setVolume: (volume) => set({ volume }),
      setBrightness: (brightness) => set({ brightness }),
      setNightLight: (nightLight) => set({ nightLight }),
    }),
    {
      name: "os-settings",
    },
  ),
)
