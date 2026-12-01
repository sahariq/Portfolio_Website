// Page loader for the fake Chrome. The browser UI can't fetch other sites itself (the
// same-origin policy forbids reading them), so it asks this route to fetch the page on the
// server. All network access goes through safeFetch, which enforces the SSRF protections
// (see ./safe-fetch.ts); rewritePage then makes the HTML safe to display (see ./rewrite.ts).
import { NextResponse } from "next/server"
import { decodeBody, rewritePage } from "./rewrite"
import { ProxyError, safeFetch } from "./safe-fetch"

export const runtime = "nodejs"

const MAX_HTML_BYTES = 2_000_000 // 2MB, enough for most pages in a portfolio
const FETCH_TIMEOUT_MS = 12_000

export async function GET(req: Request) {
  try {
    const params = new URL(req.url).searchParams
    const raw = params.get("url")
    if (!raw) return NextResponse.json({ error: "Missing url", code: "ERR_INVALID_URL" }, { status: 400 })

    const { finalUrl, body, contentType, status } = await safeFetch(raw, {
      maxBytes: MAX_HTML_BYTES,
      timeoutMs: FETCH_TIMEOUT_MS,
      headers: {
        // Helps many sites return HTML
        "user-agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "accept-language": "en-US,en;q=0.9",
      },
    })

    const source = decodeBody(body, contentType)

    // view-source: wants the page exactly as the server sent it
    if (params.get("raw") === "1") return NextResponse.json({ kind: "source", source, finalUrl, status })

    return NextResponse.json({ kind: "html", ...rewritePage(source, finalUrl), finalUrl, status })
  } catch (err) {
    if (err instanceof ProxyError) {
      // Fetched fine, just not a web page (an image, a PDF…). The browser decides what to show.
      if (err.contentType) return NextResponse.json({ kind: "other", contentType: err.contentType })
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.status })
    }
    console.error("browser/fetch failed", err)
    return NextResponse.json({ error: "Unexpected error", code: "ERR_FAILED" }, { status: 500 })
  }
}
