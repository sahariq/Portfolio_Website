import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

// tailwind-merge only knows Tailwind's built-in scales. Without this, it sees our
// Fluent type-ramp classes (`text-body`, `text-caption`) as *colours*, so
// cn("text-caption", "text-fg") would silently drop the font size.
// Keep these lists in sync with the @theme block in src/styles/tokens.css.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ['caption', 'body', 'body-strong', 'body-large', 'subtitle', 'title', 'title-large', 'display'],
      radius: ['control', 'overlay'],
      shadow: ['card', 'tooltip', 'flyout', 'window', 'window-inactive', 'dialog'],
    },
  },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
