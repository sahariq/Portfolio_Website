"use client"

import { SquareTerminal } from "lucide-react"
import { TitleBarTabs, tabAfterClosing } from "@/components/os/title-bar-tabs"
import { useWindowFrame } from "@/components/os/window-frame"
import { cn } from "@/lib/utils"
import { useState, useRef, useEffect, type KeyboardEvent } from "react"
import { useWindowStore } from "@/store/window-store"
import { apps } from "@/apps/registry"
import { profile, skills, experience, projects, education, certifications } from "@/content/profile"

interface HistoryEntry {
  command: string
  output: string
}

const PROMPT_USER = "guest@sahar"

const WELCOME = `${profile.name} | ${profile.headline}
${profile.location}

Type 'help' to see available commands, or try 'experience' or 'projects'.
`

const HELP = `Portfolio
  about           Who I am
  experience      Work history
  projects        List projects
  project <id>    Details for one project (e.g. 'project aegis')
  skills          Technical skills by category
  education       Degrees and certifications
  contact         Email, LinkedIn and GitHub
  resume          Open my resume

System
  open <app>      Open an app (about, projects, files, browser, paint, ...)
  ls, pwd, whoami, date, echo <text>, clear, help`

const pad = (s: string, n: number) => s + " ".repeat(Math.max(1, n - s.length))

function formatExperience() {
  return experience
    .map(
      (job) =>
        `${job.role} @ ${job.company}\n  ${[job.period, job.location].filter(Boolean).join(" · ")}\n` +
        job.bullets.map((b) => `  - ${b}`).join("\n"),
    )
    .join("\n\n")
}

function formatProjects() {
  const width = Math.max(...projects.map((p) => p.id.length)) + 2
  const rows = projects.map((p) => `  ${pad(p.id, width)}${p.featured ? "* " : "  "}${p.title}`)
  return `${rows.join("\n")}\n\n* featured. Run 'project <id>' for details.`
}

function formatProject(id: string) {
  const p = projects.find((x) => x.id === id)
  if (!p) return `project: '${id}' not found. Run 'projects' to see available ids.`
  const lines = [
    p.title,
    `  ${[p.org, p.period].filter(Boolean).join(" · ")}`,
    "",
    p.summary,
    "",
    ...p.highlights.map((h) => `  - ${h}`),
    "",
    `Stack: ${p.stack.join(", ")}`,
  ]
  if (p.github) lines.push(`Code:  ${p.github}`)
  if (p.live) lines.push(`Live:  ${p.live}`)
  return lines.join("\n")
}

function formatSkills() {
  const width = Math.max(...Object.keys(skills).map((k) => k.length)) + 2
  return Object.entries(skills)
    .map(([cat, items]) => `${pad(cat, width)}${items.join(", ")}`)
    .join("\n")
}

function formatEducation() {
  const edu = education.map((e) => `${e.degree}\n  ${e.school} · ${e.period}`).join("\n")
  const certs = certifications.map((c) => `  - ${c}`).join("\n")
  return `${edu}\n\nCertifications\n${certs}`
}

const CONTACT = `Email     ${profile.email}
LinkedIn  ${profile.links.linkedin}
GitHub    ${profile.links.github}`

// Friendly names for 'open <app>' that map to ids in lib/apps.ts
const APP_ALIASES: Record<string, string> = {
  files: "file-explorer",
  explorer: "file-explorer",
  pc: "my-computer",
  chrome: "browser",
  duckduckgo: "browser",
  ddg: "browser",
  code: "monaco",
  editor: "monaco",
  resume: "pdf",
}

function Prompt() {
  return (
    <>
      <span className="text-[#569cd6]">{PROMPT_USER}</span>
      <span className="text-white/50">:</span>
      <span className="text-[#dcdcaa]">~</span>
      <span className="text-white/50">$</span>
    </>
  )
}

