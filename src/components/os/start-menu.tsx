"use client"

import React, { forwardRef, useCallback, useImperativeHandle, useRef, useState } from "react"
import {
  Menu,
  Power,
  User,
  Camera,
  Tv,
  Gamepad2,
  Music,
  ShoppingBag,
  Sun,
} from "lucide-react"
import { useWindowStore } from "@/store/window-store"
import { apps } from "@/apps/registry"

export interface StartMenuRef {
  focusSearch: () => void
}

interface StartMenuProps {
  isOpen: boolean
  onClose: () => void
  divRef?: React.RefObject<HTMLDivElement>
  windowsIcons?: Record<string, React.ComponentType<{ className?: string }>>
}

// Paths are root-relative (public/ is served at /). Verified against disk:
//   public/icons/calculator.png, public/icons/calendar.png, public/icons/Settings.ico
//   public/folder.png, public/Photos.ico, public/terminal.png, public/chrome.png
const startMenuData = {
  recentlyAdded: [
    { id: "calculator", name: "Calculator", tileBg: "bg-[#0078d7]", iconSrc: "/icons/apps/calculator.png" },
  ],
  mostUsed: [
    { id: "file-explorer", name: "File Explorer", tileBg: "bg-[#0078d7]", iconSrc: "/icons/system/folder.png" },
    { id: "settings", name: "Settings", tileBg: "bg-[#0078d7]", iconSrc: "/icons/system/settings.ico" },
    { id: "photos", name: "Photos", tileBg: "bg-[#d13438]", iconSrc: "/icons/system/photos.ico" },
  ],
  alphabetical: [
    {
      title: "C",
      items: [
        { id: "calculator", name: "Calculator", tileBg: "bg-[#0078d7]", iconSrc: "/icons/apps/calculator.png" },
        { id: "calendar", name: "Calendar", tileBg: "bg-[#0078d7]", iconSrc: "/icons/apps/calendar.png" },
        { id: "cmd", name: "Command Prompt", tileBg: "bg-[#1e1e1e]", iconSrc: "/icons/apps/terminal.png" },
      ],
    },
    {
      title: "F",
      items: [
        { id: "file-explorer", name: "File Explorer", tileBg: "bg-[#0078d7]", iconSrc: "/icons/system/folder.png" },
      ],
    },
    {
      title: "P",
      items: [
        { id: "photos", name: "Photos", tileBg: "bg-[#d13438]", iconSrc: "/icons/system/photos.ico" },
      ],
    },
    {
      title: "S",
      items: [
        { id: "settings", name: "Settings", tileBg: "bg-[#0078d7]", iconSrc: "/icons/system/settings.ico" },
      ],
    },
  ],
}

