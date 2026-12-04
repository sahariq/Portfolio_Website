"use client"

import type { ReactNode } from "react"
import Image from "next/image"
import { Award, Briefcase, Code, Coffee, FileText, FolderOpen, Github, GraduationCap, Linkedin, Mail, MapPin } from "lucide-react"
import { useWindowStore } from "@/store/window-store"
import { apps } from "@/apps/registry"
import { profile, skills, experience, education, certifications } from "@/content/profile"

// About Me doubles as the welcome screen. The desktop opens it on load (see components/os/desktop.tsx),
// so the top of the window has to work on its own: who, what, and the three actions a recruiter wants.
// Everything below the fold is the CV: experience first, because it's the strongest material.

const card = "bg-solid-quarternary rounded-overlay p-5 border border-stroke-surface"
const iconButton =
  "flex h-9 w-9 items-center justify-center rounded-control border border-stroke-control bg-control hover:bg-control-hover transition-colors"

function Section({ icon: Icon, title, children }: { icon: typeof Code; title: string; children: ReactNode }) {
  return (
    <section className={card}>
      <h2 className="text-sm font-medium text-fg mb-4 flex items-center gap-2">
        <Icon className="h-4 w-4 text-fg-accent" />
        {title}
      </h2>
      {children}
    </section>
  )
}

export function About() {
  const openWindow = useWindowStore((s) => s.openWindow)

  return (
    <div className="h-full bg-gradient-to-br from-solid-secondary to-solid-tertiary p-8 overflow-auto select-text">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Header: the part visible without scrolling, so it carries the pitch and the actions */}
        <header className="flex items-center gap-6">
          <Image
            src="/images/profile.jpeg"
            alt={`${profile.name} profile`}
            width={112}
            height={112}
            priority
            className="h-28 w-28 shrink-0 rounded-full object-cover border border-stroke-surface"
          />
          <div className="min-w-0">
            <h1 className="text-3xl font-semibold text-fg">{profile.name}</h1>
            <p className="text-fg-secondary mt-0.5">{profile.headline}</p>
            <p className="text-fg-tertiary text-xs mt-1 flex items-center gap-1">
              <MapPin className="h-3 w-3" />
              {profile.location}
            </p>
          </div>
        </header>

        <p className="text-sm text-fg-secondary leading-relaxed">{profile.aboutParagraphs[0]}</p>

        {/* Actions. Resume is the accent button: one primary action per view is the Fluent rule. */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => openWindow(apps.pdf, { file: profile.resumeFile })}
            className="flex h-9 items-center gap-2 rounded-control bg-brand px-4 text-sm font-medium text-on-brand hover:bg-brand-hover active:bg-brand-pressed transition-colors"
          >
            <FileText className="h-4 w-4" />
            Resume
          </button>
          <button
            onClick={() => openWindow(apps.projects)}
            className="flex h-9 items-center gap-2 rounded-control border border-stroke-control bg-control px-4 text-sm text-fg hover:bg-control-hover transition-colors"
          >
            <FolderOpen className="h-4 w-4" />
            Projects
          </button>
          <a
            href={`mailto:${profile.email}`}
            className="flex h-9 items-center gap-2 rounded-control border border-stroke-control bg-control px-4 text-sm text-fg hover:bg-control-hover transition-colors"
          >
            <Mail className="h-4 w-4" />
            Contact
          </a>
          <div className="ml-auto flex gap-2">
            <a href={profile.links.github} target="_blank" rel="noopener noreferrer" className={iconButton} aria-label="GitHub" title="GitHub">
              <Github className="h-4 w-4 text-fg-secondary" />
            </a>
            <a href={profile.links.linkedin} target="_blank" rel="noopener noreferrer" className={iconButton} aria-label="LinkedIn" title="LinkedIn">
              <Linkedin className="h-4 w-4 text-[#0a66c2]" />
            </a>
          </div>
        </div>

        <Section icon={Briefcase} title="Experience">
          <ol className="space-y-5">
            {experience.map((job) => (
              <li key={`${job.company}-${job.role}`} className="relative border-l-2 border-divider pl-4">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <h3 className="text-sm font-medium text-fg">{job.role}</h3>
                  <span className="text-[11px] text-fg-tertiary">{job.period}</span>
                </div>
                <div className="text-xs text-fg-secondary">
                  {[job.company, job.location].filter(Boolean).join(" · ")}
                </div>
                <ul className="mt-2 list-disc space-y-1 pl-4 text-[13px] text-fg-secondary leading-relaxed">
                  {job.bullets.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </Section>

        {profile.aboutParagraphs.length > 1 && (
          <Section icon={Coffee} title="More about me">
            <div className="text-sm text-fg-secondary leading-relaxed space-y-3">
              {profile.aboutParagraphs.slice(1).map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
          </Section>
        )}

        <Section icon={Code} title="Skills">
          <div className="space-y-3">
            {Object.entries(skills).map(([category, items]) => (
              <div key={category}>
                <div className="text-xs text-fg-tertiary mb-1">{category}</div>
                <div className="flex flex-wrap gap-1.5">
                  {items.map((s) => (
                    <span key={s} className="bg-control text-fg-secondary text-[11px] px-2 py-0.5 rounded-full">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Section>

        <div className="grid gap-6 sm:grid-cols-2">
          <Section icon={GraduationCap} title="Education">
            <ul className="space-y-3">
              {education.map((e) => (
                <li key={`${e.school}-${e.degree}`}>
                  <div className="text-sm text-fg">{e.degree}</div>
                  <div className="text-xs text-fg-secondary">{e.school}</div>
                  <div className="text-[11px] text-fg-tertiary">{e.period}</div>
                </li>
              ))}
            </ul>
          </Section>
          {certifications.length > 0 && (
            <Section icon={Award} title="Certifications">
              <ul className="space-y-2 text-[13px] text-fg-secondary">
                {certifications.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </Section>
          )}
        </div>
      </div>
    </div>
  )
}
