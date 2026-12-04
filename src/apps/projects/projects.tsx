"use client"

import { useState, type MouseEvent as ReactMouseEvent } from "react"
import Image from "next/image"
import { ArrowLeft, FileDown, Home as HomeIcon, Library, Search, X, type LucideIcon } from "lucide-react"
import { profile, projects } from "@/content/profile"
import { useWindowFrame } from "@/components/os/window-frame"
import { useWindowStore } from "@/store/window-store"
import { apps } from "@/apps/registry"
import { cn } from "@/lib/utils"
import type { WindowPayload } from "@/types/os"
import { Home } from "./home"
import { ProjectPage } from "./project-page"
import { categories, categoryIcon, categoryOf, projectsIn, sortedProjects, StoreCard } from "./shared"

// The Projects app, modelled on the Windows 11 Microsoft Store: a title bar with a centred
// search box and an account button, a nav rail with a second group pinned to the bottom, and
// pages on a raised layer with a rounded top-left corner.
//
// Navigation is a small history stack held in state (not the URL): each window has its own,
// the same way every Store window remembers its own back history.

type Route =
  | { kind: "home" }
  | { kind: "category"; name: string }
  | { kind: "library" }
  | { kind: "project"; id: string }
  | { kind: "search"; query: string }

const routeKey = (r: Route) => JSON.stringify(r)
const projectIdOf = (payload?: WindowPayload) => (typeof payload?.projectId === "string" ? payload.projectId : undefined)
const initialRoute = (payload?: WindowPayload): Route => {
  const id = projectIdOf(payload)
  return id && projects.some((p) => p.id === id) ? { kind: "project", id } : { kind: "home" }
}

// Clicks on controls inside the title bar must not start a window drag
const stop = (e: ReactMouseEvent) => e.stopPropagation()

export default function ProjectsApp({ payload }: { payload?: WindowPayload }) {
  const frame = useWindowFrame()
  const openWindow = useWindowStore((s) => s.openWindow)
  const [history, setHistory] = useState<Route[]>(() => [initialRoute(payload)])
  const [query, setQuery] = useState("")
  const route = history[history.length - 1]

  const navigate = (next: Route) => {
    if (routeKey(next) === routeKey(route)) return
    setHistory((h) => [...h, next])
  }
  const back = () => setHistory((h) => (h.length > 1 ? h.slice(0, -1) : h))
  const openProject = (id: string) => navigate({ kind: "project", id })
  const openCategory = (name: string) => navigate({ kind: "category", name })
  const openResume = () => openWindow(apps.pdf, { file: profile.resumeFile })

  // Re-launching the app with a project (from Start, say) jumps to that project. This is React's
  // "adjust state when a prop changes" pattern: compare during render instead of in an effect,
  // which would paint the old page first. openWindow sends a fresh payload object every launch.
  const [seenPayload, setSeenPayload] = useState(payload)
  if (payload !== seenPayload) {
    setSeenPayload(payload)
    const id = projectIdOf(payload)
    if (id) setHistory((h) => [...h, { kind: "project", id }])
  }

  const search = (value: string) => {
    setQuery(value)
    const q = value.trim()
    if (!q) {
      if (route.kind === "search") back()
      return
    }
    // Typing refines the current results page instead of stacking one per keystroke
    setHistory((h) => {
      const next: Route = { kind: "search", query: q }
      return h[h.length - 1].kind === "search" ? [...h.slice(0, -1), next] : [...h, next]
    })
  }

  const current = route.kind === "project" ? projects.find((p) => p.id === route.id) : undefined
  const selectedNav =
    route.kind === "home" ? "home" : route.kind === "library" ? "library" : route.kind === "category" ? route.name : current ? categoryOf(current) : null

  const navTo = (next: Route) => {
    setQuery("")
    navigate(next)
  }

  return (
    <div className="flex h-full flex-col select-none">
      {/* Title bar: empty space drags the window, like every Windows 11 app that draws its own */}
      <div
        className="flex h-12 shrink-0 items-center"
        onMouseDown={frame?.onDragStart}
        onDoubleClick={frame?.onToggleMaximize}
        onContextMenu={frame?.onTitleBarContextMenu}
      >
        {/* Like the Store, Back only appears once there is somewhere to go back to */}
        {history.length > 1 ? (
          <button
            onMouseDown={stop}
            onDoubleClick={stop}
            onClick={back}
            aria-label="Back"
            className="ml-1 flex h-8 w-10 items-center justify-center rounded-control text-fg hover:bg-subtle-hover active:bg-subtle-pressed"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
        ) : (
          <span className="w-5" />
        )}
        <img src={apps.projects.icon} alt="" className="ml-1 h-4 w-4" draggable={false} />
        <span className={cn("ml-4 text-caption", frame?.isActive === false ? "text-fg-tertiary" : "text-fg")}>Projects</span>

        <div className="flex min-w-0 flex-1 items-center justify-center gap-4 px-6">
          <label
            onMouseDown={stop}
            onDoubleClick={stop}
            className="flex h-8 w-full max-w-[600px] items-center gap-2 rounded-control border border-stroke-control bg-control pl-3 pr-2 focus-within:border-b-2 focus-within:border-b-brand focus-within:bg-solid-base"
          >
            <input
              value={query}
              onChange={(e) => search(e.target.value)}
              placeholder="Search projects, languages and tools"
              aria-label="Search projects"
              className="min-w-0 flex-1 bg-transparent text-body text-fg placeholder:text-fg-secondary outline-none select-text"
            />
            {query ? (
              <button onClick={() => search("")} aria-label="Clear search" className="rounded-control p-1 text-fg-secondary hover:bg-subtle-hover hover:text-fg">
                <X className="h-3.5 w-3.5" />
              </button>
            ) : (
              <Search className="h-3.5 w-3.5 text-fg-secondary" />
            )}
          </label>
        </div>

        {/* Where the Store has the account button: the person behind the projects */}
        <button
          onMouseDown={stop}
          onDoubleClick={stop}
          onClick={() => openWindow(apps.about)}
          aria-label={`About ${profile.name}`}
          title={profile.name}
          className="mr-6 shrink-0 rounded-full outline-none ring-1 ring-stroke-control hover:ring-fg-tertiary focus-fluent"
        >
          <Image src="/images/profile.jpeg" alt="" width={32} height={32} className="h-8 w-8 rounded-full object-cover" />
        </button>

        <div className="self-start" onMouseDown={stop} onDoubleClick={stop}>
          {frame?.customTitleBar && frame.controls}
        </div>
      </div>

      <div className="flex min-h-0 flex-1">
        {/* Nav rail: icon over label, an accent bar and pill on the current page. The second
            group sits at the bottom, where the Store keeps Downloads and Library. */}
        <nav aria-label="Projects navigation" className="flex w-[76px] shrink-0 flex-col items-center gap-1 pb-2 pt-1">
          <RailItem label="Home" Icon={HomeIcon} active={selectedNav === "home"} onClick={() => navTo({ kind: "home" })} />
          {categories.map((c) => (
            <RailItem key={c} label={c} Icon={categoryIcon(c)} active={selectedNav === c} onClick={() => navTo({ kind: "category", name: c })} />
          ))}
          <div className="mt-auto" />
          <RailItem label="Résumé" Icon={FileDown} active={false} onClick={openResume} />
          <RailItem label="Library" Icon={Library} active={selectedNav === "library"} onClick={() => navTo({ kind: "library" })} />
        </nav>

        {/* @container lets pages lay themselves out by the window's width, not the browser's.
            Keyed by route so every page starts scrolled to the top. */}
        <main
          key={routeKey(route)}
          className="@container min-w-0 flex-1 overflow-y-auto rounded-tl-overlay border-l border-t border-stroke-card bg-layer px-9 py-6 select-text"
        >
          <div className="mx-auto max-w-[1160px] animate-in fade-in slide-in-from-bottom-1 duration-200">
            <Page
              route={route}
              onOpenProject={openProject}
              onOpenCategory={openCategory}
              onOpenLibrary={() => navTo({ kind: "library" })}
              onOpenResume={openResume}
            />
          </div>
        </main>
      </div>
    </div>
  )
}

