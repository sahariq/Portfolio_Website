"use client"

import { ChevronDown } from "lucide-react"
import { useState, useRef } from "react"
import { usePaint } from "@/apps/paint/paint-context"

type MenuSection = "file" | "edit" | "view" | null

export function PaintMenuBar({ onClearCanvas }: { onClearCanvas: () => void }) {
  const { canUndo, canRedo, undo, redo, zoom, setZoom } = usePaint()
  const [openMenu, setOpenMenu] = useState<MenuSection>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const menuButtonClass = (section: MenuSection) =>
    `px-3 py-1 text-xs font-medium border-b-2 transition-colors ${
      openMenu === section
        ? "border-brand text-fg bg-solid-base"
        : "border-transparent text-fg-secondary hover:text-fg"
    }`

  const closeMenus = () => setOpenMenu(null)

  return (
    <div className="relative border-b border-divider bg-solid-secondary px-1 py-0" onClick={closeMenus}>
      <div className="flex">
        <button
          className={menuButtonClass("file")}
          onClick={(e) => {
            e.stopPropagation()
            setOpenMenu(openMenu === "file" ? null : "file")
          }}
        >
          File
          <ChevronDown className="ml-1 inline h-3 w-3" />
        </button>
        <button
          className={menuButtonClass("edit")}
          onClick={(e) => {
            e.stopPropagation()
            setOpenMenu(openMenu === "edit" ? null : "edit")
          }}
        >
          Edit
          <ChevronDown className="ml-1 inline h-3 w-3" />
        </button>
        <button
          className={menuButtonClass("view")}
          onClick={(e) => {
            e.stopPropagation()
            setOpenMenu(openMenu === "view" ? null : "view")
          }}
        >
          View
          <ChevronDown className="ml-1 inline h-3 w-3" />
        </button>
      </div>

      {/* File Menu */}
      {openMenu === "file" ? (
        <div className="absolute left-0 top-full z-50 w-48 rounded-control border border-stroke-surface bg-solid-base shadow-flyout">
          <button className="block w-full px-3 py-2 text-left text-xs text-fg-secondary hover:bg-subtle-hover">
            New
          </button>
          <button
            className="block w-full px-3 py-2 text-left text-xs text-fg-secondary hover:bg-subtle-hover"
            onClick={() => {
              fileInputRef.current?.click()
              setOpenMenu(null)
            }}
          >
            Open
          </button>
          <button className="block w-full px-3 py-2 text-left text-xs text-fg-secondary hover:bg-subtle-hover">
            Save
          </button>
          <div className="border-t border-divider" />
          <button className="block w-full px-3 py-2 text-left text-xs text-fg-tertiary">
            Exit
          </button>
        </div>
      ) : null}

      {/* Edit Menu */}
      {openMenu === "edit" ? (
        <div className="absolute left-24 top-full z-50 w-48 rounded-control border border-stroke-surface bg-solid-base shadow-flyout">
          <button
            className="block w-full px-3 py-2 text-left text-xs text-fg-secondary hover:bg-subtle-hover disabled:text-fg-tertiary"
            onClick={() => {
              undo()
              setOpenMenu(null)
            }}
            disabled={!canUndo}
          >
            Undo
          </button>
          <button
            className="block w-full px-3 py-2 text-left text-xs text-fg-secondary hover:bg-subtle-hover disabled:text-fg-tertiary"
            onClick={() => {
              redo()
              setOpenMenu(null)
            }}
            disabled={!canRedo}
          >
            Redo
          </button>
          <div className="border-t border-divider" />
          <button
            className="block w-full px-3 py-2 text-left text-xs text-fg-secondary hover:bg-subtle-hover"
            onClick={() => {
              onClearCanvas()
              setOpenMenu(null)
            }}
          >
            Clear
          </button>
        </div>
      ) : null}

      {/* View Menu */}
      {openMenu === "view" ? (
        <div className="absolute left-48 top-full z-50 w-48 rounded-control border border-stroke-surface bg-solid-base shadow-flyout">
          <button className="block w-full px-3 py-2 text-left text-xs text-fg-secondary hover:bg-subtle-hover">
            Zoom In
          </button>
          <button className="block w-full px-3 py-2 text-left text-xs text-fg-secondary hover:bg-subtle-hover">
            Zoom Out
          </button>
          <button
            className="block w-full px-3 py-2 text-left text-xs text-fg-secondary hover:bg-subtle-hover"
            onClick={() => {
              setZoom(100)
              setOpenMenu(null)
            }}
          >
            Fit to Window
          </button>
        </div>
      ) : null}
    </div>
  )
}

