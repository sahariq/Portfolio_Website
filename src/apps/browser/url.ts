// Everything about URLs: turning what was typed into an address, and showing addresses
// the way Chrome does.

export const NEW_TAB_URL = "duck://newtab/"

// DuckDuckGo's HTML endpoint is built to work without scripts, which is exactly what this
// browser needs: pages are shown as script-free snapshots.
export const SEARCH_ENGINE = {
  name: "DuckDuckGo",
  url: (query: string) => `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`,
}

export const INTERNAL_PAGES: Record<string, string> = {
  "duck://newtab/": "New Tab",
  "duck://history/": "History",
  "duck://bookmarks/": "Bookmarks",
  "duck://downloads/": "Downloads",
  "duck://version/": "About Version",
  "about:blank": "about:blank",
}

export const isInternal = (url: string) => /^(duck|about):/i.test(url)
export const isViewSource = (url: string) => url.startsWith("view-source:")

/** "duck://history" and "duck://history/" are the same page */
function normalizeInternal(url: string) {
  if (/^about:/i.test(url)) return url.toLowerCase()
  const m = url.match(/^duck:\/\/([^/?#]*)/i)
  return m ? `duck://${m[1].toLowerCase()}/` : url
}

/** True for things like "github.com", "localhost:3000/x" or "192.168.0.1": addresses, not searches */
function looksLikeAddress(text: string) {
  if (/\s/.test(text)) return false
  const host = text.split(/[/?#]/)[0].replace(/:\d+$/, "")
  if (host === "localhost") return true
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) return true
  // a dot, and a plausible top-level domain after the last one
  return /^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i.test(host)
}

/**
 * Search results link to a tracking redirect (duckduckgo.com/l/?uddg=<real address>) that
 * only works with JavaScript. The real address is right there in the link, so go straight to it.
 */
function unwrapRedirect(url: URL) {
  if (url.hostname.endsWith("duckduckgo.com") && url.pathname === "/l/") {
    const real = url.searchParams.get("uddg")
    if (real && /^https?:\/\//i.test(real)) return real
  }
  return url.toString()
}

/** What the omnibox does with typed text: go to an address, or search for it. */
export function resolveInput(input: string): string | null {
  const text = input.trim()
  if (!text) return null
  if (isInternal(text)) return normalizeInternal(text)
  if (isViewSource(text)) {
    const inner = resolveInput(text.slice("view-source:".length))
    return inner ? `view-source:${inner}` : null
  }
  if (/^https?:\/\//i.test(text)) {
    try {
      return unwrapRedirect(new URL(text))
    } catch {
      return SEARCH_ENGINE.url(text)
    }
  }
  if (looksLikeAddress(text)) {
    try {
      return new URL(`https://${text}`).toString()
    } catch {
      // fall through to search
    }
  }
  return SEARCH_ENGINE.url(text)
}

export const isSearchInput = (input: string) => resolveInput(input)?.startsWith(SEARCH_ENGINE.url("").split("?")[0]) ?? false

export function hostOf(url: string) {
  try {
    return new URL(isViewSource(url) ? url.slice("view-source:".length) : url).hostname
  } catch {
    return url
  }
}

/**
 * The address as Chrome shows it when the omnibox isn't focused: no "https://", no "www.",
 * and the host emphasised over the rest. Returns [host, rest].
 */
export function displayParts(url: string): [string, string] {
  if (url === NEW_TAB_URL) return ["", ""]
  if (isInternal(url) || isViewSource(url)) return [url.replace(/\/$/, ""), ""]
  try {
    const u = new URL(url)
    const host = u.host.replace(/^www\./, "")
    const rest = `${u.pathname}${u.search}${u.hash}`
    return [host, rest === "/" ? "" : decodeSafe(rest)]
  } catch {
    return [url, ""]
  }
}

/** The full text placed in the omnibox when it is focused */
export function editableUrl(url: string) {
  if (url === NEW_TAB_URL) return ""
  return isInternal(url) ? url.replace(/\/$/, "") : decodeSafe(url)
}

function decodeSafe(text: string) {
  try {
    return decodeURI(text)
  } catch {
    return text
  }
}

/** Title shown on a tab before (or instead of) the page's own <title> */
export function fallbackTitle(url: string) {
  if (INTERNAL_PAGES[url]) return INTERNAL_PAGES[url]
  if (isViewSource(url)) return url
  const [host, rest] = displayParts(url)
  return `${host}${rest}`
}
