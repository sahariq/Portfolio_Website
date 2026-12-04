import type { AppDefinition, DesktopIconData } from "@/types/os"

export const apps: Record<string, AppDefinition> = {
  "file-explorer": {
    id: "file-explorer",
    title: "File Explorer",
    icon: "/icons/apps/file-explorer.png",
    defaultWidth: 1000,
    defaultHeight: 640,
    minWidth: 640,
    minHeight: 400,
    // Its tabs sit in the title bar, as in Windows 11
    customTitleBar: true,
  },
  "my-computer": {
    id: "my-computer",
    title: "This PC",
    icon: "/icons/system/this-pc.ico",
    defaultWidth: 1000,
    defaultHeight: 640,
    minWidth: 640,
    customTitleBar: true,
  },
  notepad: {
    id: "notepad",
    title: "Notepad",
    icon: "/icons/apps/notepad.png",
    defaultWidth: 760,
    defaultHeight: 520,
    allowMultiple: true,
    customTitleBar: true,
  },
  terminal: {
    id: "terminal",
    title: "Terminal",
    icon: "/icons/apps/terminal.png",
    defaultWidth: 860,
    defaultHeight: 520,
    customTitleBar: true,
  },
  browser: {
    id: "browser",
    title: "DuckDuckGo",
    icon: "/icons/apps/duckduckgo.png",
    defaultWidth: 1100,
    defaultHeight: 700,
    minWidth: 500,
    minHeight: 400,
    // Like the real thing: every launch is a new window, and the tabs sit in the title bar
    allowMultiple: true,
    customTitleBar: true,
  },
  settings: {
    id: "settings",
    title: "Settings",
    icon: "/icons/system/settings.ico",
    defaultWidth: 900,
    defaultHeight: 650,
  },
  "recycle-bin": {
    id: "recycle-bin",
    title: "Recycle Bin",
    icon: "/icons/system/recycle-bin-full.ico",
    defaultWidth: 900,
    defaultHeight: 560,
    minWidth: 640,
    customTitleBar: true,
  },
  about: {
    id: "about",
    title: "About Me",
    icon: "/icons/system/info.ico",
    // Big enough that the header, actions and first job fit without scrolling: it's the welcome screen
    defaultWidth: 780,
    defaultHeight: 680,
    minWidth: 480,
  },
  devtools: {
    id: "devtools",
    title: "DevTools",
    icon: "/icon-dark-32x32.png",
    defaultWidth: 900,
    defaultHeight: 600,
  },
  irc: {
    id: "irc",
    title: "IRC",
    icon: "/icon-dark-32x32.png",
    defaultWidth: 800,
    defaultHeight: 550,
  },
  marked: {
    id: "marked",
    title: "Marked",
    icon: "/icon-dark-32x32.png",
    defaultWidth: 800,
    defaultHeight: 600,
  },
  messenger: {
    id: "messenger",
    title: "Messenger",
    icon: "/icons/apps/messenger.png",
    defaultWidth: 400,
    defaultHeight: 600,
  },
  monaco: {
    id: "monaco",
    title: "Monaco Editor",
    icon: "/icons/apps/monaco.png",
    defaultWidth: 1000,
    defaultHeight: 700,
  },
  paint: {
    id: "paint",
    title: "Paint",
    icon: "/icons/apps/paint.png",
    defaultWidth: 1100,
    defaultHeight: 720,
    minWidth: 560,
  },
  pdf: {
    id: "pdf",
    title: "PDF Viewer",
    icon: "/icons/apps/pdf.png",
    defaultWidth: 800,
    defaultHeight: 700,
  },
  photos: {
    id: "photos",
    title: "Photos",
    icon: "/icons/apps/photos.png",
    defaultWidth: 900,
    defaultHeight: 650,
  },
  projects: {
    id: "projects",
    title: "Projects",
    icon: "/icons/apps/projects.svg",
    // Store-sized, so the hero and spotlight sit side by side
    defaultWidth: 1200,
    defaultHeight: 800,
    minWidth: 640,
    minHeight: 420,
    // Store-style: back button and search live in its own title bar
    customTitleBar: true,
  },
}

export const desktopIcons: DesktopIconData[] = [
  { id: "icon-1", title: "This PC", icon: "/icons/system/this-pc.ico", appId: "my-computer", gridPosition: { row: 0, col: 0 } },
  { id: "icon-2", title: "File Explorer", icon: "/icons/apps/file-explorer.png", appId: "file-explorer", gridPosition: { row: 1, col: 0 } },
  { id: "icon-3", title: "Pictures", icon: "/icons/apps/photos.png", appId: "file-explorer", gridPosition: { row: 2, col: 0 }, payload: { path: "/Pictures" } },
  { id: "icon-4", title: "Music", icon: "/icons/system/music-library.ico", appId: "file-explorer", gridPosition: { row: 3, col: 0 }, payload: { path: "/Music" } },
  { id: "icon-5", title: "Recycle Bin", icon: "/icons/system/recycle-bin-full.ico", appId: "recycle-bin", gridPosition: { row: 4, col: 0 } },
  { id: "icon-6", title: "Notepad", icon: "/icons/apps/notepad.png", appId: "notepad", gridPosition: { row: 0, col: 1 } },
  { id: "icon-7", title: "Terminal", icon: "/icons/apps/terminal.png", appId: "terminal", gridPosition: { row: 1, col: 1 } },
  { id: "icon-8", title: "DuckDuckGo", icon: "/icons/apps/duckduckgo.png", appId: "browser", gridPosition: { row: 2, col: 1 } },
  { id: "icon-9", title: "Settings", icon: "/icons/system/settings.ico", appId: "settings", gridPosition: { row: 3, col: 1 } },
  { id: "icon-10", title: "About Me", icon: "/icons/system/info.ico", appId: "about", gridPosition: { row: 0, col: 2 } },
  { id: "icon-11", title: "Projects", icon: "/icons/apps/projects.svg", appId: "projects", gridPosition: { row: 1, col: 2 }, description: "Showcase of my work" },
  { id: "icon-12", title: "Resume", icon: "/icons/apps/pdf.png", appId: "pdf", gridPosition: { row: 2, col: 2 } },
]

export const pinnedApps = [apps["file-explorer"], apps["browser"], apps["notepad"], apps["terminal"], apps["settings"]]

export const startMenuApps = [
  apps["browser"],
  apps["file-explorer"],
  apps["messenger"],
  apps["monaco"],
  apps["notepad"],
  apps["paint"],
  apps["pdf"],
  apps["photos"],
  apps["terminal"],
  apps["settings"],
]

export interface AppCategory {
  id: string
  label: string
  apps: AppDefinition[]
}

export const appCategories: AppCategory[] = [
  {
    id: "development",
    label: "Development",
    apps: [apps["terminal"], apps["monaco"]],
  },
  {
    id: "internet",
    label: "Internet",
    apps: [apps["browser"], apps["messenger"]],
  },
  {
    id: "graphics",
    label: "Graphics",
    apps: [apps["paint"], apps["photos"]],
  },
  {
    id: "office",
    label: "Office",
    apps: [apps["notepad"], apps["pdf"]],
  },
  {
    id: "system",
    label: "System",
    apps: [apps["file-explorer"], apps["my-computer"], apps["settings"], apps["recycle-bin"]],
  },
]
