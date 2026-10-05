"use client"

import React, { forwardRef, useCallback, useImperativeHandle, useRef, useState } from "react"
import {
  Menu,
  Folder,
  ImageIcon,
  Power,
  User,
  Settings,
  Sun,
  Camera,
  Tv,
  Gamepad2,
  Music,
  ShoppingBag,
} from "lucide-react"
import { useWindowStore } from "@/store/window-store"
import { apps } from "@/lib/apps"

export interface StartMenuRef {
  focusSearch: () => void
}

interface StartMenuProps {
  isOpen: boolean
  onClose: () => void
  divRef?: React.RefObject<HTMLDivElement>
  windowsIcons?: Record<string, React.ComponentType<{ className?: string }>>
}

const startMenuData = {
  recentlyAdded: [
    { id: "optional-features", name: "Optional Features", tileBg: "bg-[#0078d7]", iconKey: "OptionalFeatures" },
    { id: "chrome", name: "Google Chrome", tileBg: "bg-transparent", iconKey: "GoogleChrome" },
    { id: "xbox-smartglass", name: "Xbox One SmartGlass", tileBg: "bg-[#107c10]", iconKey: "XboxSmartGlass" },
  ],
  mostUsed: [
    { id: "file-explorer", name: "File Explorer", tileBg: "bg-[#0078d7]", iconKey: "FileExplorer" },
    { id: "control-panel", name: "Control Panel", tileBg: "bg-[#0078d7]", iconKey: "ControlPanel" },
    { id: "remote-desktop", name: "Remote Desktop", tileBg: "bg-[#d13438]", iconKey: "RemoteDesktop" },
    { id: "remote-desktop-conn", name: "Remote Desktop Connection", tileBg: "bg-[#0078d7]", iconKey: "RemoteDesktopConnection" },
    { id: "get-started", name: "Get Started", tileBg: "bg-[#0078d7]", iconKey: "GetStarted" },
    { id: "feedback-hub", name: "Feedback Hub", tileBg: "bg-[#0078d7]", iconKey: "FeedbackHub" },
  ],
  alphabetical: [
    {
      title: "#",
      items: [{ id: "3d-builder", name: "3D Builder", tileBg: "bg-[#4c4c4c]", iconKey: "ThreeDBuilder" }],
    },
    {
      title: "A",
      items: [{ id: "alarms-clock", name: "Alarms & Clock", tileBg: "bg-[#0078d7]", iconKey: "AlarmsClock" }],
    },
    {
      title: "C",
      items: [
        { id: "calculator", name: "Calculator", tileBg: "bg-[#0078d7]", iconKey: "Calculator" },
        { id: "calendar", name: "Calendar", tileBg: "bg-[#0078d7]", iconKey: "Calendar" },
      ],
    },
  ],
}