/** One shell: its own scrollback and command history. Each tab has one. */
function TerminalSession({ active }: { active: boolean }) {
  const openWindow = useWindowStore((s) => s.openWindow)
  const [history, setHistory] = useState<HistoryEntry[]>([{ command: "", output: WELCOME }])
  const [currentCommand, setCurrentCommand] = useState("")
  const [commandHistory, setCommandHistory] = useState<string[]>([])
  const [historyIndex, setHistoryIndex] = useState(-1)
  const inputRef = useRef<HTMLInputElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    containerRef.current?.scrollTo(0, containerRef.current.scrollHeight)
  }, [history])

  const openResume = () => openWindow(apps.pdf, { file: profile.resumeFile })

  const executeCommand = (cmd: string) => {
    const trimmed = cmd.trim()
    const [name = "", ...args] = trimmed.split(/\s+/)
    const command = name.toLowerCase()
    const arg = args.join(" ").toLowerCase()
    let output = ""

    switch (command) {
      case "":
        break
      case "help":
        output = HELP
        break
      case "clear":
      case "cls":
        setHistory([])
        setCurrentCommand("")
        if (trimmed) setCommandHistory((prev) => [...prev, cmd])
        return
      case "about":
        output = profile.aboutParagraphs.join("\n\n")
        break
      case "experience":
      case "work":
        output = formatExperience()
        break
      case "projects":
        output = formatProjects()
        break
      case "project":
        output = arg ? formatProject(arg) : "usage: project <id>. Run 'projects' to see ids."
        break
      case "skills":
        output = formatSkills()
        break
      case "education":
        output = formatEducation()
        break
      case "contact":
        output = CONTACT
        break
      case "resume":
      case "cv":
        openResume()
        output = "Opening Resume.pdf..."
        break
      case "open": {
        const id = APP_ALIASES[arg] ?? arg
        if (!arg) {
          output = "usage: open <app>"
        } else if (id === "pdf") {
          openResume()
          output = "Opening Resume.pdf..."
        } else if (apps[id]) {
          openWindow(apps[id])
          output = `Opening ${apps[id].title}...`
        } else {
          output = `open: unknown app '${arg}'. Try: ${Object.keys(apps).join(", ")}`
        }
        break
      }
      case "whoami":
        output = `guest (you're browsing ${profile.name}'s portfolio). Run 'about' for more.`
        break
      case "ls":
        output = "Documents  Pictures  Music  Projects"
        break
      case "pwd":
        output = "/home/guest"
        break
      case "date":
        output = new Date().toString()
        break
      case "echo":
        output = trimmed.slice(5)
        break
      case "sudo":
        output = "guest is not in the sudoers file. Run 'contact' to get in touch instead."
        break
      default:
        output = `'${name}' is not recognized as a command. Type 'help' for a list of commands.`
    }

    setHistory((prev) => [...prev, { command: cmd, output }])
    if (trimmed) setCommandHistory((prev) => [...prev, cmd])
    setHistoryIndex(-1)
    setCurrentCommand("")
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      executeCommand(currentCommand)
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      if (commandHistory.length > 0) {
        const newIndex = historyIndex < commandHistory.length - 1 ? historyIndex + 1 : historyIndex
        setHistoryIndex(newIndex)
        setCurrentCommand(commandHistory[commandHistory.length - 1 - newIndex] || "")
      }
    } else if (e.key === "ArrowDown") {
      e.preventDefault()
      if (historyIndex > 0) {
        const newIndex = historyIndex - 1
        setHistoryIndex(newIndex)
        setCurrentCommand(commandHistory[commandHistory.length - 1 - newIndex] || "")
      } else {
        setHistoryIndex(-1)
        setCurrentCommand("")
      }
    } else if (e.key === "l" && e.ctrlKey) {
      e.preventDefault()
      setHistory([])
    }
  }

  // Typing should work as soon as a tab is shown
  useEffect(() => {
    if (active) inputRef.current?.focus()
  }, [active])

  return (
    <div
      ref={containerRef}
      className={cn("min-h-0 flex-1 overflow-auto p-4 font-mono text-sm cursor-text select-text", !active && "hidden")}
      onClick={() => inputRef.current?.focus()}
    >
      {history.map((entry, i) => (
        <div key={i} className="mb-1">
          {entry.command && (
            <div className="flex gap-2">
              <Prompt />
              <span className="text-white/90">{entry.command}</span>
            </div>
          )}
          {entry.output && <div className="text-white/80 whitespace-pre-wrap">{entry.output}</div>}
        </div>
      ))}

      {/* Current input line */}
      <div className="flex gap-2 items-center">
        <Prompt />
        <input
          ref={inputRef}
          type="text"
          value={currentCommand}
          onChange={(e) => setCurrentCommand(e.target.value)}
          onKeyDown={handleKeyDown}
          className="flex-1 bg-transparent text-white/90 focus:outline-none caret-white"
          aria-label="Terminal input"
          autoCapitalize="off"
          autoComplete="off"
          spellCheck={false}
          autoFocus
        />
      </div>
    </div>
  )
}

// Windows Terminal's default background. The active tab is the same colour, so the tab
// and the shell read as one surface.
const TERMINAL_BG = "#0c0c0c"

export function Terminal() {
  const frame = useWindowFrame()
  const nextId = useRef(1)
  const [tabs, setTabs] = useState([{ id: 0, title: "Ubuntu" }])
  const [activeId, setActiveId] = useState(0)

  const addTab = () => {
    const id = nextId.current++
    setTabs((prev) => [...prev, { id, title: "Ubuntu" }])
    setActiveId(id)
  }

  const closeTab = (id: number) => {
    const next = tabAfterClosing(tabs, id, activeId)
    if (next === null) return frame?.close()
    setActiveId(next)
    setTabs((prev) => prev.filter((t) => t.id !== id))
  }

  return (
    <div className="flex h-full flex-col">
      <TitleBarTabs
        tabs={tabs.map((t) => ({ ...t, icon: <SquareTerminal className="size-4" strokeWidth={1.5} /> }))}
        activeId={activeId}
        onSelect={setActiveId}
        onClose={closeTab}
        onAdd={addTab}
        addLabel="New tab"
        activeColor={TERMINAL_BG}
      />
      {/* Every session stays mounted, so switching tabs keeps its scrollback */}
      <div className="flex min-h-0 flex-1 flex-col" style={{ backgroundColor: TERMINAL_BG }}>
        {tabs.map((tab) => (
          <TerminalSession key={tab.id} active={tab.id === activeId} />
        ))}
      </div>
    </div>
  )
}
