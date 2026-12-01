"use client"

import type React from "react"
import { useMemo, useState } from "react"
import Image from "next/image"
import { 
  Monitor, 
  Palette, 
  Shield, 
  Info, 
  Wifi, 
  Volume2, 
  Code, 
  FileText, 
  Github, 
  Linkedin, 
  Mail, 
  Cpu, 
  ShieldCheck, 
  ExternalLink,
  AppWindow,
  User,
  Clock,
  Gamepad2,
  Accessibility,
  Search as SearchIcon,
  RefreshCw,
  HardDrive,
} from "lucide-react"
import { useSettingsStore } from "@/store/settings-store"
import { useWindowStore } from "@/store/window-store"
import { Switch } from "@/components/ui/switch"
import { apps } from "@/apps/registry"
import { cn } from "@/lib/utils"
import { profile, skills } from "@/content/profile"

type CategoryId =
  | "system"
  | "devices"
  | "network"
  | "personalization"
  | "apps"
  | "accounts"
  | "time"
  | "gaming"
  | "accessibility"
  | "privacy"
  | "update"
  | "about"

interface Category {
  id: CategoryId
  title: string
  icon: typeof Monitor
}

// The Windows 11 Settings navigation, in its real order, plus "About" for the portfolio content.
const categories: Category[] = [
  { id: "system", title: "System", icon: Monitor },
  { id: "devices", title: "Bluetooth & devices", icon: HardDrive },
  { id: "network", title: "Network & internet", icon: Wifi },
  { id: "personalization", title: "Personalization", icon: Palette },
  { id: "apps", title: "Apps", icon: AppWindow },
  { id: "accounts", title: "Accounts", icon: User },
  { id: "time", title: "Time & language", icon: Clock },
  { id: "gaming", title: "Gaming", icon: Gamepad2 },
  { id: "accessibility", title: "Accessibility", icon: Accessibility },
  { id: "privacy", title: "Privacy & security", icon: Shield },
  { id: "update", title: "Windows Update", icon: RefreshCw },
  { id: "about", title: "About", icon: Info },
]

const titleOf = (id: CategoryId) => categories.find((c) => c.id === id)?.title ?? id

/** The left pane: account, search, and the category list. Always visible, as in Windows 11. */
function Sidebar({ selected, onSelect }: { selected: CategoryId; onSelect: (id: CategoryId) => void }) {
  const [query, setQuery] = useState("")

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q ? categories.filter((cat) => cat.title.toLowerCase().includes(q)) : categories
  }, [query])

  return (
    <nav className="flex w-[280px] shrink-0 flex-col gap-3 overflow-y-auto px-4 pb-4 pt-2" aria-label="Settings">
      {/* Account */}
      <button
        onClick={() => onSelect("about")}
        className="flex items-center gap-3 rounded-control p-2 text-left outline-none transition-colors duration-100 hover:bg-subtle-hover active:bg-subtle-pressed focus-fluent"
      >
        <Image
          src="/images/profile.jpeg"
          alt=""
          width={56}
          height={56}
          className="h-14 w-14 shrink-0 rounded-full object-cover"
        />
        <span className="min-w-0">
          <span className="block truncate text-body-strong">{profile.name}</span>
          <span className="block truncate text-caption text-fg-secondary">Local Account</span>
        </span>
      </button>

      {/* Search: a Fluent text box. The brighter bottom edge turns accent-coloured on focus. */}
      <label className="flex h-8 shrink-0 cursor-text items-center gap-2 rounded-control border border-stroke-control border-b-stroke-control-strong bg-control px-3 transition-colors duration-100 hover:bg-control-hover focus-within:border-b-brand focus-within:bg-control-input-active">
        <input
          type="text"
          placeholder="Find a setting"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="min-w-0 flex-1 bg-transparent text-body outline-none placeholder:text-fg-secondary"
        />
        <SearchIcon className="h-3.5 w-3.5 shrink-0 text-fg-secondary" />
      </label>

      <div className="space-y-1">
        {visible.map((cat) => {
          const Icon = cat.icon
          const isSelected = selected === cat.id
          return (
            <button
              key={cat.id}
              onClick={() => onSelect(cat.id)}
              aria-current={isSelected ? "page" : undefined}
              className={cn(
                "relative flex h-9 w-full items-center gap-4 rounded-control px-3 text-left text-body outline-none transition-colors duration-100 focus-fluent",
                isSelected ? "bg-subtle-hover" : "hover:bg-subtle-hover active:bg-subtle-pressed",
              )}
            >
              {/* The selection indicator: a small accent pill on the left edge */}
              {isSelected && <span className="absolute left-0 top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-full bg-brand" />}
              <Icon className="h-4 w-4 shrink-0" strokeWidth={1.5} />
              <span className="truncate">{cat.title}</span>
            </button>
          )
        })}
        {visible.length === 0 && <p className="px-3 py-2 text-caption text-fg-secondary">No results</p>}
      </div>
    </nav>
  )
}

