"use client"

import Image from "next/image"
import { Github, Linkedin, Mail, FileText, MapPin, Monitor, ExternalLink, Award, GraduationCap } from "lucide-react"
import { profile, skills, experience, projects, education, certifications } from "@/content/profile"

// Single-column portfolio for phones and small tablets.
// Reads everything from lib/profile.ts so it never drifts from the desktop version.

const FALLBACK_ICON = "/icons/system/folder.png"
const sortedProjects = [...projects].sort((a, b) => Number(!!b.featured) - Number(!!a.featured))

const NAV = [
  { id: "about", label: "About" },
  { id: "experience", label: "Experience" },
  { id: "projects", label: "Projects" },
  { id: "skills", label: "Skills" },
  { id: "education", label: "Education" },
]

const card = "rounded-xl border border-white/10 bg-[#262626] p-4"
const chip = "rounded-full bg-white/10 px-2 py-0.5 text-[11px] text-white/75"

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#60cdff]">{children}</h2>
}

export function MobileHome({ onOpenDesktop }: { onOpenDesktop: () => void }) {
  return (
    <div className="h-[100dvh] overflow-y-auto bg-[#1a1a1a] text-white select-text">
      {/* Header */}
      <header className="bg-gradient-to-b from-[#0b2a44] to-[#1a1a1a] px-5 pb-6 pt-10 text-center">
        <Image
          src="/images/profile.jpeg"
          alt={`${profile.name} profile photo`}
          width={96}
          height={96}
          priority
          className="mx-auto mb-4 h-24 w-24 rounded-full border-2 border-white/15 object-cover"
        />
        <h1 className="text-2xl font-semibold">{profile.name}</h1>
        <p className="mt-1 text-white/70">{profile.headline}</p>
        <p className="mt-1 flex items-center justify-center gap-1 text-xs text-white/45">
          <MapPin className="h-3 w-3" />
          {profile.location}
        </p>

        <div className="mx-auto mt-5 grid max-w-sm grid-cols-2 gap-2">
          <a
            href={profile.resumeFile}
            target="_blank"
            rel="noopener noreferrer"
            className="col-span-2 flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#60cdff] text-sm font-semibold text-black active:bg-[#78d5ff]"
          >
            <FileText className="h-4 w-4" />
            View Resume
          </a>
          <a
            href={`mailto:${profile.email}`}
            className="flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 text-sm"
          >
            <Mail className="h-4 w-4" />
            Email
          </a>
          <a
            href={profile.links.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 text-sm"
          >
            <Linkedin className="h-4 w-4 text-[#0a66c2]" />
            LinkedIn
          </a>
          <a
            href={profile.links.github}
            target="_blank"
            rel="noopener noreferrer"
            className="col-span-2 flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 text-sm"
          >
            <Github className="h-4 w-4" />
            GitHub
          </a>
        </div>
      </header>

      {/* Section nav */}
      <nav className="sticky top-0 z-10 border-b border-white/10 bg-[#1a1a1a]/90 backdrop-blur">
        <div className="tabs-scroll-x px-4 py-2">
          {NAV.map((n) => (
            <a
              key={n.id}
              href={`#${n.id}`}
              className="shrink-0 rounded-full px-3 py-1.5 text-xs text-white/70 active:bg-white/10"
            >
              {n.label}
            </a>
          ))}
        </div>
      </nav>

      <main className="mx-auto max-w-xl space-y-8 px-4 py-6">
        <section id="about" className="scroll-mt-14">
          <SectionTitle>About</SectionTitle>
          <div className={`${card} space-y-3 text-sm leading-relaxed text-white/80`}>
            <p>{profile.summary}</p>
          </div>
        </section>

        <section id="experience" className="scroll-mt-14">
          <SectionTitle>Experience</SectionTitle>
          <ol className="space-y-3">
            {experience.map((job) => (
              <li key={`${job.company}-${job.role}`} className={card}>
                <div className="font-medium text-white/90">{job.role}</div>
                <div className="text-sm text-white/65">{job.company}</div>
                <div className="mt-0.5 text-[11px] text-white/40">
                  {[job.period, job.location].filter(Boolean).join(" · ")}
                </div>
                <ul className="mt-3 list-disc space-y-1 pl-4 text-sm text-white/75">
                  {job.bullets.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </section>

        <section id="projects" className="scroll-mt-14">
          <SectionTitle>Projects</SectionTitle>
          <div className="space-y-3">
            {sortedProjects.map((p) => (
              <details key={p.id} className={`${card} group`} open={p.featured}>
                <summary className="flex cursor-pointer list-none gap-3 [&::-webkit-details-marker]:hidden">
                  <Image
                    src={p.icon ?? FALLBACK_ICON}
                    alt=""
                    width={36}
                    height={36}
                    className="h-9 w-9 shrink-0 object-contain"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="font-medium leading-snug text-white/90">
                      {p.title}
                      {p.featured && (
                        <span className="ml-2 rounded bg-[#60cdff]/15 px-1.5 py-0.5 align-middle text-[10px] font-semibold text-[#60cdff]">
                          Featured
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-[11px] text-white/40">
                      {[p.org, p.period].filter(Boolean).join(" · ")}
                    </div>
                    <p className="mt-2 text-sm text-white/70">{p.summary}</p>
                    <span className="mt-2 inline-block text-xs text-[#60cdff] group-open:hidden">Show details</span>
                  </div>
                </summary>

                <div className="mt-3 pl-12">
                  <ul className="list-disc space-y-1 pl-4 text-sm text-white/75">
                    {p.highlights.map((h) => (
                      <li key={h}>{h}</li>
                    ))}
                  </ul>
                  {p.screenshots?.[0] && (
                    <Image
                      src={p.screenshots[0]}
                      alt={`${p.title} screenshot`}
                      width={800}
                      height={480}
                      className="mt-3 rounded-lg border border-white/10"
                    />
                  )}
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {p.stack.map((t) => (
                      <span key={t} className={chip}>
                        {t}
                      </span>
                    ))}
                  </div>
                  {(p.github || p.live) && (
                    <div className="mt-3 flex gap-4 text-sm">
                      {p.github && (
                        <a href={p.github} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#60cdff]">
                          <Github className="h-4 w-4" /> Code
                        </a>
                      )}
                      {p.live && (
                        <a href={p.live} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#60cdff]">
                          <ExternalLink className="h-4 w-4" /> Live
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </details>
            ))}
          </div>
        </section>

        <section id="skills" className="scroll-mt-14">
          <SectionTitle>Skills</SectionTitle>
          <div className={`${card} space-y-3`}>
            {Object.entries(skills).map(([category, items]) => (
              <div key={category}>
                <div className="mb-1 text-xs text-white/50">{category}</div>
                <div className="flex flex-wrap gap-1.5">
                  {items.map((s) => (
                    <span key={s} className={chip}>
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section id="education" className="scroll-mt-14">
          <SectionTitle>Education &amp; Certifications</SectionTitle>
          <div className={`${card} space-y-3 text-sm`}>
            {education.map((e) => (
              <div key={e.school} className="flex gap-3">
                <GraduationCap className="mt-0.5 h-4 w-4 shrink-0 text-white/50" />
                <div>
                  <div className="text-white/90">{e.degree}</div>
                  <div className="text-xs text-white/50">
                    {e.school} · {e.period}
                  </div>
                </div>
              </div>
            ))}
            {certifications.map((c) => (
              <div key={c} className="flex gap-3">
                <Award className="mt-0.5 h-4 w-4 shrink-0 text-white/50" />
                <div className="text-white/80">{c}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Desktop mode escape hatch */}
        <section className={`${card} text-center`}>
          <p className="text-sm text-white/70">
            This site is also an interactive Windows-style desktop, built with Next.js, React and Zustand.
          </p>
          <p className="mt-1 text-xs text-white/40">It works best on a larger screen.</p>
          <button
            type="button"
            onClick={onOpenDesktop}
            className="mx-auto mt-3 flex min-h-[44px] items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-4 text-sm"
          >
            <Monitor className="h-4 w-4" />
            Open desktop version
          </button>
        </section>
      </main>

      <footer className="pb-8 text-center text-xs text-white/35">
        © {new Date().getFullYear()} {profile.name}
      </footer>
    </div>
  )
}
