// Turns a fetched HTML page into something safe to show inside the fake Chrome.
//
// The page is displayed in a sandboxed <iframe srcdoc>. Three things are done to it:
//  1. Its own scripts are removed, and a Content-Security-Policy makes sure nothing that the
//     removal missed (inline handlers, javascript: links) can run either. Only the bridge runs.
//  2. A <base> tag makes relative links, images and stylesheets resolve against the real site.
//  3. The bridge script is added, so the browser UI hears about link clicks (see bridge.ts).
//
// These are pure string functions with no Next.js or network imports, so they are easy to test.

import { randomBytes } from "node:crypto"
import { BRIDGE_SCRIPT } from "./bridge"

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", "#39": "'" }

export function decodeEntities(text: string) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, name: string) => {
    const key = name.toLowerCase()
    if (key in ENTITIES) return ENTITIES[key]
    if (key.startsWith("#x")) return String.fromCodePoint(parseInt(key.slice(2), 16) || 0xfffd)
    if (key.startsWith("#")) return String.fromCodePoint(parseInt(key.slice(1), 10) || 0xfffd)
    return match
  })
}

const escapeAttr = (value: string) => value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;")

/** Value of one attribute from a single tag's source text, e.g. attr('<link href="x">', "href") */
function attr(tag: string, name: string) {
  const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"))
  return m ? decodeEntities(m[1] ?? m[2] ?? m[3] ?? "") : undefined
}

export function extractTitle(html: string) {
  const m = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)
  return m ? decodeEntities(m[1]).replace(/\s+/g, " ").trim().slice(0, 200) : ""
}

/** The page's declared icon, or /favicon.ico (where browsers look when none is declared). */
export function extractFavicon(html: string, finalUrl: string) {
  const links = html.match(/<link\b[^>]*>/gi) ?? []
  const declared = links.find((tag) => /\bicon\b/i.test(attr(tag, "rel") ?? "") && attr(tag, "href"))
  try {
    return new URL(declared ? attr(declared, "href")! : "/favicon.ico", finalUrl).toString()
  } catch {
    return undefined
  }
}

/** Rough count of visible characters. Near zero means the page is drawn entirely by JavaScript. */
export function visibleTextLength(html: string) {
  const body = html.replace(/^[\s\S]*?<body[^>]*>/i, "")
  return body
    .replace(/<(script|style|template|svg)\b[\s\S]*?<\/\1>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim().length
}

function stripActiveContent(html: string) {
  return (
    html
      .replace(/<script\b[\s\S]*?<\/script\s*>/gi, "")
      .replace(/<script\b[^>]*\/?>/gi, "")
      // With scripts gone the page's no-JavaScript fallback is the right thing to show.
      // The frame itself still has scripting on (for the bridge), so <noscript> would stay
      // hidden; unwrapping it reveals the fallback content.
      .replace(/<\/?noscript\b[^>]*>/gi, "")
      // Site policies would block the bridge, and meta refreshes would navigate the frame away
      .replace(/<meta\b[^>]*http-equiv\s*=\s*["']?(content-security-policy|refresh)["']?[^>]*>/gi, "")
      // These only fetch scripts we will never run
      .replace(/<link\b[^>]*\brel\s*=\s*["']?(modulepreload|preload|prefetch)["']?[^>]*>/gi, (tag) =>
        /\bas\s*=\s*["']?(style|font|image)/i.test(tag) ? tag : "",
      )
  )
}

export interface RewrittenPage {
  html: string
  title: string
  favicon?: string
  /** True when the page has almost no content without its scripts */
  needsJavaScript: boolean
}

export function rewritePage(source: string, finalUrl: string): RewrittenPage {
  const title = extractTitle(source)
  const favicon = extractFavicon(source, finalUrl)
  const needsJavaScript = visibleTextLength(source) < 200 && /<script\b/i.test(source)

  const nonce = randomBytes(16).toString("base64")
  const head = [
    // Must come before anything else in <head> to apply to all of it
    `<meta http-equiv="Content-Security-Policy" content="default-src * data: blob: 'unsafe-inline'; script-src 'nonce-${nonce}'; object-src 'none'; frame-src 'none'">`,
    // Don't tell the sites being viewed which page embedded them
    `<meta name="referrer" content="no-referrer">`,
    /<base\s[^>]*href/i.test(source) ? "" : `<base href="${escapeAttr(finalUrl)}">`,
    `<style>mark[data-chrome-find]{background:#ffff00;color:#000}mark[data-chrome-find][data-active]{background:#ff9632}</style>`,
  ].join("")
  const bridge = `<script nonce="${nonce}">${BRIDGE_SCRIPT}</script>`

  let html = stripActiveContent(source)
  html = /<head[^>]*>/i.test(html)
    ? html.replace(/<head([^>]*)>/i, `<head$1>${head}`)
    : `<!doctype html><head>${head}</head>${html}`
  html = /<\/body>/i.test(html) ? html.replace(/<\/body>(?![\s\S]*<\/body>)/i, `${bridge}</body>`) : html + bridge

  return { html, title, favicon, needsJavaScript }
}

/** Charset from the Content-Type header or a <meta> tag; most of the web is UTF-8. */
export function decodeBody(body: Uint8Array, contentType: string) {
  const fromHeader = contentType.match(/charset\s*=\s*["']?([\w-]+)/i)?.[1]
  const sniff = new TextDecoder("latin1").decode(body.subarray(0, 2048))
  const fromMeta = sniff.match(/<meta[^>]+charset\s*=\s*["']?([\w-]+)/i)?.[1]
  for (const label of [fromHeader, fromMeta, "utf-8"]) {
    if (!label) continue
    try {
      return new TextDecoder(label, { fatal: false }).decode(body)
    } catch {
      // Unknown label: try the next candidate
    }
  }
  return new TextDecoder().decode(body)
}
