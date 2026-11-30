# Portfolio Improvements (Recruiter Readiness)

A prioritized list of changes to make this portfolio land better with software engineering recruiters.
Recruiters spend about 30 seconds on a portfolio, so the strongest material has to be visible right away.

Status: `[x]` done · `[ ]` to do

---

## 1. Show the content you've already written

- [ ] **Show work experience on the site.** `lib/profile.ts` defines `experience`, `education` and
  `certifications`, but the desktop UI never renders them. The One Network role (50,000+ users,
  99.9% uptime, 40% faster page loads) is the strongest material and is currently only in the PDF.
  Add an Experience window, or an Experience section in the About app.
- [ ] **Don't open on an empty desktop.** Nothing opens on load, so visitors see a wallpaper and have to
  guess what to click. Open the About window automatically, or a short welcome window with name, title, a
  one-line pitch and buttons for Resume / Projects / Contact.
- [ ] **Add proof to projects.** Only 2 of 9 projects have a GitHub or live link, and none have a
  screenshot. Add repo links where the code can be public. For government and private work, add a
  screenshot, a short demo GIF or an architecture diagram. Start with Aegis and the E2EE messenger.

## 2. Fix the mobile experience

- [x] **Replace the "Best viewed on desktop" popup with a real mobile layout.** Many recruiters open
  portfolio links on a phone from LinkedIn or email. Small screens now get a single-column page built from
  `lib/profile.ts` (summary, experience, projects, skills, education, resume button), with an option
  to switch to the desktop version.

## 3. Remove the signs that it started from a template

- [x] `app/layout.tsx`: change the title from "Portfolio OS - Windows Style" to
  "Sahar Iqbal: Full Stack AI Engineer", write a real description, and remove `generator: "v0.app"`.
- [x] Add an Open Graph image and metadata so the link previews well on LinkedIn and Slack.
- [x] `package.json`: rename `"my-v0-project"`.
- [x] Rewrite the README for engineers who open the repo: screenshot/GIF, live link, an architecture section
  (Zustand window store, sandboxed `/api/files`, browser proxy) and trade-offs. Remove the template wording
  ("showcase **your** projects").
- [x] Wire the Terminal app (`apps/terminal.tsx`) to `profile.ts`, with commands like `experience`, `projects`,
  `skills`, `resume` and `contact` instead of generic hard-coded output.

## 4. Look like a professional engineer in the repo

- [ ] **Tests:** test files exist (`apps/photo-viewer/*.test.*`), but there's no `test` script or test runner.
  Add Vitest and a `test` script.
- [ ] **CI:** add a GitHub Actions workflow that runs lint, typecheck and tests. Add a CI badge to the README.
- [ ] **Dependencies:** pin the `"latest"` versions (`canvas`, `immer`, `use-sync-external-store`). Move `jsdom`
  to devDependencies. Remove unused shadcn components in `components/ui/`.
- [ ] **Security: SSRF in the browser proxy.** `app/api/browser/fetch/route.ts` checks the target IP but then
  fetches with `redirect: "follow"`, so a public URL that redirects to an internal address gets past
  the check. The IP filter also misses IPv4-mapped IPv6 (`::ffff:127.0.0.1`) and `100.64.0.0/10`.
  Fix: use `redirect: "manual"` and re-check every redirect hop. This matters more because the headline
  project is a security platform.
- [ ] **Phone number:** it's committed in `lib/profile.ts`. Consider removing it from the public repo.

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

---

**If you only do three things:** show experience on the site, open a welcome window on load, and give
mobile visitors a real layout.
