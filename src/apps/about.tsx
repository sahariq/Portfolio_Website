"use client"

import Image from "next/image"
import { Github, Linkedin, Mail, Code, FileText, Coffee } from "lucide-react"
import { useWindowStore } from "@/store/window-store"
import { apps } from "@/apps/registry"
import { profile, skills } from "@/content/profile"

const linkClass =
  "flex items-center gap-3 p-3 bg-card-fill rounded-control border border-stroke-card hover:bg-control-hover transition-colors"

export function About() {
  const openWindow = useWindowStore((s) => s.openWindow)

  return (
    <div className="h-full bg-gradient-to-br from-solid-secondary to-solid-tertiary p-8 overflow-auto">
      <div className="max-w-lg mx-auto">
        {/* Profile */}
        <div className="text-center mb-8">
          <div className="w-24 h-24 mx-auto mb-4 rounded-full overflow-hidden bg-gradient-to-br from-brand to-brand-pressed flex items-center justify-center">
            <Image src="/images/profile.jpeg" alt={`${profile.name} profile`} width={96} height={96} className="w-full h-full object-cover" />
          </div>
          <h1 className="text-2xl font-light text-fg mb-1">{profile.name}</h1>
          <p className="text-fg-tertiary">{profile.headline}</p>
          <p className="text-fg-tertiary text-xs mt-1">{profile.location}</p>
        </div>

        {/* Bio */}
        <div className="bg-solid-quarternary rounded-overlay p-5 border border-stroke-surface mb-6">
          <div className="text-sm text-fg-secondary leading-relaxed space-y-3">
            {profile.aboutParagraphs.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        </div>

        {/* Skills */}
        <div className="bg-solid-quarternary rounded-overlay p-5 border border-stroke-surface mb-6">
          <h2 className="text-sm font-medium text-fg mb-3 flex items-center gap-2">
            <Code className="h-4 w-4 text-fg-accent" />
            Skills
          </h2>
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
        </div>

        {/* Links */}
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => openWindow(apps.pdf, { file: profile.resumeFile })}
            className={linkClass}
          >
            <FileText className="h-5 w-5 text-fg-secondary" />
            <span className="text-sm text-fg">Resume</span>
          </button>
          <a href={profile.links.github} target="_blank" rel="noopener noreferrer" className={linkClass}>
            <Github className="h-5 w-5 text-fg-secondary" />
            <span className="text-sm text-fg">GitHub</span>
          </a>
          <a href={profile.links.linkedin} target="_blank" rel="noopener noreferrer" className={linkClass}>
            <Linkedin className="h-5 w-5 text-[#0a66c2]" />
            <span className="text-sm text-fg">LinkedIn</span>
          </a>
          <a href={`mailto:${profile.email}`} className={linkClass}>
            <Mail className="h-5 w-5 text-fg-secondary" />
            <span className="text-sm text-fg">Email</span>
          </a>
        </div>

        {/* Footer */}
        <div className="mt-8 text-center text-xs text-fg-tertiary flex items-center justify-center gap-1">
          <span>Made with</span>
          <Coffee className="h-3 w-3" />
          <span>and code</span>
        </div>
      </div>
    </div>
  )
}