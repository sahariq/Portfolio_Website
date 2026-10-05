"use client"

import { useDesktop } from "@/contexts/desktop-context"
import { StartMenu } from "./start-menu"
import { Clock } from "./clock"
import { Search, ChevronUp, Volume2, Monitor } from "lucide-react"

export function Taskbar() {
  const { windows, focusWindow, startMenuOpen, setStartMenuOpen } = useDesktop()

  return (
    <>
      {startMenuOpen && <StartMenu />}
      <div className="absolute bottom-0 left-0 right-0 h-10 bg-[#0f172a]/90 backdrop-blur-md flex items-center justify-between z-[9999] select-none text-white text-xs font-sans border-t border-white/5">
        
        {/* Left Section: Start, White Search Bar, Cortana, Task View, Icon-only Apps */}
        <div className="flex items-center h-full flex-1 min-w-0">
          
          {/* Windows Start Button */}
          <button
            onClick={() => setStartMenuOpen(!startMenuOpen)}
            aria-label="Start"
            className={`flex h-full w-12 items-center justify-center transition-colors hover:bg-white/10 active:bg-white/20 ${
              startMenuOpen ? "bg-white/15" : ""
            }`}
          >
            <svg viewBox="0 0 88 88" className="h-4 w-4 fill-white">
              <path d="M0 12.402l35.687-4.86.016 34.423-35.67.203zm35.67 33.528l.028 34.453L0 75.58V45.672zm4.383-38.643L87.946 0v41.527l-47.893.284zm47.893 38.835L87.946 88l-47.893-6.732-.016-35.536z" />
            </svg>
          </button>

          {/* White Windows Search Bar */}
          <div className="flex items-center h-full w-64 bg-white text-slate-800 px-3 gap-2">
            <Search className="h-4 w-4 text-slate-500 shrink-0" />
            <input
              type="text"
              placeholder="Type here to search"
              className="bg-transparent border-none outline-none text-xs text-slate-900 placeholder-slate-500 w-full font-normal"
            />
          </div>

          {/* Cortana Circle Button */}
          <button 
            aria-label="Cortana"
            className="flex h-full w-10 items-center justify-center hover:bg-white/10 transition-colors shrink-0"
          >
            <div className="h-3.5 w-3.5 rounded-full border-[1.5px] border-white" />
          </button>

          {/* Task View Button */}
          <button 
            aria-label="Task View"
            className="flex h-full w-10 items-center justify-center hover:bg-white/10 transition-colors shrink-0"
          >
            <svg viewBox="0 0 16 16" className="h-4 w-4 fill-white">
              <path d="M1 2.5A1.5 1.5 0 0 1 2.5 1h11A1.5 1.5 0 0 1 15 2.5v11a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 1 13.5v-11zM2.5 2a.5.5 0 0 0-.5.5v11a.5.5 0 0 0 .5.5h11a.5.5 0 0 0 .5-.5v-11a.5.5 0 0 0-.5-.5h-11z" />
              <path d="M4 4h3v8H4V4zm5 0h3v8H9V4z" />
            </svg>
          </button>

          {/* Taskbar Icon-Only Window Buttons */}
          <div className="flex h-full items-center overflow-x-auto">
            {windows.map((window) => {
              const isActive = !window.isMinimized

              return (
                <button
                  key={window.id}
                  onClick={() => focusWindow(window.id)}
                  title={window.title}
                  className={`relative flex h-full w-12 items-center justify-center transition-colors shrink-0 ${
                    isActive
                      ? "bg-white/10 hover:bg-white/15"
                      : "bg-transparent hover:bg-white/10"
                  }`}
                >
                  <span className="text-lg flex items-center justify-center">
                    {window.icon}
                  </span>

                  {/* Active / Open Windows 10 Indicator Line */}
                  <div
                    className={`absolute bottom-0 left-2 right-2 h-[2px] transition-all ${
                      isActive ? "bg-[#0078d7]" : "bg-white/50"
                    }`}
                  />
                </button>
              )
            })}
          </div>
        </div>

        {/* Right Section: System Tray, Clock, Notification Center Badge */}
        <div className="flex items-center h-full shrink-0">
          
          {/* Chevron */}
          <button aria-label="Show hidden icons" className="h-full px-1.5 hover:bg-white/10 transition-colors flex items-center justify-center">
            <ChevronUp className="h-3.5 w-3.5 text-white/90" />
          </button>

          {/* Network / Ethernet */}
          <button aria-label="Network" className="h-full px-1.5 hover:bg-white/10 transition-colors flex items-center justify-center">
            <Monitor className="h-3.5 w-3.5 text-white/90" />
          </button>

          {/* Volume */}
          <button aria-label="Volume" className="h-full px-1.5 hover:bg-white/10 transition-colors flex items-center justify-center">
            <Volume2 className="h-3.5 w-3.5 text-white/90" />
          </button>

          {/* Date & Clock */}
          <div className="h-full px-2 hover:bg-white/10 transition-colors flex items-center justify-center cursor-default text-[11px] leading-tight text-right">
            <Clock />
          </div>

          {/* Action Center with Unread Badge */}
          <button aria-label="Action Center" className="h-full px-2 hover:bg-white/10 transition-colors flex items-center justify-center relative">
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 fill-white">
              <path d="M14 1a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H4.414A1 1 0 0 0 3.707 11.293L1.5 13.5V2a1 1 0 0 1 1-1h11zM2 2v9.086l1.293-1.293A2 2 0 0 1 4.707 9.207H14V2H2z"/>
            </svg>
            <span className="absolute bottom-1 right-1 bg-white text-black text-[9px] font-bold rounded-full h-3 w-3 flex items-center justify-center scale-90">
              1
            </span>
          </button>

          {/* Show Desktop Sliver */}
          <div 
            title="Peek at desktop"
            className="h-full w-[4px] border-l border-white/20 hover:bg-white/30 transition-colors"
          />
        </div>

      </div>
    </>
  )
}