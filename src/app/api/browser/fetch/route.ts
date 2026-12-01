// Reader-mode proxy for the Browser app. All network access goes through safeFetch,
// which enforces the SSRF protections (see ./safe-fetch.ts).
import { NextResponse } from "next/server"
import { ProxyError, safeFetch } from "./safe-fetch"

export const runtime = "nodejs"

const MAX_HTML_BYTES = 2_000_000 // 2MB, enough for most pages in a portfolio
const FETCH_TIMEOUT_MS = 12_000

function safeDecodeHtml(bytes: Uint8Array) {
  // Basic: assume UTF-8 (works for most modern sites)
  return new TextDecoder("utf-8", { fatal: false }).decode(bytes)
}

function stripCspMeta(html: string) {
  // Removes CSP meta tags (common in some pages)
  return html
    .replace(/<meta[^>]+http-equiv=["']Content-Security-Policy["'][^>]*>/gi, "")
    .replace(/<meta[^>]+name=["']Content-Security-Policy["'][^>]*>/gi, "")
}

function injectBaseTag(html: string, baseHref: string) {
  const baseTag = `<base href="${baseHref}">`

  if (/<base\s/i.test(html)) return html

  if (/<head[^>]*>/i.test(html)) {
    return html.replace(/<head([^>]*)>/i, `<head$1>${baseTag}`)
  }

  // If no <head>, prepend a minimal head
  return `<!doctype html><head>${baseTag}</head>${html}`
}

function absolutifyAttrs(html: string, finalUrl: string) {
  const base = new URL(finalUrl)

  const ATTRS = ["href", "src", "action", "poster"]
  const attrGroup = ATTRS.join("|")

  // Replace href/src/action/poster="..."
  return html.replace(
    new RegExp(`\\s(${attrGroup})=(["'])(.*?)\\2`, "gi"),
    (full, attrName: string, quote: string, value: string) => {
      const v = value.trim()
      if (!v) return full

      // leave these alone
      const lower = v.toLowerCase()
      if (
        lower.startsWith("data:") ||
        lower.startsWith("mailto:") ||
        lower.startsWith("tel:") ||
        lower.startsWith("javascript:") ||
        lower.startsWith("#")
      ) {
        return full
      }

      try {
        // Protocol-relative
        if (v.startsWith("//")) {
          const abs = `${base.protocol}${v}`
          return ` ${attrName}=${quote}${abs}${quote}`
        }

        // Absolute already
        if (/^https?:\/\//i.test(v)) return full

        // Resolve relative
        const abs = new URL(v, base).toString()
        return ` ${attrName}=${quote}${abs}${quote}`
      } catch {
        return full
      }
    }
  )
}

function injectNavigationBridge(html: string) {
  // Captures link clicks + form submits and sends parent a postMessage
  // so your React app can update the address bar and navigate without reloading the whole Next site.
  const script = `
<script>
(function(){
  function toAbs(url){
    try { return new URL(url, document.baseURI).toString(); } catch(e){ return null; }
  }

  document.addEventListener('click', function(e){
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if(!a) return;

    var href = a.getAttribute('href');
    if(!href) return;

    var abs = toAbs(href);
    if(!abs) return;

    // prevent default navigation inside srcDoc
    e.preventDefault();
    try {
      window.parent.postMessage({ type: 'DAEDALOS_BROWSER_NAVIGATE', url: abs }, '*');
    } catch(_){}
  }, true);

  document.addEventListener('submit', function(e){
    var form = e.target;
    if(!form || !form.action) return;

    e.preventDefault();

    var method = (form.method || 'GET').toUpperCase();
    var actionAbs = toAbs(form.action) || form.action;

    if(method === 'GET'){
      try{
        var fd = new FormData(form);
        var u = new URL(actionAbs, document.baseURI);
        fd.forEach(function(v,k){ u.searchParams.set(k, String(v)); });
        window.parent.postMessage({ type: 'DAEDALOS_BROWSER_NAVIGATE', url: u.toString() }, '*');
      }catch(_){}
    } else {
      // For POST we just let the parent open externally (simpler + safer for a portfolio)
      try {
        window.parent.postMessage({ type: 'DAEDALOS_BROWSER_OPEN_EXTERNAL', url: actionAbs }, '*');
      } catch(_){}
    }
  }, true);
})();
</script>
`

  if (/<\/body>/i.test(html)) return html.replace(/<\/body>/i, `${script}</body>`)
  return html + script
}

export async function GET(req: Request) {
  try {
    const raw = new URL(req.url).searchParams.get("url")
    if (!raw) return NextResponse.json({ error: "Missing url" }, { status: 400 })

    const { finalUrl, body } = await safeFetch(raw, {
      maxBytes: MAX_HTML_BYTES,
      timeoutMs: FETCH_TIMEOUT_MS,
      headers: {
        // Helps many sites return HTML
        "user-agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122 Safari/537.36",
        accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      },
    })

    let html = safeDecodeHtml(body)

    // Rewrite pipeline
    html = stripCspMeta(html)
    html = injectBaseTag(html, finalUrl)
    html = absolutifyAttrs(html, finalUrl)
    html = injectNavigationBridge(html)

    // Grab a title (best-effort)
    let title = ""
    const m = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)
    if (m?.[1]) title = m[1].trim().replace(/\s+/g, " ").slice(0, 140)

    return NextResponse.json({ title, html, finalUrl })
  } catch (err) {
    if (err instanceof ProxyError) {
      return NextResponse.json({ error: err.message }, { status: err.status })
    }
    console.error("browser/fetch failed", err)
    return NextResponse.json({ error: "Unexpected error" }, { status: 500 })
  }
}