/** One row on a settings page: icon, title and description on the left, the control on the right. */
function SettingRow({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: typeof Monitor
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <div className="flex min-h-[68px] items-center gap-4 rounded-control border border-stroke-card bg-card-fill px-4 py-3">
      <Icon className="h-5 w-5 shrink-0" strokeWidth={1.5} />
      <div className="min-w-0 flex-1">
        <div className="text-body">{title}</div>
        <div className="text-caption text-fg-secondary">{description}</div>
      </div>
      {children}
    </div>
  )
}

function CategoryContent({ selected }: { selected: CategoryId }) {
  const { soundsEnabled, animationsEnabled, setSoundsEnabled, setAnimationsEnabled } = useSettingsStore()
  const openWindow = useWindowStore((s) => s.openWindow)

  if (selected === "system") {
    return (
      <div className="space-y-1">
        <SettingRow icon={Volume2} title="System sounds" description="Play sounds for system events">
          <Switch checked={soundsEnabled} onCheckedChange={setSoundsEnabled} />
        </SettingRow>
        <SettingRow icon={Palette} title="Animation effects" description="Window animations and transitions">
          <Switch checked={animationsEnabled} onCheckedChange={setAnimationsEnabled} />
        </SettingRow>
      </div>
    )
  }

  if (selected === "about") {
    return (
      <div className="space-y-6 text-xs text-fg select-none max-w-2xl">
        {/* Hero / Identity Card */}
        <div className="flex items-start gap-4 p-4 bg-card-fill border border-divider rounded-control">
          <div className="w-16 h-16 rounded-full overflow-hidden border border-stroke-surface shrink-0 relative bg-gradient-to-br from-brand to-brand-pressed">
            <Image src="/images/profile.jpeg" alt={profile.name} width={64} height={64} className="w-full h-full object-cover" />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-base font-semibold text-fg">{profile.name}</h2>
            <p className="text-fg-tertiary text-xs">{profile.headline}</p>
            <p className="text-fg-tertiary text-[11px] mt-0.5">{profile.location}</p>
          </div>
          <div className="flex flex-col gap-1.5 shrink-0">
            <button
              onClick={() => openWindow(apps.pdf, { file: profile.resumeFile })}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-control hover:bg-control-hover border border-divider rounded-control text-xs transition-colors"
            >
              <FileText className="h-3.5 w-3.5 text-fg-accent" />
              <span>Resume</span>
            </button>
          </div>
        </div>

        {/* Device Specifications Table */}
        <div className="space-y-2.5">
          <h3 className="text-sm font-semibold text-fg flex items-center gap-2">
            <Cpu className="h-4 w-4 text-fg-accent" />
            Device specifications
          </h3>

          <div className="bg-card-fill border border-divider rounded-control divide-y divide-divider text-xs">
            <div className="grid grid-cols-3 p-2.5">
              <span className="text-fg-tertiary">Device name</span>
              <span className="col-span-2 text-fg font-mono">Sahar-Desktop</span>
            </div>
            <div className="grid grid-cols-3 p-2.5">
              <span className="text-fg-tertiary">Developer</span>
              <span className="col-span-2 text-fg">{profile.name}</span>
            </div>
            <div className="grid grid-cols-3 p-2.5">
              <span className="text-fg-tertiary">Role & Focus</span>
              <span className="col-span-2 text-fg">{profile.headline}</span>
            </div>
            <div className="grid grid-cols-3 p-2.5">
              <span className="text-fg-tertiary">Location</span>
              <span className="col-span-2 text-fg">{profile.location}</span>
            </div>
          </div>
        </div>

        {/* Windows Specifications (Skills) */}
        <div className="space-y-2.5">
          <h3 className="text-sm font-semibold text-fg flex items-center gap-2">
            <Code className="h-4 w-4 text-fg-accent" />
            Windows specifications (Installed Skills)
          </h3>

          <div className="bg-card-fill border border-divider rounded-control p-4 space-y-3">
            {Object.entries(skills).map(([category, items]) => (
              <div key={category}>
                <div className="text-fg-tertiary mb-1.5 text-[11px]">{category}</div>
                <div className="flex flex-wrap gap-1.5">
                  {items.map((skill) => (
                    <span key={skill} className="bg-control border border-divider text-fg text-[11px] px-2 py-0.5 rounded-control">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* System Overview (Bio) */}
        <div className="space-y-2.5">
          <h3 className="text-sm font-semibold text-fg flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-fg-accent" />
            System Overview
          </h3>
          <div className="bg-card-fill border border-divider rounded-control p-4 text-fg-secondary leading-relaxed text-xs space-y-3">
            {profile.aboutParagraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </div>

        {/* External Links */}
        <div className="pt-2">
          <div className="grid grid-cols-3 gap-2">
            <a
              href={profile.links.github}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 p-2 bg-card-fill border border-divider hover:bg-subtle-hover rounded-control transition-colors text-fg-secondary"
            >
              <Github className="h-4 w-4 text-fg-secondary" />
              <span>GitHub</span>
              <ExternalLink className="h-3 w-3 text-fg-tertiary ml-auto" />
            </a>
            <a
              href={profile.links.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 p-2 bg-card-fill border border-divider hover:bg-subtle-hover rounded-control transition-colors text-fg-secondary"
            >
              <Linkedin className="h-4 w-4 text-[#0a66c2]" />
              <span>LinkedIn</span>
              <ExternalLink className="h-3 w-3 text-fg-tertiary ml-auto" />
            </a>
            <a
              href={`mailto:${profile.email}`}
              className="flex items-center justify-center gap-2 p-2 bg-card-fill border border-divider hover:bg-subtle-hover rounded-control transition-colors text-fg-secondary"
            >
              <Mail className="h-4 w-4 text-fg-secondary" />
              <span>Email</span>
              <ExternalLink className="h-3 w-3 text-fg-tertiary ml-auto" />
            </a>
          </div>
        </div>
      </div>
    )
  }

  return <p className="text-body text-fg-secondary">These settings are managed automatically by the system.</p>
}

export function Settings() {
  const [selected, setSelected] = useState<CategoryId>("system")

  // Two panes on the window's own Mica background: navigation on the left, the page on the right.
  return (
    <div className="flex h-full select-none text-fg">
      <Sidebar selected={selected} onSelect={setSelected} />
      <main className="min-w-0 flex-1 overflow-y-auto px-6 pb-8 pt-2">
        <div className="mx-auto max-w-[1000px]">
          <h1 className="mb-6 text-title">{titleOf(selected)}</h1>
          <CategoryContent selected={selected} />
        </div>
      </main>
    </div>
  )
}