function RailItem({ label, Icon, active, onClick }: { label: string; Icon: LucideIcon; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative flex w-[66px] flex-col items-center gap-1 rounded-control py-2 text-[11px] leading-tight outline-none focus-fluent",
        active ? "bg-subtle-hover text-fg" : "text-fg-secondary hover:bg-subtle-hover hover:text-fg",
      )}
    >
      {active && <span className="absolute left-0 top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-full bg-brand" />}
      <Icon className={cn("h-5 w-5", active && "text-fg-accent")} strokeWidth={1.5} />
      <span className="text-center">{label}</span>
    </button>
  )
}

function Page({
  route,
  onOpenProject,
  onOpenCategory,
  onOpenLibrary,
  onOpenResume,
}: {
  route: Route
  onOpenProject: (id: string) => void
  onOpenCategory: (name: string) => void
  onOpenLibrary: () => void
  onOpenResume: () => void
}) {
  if (route.kind === "home") {
    return <Home onOpenProject={onOpenProject} onOpenCategory={onOpenCategory} onOpenLibrary={onOpenLibrary} onOpenResume={onOpenResume} />
  }

  if (route.kind === "project") {
    const project = projects.find((p) => p.id === route.id)
    if (project) return <ProjectPage project={project} onOpenProject={onOpenProject} onOpenCategory={onOpenCategory} />
    return <p className="text-body text-fg-secondary">This project doesn&apos;t exist any more.</p>
  }

  let title: string
  let items = sortedProjects
  if (route.kind === "search") {
    const q = route.query.toLowerCase()
    title = `Results for "${route.query}"`
    items = sortedProjects.filter((p) => `${p.title} ${p.summary} ${p.stack.join(" ")} ${categoryOf(p)}`.toLowerCase().includes(q))
  } else if (route.kind === "library") {
    title = "All projects"
  } else {
    title = route.name
    items = projectsIn(route.name)
  }

  return (
    <div>
      <h1 className="mb-1 text-title text-fg">{title}</h1>
      <p className="mb-6 text-body text-fg-tertiary">
        {items.length} {items.length === 1 ? "project" : "projects"}
      </p>
      <div className="grid gap-3 grid-cols-[repeat(auto-fill,minmax(300px,1fr))]">
        {items.map((p) => (
          <StoreCard key={p.id} project={p} onOpen={onOpenProject} />
        ))}
      </div>
      {items.length === 0 && <p className="text-body text-fg-secondary">No projects match. Try a language or tool, like Python or React.</p>}
    </div>
  )
}
