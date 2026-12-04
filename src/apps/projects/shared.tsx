"use client"

import Image from "next/image"
import type { CSSProperties, ReactNode } from "react"
import { Brain, FolderOpen, Globe, Shield, type LucideIcon } from "lucide-react"
import { projects, type Project } from "@/content/profile"
import { cn } from "@/lib/utils"

// Data helpers and building blocks shared by the Projects app's pages.

export const OTHER = "Other"

/** "Aegis — AI-Driven Threat Detection…" → "Aegis", for tight spots like cards */
export const shortTitle = (p: Project) => p.title.split(/\s[—–-]\s/)[0]
/** …and the part after the dash, used as a tagline when there is one */
export const tagline = (p: Project) => p.title.split(/\s[—–-]\s/).slice(1).join(" – ")

export const categoryOf = (p: Project) => p.category?.trim() || OTHER

/** Biggest category first (it leads the nav rail and the Home panels), "Other" always last */
export const categories: string[] = [...new Set(projects.map(categoryOf))].sort((a, b) => {
  if ((a === OTHER) !== (b === OTHER)) return a === OTHER ? 1 : -1
  return projects.filter((p) => categoryOf(p) === b).length - projects.filter((p) => categoryOf(p) === a).length
})

// Nav rail icons for the categories this portfolio uses; anything new gets a folder
const CATEGORY_ICONS: Record<string, LucideIcon> = { "AI & ML": Brain, Security: Shield, "Web apps": Globe }
export const categoryIcon = (name: string): LucideIcon => CATEGORY_ICONS[name] ?? FolderOpen

/** Featured first, then the order from profile.json */
export const sortedProjects = [...projects].sort((a, b) => Number(!!b.featured) - Number(!!a.featured))
export const featuredProjects = sortedProjects.filter((p) => p.featured)
export const projectsIn = (category: string) => sortedProjects.filter((p) => categoryOf(p) === category)

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"]
/** When a project started, from free text like "Jun 2025 – May 2026" or "2025". Used to sort by recency. */
function startOf(period: string) {
  const m = period.match(/(?:([A-Za-z]{3})[a-z]*\s+)?(\d{4})/)
  if (!m) return 0
  const month = m[1] ? Math.max(0, MONTHS.indexOf(m[1].toLowerCase())) : 0
  return Number(m[2]) * 12 + month
}
export const latestProjects = [...projects].sort((a, b) => startOf(b.period) - startOf(a.period))

/** The Store's "Action & adventure+5" line, as "Python+11": main technology, then how many more */
export const stackLine = (p: Project) => (p.stack.length > 1 ? `${p.stack[0]}+${p.stack.length - 1}` : (p.stack[0] ?? ""))

/** Stands where the Store shows a price. Honest labels only: is the code public or not. */
export const accessLabel = (p: Project) => (p.github ? "Open source" : p.live ? "Live" : "Private")

/**
 * A stable colour per project, from its id. Projects without artwork still get a banner and
 * tile that look deliberate, and each keeps the same colour on every visit.
 */
export function hueOf(id: string) {
  let hash = 0
  for (const ch of id) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0
  return hash % 360
}

export const gradientOf = (id: string): CSSProperties => {
  const hue = hueOf(id)
  return { backgroundImage: `linear-gradient(135deg, hsl(${hue} 65% 40%), hsl(${(hue + 30) % 360} 70% 24%))` }
}

/**
 * Banner background: the project's colour plus a faint dot pattern, standing in for the
 * illustrated artwork Store banners have. Purely decorative.
 */
export function BannerArt({ id, className, children }: { id: string; className?: string; children?: ReactNode }) {
  return (
    <div className={cn("relative overflow-hidden", className)} style={gradientOf(id)}>
      <div
        aria-hidden
        className="absolute inset-0 opacity-[0.12]"
        style={{ backgroundImage: "radial-gradient(white 1px, transparent 1.5px)", backgroundSize: "18px 18px" }}
      />
      {children}
    </div>
  )
}

/** The app-icon tile: the project's own icon if it has one, otherwise a coloured monogram. */
export function ProjectIcon({ project, size, className }: { project: Project; size: number; className?: string }) {
  if (project.icon) {
    return (
      <div
        className={cn("flex shrink-0 items-center justify-center rounded-overlay bg-control", className)}
        style={{ width: size, height: size }}
      >
        <Image src={project.icon} alt="" width={size} height={size} className="h-[72%] w-[72%] object-contain" />
      </div>
    )
  }
  return (
    <div
      aria-hidden
      className={cn("flex shrink-0 items-center justify-center rounded-overlay font-semibold text-white", className)}
      style={{ width: size, height: size, fontSize: size * 0.42, ...gradientOf(project.id) }}
    >
      {shortTitle(project).charAt(0)}
    </div>
  )
}

export function StackChips({ stack, max }: { stack: string[]; max?: number }) {
  const shown = max ? stack.slice(0, max) : stack
  return (
    <div className="flex flex-wrap gap-1.5">
      {shown.map((t) => (
        <span key={t} className="rounded-full bg-control px-2 py-0.5 text-caption text-fg-secondary">
          {t}
        </span>
      ))}
      {max && stack.length > max && <span className="px-1 text-caption text-fg-tertiary">+{stack.length - max}</span>}
    </div>
  )
}

/** The grey "Free" pill from the Store, here saying whether the source is public */
export function AccessBadge({ project }: { project: Project }) {
  return <span className="rounded-control bg-control px-2 py-1 text-caption text-fg">{accessLabel(project)}</span>
}

/** One row of a Store panel: 80px icon, name, a "Python+11" line, and the badge bottom-right. */
export function StoreRow({ project, onOpen }: { project: Project; onOpen: (id: string) => void }) {
  return (
    <button
      onClick={() => onOpen(project.id)}
      className="flex w-full items-stretch gap-5 rounded-overlay p-4 text-left outline-none transition-colors duration-100 hover:bg-subtle-hover active:bg-subtle-pressed focus-fluent"
    >
      <ProjectIcon project={project} size={80} />
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="line-clamp-2 text-body-strong text-fg">{project.title}</div>
        <div className="mt-1 truncate text-body text-fg-secondary">{stackLine(project)}</div>
        <div className="mt-auto flex justify-end pt-2">
          <AccessBadge project={project} />
        </div>
      </div>
    </button>
  )
}

/** Grid card for category, library and search pages: a StoreRow with room for the summary. */
export function StoreCard({ project, onOpen }: { project: Project; onOpen: (id: string) => void }) {
  return (
    <button
      onClick={() => onOpen(project.id)}
      className="flex flex-col gap-3 rounded-overlay border border-stroke-card bg-card-fill p-5 text-left outline-none transition-colors duration-100 hover:bg-control-hover active:bg-control-pressed focus-fluent"
    >
      <div className="flex gap-4">
        <ProjectIcon project={project} size={80} />
        <div className="min-w-0 flex-1">
          <div className="line-clamp-2 text-body-strong text-fg">{project.title}</div>
          <div className="mt-1 truncate text-body text-fg-secondary">{stackLine(project)}</div>
          <div className="mt-0.5 truncate text-caption text-fg-tertiary">
            {[project.org, project.period].filter(Boolean).join(" · ")}
          </div>
        </div>
      </div>
      <p className="line-clamp-2 text-body text-fg-secondary">{project.summary}</p>
      <div className="mt-auto flex justify-end">
        <AccessBadge project={project} />
      </div>
    </button>
  )
}
