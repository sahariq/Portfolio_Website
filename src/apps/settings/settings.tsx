"use client"

import { useMemo, useState } from "react"
import Image from "next/image"
import { 
  Monitor, 
  Palette, 
  Bell, 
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
  Smartphone,
  AppWindow,
  User,
  Clock,
  Gamepad2,
  Accessibility,
  Search as SearchIcon,
  RefreshCw,
  HardDrive,
  Cloud,
  Award,
  CheckCircle2,
  AlertCircle,
  Circle
} from "lucide-react"
import { useSettingsStore } from "@/store/settings-store"
import { useWindowStore } from "@/store/window-store"
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { apps } from "@/apps/registry"
import { profile, skills } from "@/content/profile"

type CategoryId = 
  | "system" 
  | "devices" 
  | "phone" 
  | "network" 
  | "personalization" 
  | "apps" 
  | "accounts" 
  | "time" 
  | "gaming" 
  | "ease" 
  | "cortana"
  | "privacy" 
  | "update" 
  | "search"
  | "about"

interface Category {
  id: CategoryId
  title: string
  description: string
  icon: typeof Monitor
}

const categories: Category[] = [
  { id: "system", title: "System", description: "Display, sound, notifications, power", icon: Monitor },
  { id: "devices", title: "Devices", description: "Bluetooth, printers, mouse", icon: HardDrive },
  { id: "phone", title: "Phone", description: "Link your Android, iPhone", icon: Smartphone },
  { id: "network", title: "Network & Internet", description: "Wi-Fi, airplane mode, VPN", icon: Wifi },
  { id: "personalization", title: "Personalization", description: "Background, lock screen, colors", icon: Palette },
  { id: "apps", title: "Apps", description: "Uninstall, defaults, optional features", icon: AppWindow },
  { id: "accounts", title: "Accounts", description: "Your accounts, email, sync, work, family", icon: User },
  { id: "time", title: "Time & Language", description: "Speech, region, date", icon: Clock },
  { id: "gaming", title: "Gaming", description: "Game bar, captures, broadcasting, Game Mode", icon: Gamepad2 },
  { id: "ease", title: "Ease of Access", description: "Narrator, magnifier, high contrast", icon: Accessibility },
  { id: "cortana", title: "Cortana", description: "Cortana language, permissions, notifications", icon: Circle },
  { id: "privacy", title: "Privacy", description: "Location, camera", icon: Shield },
  { id: "update", title: "Update & Security", description: "Windows Update, recovery,", icon: RefreshCw },
  { id: "search", title: "Search", description: "Language, permissions, history", icon: SearchIcon },
  { id: "about", title: "About", description: "System & developer specifications", icon: Info },
]

