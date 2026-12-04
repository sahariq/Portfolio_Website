"use client"

import type { ReactNode } from "react"
import Image from "next/image"
import { ExternalLink, Github, ImageIcon, Lock } from "lucide-react"
import { profile, type Project } from "@/content/profile"
import { cn } from "@/lib/utils"
import { categoryOf, ProjectIcon, projectsIn, StackChips, StoreRow, tagline } from "./shared"

interface ProjectPageProps {
  project: Project
  onOpenProject: (id: string) => void
  onOpenCategory: (name: string) => void
}

/** Number of empty slots shown when a project has no screenshots yet */
const PLACEHOLDER_SLOTS = 3

function Section({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-overlay border border-stroke-card bg-card-fill p-6", className)}>
      <h2 className="mb-3 text-subtitle text-fg">{title}</h2>
      {children}
    </section>
  )
}

const primaryButton =
  "flex h-9 w-full items-center justify-center gap-2 rounded-control bg-brand text-body font-medium text-on-brand hover:bg-brand-hover active:bg-brand-pressed focus-fluent outline-none"
const secondaryButton =
  "flex h-9 w-full items-center justify-center gap-2 rounded-control border border-stroke-control bg-control text-body text-fg hover:bg-control-hover focus-fluent outline-none"

/**
 * A Store product page. The left column is the app's identity card with the main action, and
 * stays put while the right column scrolls through screenshots, description, features and
 * details. The Store's "Get" button becomes "View source", the one thing a reviewer wants.
 */
export function ProjectPage({ project, onOpenProject, onOpenCategory }: ProjectPageProps) {
  const category = categoryOf(project)
  const related = projectsIn(category).filter((p) => p.id !== project.id)
  const shots = project.screenshots ?? []

  const info: [string, ReactNode][] = [
    ["Built by", profile.name],
    ...(project.org ? ([["Organisation", project.org]] as [string, ReactNode][]) : []),
    ["Timeline", project.period],
    [
      "Category",
      <button key="c" onClick={() => onOpenCategory(category)} className="text-fg-accent hover:underline">
        {category}
      </button>,
    ],
    [
      "Source",
      project.github ? (
        <a key="s" href={project.github} target="_blank" rel="noopener noreferrer" className="break-all text-fg-accent hover:underline">
          {project.github.replace(/^https?:\/\/(www\.)?/, "")}
        </a>
      ) : (
        "Not public"
      ),
    ],
  ]

  return (
    <div className="grid gap-6 @4xl:grid-cols-[300px_minmax(0,1fr)] @4xl:items-start">
      {/* Identity card. Sticky, so the main action is always in reach, as in the Store. */}
      <aside className="flex flex-col items-center rounded-overlay border border-stroke-card bg-card-fill p-6 text-center @4xl:sticky @4xl:top-0">
        <ProjectIcon project={project} size={120} className="shadow-flyout" />
        <h1 className="mt-5 text-title text-fg">{project.title.split(/\s[—–-]\s/)[0]}</h1>
        {tagline(project) && <p className="mt-1 text-body text-fg-secondary">{tagline(project)}</p>}
        <p className="mt-2 text-body text-fg-accent">{project.org ?? profile.name}</p>

        <div className="mt-5 flex w-full flex-col gap-2">
          {project.github && (
            <a href={project.github} target="_blank" rel="noopener noreferrer" className={primaryButton}>
              <Github className="h-4 w-4" />
              View source
            </a>
          )}
          {project.live && (
            <a href={project.live} target="_blank" rel="noopener noreferrer" className={project.github ? secondaryButton : primaryButton}>
              <ExternalLink className="h-4 w-4" />
              Live demo
            </a>
          )}
          {!project.github && !project.live && (
            // Honest about client work instead of a dead button
            <span className="flex h-9 w-full items-center justify-center gap-2 rounded-control border border-stroke-control text-body text-fg-tertiary">
              <Lock className="h-4 w-4" />
              Source is private
            </span>
          )}
        </div>

        {/* Where the Store puts the rating: the at-a-glance facts */}
        <div className="mt-5 grid w-full grid-cols-2 divide-x divide-divider border-t border-divider pt-4">
          <div>
            <div className="text-body-strong text-fg">{project.stack.length}</div>
            <div className="text-caption text-fg-tertiary">Technologies</div>
          </div>
          <div>
            <div className="text-body-strong text-fg">{project.period.split(/\s[–-]\s/)[0]}</div>
            <div className="text-caption text-fg-tertiary">Started</div>
          </div>
        </div>
      </aside>

      <div className="min-w-0 space-y-4">
        <Section title="Screenshots">
          {/* A horizontal strip that scrolls sideways, snapping to each shot */}
          <div className="-mx-1 flex snap-x gap-3 overflow-x-auto px-1 pb-2">
            {shots.length > 0
              ? shots.map((src, i) => (
                  <Image
                    key={src}
                    src={src}
                    alt={`${project.title} screenshot ${i + 1}`}
                    width={640}
                    height={360}
                    className="aspect-video h-[220px] w-auto shrink-0 snap-start rounded-control border border-stroke-card object-cover"
                  />
                ))
              : // Placeholder until screenshots are added in /admin (Projects → Screenshots)
                Array.from({ length: PLACEHOLDER_SLOTS }, (_, i) => (
                  <div
                    key={i}
                    className="flex aspect-video h-[220px] shrink-0 snap-start flex-col items-center justify-center gap-2 rounded-control border border-dashed border-stroke-control-strong bg-solid-base/40 text-fg-tertiary"
                  >
                    <ImageIcon className="h-8 w-8" strokeWidth={1.25} />
                    {i === 0 && <span className="text-caption">Screenshots coming soon</span>}
                  </div>
                ))}
          </div>
        </Section>

        <Section title="Description">
          <p className="text-body text-fg-secondary">{project.summary}</p>
          {project.highlights.length > 0 && (
            <>
              <h3 className="mb-2 mt-5 text-body-strong text-fg">Features</h3>
              <ul className="list-disc space-y-1.5 pl-5 text-body text-fg-secondary">
                {project.highlights.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            </>
          )}
        </Section>

        <Section title="Built with">
          <StackChips stack={project.stack} />
        </Section>

        <Section title="Additional information">
          <dl className="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-x-6 gap-y-4">
            {info.map(([label, value]) => (
              <div key={label}>
                <dt className="text-body-strong text-fg">{label}</dt>
                <dd className="text-body text-fg-secondary">{value}</dd>
              </div>
            ))}
          </dl>
        </Section>

        {related.length > 0 && (
          <Section title={`More in ${category}`}>
            {/* Rows carry their own padding for the hover fill, so pull them out to line up with the heading */}
            <div className="-mx-4 -mb-4 grid @3xl:grid-cols-2">
              {related.slice(0, 4).map((p) => (
                <StoreRow key={p.id} project={p} onOpen={onOpenProject} />
              ))}
            </div>
          </Section>
        )}
      </div>
    </div>
  )
}
