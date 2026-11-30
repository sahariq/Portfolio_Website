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

```
app/
  page.tsx                 → HomeShell: desktop UI on large screens, mobile page on small ones
  opengraph-image.tsx      → generated link-preview image (next/og)
  api/files/route.ts       → read-only, sandboxed directory listing for the File Explorer
  api/browser/fetch/route.ts → server-side page fetcher for the Browser app's reader mode
components/os/             → desktop, window chrome, taskbar, Start menu, system tray
components/mobile/         → single-column mobile portfolio
apps/                      → each desktop app (lazy-loaded with next/dynamic)
store/window-store.ts      → window manager state
lib/profile.ts             → single source of truth for all portfolio content
```

### Window manager

All open windows live in one Zustand store (`store/window-store.ts`). Each window has position, size,
z-index, and minimized/maximized/snapped state. Focus works by incrementing a global z-index counter.
When a window closes or minimizes, focus moves to the topmost visible window. Drag, resize and
edge-snapping (left/right half, top to maximize) are in `hooks/use-window-interactions.ts`. Drag data is
kept in refs, so document listeners are attached once per drag instead of being re-created on every
mouse move.

Apps are registered in `lib/apps.ts` and rendered through `apps/app-renderer.tsx`. Each app is loaded
with `next/dynamic`, so its code is fetched only when its window first opens, and runs inside an error
boundary so one crashing app can't take down the whole desktop.

### Content is data

Everything about me (bio, experience, projects, skills, education) is in `lib/profile.ts`. The About
window, Projects app, Terminal commands, mobile page and link-preview image all read from that file, so
they always show the same content.

### Server routes

- **`/api/files`** lists directories under `public/files` only. Paths are normalized and resolved, then
  checked to stay inside that root, so `../` traversal and null bytes are rejected.
- **`/api/browser/fetch`** fetches external pages for the Browser's reader mode. It allows only
  `http`/`https`, resolves DNS and rejects loopback/private/link-local addresses, enforces a timeout and a
  2 MB size cap, and only accepts `text/html`. Reader output is shown in a script-less sandboxed iframe.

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

- Edit `lib/profile.ts` to change bio, experience, projects or skills. Every view updates automatically.
- Replace `public/files/Documents/Resume.pdf` to update the resume.
- Add files under `public/files/` to make them appear in the File Explorer.
