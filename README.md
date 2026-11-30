# Portfolio OS

**Sahar Iqbal | Full Stack AI Engineer**

My personal portfolio, built as a Windows-style desktop that runs in the browser. You can drag, resize and snap
windows, use the taskbar and Start menu, and open working apps: a file explorer, terminal, browser, paint
program, photo viewer and PDF viewer. On phones it switches to a fast single-column page.

**Live:** https://portfolio-website-ten-blond-29.vercel.app
· [LinkedIn](https://www.linkedin.com/in/sahar-iqbal-483b162a9)
· [GitHub](https://github.com/sahariq)

<!-- TODO: add a screenshot or short GIF of the desktop here, e.g. ![Portfolio OS](docs/screenshot.png) -->

---

## Tech stack

| Area      | Choice                                                         |
| --------- | -------------------------------------------------------------- |
| Framework | Next.js 16 (App Router), React 19, TypeScript                  |
| State     | Zustand (window manager, settings persisted to `localStorage`) |
| Styling   | Tailwind CSS 4, Radix UI primitives                            |
| Hosting   | Vercel (+ Vercel Analytics)                                    |

## Architecture

### Project structure

```
src/
├── app/                        Next.js routes only (App Router)
│   ├── page.tsx                → HomeShell: desktop UI on large screens, mobile page on small ones
│   ├── layout.tsx              → metadata, fonts, analytics
│   ├── opengraph-image.tsx     → generated link-preview image
│   └── api/
│       ├── files/              → sandboxed, read-only directory listing for the File Explorer
│       └── browser/fetch/      → server-side page fetcher for the Browser's reader mode
├── apps/                       One module per desktop app
│   ├── registry.ts             → app metadata (title, icon, default size)
│   ├── app-renderer.tsx        → maps app id → lazily loaded component
│   ├── paint/                  → multi-file apps get their own folder (components, context, hooks)
│   ├── photo-viewer/
│   ├── settings/
│   └── terminal.tsx, browser.tsx, …   single-file apps
├── components/
│   ├── os/                     → desktop shell: windows, taskbar, Start menu (+ its private hooks)
│   ├── mobile/                 → single-column mobile portfolio
│   └── ui/                     → shadcn/ui primitives
├── content/profile.ts          Single source of truth for bio, experience, projects, skills
├── store/                      Zustand stores (windows, settings, file explorer)
├── hooks/                      Hooks shared across features
├── lib/                        Framework-agnostic utilities
├── styles/                     Design tokens and Windows-style CSS
└── types/                      Shared TypeScript types
public/
├── icons/{apps,system,projects}/
├── images/                     wallpaper, profile photo
└── files/                      contents of the virtual file system
docs/                           project notes and roadmap
```

**Conventions**

- **Organize by feature, then by type.** Code used by only one feature lives inside that feature's
  folder (for example, `apps/paint/use-draw.ts`). Top-level `hooks/`, `lib/` and `types/` are only for
  code shared across features.
- **`app/` holds routes only.** UI lives in `components/` and `apps/`, so the route tree stays easy to read.
- **Assets use kebab-case names with no spaces.** Vercel runs on case-sensitive Linux, so a filename that
  only works on Windows/macOS would 404 in production.

### Window manager

All open windows live in one Zustand store (`src/store/window-store.ts`). Each window has position, size,
z-index, and minimized/maximized/snapped state. Focus works by incrementing a global z-index counter.
When a window closes or minimizes, focus moves to the topmost visible window. Drag, resize and
edge-snapping (left/right half, top to maximize) are in `src/components/os/hooks/use-window-interactions.ts`. Drag data is
kept in refs, so document listeners are attached once per drag instead of being re-created on every
mouse move.

Apps are registered in `src/apps/registry.ts` and rendered through `src/apps/app-renderer.tsx`. Each app is loaded
with `next/dynamic`, so its code is fetched only when its window first opens, and runs inside an error
boundary so one crashing app can't take down the whole desktop.

### Content is data

Everything about me (bio, experience, projects, skills, education) is in `src/content/profile.ts`. The About
window, Projects app, Terminal commands, mobile page and link-preview image all read from that file, so
they always show the same content.

### Server routes

- **`/api/files`** lists directories under `public/files` only. Paths are normalized and resolved, then
  checked to stay inside that root, so `../` traversal and null bytes are rejected.
- **`/api/browser/fetch`** fetches external pages for the Browser's reader mode, with SSRF protection
  (`safe-fetch.ts`). Destination checks use Node's `net.BlockList`, covering private, loopback,
  link-local, CGNAT, NAT64 and IPv4-mapped IPv6 ranges. The check runs inside the socket's DNS lookup, so
  the address that gets checked is the address that gets connected to, which closes DNS rebinding.
  Redirects are followed manually and every hop is re-checked. Responses are limited to `text/html`,
  12 seconds and 2 MB *after* decompression, and errors are mapped to safe status codes.

### Responsive strategy

Below 1024px, `HomeShell` shows a single-column page instead of the desktop. The switch uses only CSS
breakpoints, so the server render is correct and there's no layout flash on load. Visitors can still
choose to open the desktop version.

## Things to try

- Open **Terminal** and run `help`, `experience`, `projects`, `project aegis`, `resume` or `open paint`.
- Drag a window to the left or right edge of the screen to snap it, or to the top to maximize it.
- Open **Projects** to see detailed write-ups of my work.

## Running locally

Requires Node.js 18+ and pnpm.

```sh
git clone https://github.com/sahariq/Portfolio_Website.git
cd Portfolio_Website
pnpm install
pnpm dev        # http://localhost:3000
```

Other scripts: `pnpm build`, `pnpm start`, `pnpm lint`.

## Updating content

- Edit `src/content/profile.ts` to change bio, experience, projects or skills. Every view updates automatically.
- Replace `public/files/Documents/Resume.pdf` to update the resume.
- Add files under `public/files/` to make them appear in the File Explorer.
