"use client"

import { useEffect, useRef, useState } from "react"
import { ChevronDown, ChevronUp, X } from "lucide-react"

interface FindBarProps {
  /** Position and total, shown as "3/12"; null before the first search */
  result: { active: number; count: number } | null
  onFind: (query: string) => void
  onStep: (backwards: boolean) => void
  onClose: () => void
}

/** The little box that drops from the top-right corner on Ctrl+F */
export function FindBar({ result, onFind, onStep, onClose }: FindBarProps) {
  const [query, setQuery] = useState("")
  const inputRef = useRef<HTMLInputElement>(null)
  useEffect(() => inputRef.current?.focus(), [])

  const iconButton = "flex size-7 items-center justify-center rounded-full text-cr-text-2 hover:bg-cr-hover disabled:opacity-40"

  return (
    <div className="absolute right-4 top-0 z-30 flex h-11 items-center gap-1 rounded-b-xl bg-cr-popup pl-4 pr-2 text-[13px] shadow-[0_4px_12px_rgba(0,0,0,0.5)]">
      <input
        ref={inputRef}
        value={query}
        placeholder="Find in page"
        aria-label="Find in page"
        onChange={(e) => {
          setQuery(e.target.value)
          onFind(e.target.value)
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") onStep(e.shiftKey)
          if (e.key === "Escape") {
            e.stopPropagation()
            onClose()
          }
        }}
        className="w-44 bg-transparent text-cr-text outline-none placeholder:text-cr-text-3"
      />
      <span className="min-w-10 pr-2 text-right text-[12px] text-cr-text-3">
        {query && result ? `${result.active}/${result.count}` : ""}
      </span>
      <span className="h-6 w-px bg-cr-divider" />
      <button aria-label="Previous" disabled={!result?.count} onClick={() => onStep(true)} className={iconButton}>
        <ChevronUp className="size-4" />
      </button>
      <button aria-label="Next" disabled={!result?.count} onClick={() => onStep(false)} className={iconButton}>
        <ChevronDown className="size-4" />
      </button>
      <button aria-label="Close find bar" onClick={onClose} className={iconButton}>
        <X className="size-4" />
      </button>
    </div>
  )
}
