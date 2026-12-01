"use client"

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent } from "react"
import { Check, ChevronRight, Dot } from "lucide-react"
import { useContextMenuStore, type MenuEntry } from "@/store/context-menu-store"
import { cn } from "@/lib/utils"

type Item = Exclude<MenuEntry, { type: "separator" }>
const isItem = (e: MenuEntry): e is Item => e.type !== "separator"

/**
 * Returns an onContextMenu handler that opens the global menu at the cursor.
 *
 * `getItems` is called at click time (not render time), so menus always reflect the
 * current state, e.g. "Restore" is only enabled if the window is maximized right now.
 */
export function useContextMenu(getItems: () => MenuEntry[]) {
  const open = useContextMenuStore((s) => s.open)
  return useCallback(
    (e: ReactMouseEvent<HTMLElement>) => {
      e.preventDefault() // suppress the browser's own menu
      e.stopPropagation() // an icon's menu shouldn't also trigger the desktop's
      let { clientX: x, clientY: y } = e
      // Opened from the keyboard (Shift+F10 or the Menu key): there's no cursor
      // position, so anchor to the element instead, as Windows does.
      if (x === 0 && y === 0) {
        const r = e.currentTarget.getBoundingClientRect()
        x = r.left + r.width / 2
        y = r.top + r.height / 2
      }
      open(x, y, getItems(), e.currentTarget)
    },
    [getItems, open],
  )
}

/** Renders the open menu. Mount once, in the desktop. */
export function ContextMenu() {
  const menu = useContextMenuStore((s) => s.menu)
  const close = useContextMenuStore((s) => s.close)

  // Stable object, so MenuPanel's positioning effect only runs when the menu actually moves.
  const anchor = useMemo(() => (menu ? { x: menu.x, y: menu.y } : null), [menu])

  const closeAndRestoreFocus = useCallback(() => {
    menu?.returnFocus?.focus({ preventScroll: true })
    close()
  }, [close, menu])

  // Close on anything that would close a real menu: clicking elsewhere, scrolling,
  // resizing the browser, or switching tabs. (Escape is handled per-panel below.)
  // Focus always goes back to whatever opened the menu. Besides keyboard users, this is
  // what lets a right-clicked desktop icon lose its highlight when you click elsewhere.
  useEffect(() => {
    if (!menu) return
    const onPointerDown = (e: PointerEvent) => {
      if (!(e.target as Element).closest("[data-context-menu]")) closeAndRestoreFocus()
    }
    const onDismiss = () => closeAndRestoreFocus()
    window.addEventListener("pointerdown", onPointerDown, true)
    window.addEventListener("resize", onDismiss)
    window.addEventListener("blur", onDismiss)
    window.addEventListener("wheel", onDismiss, { passive: true })
    return () => {
      window.removeEventListener("pointerdown", onPointerDown, true)
      window.removeEventListener("resize", onDismiss)
      window.removeEventListener("blur", onDismiss)
      window.removeEventListener("wheel", onDismiss)
    }
  }, [menu, closeAndRestoreFocus])

  if (!menu || !anchor) return null
  // `key` remounts the panel for each new menu, resetting focus and submenu state.
  return (
    <MenuPanel
      key={`${menu.x},${menu.y},${menu.items.length}`}
      items={menu.items}
      anchor={anchor}
      onDone={closeAndRestoreFocus}
      onEscape={closeAndRestoreFocus}
      autoFocus
    />
  )
}

interface PanelProps {
  items: MenuEntry[]
  /** Cursor position for the root menu, or the parent row's rect for a submenu */
  anchor: { x: number; y: number } | DOMRect
  onDone: () => void
  onEscape: () => void
  autoFocus?: boolean
  isSubmenu?: boolean
}

const MARGIN = 4 // keep menus this far from the screen edge