export const AppList = ({
  onOpenApp,
}: {
  onOpenApp: (id: string) => void
}) => {
  return (
    <div className="w-full overflow-y-auto px-1 py-2 select-none space-y-3">
      {/* Recently Added */}
      <div>
        <h3 className="text-caption text-fg-secondary mb-1 px-2">Recently added</h3>
        <div className="space-y-0.5">
          {startMenuData.recentlyAdded.map((app) => (
            <button
              key={`recent-${app.id}`}
              onClick={() => onOpenApp(app.id)}
              className="flex w-full items-center gap-3 rounded-control px-2 py-1.5 hover:bg-subtle-hover active:bg-subtle-pressed text-left transition-colors duration-100"
            >
              <div className={`w-7 h-7 shrink-0 flex items-center justify-center ${app.tileBg}`}>
                <img src={app.iconSrc} alt="" className="w-4 h-4 object-contain" />
              </div>
              <span className="text-body truncate">{app.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Most Used */}
      <div>
        <h3 className="text-caption text-fg-secondary mb-1 px-2">Most used</h3>
        <div className="space-y-0.5">
          {startMenuData.mostUsed.map((app) => (
            <button
              key={`most-${app.id}`}
              onClick={() => onOpenApp(app.id)}
              className="flex w-full items-center gap-3 rounded-control px-2 py-1.5 hover:bg-subtle-hover active:bg-subtle-pressed text-left transition-colors duration-100"
            >
              <div className={`w-7 h-7 shrink-0 flex items-center justify-center ${app.tileBg}`}>
                <img src={app.iconSrc} alt="" className="w-4 h-4 object-contain" />
              </div>
              <span className="text-body truncate">{app.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Alphabetical App Sections */}
      {startMenuData.alphabetical.map((section) => (
        <div key={section.title}>
          <div className="text-fg-accent font-semibold px-2 py-0.5 text-caption">{section.title}</div>
          <div className="space-y-0.5">
            {section.items.map((app) => (
              <button
                key={`alpha-${app.id}`}
                onClick={() => onOpenApp(app.id)}
                className="flex w-full items-center gap-3 rounded-control px-2 py-1.5 hover:bg-subtle-hover active:bg-subtle-pressed text-left transition-colors duration-100"
              >
                <div className={`w-7 h-7 shrink-0 flex items-center justify-center ${app.tileBg}`}>
                  <img src={app.iconSrc} alt="" className="w-4 h-4 object-contain" />
                </div>
                <span className="text-body truncate">{app.name}</span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

export const StartMenu = forwardRef<StartMenuRef, StartMenuProps>(function StartMenu(
  { isOpen, onClose, divRef },
  ref
) {
  const { openWindow } = useWindowStore()
  const rootRef = useRef<HTMLDivElement | null>(null)
  const searchRef = useRef<HTMLInputElement | null>(null)
  const [sidebarHovered, setSidebarHovered] = useState(false)

  useImperativeHandle(ref, () => ({
    focusSearch: () => {
      if (isOpen) {
        setTimeout(() => searchRef.current?.focus(), 0)
      }
    },
  }))

  const handleOpenApp = useCallback(
    (appId: string) => {
      const app = apps[appId]
      if (app) {
        openWindow(app)
        onClose()
      }
    },
    [openWindow, onClose]
  )

  const setRefs = useCallback(
    (node: HTMLDivElement | null) => {
      rootRef.current = node
      if (divRef && "current" in divRef) {
        ;(divRef as React.MutableRefObject<HTMLDivElement | null>).current = node
      }
    },
    [divRef]
  )

  if (!isOpen) return null

  return (
    <div
      ref={setRefs}
      tabIndex={0}
      className="absolute bottom-[60px] left-3 z-[9998] outline-none font-sans text-fg select-none animate-in fade-in slide-in-from-bottom-4 duration-200 ease-fluent-decelerate"
      aria-label="Start menu"
    >
      <div className="flex h-[640px] w-[640px] max-w-[98vw] overflow-hidden rounded-overlay border border-stroke-surface acrylic shadow-flyout">

        {/* Left Panel */}
        <div className="flex flex-1 min-w-0">
          {/* Rail */}
          <div
            className={`relative flex flex-col justify-between py-2 transition-all duration-150 z-20 ${
              sidebarHovered ? "w-[180px] bg-solid-quarternary shadow-flyout" : "w-[48px] bg-transparent"
            }`}
            onMouseEnter={() => setSidebarHovered(true)}
            onMouseLeave={() => setSidebarHovered(false)}
          >
            <div className="space-y-1 px-1">
              <button className="flex h-10 w-full items-center gap-4 rounded-control px-2.5 text-fg hover:bg-subtle-hover active:bg-subtle-pressed transition-colors duration-100">
                <Menu className="h-4 w-4 shrink-0" />
                {sidebarHovered && <span className="text-body-strong">Start</span>}
              </button>

              <button className="flex h-10 w-full items-center gap-4 rounded-control px-2.5 text-fg hover:bg-subtle-hover active:bg-subtle-pressed transition-colors duration-100">
                <div className="flex h-5 w-5 items-center justify-center rounded-full bg-control-hover shrink-0">
                  <User className="h-3 w-3" />
                </div>
                {sidebarHovered && <span className="text-body truncate">User</span>}
              </button>

              <button
                onClick={() => handleOpenApp("file-explorer")}
                className="flex h-10 w-full items-center gap-4 rounded-control px-2.5 text-fg hover:bg-subtle-hover active:bg-subtle-pressed transition-colors duration-100"
              >
                <img src="/icons/system/folder.png" alt="" className="h-4 w-4 shrink-0 object-contain" />
                {sidebarHovered && <span className="text-body truncate">File Explorer</span>}
              </button>

              <button
                onClick={() => handleOpenApp("photos")}
                className="flex h-10 w-full items-center gap-4 rounded-control px-2.5 text-fg hover:bg-subtle-hover active:bg-subtle-pressed transition-colors duration-100"
              >
                <img src="/icons/system/photos.ico" alt="" className="h-4 w-4 shrink-0 object-contain" />
                {sidebarHovered && <span className="text-body truncate">Pictures</span>}
              </button>

              <button
                onClick={() => handleOpenApp("settings")}
                className="flex h-10 w-full items-center gap-4 rounded-control px-2.5 text-fg hover:bg-subtle-hover active:bg-subtle-pressed transition-colors duration-100"
              >
                <img src="/icons/system/settings.ico" alt="" className="h-4 w-4 shrink-0 object-contain" />
                {sidebarHovered && <span className="text-body truncate">Settings</span>}
              </button>
            </div>

            <div className="px-1">
              <button
                onClick={onClose}
                className="flex h-10 w-full items-center gap-4 rounded-control px-2.5 text-fg hover:bg-subtle-hover active:bg-subtle-pressed transition-colors duration-100"
              >
                <Power className="h-4 w-4 shrink-0" />
                {sidebarHovered && <span className="text-body truncate">Power</span>}
              </button>
            </div>
          </div>

          <AppList onOpenApp={handleOpenApp} />
        </div>

        {/* Right Panel: Live Tiles Container */}
        <div className="w-[360px] bg-layer p-3 overflow-y-auto space-y-5 border-l border-divider">

          {/* Section 1: Life at a glance */}
          <div>
            <h3 className="text-body-strong mb-2">Life at a glance</h3>
            <div className="grid grid-cols-3 gap-1 auto-rows-[100px]">

              {/* Tile: Calendar (New Year's Eve) */}
              <div onClick={() => handleOpenApp("calendar")} className="bg-[#0078d7] p-2.5 flex flex-col justify-between hover:outline hover:outline-2 hover:outline-white/60 cursor-pointer transition-all">
                <div>
                  <div className="text-[12px] font-medium leading-tight">New Year's Eve</div>
                  <div className="text-white/80 text-[10px]">Tomorrow all day</div>
                </div>
                <div className="text-[11px] text-white/90">Friday 30</div>
              </div>

              {/* Tile: Mail (Xbox Live Rewards) - Spans 2 cols */}
              <div onClick={() => handleOpenApp("mail")} className="col-span-2 bg-[#0078d7] p-2.5 flex flex-col justify-between hover:outline hover:outline-2 hover:outline-white/60 cursor-pointer transition-all">
                <div>
                  <div className="text-[12px] font-medium leading-tight">Xbox Live Rewards</div>
                  <div className="text-white/80 text-[10px]">A deal worthy of a celebration</div>
                </div>
                <div className="flex justify-between items-center text-[11px] text-white/90">
                  <span>Mail</span>
                  <span className="font-semibold text-xs">2</span>
                </div>
              </div>

              {/* Tile: Google Chrome */}
              <div onClick={() => handleOpenApp("browser")} className="bg-[#0078d7] p-2 flex flex-col items-center justify-center hover:outline hover:outline-2 hover:outline-white/60 cursor-pointer relative transition-all">
                <img src="/icons/apps/browser.png" alt="Chrome" className="h-8 w-8 object-contain mb-1" />
                <span className="absolute bottom-1.5 left-2 text-[10px] text-white/90">Google Chrome</span>
              </div>

              {/* Tile: Photos */}
              <div onClick={() => handleOpenApp("photos")} className="bg-[#d13438] hover:outline hover:outline-2 hover:outline-white/60 cursor-pointer relative overflow-hidden transition-all group">
                <div className="absolute inset-0 bg-gradient-to-b from-amber-600 via-amber-700 to-yellow-900" />
                <span className="absolute bottom-1.5 left-2 text-[10px] text-white font-medium drop-shadow-sm z-10">Photos</span>
                <Camera className="absolute bottom-1.5 right-2 h-3.5 w-3.5 text-white drop-shadow-sm z-10" />
              </div>

              {/* Tile: Weather */}
              <div onClick={() => handleOpenApp("weather")} className="bg-[#0078d7] p-2 flex flex-col items-center justify-center hover:outline hover:outline-2 hover:outline-white/60 cursor-pointer relative transition-all">
                <Sun className="h-8 w-8 text-white mb-1" />
                <span className="absolute bottom-1.5 left-2 text-[10px] text-white/90">Weather</span>
              </div>

              {/* Tile: Skype Preview */}
              <div onClick={() => handleOpenApp("skype")} className="bg-[#0078d7] p-2 flex flex-col items-center justify-center hover:outline hover:outline-2 hover:outline-white/60 cursor-pointer relative transition-all">
                <div className="w-8 h-8 rounded-full border-2 border-white flex items-center justify-center text-sm font-bold mb-1">S</div>
                <span className="absolute bottom-1.5 left-2 text-[10px] text-white/90">Skype Preview</span>
              </div>

              {/* Tile: Facebook */}
              <div className="bg-[#3b5998] p-2 flex flex-col items-center justify-center hover:outline hover:outline-2 hover:outline-white/60 cursor-pointer relative transition-all">
                <span className="text-3xl font-bold text-white mb-1">f</span>
                <span className="absolute bottom-1.5 left-2 text-[10px] text-white/90">Facebook</span>
              </div>

              {/* Tile: Twitter */}
              <div className="bg-[#1da1f2] hover:outline hover:outline-2 hover:outline-white/60 cursor-pointer relative overflow-hidden transition-all">
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                <span className="absolute bottom-1.5 left-2 text-[10px] text-white font-medium z-10">Twitter</span>
                <span className="absolute bottom-1.5 right-2 text-white font-bold text-[10px] z-10">🐦</span>
              </div>

              {/* Tile: Store - Spans 2 cols */}
              <div onClick={() => handleOpenApp("store")} className="col-span-2 bg-[#0078d7] p-2 flex flex-col items-center justify-center hover:outline hover:outline-2 hover:outline-white/60 cursor-pointer relative transition-all">
                <ShoppingBag className="h-9 w-9 text-white mb-1" />
                <span className="absolute bottom-1.5 left-2 text-[10px] text-white/90">Store</span>
              </div>

              {/* Tile: Minecraft */}
              <div className="bg-[#107c10] hover:outline hover:outline-2 hover:outline-white/60 cursor-pointer relative overflow-hidden transition-all">
                <div className="absolute inset-0 bg-[#3a2214] opacity-90" />

                <div className="absolute top-0 left-0 right-0 h-4 bg-[#107c10] flex items-center px-1 gap-1 z-10">
                  <Gamepad2 className="w-3 h-3 text-white" />
                  <span className="text-[8px] font-bold tracking-tight text-white uppercase">Xbox Live</span>
                </div>

                <div className="absolute inset-0 flex items-center justify-center z-10 px-1 mt-2">
                  <span className="font-extrabold text-xs tracking-wider text-white drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)] border border-black/40 px-1 bg-black/30">
                    MINECRAFT
                  </span>
                </div>

                <span className="absolute bottom-1.5 left-2 text-[10px] text-white/90 z-10">Minecraft</span>
              </div>

            </div>
          </div>

          {/* Section 2: Play and explore */}
          <div>
            <h3 className="text-body-strong mb-2">Play and explore</h3>
            <div className="grid grid-cols-3 gap-1 auto-rows-[100px]">

              {/* Tile: Xbox */}
              <div className="bg-[#107c10] p-2 flex flex-col items-center justify-center hover:outline hover:outline-2 hover:outline-white/60 cursor-pointer relative transition-all">
                <Gamepad2 className="h-9 w-9 text-white mb-1" />
                <span className="absolute bottom-1.5 left-2 text-[10px] text-white/90">Xbox</span>
              </div>

              {/* Tile: Groove Music */}
              <div className="bg-[#0078d7] p-2 flex flex-col items-center justify-center hover:outline hover:outline-2 hover:outline-white/60 cursor-pointer relative transition-all">
                <Music className="h-8 w-8 text-white mb-1" />
                <span className="absolute bottom-1.5 left-2 text-[10px] text-white/90">Groove Music</span>
              </div>

              {/* Tile: Movies & TV */}
              <div className="bg-[#0078d7] p-2 flex flex-col items-center justify-center hover:outline hover:outline-2 hover:outline-white/60 cursor-pointer relative transition-all">
                <Tv className="h-8 w-8 text-white mb-1" />
                <span className="absolute bottom-1.5 left-2 text-[10px] text-white/90">Movies & TV</span>
              </div>

            </div>
          </div>

        </div>

      </div>
    </div>
  )
})