# Portfolio Improvements (Recruiter Readiness)

A prioritized list of changes to make this portfolio land better with software engineering recruiters.
Recruiters spend about 30 seconds on a portfolio, so the strongest material has to be visible right away.

Status: `[x]` done · `[ ]` to do

---

## 1. Show the content you've already written

- [ ] **Show work experience on the site.** `src/content/profile.ts` defines `experience`, `education` and
  `certifications`, but the desktop UI never renders them (the mobile page does). The One Network role
  (50,000+ users, 99.9% uptime, 40% faster page loads) is the strongest material.
  Add an Experience window, or an Experience section in the About app.
- [ ] **Don't open on an empty desktop.** Nothing opens on load, so visitors see a wallpaper and have to
  guess what to click. Open the About window automatically, or a short welcome window with name, title, a
  one-line pitch and buttons for Resume / Projects / Contact.
- [ ] **Add proof to projects.** *Partly done: 7 of 9 projects now link to a public repo, recovered from an
  old unused data file.* Still missing: screenshots, a demo GIF or an architecture diagram, especially for
  Aegis and the government work, which can't link to code. Old data also listed DigiXTech, Watch Party and
  Iqbal CardioCare (the last one has a live demo). Consider adding them.

## 2. Fix the mobile experience

- [x] **Replace the "Best viewed on desktop" popup with a real mobile layout.** Small screens now get a
  single-column page built from `src/content/profile.ts`, with an option to switch to the desktop version.

## 3. Remove the signs that it started from a template

- [x] `src/app/layout.tsx`: real title and description; removed `generator: "v0.app"`.
- [x] Add an Open Graph image and metadata so the link previews well on LinkedIn and Slack.
- [x] `package.json`: rename `"my-v0-project"`.
- [x] Rewrite the README for engineers who open the repo.
  - [ ] Still to do: add a screenshot or GIF (placeholder comment in the README).
- [x] Wire the Terminal app (`src/apps/terminal.tsx`) to the profile data.
- [ ] Add a favicon. The site has none, and the old `apple-icon.png` was v0's logo, so it was deleted.
  Drop an `icon.png` (or `icon.tsx`) into `src/app/` and Next.js will pick it up automatically.

## 4. Look like a professional engineer in the repo

- [ ] **Tests:** test files exist (`src/apps/photo-viewer/*.test.*`), but there's no `test` script or test runner.
  Add Vitest and a `test` script.
- [ ] **CI:** add a GitHub Actions workflow that runs lint, typecheck and tests. Add a CI badge to the README.
- [ ] **Fix existing type and lint errors** so CI can pass: type errors in `src/apps/photo-viewer/` and
  `src/components/os/taskbar.tsx` (hidden by `ignoreBuildErrors: true` in `next.config.mjs`), and React
  Compiler memoization errors in `src/apps/paint/components/paint-canvas.tsx`.
- [ ] **Dependencies:** pin the `"latest"` versions (`canvas`, `immer`, `use-sync-external-store`). Move `jsdom`
  to devDependencies. The unused shadcn components are deleted, but their packages are still in
  `package.json` (most `@radix-ui/*`, `cmdk`, `vaul`, `recharts`, `embla-carousel-react`, `input-otp`,
  `react-day-picker`, `sonner`, `react-hook-form`, `next-themes`, ...). Remove them with `pnpm remove`, then
  replace the placeholder values in `pnpm-workspace.yaml`.
- [ ] **Security: SSRF in the browser proxy.** `src/app/api/browser/fetch/route.ts` checks the target IP but then
  fetches with `redirect: "follow"`, so a public URL that redirects to an internal address gets past
  the check. The IP filter also misses IPv4-mapped IPv6 (`::ffff:127.0.0.1`) and `100.64.0.0/10`.
  Fix: use `redirect: "manual"` and re-check every redirect hop.
- [ ] **Phone number:** it's committed in `src/content/profile.ts`. Consider removing it from the public repo.

## 5. Tighten the content

- [ ] **Inconsistent experience claim:** the summary says "3 years of experience", but the only full-time
  engineering role starts Jun 2026. Reword it (e.g. "3 years building production software across
  internships, freelance and founder work") or adjust the number.
- [ ] **Start each project with the result.** Aegis does this (">99.5% TPR"). CineMatch, the RAG assistant and
  the others need concrete numbers.
- [ ] **Choose one headline story.** Make AI + full-stack the main story in the About text and the order of
  the skills. Keep the PM and founder parts as supporting material.

## 6. Small touches

- [ ] Make windows shareable by URL (e.g. `?open=projects`) so a specific project can be linked directly.
- [ ] Add a contact form or a one-click "copy email" button.
- [ ] Track resume downloads and project clicks with Vercel Analytics events (already installed).

## 7. Repo structure

- [x] Move code into `src/` and keep routes (`app/`), features (`apps/`), shell UI (`components/`),
  content (`content/`) and shared code (`hooks/`, `lib/`, `types/`) separate.
- [x] Group feature code together: Paint, Settings, and the OS-shell hooks.
- [x] Delete dead code: 55 unused shadcn components, an unused context and types, a duplicate
  `globals.css`, the old projects data file, a design-system example, and the v0 apple-icon.
- [x] Clean up `public/`: kebab-case names in `icons/{apps,system,projects}`, `images/` and `files/`. Removed
  ~42 MB of unused icon packs (44 MB → 1.5 MB).
- [x] Keep a single lockfile (pnpm; deleted `package-lock.json`). Remove `vercel.json`, whose rewrite pointed
  `/api/*` to a path that doesn't exist.
- [ ] Decide whether `.kiro/` (AI-tool specs) and `.description.txt` belong in the public repo.

---

**If you only do three things:** show experience on the desktop, open a welcome window on load, and add a
README screenshot.