function MenuPanel({ items, anchor, onDone, onEscape, autoFocus, isSubmenu }: PanelProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null)
  // `viaKeyboard`: only a keyboard-opened submenu takes focus. Hover-opened ones don't,
  // so moving the mouse back up the parent menu keeps working, as in Windows.
  const [openSub, setOpenSub] = useState<{ index: number; rect: DOMRect; viaKeyboard: boolean } | null>(null)
  const hoverTimer = useRef<ReturnType<typeof setTimeout>>(undefined)

  // Measure, then flip/clamp so the menu never goes off-screen. Real Windows opens a menu
  // to the up-left of the cursor when there's no room below-right, which matters near the
  // taskbar. useLayoutEffect runs before paint, so the menu never flashes in the wrong place.
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const { width, height } = el.getBoundingClientRect()
    const vw = window.innerWidth
    const vh = window.innerHeight
    let left: number
    let top: number
    if (anchor instanceof DOMRect) {
      // Submenu: to the right of its row, or to the left if there's no room
      left = anchor.right + width <= vw - MARGIN ? anchor.right : anchor.left - width
      top = anchor.top - 6
    } else {
      left = anchor.x + width <= vw - MARGIN ? anchor.x : anchor.x - width
      top = anchor.y + height <= vh - MARGIN ? anchor.y : anchor.y - height
    }
    setPos({
      left: Math.max(MARGIN, Math.min(left, vw - width - MARGIN)),
      top: Math.max(MARGIN, Math.min(top, vh - height - MARGIN)),
    })
  }, [anchor])

  useEffect(() => {
    if (autoFocus && pos) ref.current?.querySelector<HTMLElement>("[role^=menuitem]:not([aria-disabled=true])")?.focus()
  }, [autoFocus, pos])

  useEffect(() => () => clearTimeout(hoverTimer.current), [])

  const rows = () => Array.from(ref.current?.querySelectorAll<HTMLElement>(":scope > [role^=menuitem]") ?? [])

  const openSubmenuAt = (index: number, row: HTMLElement, viaKeyboard = false) =>
    setOpenSub({ index, rect: row.getBoundingClientRect(), viaKeyboard })

  // Arrow keys move between items and in/out of submenus: the standard WAI-ARIA menu pattern.
  const onKeyDown = (e: React.KeyboardEvent) => {
    const list = rows().filter((r) => r.getAttribute("aria-disabled") !== "true")
    const i = list.indexOf(document.activeElement as HTMLElement)
    const move = (to: number) => list[(to + list.length) % list.length]?.focus()
    switch (e.key) {
      case "ArrowDown":
        move(i + 1)
        break
      case "ArrowUp":
        move(i - 1)
        break
      case "Home":
        move(0)
        break
      case "End":
        move(-1)
        break
      case "ArrowRight": {
        const row = list[i]
        const index = Number(row?.dataset.index)
        const item = items[index]
        if (row && item && isItem(item) && item.submenu) openSubmenuAt(index, row, true)
        break
      }
      case "ArrowLeft":
        if (!isSubmenu) return // ← only means "back out" inside a submenu
        onEscape()
        break
      case "Escape":
        onEscape()
        break
      case "Tab":
        onDone() // Tab leaves the menu entirely, like Windows
        break
      default:
        return
    }
    e.preventDefault()
    e.stopPropagation()
  }

  return (
    <>
      <div
        ref={ref}
        data-context-menu
        role="menu"
        onKeyDown={onKeyDown}
        onContextMenu={(e) => e.preventDefault()}
        className="acrylic fixed z-[10050] min-w-[220px] overflow-hidden rounded-overlay border border-stroke-flyout py-1 text-body text-fg shadow-flyout animate-in fade-in zoom-in-[0.97] animation-duration-100"
        // Hidden for the one frame before it's measured and positioned
        style={pos ? { left: pos.left, top: pos.top } : { left: 0, top: 0, visibility: "hidden" }}
      >
        {items.map((entry, index) => {
          if (!isItem(entry)) {
            return <div key={`sep-${index}`} role="separator" className="my-1 h-px bg-divider" />
          }
          const hasSub = !!entry.submenu?.length
          const role =
            entry.checked === undefined ? "menuitem" : entry.checkStyle === "radio" ? "menuitemradio" : "menuitemcheckbox"
          return (
            <div
              key={`${entry.label}-${index}`}
              role={role}
              tabIndex={-1}
              data-index={index}
              aria-disabled={entry.disabled || undefined}
              aria-checked={entry.checked}
              aria-haspopup={hasSub ? "menu" : undefined}
              aria-expanded={hasSub ? openSub?.index === index : undefined}
              className={cn(
                "mx-1 flex h-8 cursor-default select-none items-center gap-3 rounded-control pl-2 pr-3 outline-none",
                entry.disabled
                  ? "text-fg-disabled"
                  : "hover:bg-subtle-hover focus-visible:bg-subtle-hover active:bg-subtle-pressed",
                openSub?.index === index && "bg-subtle-hover",
              )}
              onPointerEnter={(e) => {
                if (entry.disabled) return
                e.currentTarget.focus({ preventScroll: true })
                clearTimeout(hoverTimer.current)
                // Small delay before opening/closing submenus, so moving the mouse
                // diagonally toward a submenu doesn't flick it shut.
                const row = e.currentTarget
                hoverTimer.current = setTimeout(() => {
                  if (hasSub) openSubmenuAt(index, row)
                  else setOpenSub(null)
                }, hasSub ? 120 : 200)
              }}
              onClick={(e) => {
                if (entry.disabled) return
                if (hasSub) return openSubmenuAt(index, e.currentTarget)
                onDone()
                entry.onSelect?.()
              }}
              onKeyDown={(e) => {
                if ((e.key === "Enter" || e.key === " ") && !entry.disabled) {
                  e.preventDefault()
                  e.stopPropagation()
                  if (hasSub) return openSubmenuAt(index, e.currentTarget, true)
                  onDone()
                  entry.onSelect?.()
                }
              }}
            >
              <span className="flex w-4 shrink-0 items-center justify-center">
                {entry.checked ? (
                  entry.checkStyle === "radio" ? (
                    <Dot className="size-6" strokeWidth={4} />
                  ) : (
                    <Check className="size-3.5" />
                  )
                ) : entry.icon ? (
                  <entry.icon className="size-4" />
                ) : null}
              </span>
              <span className={cn("flex-1 truncate", entry.isDefault && "font-semibold")}>{entry.label}</span>
              {entry.shortcut && <span className={cn("pl-6 text-caption", !entry.disabled && "text-fg-secondary")}>{entry.shortcut}</span>}
              {hasSub && <ChevronRight className="size-3.5 text-fg-secondary" />}
            </div>
          )
        })}
      </div>

      {openSub &&
        (() => {
          const parent = items[openSub.index]
          if (!isItem(parent) || !parent.submenu) return null
          return (
            <MenuPanel
              key={openSub.index}
              items={parent.submenu}
              anchor={openSub.rect}
              onDone={onDone}
              onEscape={() => {
                // Back to the parent row, like pressing ← in Windows
                rows()
                  .find((r) => Number(r.dataset.index) === openSub.index)
                  ?.focus()
                setOpenSub(null)
              }}
              autoFocus={openSub.viaKeyboard}
              isSubmenu
            />
          )
        })()}
    </>
  )
}