function CategorySidebar({
  selected,
  onSelect,
  onBack,
}: {
  selected: CategoryId
  onSelect: (id: CategoryId) => void
  onBack: () => void
}) {
  return (
    <div className="w-64 bg-[#1f1f1f] border-r border-white/10 p-3 shrink-0 flex flex-col justify-between">
      <div>
        <button
          onClick={onBack}
          className="mb-4 inline-flex items-center gap-2 text-xs text-white/70 hover:text-white transition-colors px-2 py-1"
        >
          <span aria-hidden>←</span>
          Home
        </button>

        <div className="space-y-0.5">
          {categories.map((cat) => {
            const Icon = cat.icon
            const isSelected = selected === cat.id
            return (
              <button
                key={cat.id}
                onClick={() => onSelect(cat.id)}
                className={`flex items-center gap-3 w-full px-3 py-2 text-left transition-colors relative text-xs ${
                  isSelected ? "bg-white/10 font-medium text-white" : "hover:bg-white/5 text-white/70"
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${isSelected ? "text-[#0078d4]" : "text-white/70"}`} />
                <span className="truncate">{cat.title}</span>
                {isSelected && <div className="absolute left-0 top-0 bottom-0 w-1 bg-[#0078d4]" />}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function CategoryContent({ selected }: { selected: CategoryId }) {
  const { soundsEnabled, animationsEnabled, setSoundsEnabled, setAnimationsEnabled } = useSettingsStore()
  const openWindow = useWindowStore((s) => s.openWindow)

  if (selected === "system") {
    return (
      <div className="space-y-4 max-w-xl">
        <h1 className="text-xl font-light text-white/90">System</h1>
        <Card className="bg-white/5 border-white/10 text-white">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-white/80" />
              <span className="font-medium text-xs text-white/90">System sounds</span>
            </div>
            <CardDescription className="text-white/50 text-xs">Play sounds for system events</CardDescription>
          </CardHeader>
          <CardContent>
            <Switch checked={soundsEnabled} onCheckedChange={setSoundsEnabled} />
          </CardContent>
        </Card>
        <Card className="bg-white/5 border-white/10 text-white">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Palette className="h-4 w-4 text-white/80" />
              <span className="font-medium text-xs text-white/90">Animation effects</span>
            </div>
            <CardDescription className="text-white/50 text-xs">Window animations and transitions</CardDescription>
          </CardHeader>
          <CardContent>
            <Switch checked={animationsEnabled} onCheckedChange={setAnimationsEnabled} />
          </CardContent>
        </Card>
      </div>
    )
  }

  if (selected === "about") {
    return (
      <div className="space-y-6 text-xs text-white select-none max-w-2xl">
        <h1 className="text-xl font-light text-white/90">About your PC</h1>

        {/* Hero / Identity Card */}
        <div className="flex items-start gap-4 p-4 bg-white/5 border border-white/10 rounded-sm">
          <div className="w-16 h-16 rounded-full overflow-hidden border border-white/20 shrink-0 relative bg-gradient-to-br from-[#0078d4] to-[#00a2ed]">
            <Image src="/images/profile.jpeg" alt={profile.name} width={64} height={64} className="w-full h-full object-cover" />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-base font-semibold text-white">{profile.name}</h2>
            <p className="text-white/60 text-xs">{profile.headline}</p>
            <p className="text-white/40 text-[11px] mt-0.5">{profile.location}</p>
          </div>
          <div className="flex flex-col gap-1.5 shrink-0">
            <button
              onClick={() => openWindow(apps.pdf, { file: profile.resumeFile })}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 border border-white/10 rounded-sm text-xs transition-colors"
            >
              <FileText className="h-3.5 w-3.5 text-[#0078d4]" />
              <span>Resume</span>
            </button>
          </div>
        </div>

        {/* Device Specifications Table */}
        <div className="space-y-2.5">
          <h3 className="text-sm font-semibold text-white/90 flex items-center gap-2">
            <Cpu className="h-4 w-4 text-[#0078d4]" />
            Device specifications
          </h3>

          <div className="bg-white/5 border border-white/10 rounded-sm divide-y divide-white/5 text-xs">
            <div className="grid grid-cols-3 p-2.5">
              <span className="text-white/50">Device name</span>
              <span className="col-span-2 text-white/90 font-mono">Sahar-Desktop</span>
            </div>
            <div className="grid grid-cols-3 p-2.5">
              <span className="text-white/50">Developer</span>
              <span className="col-span-2 text-white/90">{profile.name}</span>
            </div>
            <div className="grid grid-cols-3 p-2.5">
              <span className="text-white/50">Role & Focus</span>
              <span className="col-span-2 text-white/90">{profile.headline}</span>
            </div>
            <div className="grid grid-cols-3 p-2.5">
              <span className="text-white/50">Location</span>
              <span className="col-span-2 text-white/90">{profile.location}</span>
            </div>
          </div>
        </div>

        {/* Windows Specifications (Skills) */}
        <div className="space-y-2.5">
          <h3 className="text-sm font-semibold text-white/90 flex items-center gap-2">
            <Code className="h-4 w-4 text-[#0078d4]" />
            Windows specifications (Installed Skills)
          </h3>

          <div className="bg-white/5 border border-white/10 rounded-sm p-4 space-y-3">
            {Object.entries(skills).map(([category, items]) => (
              <div key={category}>
                <div className="text-white/50 mb-1.5 text-[11px]">{category}</div>
                <div className="flex flex-wrap gap-1.5">
                  {items.map((skill) => (
                    <span key={skill} className="bg-white/10 border border-white/5 text-white/85 text-[11px] px-2 py-0.5 rounded-sm">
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
          <h3 className="text-sm font-semibold text-white/90 flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#0078d4]" />
            System Overview
          </h3>
          <div className="bg-white/5 border border-white/10 rounded-sm p-4 text-white/70 leading-relaxed text-xs space-y-3">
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
              className="flex items-center justify-center gap-2 p-2 bg-white/5 border border-white/10 hover:bg-white/10 rounded-sm transition-colors text-white/80"
            >
              <Github className="h-4 w-4 text-white/70" />
              <span>GitHub</span>
              <ExternalLink className="h-3 w-3 text-white/40 ml-auto" />
            </a>
            <a
              href={profile.links.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 p-2 bg-white/5 border border-white/10 hover:bg-white/10 rounded-sm transition-colors text-white/80"
            >
              <Linkedin className="h-4 w-4 text-[#0a66c2]" />
              <span>LinkedIn</span>
              <ExternalLink className="h-3 w-3 text-white/40 ml-auto" />
            </a>
            <a
              href={`mailto:${profile.email}`}
              className="flex items-center justify-center gap-2 p-2 bg-white/5 border border-white/10 hover:bg-white/10 rounded-sm transition-colors text-white/80"
            >
              <Mail className="h-4 w-4 text-white/70" />
              <span>Email</span>
              <ExternalLink className="h-3 w-3 text-white/40 ml-auto" />
            </a>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4 max-w-xl">
      <h1 className="text-xl font-light text-white/90 capitalize">{selected}</h1>
      <p className="text-xs text-white/60">Configuration options for {selected} are managed automatically by the system.</p>
    </div>
  )
}

export function Settings() {
  const [selectedCategory, setSelectedCategory] = useState<CategoryId | null>(null)
  const [searchQuery, setSearchQuery] = useState("")

  const filteredCategories = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase()
    if (!normalizedQuery) return categories

    return categories.filter(
      (cat) =>
        cat.title.toLowerCase().includes(normalizedQuery) ||
        cat.description.toLowerCase().includes(normalizedQuery),
    )
  }, [searchQuery])

  if (selectedCategory) {
    return (
      <div className="flex h-full bg-[#000000]">
        <CategorySidebar
          selected={selectedCategory}
          onSelect={setSelectedCategory}
          onBack={() => setSelectedCategory(null)}
        />
        <div className="flex-1 p-6 overflow-y-auto">
          <CategoryContent selected={selectedCategory} />
        </div>
      </div>
    )
  }

  return (
    <div className="h-full bg-[#000000] overflow-y-auto select-none">
      
      {/* Dark Charcoal Top Header Banner */}
      <div className="bg-[#1f1f1f] px-12 py-8 mb-6">
        <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-8">
          
          {/* Account Profile Header */}
          <div className="flex items-center gap-5">
            <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-white/20 relative bg-[#2a2a2a] shrink-0 flex items-center justify-center">
              <Image 
                src="/images/profile.jpeg" 
                alt={profile.name} 
                width={80} 
                height={80} 
                className="w-full h-full object-cover" 
              />
            </div>
            <div>
              <h2 className="text-2xl font-semibold text-white tracking-tight">{profile.name}</h2>
              <p className="text-xs text-white/60 mt-0.5">Local Account</p>
              <button 
                onClick={() => setSelectedCategory("about")}
                className="text-xs text-[#0078d4] hover:underline mt-1 inline-block"
              >
                Sign In
              </button>
            </div>
          </div>

          {/* Status Badges Grid */}
          <div className="grid grid-cols-2 gap-x-12 gap-y-6 text-xs">
            <div className="flex items-center gap-3">
              <div className="relative">
                <Cloud className="h-6 w-6 text-white shrink-0" />
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-gray-400 rounded-full border border-[#1f1f1f]" />
              </div>
              <div>
                <div className="font-medium text-white text-xs">OneDrive</div>
                <div className="text-white/50 text-[11px]">Configure OneDrive</div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="relative">
                <Smartphone className="h-6 w-6 text-white shrink-0" />
                <AlertCircle className="h-3 w-3 text-amber-500 absolute -bottom-0.5 -right-0.5 fill-amber-500/20" />
              </div>
              <div>
                <div className="font-medium text-white text-xs">Your Phone</div>
                <div className="text-white/50 text-[11px]">Link Phone</div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="relative">
                <RefreshCw className="h-6 w-6 text-white shrink-0" />
                <CheckCircle2 className="h-3 w-3 text-emerald-500 absolute -bottom-0.5 -right-0.5 fill-emerald-500/20" />
              </div>
              <div>
                <div className="font-medium text-white text-xs">Update</div>
                <div className="text-white/50 text-[11px]">Up to date</div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="relative">
                <Award className="h-6 w-6 text-white shrink-0" />
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-gray-400 rounded-full border border-[#1f1f1f]" />
              </div>
              <div>
                <div className="font-medium text-white text-xs">Rewards</div>
                <div className="text-white/50 text-[11px]">Manage Rewards</div>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Search Bar - White input box with border */}
      <div className="max-w-4xl mx-auto px-12 mb-10">
        <div className="relative max-w-md mx-auto">
          <div className="flex items-center bg-white border border-[#0078d4] h-8 px-2.5">
            <input
              type="text"
              placeholder="Find a setting"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1 bg-transparent text-xs text-black placeholder:text-gray-500 focus:outline-none"
            />
            <button className="text-gray-500 hover:text-black p-0.5">
              <SearchIcon className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Grid Layout - 3 Columns matching original Windows 10 dark mode UI */}
      <div className="max-w-4xl mx-auto px-12 pb-12 grid grid-cols-1 md:grid-cols-3 gap-x-8 gap-y-10">
        {filteredCategories.map((category) => {
          const Icon = category.icon
          return (
            <button
              key={category.id}
              onClick={() => setSelectedCategory(category.id)}
              className="flex items-start gap-4 p-2 rounded-sm hover:bg-white/5 transition-colors text-left group"
            >
              <Icon className="h-7 w-7 text-[#0078d4] shrink-0 stroke-[1.5]" />
              <div className="min-w-0">
                <h3 className="text-xs font-semibold text-white leading-snug">{category.title}</h3>
                <p className="text-[11px] text-white/50 leading-normal mt-0.5">{category.description}</p>
              </div>
            </button>
          )
        })}
      </div>

    </div>
  )
}