export const AppList = ({
  windowsIcons = {},
  onOpenApp,
}: {
  windowsIcons?: Record<string, React.ComponentType<{ className?: string }>>
  onOpenApp: (id: string) => void
}) => {
  const renderIcon = (iconKey: string, tileBg?: string) => {
    const IconComponent = windowsIcons[iconKey]

    return (
      <div className={`w-7 h-7 shrink-0 flex items-center justify-center ${tileBg || "bg-[#0078d7]"}`}>
        {IconComponent ? (
          <IconComponent className="w-4 h-4 text-white" />
        ) : (
          <div className="w-3.5 h-3.5 bg-white/60 rounded-xs" />
        )}
      </div>
    )
  }

  return (
    <div className="w-full overflow-y-auto px-1 py-1 text-xs select-none space-y-3">
      <div>
        <h3 className="text-[11px] text-white/60 font-normal mb-1 px-2">Recently added</h3>
        <div className="space-y-0.5">
          {startMenuData.recentlyAdded.map((app) => (
            <button
              key={app.id}
              onClick={() => onOpenApp(app.id)}
              className="flex w-full items-center gap-3 px-2 py-1 hover:bg-white/10 text-left transition-colors"
            >
              {renderIcon(app.iconKey, app.tileBg)}
              <span className="text-white/90 truncate">{app.name}</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-[11px] text-white/60 font-normal mb-1 px-2">Most used</h3>
        <div className="space-y-0.5">
          {startMenuData.mostUsed.map((app) => (
            <button
              key={app.id}
              onClick={() => onOpenApp(app.id)}
              className="flex w-full items-center gap-3 px-2 py-1 hover:bg-white/10 text-left transition-colors"
            >
              {renderIcon(app.iconKey, app.tileBg)}
              <span className="text-white/90 truncate">{app.name}</span>
            </button>
          ))}
        </div>
      </div>

      {startMenuData.alphabetical.map((section) => (
        <div key={section.title}>
          <div className="text-[#0078d7] font-semibold px-2 py-0.5 text-[12px]">{section.title}</div>
          <div className="space-y-0.5">
            {section.items.map((app) => (
              <button
                key={app.id}
                onClick={() => onOpenApp(app.id)}
                className="flex w-full items-center gap-3 px-2 py-1 hover:bg-white/10 text-left transition-colors"
              >
                {renderIcon(app.iconKey, app.tileBg)}
                <span className="text-white/90 truncate">{app.name}</span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

export const StartMenu = forwardRef<StartMenuRef, StartMenuProps>(function StartMenu(
  { isOpen, onClose, divRef, windowsIcons },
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
      className="absolute bottom-[40px] left-0 z-[9998] outline-none font-sans text-white select-none"
      aria-label="Start menu"
    >
      <div className="flex h-[640px] w-[640px] max-w-[98vw] overflow-hidden border border-white/10 bg-[#1e232a]/95 shadow-2xl backdrop-blur-xl">
        
        {/* Left Panel */}
        <div className="flex flex-1 min-w-0 bg-[#1e232a]">
          {/* Rail */}
          <div
            className={`relative flex flex-col justify-between py-2 transition-all duration-150 z-20 ${
              sidebarHovered ? "w-[180px] bg-[#2d323b] shadow-2xl" : "w-[48px] bg-transparent"
            }`}
            onMouseEnter={() => setSidebarHovered(true)}
            onMouseLeave={() => setSidebarHovered(false)}
          >
            <div className="space-y-1 px-1">
              <button className="flex h-10 w-full items-center gap-4 rounded-xs px-2.5 hover:bg-white/10 text-white/80 hover:text-white">
                <Menu className="h-4 w-4 shrink-0" />
                {sidebarHovered && <span className="text-[11px] font-semibold tracking-wider">START</span>}
              </button>

              <button className="flex h-10 w-full items-center gap-4 rounded-xs px-2.5 hover:bg-white/10 text-white/80 hover:text-white">
                <div className="flex h-5 w-5 items-center justify-center rounded-full bg-white/20 shrink-0">
                  <User className="h-3 w-3" />
                </div>
                {sidebarHovered && <span className="text-xs truncate">User</span>}
              </button>

              <button 
                onClick={() => handleOpenApp("file-explorer")} 
                className="flex h-10 w-full items-center gap-4 rounded-xs px-2.5 hover:bg-white/10 text-white/80 hover:text-white"
              >
                <Folder className="h-4 w-4 shrink-0" />
                {sidebarHovered && <span className="text-xs truncate">File Explorer</span>}
              </button>

              <button 
                onClick={() => handleOpenApp("photos")} 
                className="flex h-10 w-full items-center gap-4 rounded-xs px-2.5 hover:bg-white/10 text-white/80 hover:text-white"
              >
                <ImageIcon className="h-4 w-4 shrink-0" />
                {sidebarHovered && <span className="text-xs truncate">Pictures</span>}
              </button>

              <button 
                onClick={() => handleOpenApp("settings")} 
                className="flex h-10 w-full items-center gap-4 rounded-xs px-2.5 hover:bg-white/10 text-white/80 hover:text-white"
              >
                <Settings className="h-4 w-4 shrink-0" />
                {sidebarHovered && <span className="text-xs truncate">Settings</span>}
              </button>
            </div>

            <div className="px-1">
              <button 
                onClick={onClose} 
                className="flex h-10 w-full items-center gap-4 rounded-xs px-2.5 hover:bg-white/10 text-white/80 hover:text-white"
              >
                <Power className="h-4 w-4 shrink-0" />
                {sidebarHovered && <span className="text-xs truncate">Power</span>}
              </button>
            </div>
          </div>

          <AppList windowsIcons={windowsIcons} onOpenApp={handleOpenApp} />
        </div>

        {/* Right Panel: Live Tiles Container */}
        <div className="w-[360px] bg-[#1a1d24] p-3 overflow-y-auto space-y-5 border-l border-white/5">
          
          {/* Section 1: Life at a glance */}
          <div>
            <h3 className="text-[12px] font-normal text-white/80 mb-2">Life at a glance</h3>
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

              {/* Tile: Microsoft Edge */}
              <div onClick={() => handleOpenApp("browser")} className="bg-[#0078d7] p-2 flex flex-col items-center justify-center hover:outline hover:outline-2 hover:outline-white/60 cursor-pointer relative transition-all">
                {/* IMAGE PLACEHOLDER: Edge logo image (/icons/edge.png) */}
                <div className="text-3xl font-bold font-serif italic text-white leading-none mb-1">e</div>
                <span className="absolute bottom-1.5 left-2 text-[10px] text-white/90">Microsoft Edge</span>
              </div>

              {/* Tile: Photos (Landscape Image Tile) */}
              <div onClick={() => handleOpenApp("photos")} className="bg-[#d13438] hover:outline hover:outline-2 hover:outline-white/60 cursor-pointer relative overflow-hidden transition-all group">
                {/* IMAGE PLACEHOLDER: Replace background container below with <img src="/tiles/photos-bg.jpg" alt="Photos" className="absolute inset-0 w-full h-full object-cover" /> */}
                <div className="absolute inset-0 bg-gradient-to-b from-amber-600 via-amber-700 to-yellow-900" />
                <span className="absolute bottom-1.5 left-2 text-[10px] text-white font-medium drop-shadow-sm z-10">Photos</span>
                <div className="absolute bottom-1.5 right-2 z-10">
                  {/* IMAGE PLACEHOLDER: Small photo gallery icon overlay */}
                  <Camera className="h-3.5 w-3.5 text-white drop-shadow-sm" />
                </div>
              </div>

              {/* Tile: Weather */}
              <div onClick={() => handleOpenApp("weather")} className="bg-[#0078d7] p-2 flex flex-col items-center justify-center hover:outline hover:outline-2 hover:outline-white/60 cursor-pointer relative transition-all">
                {/* IMAGE PLACEHOLDER: Weather icon/graphic (/icons/weather.png) */}
                <Sun className="h-8 w-8 text-white mb-1" />
                <span className="absolute bottom-1.5 left-2 text-[10px] text-white/90">Weather</span>
              </div>

              {/* Tile: Skype Preview */}
              <div onClick={() => handleOpenApp("skype")} className="bg-[#0078d7] p-2 flex flex-col items-center justify-center hover:outline hover:outline-2 hover:outline-white/60 cursor-pointer relative transition-all">
                {/* IMAGE PLACEHOLDER: Skype logo image (/icons/skype.png) */}
                <div className="w-8 h-8 rounded-full border-2 border-white flex items-center justify-center text-sm font-bold mb-1">S</div>
                <span className="absolute bottom-1.5 left-2 text-[10px] text-white/90">Skype Preview</span>
              </div>

              {/* Tile: Facebook */}
              <div className="bg-[#3b5998] p-2 flex flex-col items-center justify-center hover:outline hover:outline-2 hover:outline-white/60 cursor-pointer relative transition-all">
                {/* IMAGE PLACEHOLDER: Facebook 'f' logo image (/icons/facebook.png) */}
                <span className="text-3xl font-bold text-white mb-1">f</span>
                <span className="absolute bottom-1.5 left-2 text-[10px] text-white/90">Facebook</span>
              </div>

              {/* Tile: Twitter (User Profile BG) */}
              <div className="bg-[#1da1f2] hover:outline hover:outline-2 hover:outline-white/60 cursor-pointer relative overflow-hidden transition-all">
                {/* IMAGE PLACEHOLDER: Twitter user selfie photo (/tiles/twitter-user.jpg) */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                <span className="absolute bottom-1.5 left-2 text-[10px] text-white font-medium z-10">Twitter</span>
                {/* IMAGE PLACEHOLDER: White Twitter Bird Logo Icon */}
                <span className="absolute bottom-1.5 right-2 text-white font-bold text-[10px] z-10">🐦</span>
              </div>

              {/* Tile: Store - Spans 2 cols */}
              <div onClick={() => handleOpenApp("store")} className="col-span-2 bg-[#0078d7] p-2 flex flex-col items-center justify-center hover:outline hover:outline-2 hover:outline-white/60 cursor-pointer relative transition-all">
                {/* IMAGE PLACEHOLDER: Windows Store Bag Icon (/icons/store.png) */}
                <ShoppingBag className="h-9 w-9 text-white mb-1" />
                <span className="absolute bottom-1.5 left-2 text-[10px] text-white/90">Store</span>
              </div>

              {/* Tile: Minecraft (Dirt texture & Banner) */}
              <div className="bg-[#107c10] hover:outline hover:outline-2 hover:outline-white/60 cursor-pointer relative overflow-hidden transition-all">
                {/* IMAGE PLACEHOLDER: Minecraft dirt tile texture background (/tiles/minecraft-dirt.jpg) */}
                <div className="absolute inset-0 bg-[#3a2214] opacity-90" />
                
                {/* Xbox Live Header Banner */}
                <div className="absolute top-0 left-0 right-0 h-4 bg-[#107c10] flex items-center px-1 gap-1 z-10">
                  {/* IMAGE PLACEHOLDER: Mini Xbox sphere logo */}
                  <span className="text-[8px] font-bold tracking-tight text-white uppercase">Xbox Live</span>
                </div>

                {/* Minecraft Title Logo */}
                {/* IMAGE PLACEHOLDER: Official Minecraft Logo PNG (/tiles/minecraft-logo.png) */}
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
            <h3 className="text-[12px] font-normal text-white/80 mb-2">Play and explore</h3>
            <div className="grid grid-cols-3 gap-1 auto-rows-[100px]">
              
              {/* Tile: Xbox */}
              <div className="bg-[#107c10] p-2 flex flex-col items-center justify-center hover:outline hover:outline-2 hover:outline-white/60 cursor-pointer relative transition-all">
                {/* IMAGE PLACEHOLDER: Xbox Sphere Logo (/icons/xbox-sphere.png) */}
                <Gamepad2 className="h-9 w-9 text-white mb-1" />
                <span className="absolute bottom-1.5 left-2 text-[10px] text-white/90">Xbox</span>
              </div>

              {/* Tile: Groove Music */}
              <div className="bg-[#0078d7] p-2 flex flex-col items-center justify-center hover:outline hover:outline-2 hover:outline-white/60 cursor-pointer relative transition-all">
                {/* IMAGE PLACEHOLDER: Groove Music Vinyl Disc Icon (/icons/groove.png) */}
                <Music className="h-8 w-8 text-white mb-1" />
                <span className="absolute bottom-1.5 left-2 text-[10px] text-white/90">Groove Music</span>
              </div>

              {/* Tile: Movies & TV */}
              <div className="bg-[#0078d7] p-2 flex flex-col items-center justify-center hover:outline hover:outline-2 hover:outline-white/60 cursor-pointer relative transition-all">
                {/* IMAGE PLACEHOLDER: Movies & TV Clapperboard Icon (/icons/movies-tv.png) */}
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