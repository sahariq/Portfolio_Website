/** One step in a tab's back/forward list */
export interface NavEntry {
  url: string
  title: string
}

/** What a tab is currently showing */
export type Page =
  /** A web page, already made safe by the server (see app/api/browser/fetch/rewrite.ts) */
  | { kind: "html"; html: string; needsJavaScript: boolean }
  /** A bare image URL: Chrome shows it centred on a dark background */
  | { kind: "image" }
  /** view-source: */
  | { kind: "source"; source: string }
  /** duck:// pages, drawn by React */
  | { kind: "internal" }
  /** A file Chrome would download instead of display */
  | { kind: "download"; contentType: string }
  | { kind: "error"; code: string }

export interface Tab {
  id: string
  entries: NavEntry[]
  /** Position in `entries`: back and forward move this */
  index: number
  loading: boolean
  page: Page | null
  favicon?: string
  zoom: number
  /** Bumped on every load so a reload remounts the frame even if the HTML is identical */
  loadId: number
}

export interface Bookmark {
  id: string
  title: string
  url: string
  favicon?: string
}

export interface HistoryItem {
  id: string
  url: string
  title: string
  favicon?: string
  /** ms since epoch */
  time: number
}

/** The JSON returned by /api/browser/fetch */
export type FetchResult =
  | { kind: "html"; html: string; title: string; favicon?: string; needsJavaScript: boolean; finalUrl: string; status: number }
  | { kind: "source"; source: string; finalUrl: string; status: number }
  | { kind: "other"; contentType: string }
  | { kind?: undefined; error: string; code: string }
