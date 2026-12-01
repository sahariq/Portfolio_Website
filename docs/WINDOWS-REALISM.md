# Windows Realism Roadmap

Ideas for making the desktop feel more like a real Windows machine, best first.
The goal is the small behaviours people's hands expect from Windows, without slowing down a
recruiter who has 30 seconds (see [IMPROVEMENTS.md](./IMPROVEMENTS.md)).

Status: `[x]` done · `[ ]` to do

**Already in place:** snap left/right/top, minimize animation, system sounds, Start menu,
system tray with clock, double-click to open, double-click title bar to maximize.

---

## 1. Highest impact (people notice these right away)

- [x] **Right-click menus.** Desktop (View, Sort by, Refresh, New, Open in Terminal, Display settings,
  Personalize), desktop icons (Open), window title bars (Restore, Minimize, Maximize, Close), taskbar
  buttons (open / close windows), empty taskbar (Show the desktop, Taskbar settings) and the Start button
  (a "Win+X"-style power menu). Every item does something real.
  - [ ] Follow-up: move the File Explorer's own menu onto the shared `ContextMenu` component so all menus
    look and behave the same.
- [ ] **Desktop icon selection.** Single-click highlights, click-and-drag on empty space draws a blue
  selection rectangle, icons can be dragged and snap to a grid.
- [ ] **Taskbar flyouts.** Clicking the clock opens a calendar; clicking Wi-Fi / sound / battery opens a
  Quick Settings panel with tiles and a volume slider (which could control the system sounds). Right now
  these icons look clickable but do nothing.
  - [ ] The "Peek at desktop" sliver at the far right of the taskbar should minimize all windows
    (`minimizeAll` now exists in the window store).
- [ ] **Active vs. inactive windows.** Focused window gets a sharper shadow and bright title text;
  background windows look slightly faded.

## 2. Windows 11 signatures

- [ ] **Snap layouts.** Hovering the maximize button shows a grid of layouts (halves, thirds, quarters).
  Needs quarter-screen positions added to the snap logic.
- [ ] **Mica and acrylic materials.** Tint title bars with a blurred hint of the wallpaper (Mica) and give
  menus a frosted-glass look (acrylic), applied consistently.
- [ ] **Taskbar hover previews.** Hovering a taskbar app shows a small preview card of its window.

## 3. Keyboard shortcuts

- [ ] **Alt+Tab** switcher, **Win+D** show desktop, **Win+↑/←/→** snap, **Esc** closes menus.
  Browsers reserve some Win-key combos, so use whichever ones a browser lets the page catch.

## 4. Atmosphere (use sparingly)

- [ ] **Brief lock screen:** big clock and name, dismissed by any click or key. Under a second, or first
  visit only. The About window should still open right after it.
- [ ] **Welcome notification:** a Windows-style toast from the bottom-right, e.g.
  "👋 Hi, I'm Sahar. Open my resume?"

## 5. Replace Microsoft's own assets

`public/icons/system/` contains files that appear to be taken from Windows itself
(`windows-logo-white.png`, `cortana.png`, several `.ico` files). Those are Microsoft's copyrighted
artwork and trademarks, which is a risk on a public site used for job hunting.

- [ ] Swap icons for **Fluent UI System Icons** (Microsoft's own icon set, MIT-licensed, so free to use,
  and exactly the Windows 11 style).
- [ ] Use the "SI" monogram (`src/components/brand/monogram-icon.tsx`) instead of the Windows logo on the
  Start button, and replace the Cortana button.
- [ ] Keep loading Segoe UI from the visitor's own computer (as `tokens.css` does); never bundle the font.
