"use client"

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import {
  Bell,
  BatteryMedium,
  Bluetooth,
  ChevronDown,
  ChevronUp,
  Moon,
  Plane,
  Settings,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
  Wifi,
} from "lucide-react"
import { apps } from "@/apps/registry"
import { cn } from "@/lib/utils"
import { useSettingsStore } from "@/store/settings-store"
import { useWindowStore } from "@/store/window-store"

/**
 * A panel that rises from the taskbar's right corner. Closes on Escape or a click outside
 * it. Buttons that toggle a flyout carry `data-flyout-toggle`, so clicking one again closes
 * the flyout through the button's own handler instead of closing and instantly reopening.
 */
function Flyout({ label, onClose, className, children }: { label: string; onClose: () => void; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Element
      if (ref.current?.contains(target) || target.closest?.("[data-flyout-toggle]")) return
      onClose()
    }
    const onKeyDown = (e: KeyboardEvent) => e.key === "Escape" && onClose()
    // Capture phase: this runs before anything inside the desktop can stop the event
    document.addEventListener("pointerdown", onPointerDown, true)
    document.addEventListener("keydown", onKeyDown)
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true)
      document.removeEventListener("keydown", onKeyDown)
    }
  }, [onClose])

  return (
    <div
      ref={ref}
      role="dialog"
      aria-label={label}
      onContextMenu={(e) => e.stopPropagation()}
      className={cn(
        "fixed bottom-[60px] right-3 z-[9998] select-none overflow-hidden rounded-overlay border border-stroke-surface text-fg shadow-flyout acrylic",
        "animate-in fade-in slide-in-from-bottom-6 duration-200 ease-fluent-decelerate",
        className,
      )}
    >
      {children}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Quick Settings (network / volume / battery button)
// ---------------------------------------------------------------------------

function Tile({ label, icon: Icon, on, onToggle }: { label: string; icon: typeof Wifi; on: boolean; onToggle: () => void }) {
  return (
    <div className="flex flex-col items-center gap-1.5">
      <button
        aria-pressed={on}
        aria-label={label}
        onClick={onToggle}
        className={cn(
          "flex h-12 w-full items-center justify-center rounded-control border outline-none transition-colors duration-100 focus-fluent",
          on
            ? "border-brand bg-brand text-on-brand hover:bg-brand-hover active:bg-brand-pressed"
            : "border-stroke-control bg-control hover:bg-control-hover active:bg-control-pressed",
        )}
      >
        <Icon className="size-4" strokeWidth={1.5} />
      </button>
      <span className="text-caption">{label}</span>
    </div>
  )
}

function SliderRow({ label, icon, value, onChange }: { label: string; icon: ReactNode; value: number; onChange: (v: number) => void }) {
  return (
    <label className="flex items-center gap-3">
      <span className="flex size-5 shrink-0 items-center justify-center">{icon}</span>
      <input
        type="range"
        min={0}
        max={100}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label={label}
        className="h-1 min-w-0 flex-1 accent-(--fl-accent)"
      />
      <span className="w-7 text-right text-caption tabular-nums text-fg-secondary">{value}</span>
    </label>
  )
}

export function QuickSettings({ onClose }: { onClose: () => void }) {
  const settings = useSettingsStore()
  const openWindow = useWindowStore((s) => s.openWindow)
  // These three have nothing real to control in a web page, so they only remember their state
  const [wifi, setWifi] = useState(true)
  const [bluetooth, setBluetooth] = useState(true)
  const [airplane, setAirplane] = useState(false)

  return (
    <Flyout label="Quick settings" onClose={onClose} className="w-[360px]">
      <div className="grid grid-cols-3 gap-x-2 gap-y-4 p-5">
        <Tile label="Wi-Fi" icon={Wifi} on={wifi && !airplane} onToggle={() => setWifi(!wifi)} />
        <Tile label="Bluetooth" icon={Bluetooth} on={bluetooth && !airplane} onToggle={() => setBluetooth(!bluetooth)} />
        <Tile label="Airplane mode" icon={Plane} on={airplane} onToggle={() => setAirplane(!airplane)} />
        {/* These three change the desktop for real */}
        <Tile label="Night light" icon={Moon} on={settings.nightLight} onToggle={() => settings.setNightLight(!settings.nightLight)} />
        <Tile label="Animations" icon={Sparkles} on={settings.animationsEnabled} onToggle={() => settings.setAnimationsEnabled(!settings.animationsEnabled)} />
        <Tile label="Sounds" icon={Bell} on={settings.soundsEnabled} onToggle={() => settings.setSoundsEnabled(!settings.soundsEnabled)} />
      </div>

      <div className="space-y-5 px-5 pb-6">
        <SliderRow label="Brightness" icon={<Sun className="size-4" strokeWidth={1.5} />} value={settings.brightness} onChange={settings.setBrightness} />
        <SliderRow
          label="Volume"
          icon={settings.volume === 0 || !settings.soundsEnabled ? <VolumeX className="size-4" strokeWidth={1.5} /> : <Volume2 className="size-4" strokeWidth={1.5} />}
          value={settings.volume}
          onChange={settings.setVolume}
        />
      </div>

      <div className="flex h-12 items-center justify-between border-t border-divider bg-black/20 px-4">
        <span className="flex items-center gap-2 text-caption">
          <BatteryMedium className="size-4" strokeWidth={1.5} />
          87%
        </span>
        <button
          aria-label="All settings"
          title="All settings"
          onClick={() => {
            openWindow(apps.settings)
            onClose()
          }}
          className="flex size-8 items-center justify-center rounded-control outline-none hover:bg-subtle-hover active:bg-subtle-pressed focus-fluent"
        >
          <Settings className="size-4" strokeWidth={1.5} />
        </button>
      </div>
    </Flyout>
  )
}

// ---------------------------------------------------------------------------
// Calendar (clock)
// ---------------------------------------------------------------------------

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"]

export function CalendarFlyout({ onClose }: { onClose: () => void }) {
  const today = useMemo(() => new Date(), [])
  /** First day of the month being shown */
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1))

  // Always six rows of seven days, starting on the Sunday on or before the 1st, so the
  // grid doesn't change height as you page through months
  const days = useMemo(() => {
    const start = new Date(month)
    start.setDate(1 - start.getDay())
    return Array.from({ length: 42 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i))
  }, [month])

  const shift = (delta: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + delta, 1))
  const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString()

  return (
    <Flyout label="Calendar" onClose={onClose} className="w-[334px]">
      <div className="border-b border-divider px-4 py-3 text-body">
        {today.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}
      </div>
      <div className="p-3">
        <div className="mb-2 flex items-center justify-between pl-2">
          <button
            onClick={() => setMonth(new Date(today.getFullYear(), today.getMonth(), 1))}
            title="Go to today"
            className="rounded-control px-1 text-body-strong outline-none hover:bg-subtle-hover focus-fluent"
          >
            {month.toLocaleDateString(undefined, { month: "long", year: "numeric" })}
          </button>
          <span className="flex gap-1">
            <button aria-label="Previous month" onClick={() => shift(-1)} className="flex size-8 items-center justify-center rounded-control outline-none hover:bg-subtle-hover focus-fluent">
              <ChevronUp className="size-4" />
            </button>
            <button aria-label="Next month" onClick={() => shift(1)} className="flex size-8 items-center justify-center rounded-control outline-none hover:bg-subtle-hover focus-fluent">
              <ChevronDown className="size-4" />
            </button>
          </span>
        </div>
        <div className="grid grid-cols-7 text-center text-caption">
          {WEEKDAYS.map((d) => (
            <span key={d} className="flex h-9 items-center justify-center font-semibold">
              {d}
            </span>
          ))}
          {days.map((day) => (
            <span
              key={day.toISOString()}
              className={cn(
                "mx-auto flex size-10 items-center justify-center rounded-full",
                sameDay(day, today) ? "bg-brand font-semibold text-on-brand" : day.getMonth() !== month.getMonth() && "text-fg-tertiary",
              )}
            >
              {day.getDate()}
            </span>
          ))}
        </div>
      </div>
    </Flyout>
  )
}
