"use client"

import { useState } from "react"
import Image from "next/image"
import { ChevronRight, Play } from "lucide-react"
import { profile, type Project } from "@/content/profile"
import { cn } from "@/lib/utils"
import {
  BannerArt,
  categories,
  featuredProjects,
  hueOf,
  latestProjects,
  ProjectIcon,
  projectsIn,
  shortTitle,
  sortedProjects,
  StoreRow,
  tagline,
} from "./shared"

interface HomeProps {
  onOpenProject: (id: string) => void
  onOpenCategory: (name: string) => void
  onOpenLibrary: () => void
  onOpenResume: () => void
}

/** Rows per panel page, as in the Store's "Trending" panels */
const PANEL_PAGE = 3

// Layout follows the Windows 11 Store home: a hero carousel with a "spotlight" column beside
// it, then pairs of panels. The @container variants respond to the window's width, not the
// browser's, so the layout reflows when the window is resized or snapped to half the screen.
export function Home({ onOpenProject, onOpenCategory, onOpenLibrary, onOpenResume }: HomeProps) {
  // Spotlight: two projects that aren't already in the carousel
  const spotlight = sortedProjects.filter((p) => !p.featured).slice(0, 2)

  const panels = [
    ...categories.map((name) => ({ title: name, items: projectsIn(name), onTitle: () => onOpenCategory(name) })),
    { title: "Latest projects", items: latestProjects, onTitle: onOpenLibrary },
  ]

  return (
    <div className="space-y-8">
      <div className="grid gap-3 @4xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        {featuredProjects.length > 0 && <Hero items={featuredProjects} onOpenProject={onOpenProject} />}

        <div className="grid grid-rows-[2fr_1fr] gap-3">
          <ResumeCard onOpen={onOpenResume} />
          <div className="grid grid-cols-2 gap-3">
            {spotlight.map((p) => (
              <SpotlightTile key={p.id} project={p} onOpen={onOpenProject} />
            ))}
          </div>
        </div>
      </div>

      <div className="grid gap-4 @4xl:grid-cols-2">
        {panels.map((panel) => (
          <Panel key={panel.title} {...panel} onOpenProject={onOpenProject} />
        ))}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------------------------

/**
 * The hero carousel. Clicking the banner opens the project, like the Store. It doesn't rotate
 * on its own: content that moves without being asked is hard to read and an accessibility
 * problem (WCAG 2.2.2), so the arrows and pips are the only way to change slides.
 */
function Hero({ items, onOpenProject }: { items: Project[]; onOpenProject: (id: string) => void }) {
  const [index, setIndex] = useState(0)
  const project = items[index]
  const go = (delta: number) => setIndex((i) => (i + delta + items.length) % items.length)
  const hue = hueOf(project.id)
  const art = project.screenshots?.[0]

  return (
    <section aria-roledescription="carousel" aria-label="Featured projects" className="flex flex-col">
      <div className="relative">
        <BannerArt
          key={project.id}
          id={project.id}
          className="aspect-[16/9] cursor-pointer rounded-overlay animate-in fade-in duration-300"
        >
          <div className="absolute inset-0" onClick={() => onOpenProject(project.id)} />

          {/* Artwork on the right: the first screenshot if there is one, otherwise the icon */}
          <div className="pointer-events-none absolute right-[8%] top-1/2 -translate-y-1/2">
            {art ? (
              <Image src={art} alt="" width={360} height={220} className="w-[min(360px,38cqw)] rounded-control shadow-flyout" />
            ) : (
              <ProjectIcon project={project} size={148} className="bg-white/10 shadow-flyout" />
            )}
          </div>

          <div className="pointer-events-none absolute inset-y-0 left-0 flex w-[58%] flex-col justify-center pl-9">
            <h2 className="text-title text-white">{shortTitle(project)}</h2>
            <p className="mt-1 line-clamp-2 text-body text-white/85">{tagline(project) || project.summary}</p>
            <button
              onClick={() => onOpenProject(project.id)}
              // The button takes the banner's colour, the way the Store's "Get" does
              style={{ backgroundColor: `hsl(${hue} 70% 24%)` }}
              className="pointer-events-auto mt-6 h-8 w-[120px] rounded-control border border-white/20 text-body font-medium text-white shadow-sm hover:brightness-125 focus-fluent outline-none"
            >
              See details
            </button>
            {/* Where the Store shows the age rating: who it was for, and when */}
            <div className="mt-5 flex items-center gap-3">
              <ProjectIcon project={project} size={44} className="border border-white/40 bg-black/20" />
              <div className="text-caption leading-tight text-white/90">
                <div className="font-semibold">{project.org ?? profile.name}</div>
                <div>{project.period}</div>
                <div className="text-white/70">{project.stack.slice(0, 3).join(", ")}</div>
              </div>
            </div>
          </div>
        </BannerArt>

        {items.length > 1 && (
          <>
            <ArrowButton direction="left" label="Previous featured project" onClick={() => go(-1)} className="-left-3" />
            <ArrowButton direction="right" label="Next featured project" onClick={() => go(1)} className="-right-3" />
          </>
        )}
      </div>

      {items.length > 1 && (
        // Pips, like Windows' PipsPager
        <div className="mt-2 flex justify-center gap-1.5">
          {items.map((p, i) => (
            <button
              key={p.id}
              onClick={() => setIndex(i)}
              aria-label={`Show ${shortTitle(p)}`}
              aria-current={i === index}
              className={cn("h-1 w-1 rounded-full transition-colors", i === index ? "bg-fg" : "bg-fg-tertiary hover:bg-fg-secondary")}
            />
          ))}
        </div>
      )}
    </section>
  )
}

function ArrowButton({
  direction,
  label,
  onClick,
  className,
}: {
  direction: "left" | "right"
  label: string
  onClick: () => void
  className?: string
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      className={cn(
        "absolute top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-stroke-flyout acrylic text-fg shadow-flyout hover:bg-control-hover",
        className,
      )}
    >
      <Play className={cn("h-2.5 w-2.5 fill-current", direction === "left" && "rotate-180")} />
    </button>
  )
}

/** The big spotlight card, which in the Store promotes something outside the catalogue: here, the résumé. */
function ResumeCard({ onOpen }: { onOpen: () => void }) {
  return (
    <button
      onClick={onOpen}
      className="group relative flex min-h-[140px] items-center overflow-hidden rounded-overlay bg-gradient-to-br from-brand-pressed to-solid-base text-left outline-none focus-fluent"
    >
      <span className="relative z-10 pl-8 text-subtitle text-white">Read my résumé</span>
      <div className="absolute inset-y-[10%] right-[6%] aspect-square overflow-hidden rounded-overlay border-4 border-white/80 shadow-flyout transition-transform duration-200 group-hover:scale-[1.03]">
        <Image src="/images/profile.jpeg" alt="" fill sizes="240px" className="object-cover" />
      </div>
    </button>
  )
}

/** Small spotlight tile: full-bleed art with the name over a dark fade at the bottom */
function SpotlightTile({ project, onOpen }: { project: Project; onOpen: (id: string) => void }) {
  const art = project.screenshots?.[0]
  return (
    // min-h keeps room between the icon and a two-line name when the layout stacks in a narrow window
    <button onClick={() => onOpen(project.id)} className="group relative min-h-[120px] overflow-hidden rounded-overlay text-left outline-none focus-fluent">
      <BannerArt id={project.id} className="absolute inset-0 transition-transform duration-200 group-hover:scale-[1.03]">
        {art ? (
          <Image src={art} alt="" fill sizes="240px" className="object-cover" />
        ) : (
          <div className="absolute right-3 top-3">
            <ProjectIcon project={project} size={48} className="bg-white/10" />
          </div>
        )}
      </BannerArt>
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
      <span className="absolute bottom-3 left-4 right-3 line-clamp-2 text-body-strong text-white">{shortTitle(project)}</span>
    </button>
  )
}

/** "Trending games" style panel: a titled list that pages through its items three at a time. */
function Panel({
  title,
  items,
  onTitle,
  onOpenProject,
}: {
  title: string
  items: Project[]
  onTitle: () => void
  onOpenProject: (id: string) => void
}) {
  const [page, setPage] = useState(0)
  const pages = Math.max(1, Math.ceil(items.length / PANEL_PAGE))
  const shown = items.slice(page * PANEL_PAGE, page * PANEL_PAGE + PANEL_PAGE)

  return (
    <section className="rounded-overlay border border-stroke-card bg-card-fill px-6 pb-4 pt-6">
      <div className="flex items-center justify-between px-4 pb-5">
        <button onClick={onTitle} className="flex items-center gap-1.5 rounded-control text-subtitle text-fg outline-none hover:text-fg-secondary focus-fluent">
          {title}
          <ChevronRight className="h-5 w-5 text-fg-accent" />
        </button>
        <div className="flex gap-1">
          {(["left", "right"] as const).map((dir) => {
            const disabled = dir === "left" ? page === 0 : page >= pages - 1
            return (
              <button
                key={dir}
                disabled={disabled}
                onClick={() => setPage((p) => p + (dir === "left" ? -1 : 1))}
                aria-label={dir === "left" ? `Previous ${title}` : `More ${title}`}
                className="flex h-7 w-7 items-center justify-center rounded-full text-fg hover:bg-subtle-hover disabled:text-fg-disabled disabled:hover:bg-transparent"
              >
                <Play className={cn("h-2.5 w-2.5 fill-current", dir === "left" && "rotate-180")} />
              </button>
            )
          })}
        </div>
      </div>
      <div className="mx-4 mb-2 h-px bg-divider" />
      <div key={page} className="animate-in fade-in duration-200">
        {shown.map((p) => (
          <StoreRow key={p.id} project={p} onOpen={onOpenProject} />
        ))}
      </div>
    </section>
  )
}
