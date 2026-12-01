// SSRF-safe HTTP fetch for the Browser app's reader mode.
//
// Threat: this server fetches URLs chosen by visitors. Without care, a visitor can make it
// request internal addresses (loopback services, cloud metadata, the serverless runtime API).
//
// Defenses:
//  1. Address policy uses net.BlockList (handles IPv4-mapped IPv6 like ::ffff:127.0.0.1)
//     instead of hand-written string prefix checks.
//  2. The check runs inside the socket's DNS `lookup`, so the address validated is the address
//     connected to. This closes DNS rebinding (resolve-check-then-resolve-again races).
//  3. Redirects are followed manually, and every hop goes through the same checks.
//  4. Body size is limited *after* decompression, so a small gzip bomb can't exhaust memory.
//
// Only Node built-ins are imported so this file can be tested in isolation.

import dns from "node:dns"
import http from "node:http"
import https from "node:https"
import net from "node:net"
import { pipeline, type Readable } from "node:stream"
import zlib from "node:zlib"

/**
 * `code` is a Chrome-style network error name (ERR_NAME_NOT_RESOLVED, …). It is a coarse
 * category, safe to show visitors, and lets the fake browser render the right error page.
 */
export class ProxyError extends Error {
  status: number
  code: string
  /** Set when the response was fetched fine but isn't HTML, e.g. "image/png" */
  contentType?: string
  constructor(message: string, status: number, code = "ERR_FAILED", contentType?: string) {
    super(message)
    this.status = status
    this.code = code
    this.contentType = contentType
  }
}

// ---------------------------------------------------------------------------
// Address policy
// ---------------------------------------------------------------------------

const BLOCKED_V4: [string, number][] = [
  ["0.0.0.0", 8], // "this network"
  ["10.0.0.0", 8], // private
  ["100.64.0.0", 10], // carrier-grade NAT
  ["127.0.0.0", 8], // loopback
  ["169.254.0.0", 16], // link-local, incl. cloud metadata 169.254.169.254
  ["172.16.0.0", 12], // private
  ["192.0.0.0", 24], // IETF protocol assignments
  ["192.0.2.0", 24], // documentation (TEST-NET-1)
  ["192.168.0.0", 16], // private
  ["198.18.0.0", 15], // benchmarking
  ["198.51.100.0", 24], // documentation (TEST-NET-2)
  ["203.0.113.0", 24], // documentation (TEST-NET-3)
  ["224.0.0.0", 4], // multicast
  ["240.0.0.0", 4], // reserved + broadcast
]

const BLOCKED_V6: [string, number][] = [
  ["::", 96], // unspecified, loopback (::1), deprecated IPv4-compatible
  ["64:ff9b::", 96], // NAT64: embeds an IPv4 address, could reach internal IPv4
  ["64:ff9b:1::", 48], // local-use NAT64
  ["2001:db8::", 32], // documentation
  ["fc00::", 7], // unique local (private)
  ["fe80::", 10], // link-local
  ["ff00::", 8], // multicast
  // IPv4-mapped (::ffff:a.b.c.d) needs no entry: BlockList checks it against the IPv4 rules.
]

const blockList = new net.BlockList()
for (const [addr, prefix] of BLOCKED_V4) blockList.addSubnet(addr, prefix, "ipv4")
for (const [addr, prefix] of BLOCKED_V6) blockList.addSubnet(addr, prefix, "ipv6")

/** True if `ip` must never be connected to. Anything that isn't a valid IP is blocked too. */
export function isBlockedAddress(ip: string): boolean {
  const family = net.isIP(ip)
  if (family === 0) return true
  return blockList.check(ip, family === 6 ? "ipv6" : "ipv4")
}

// ---------------------------------------------------------------------------
// Connection-time DNS check
// ---------------------------------------------------------------------------

type LookupCallback = (err: NodeJS.ErrnoException | null, address: string | dns.LookupAddress[], family?: number) => void

/**
 * Replacement for dns.lookup used by the socket itself. Resolves the hostname, rejects the
 * connection if ANY resolved address is blocked, and otherwise hands the vetted addresses
 * straight to the socket, so there is no second, unchecked resolution.
 */
export function createSafeLookup(isBlocked: (ip: string) => boolean = isBlockedAddress) {
  return (hostname: string, options: dns.LookupOptions, callback: LookupCallback) => {
    dns.lookup(hostname, { ...options, all: true }, (err, addresses) => {
      if (err) return callback(err, "")
      if (addresses.length === 0) return callback(new ProxyError("DNS lookup returned no addresses.", 502), "")
      if (addresses.some((a) => isBlocked(a.address))) {
        return callback(new ProxyError("Blocked: destination resolves to a private or reserved address.", 403, "ERR_BLOCKED_BY_ADMINISTRATOR"), "")
      }
      if (options.all) callback(null, addresses)
      else callback(null, addresses[0].address, addresses[0].family)
    })
  }
}

// ---------------------------------------------------------------------------
// Fetch
// ---------------------------------------------------------------------------

export interface SafeFetchOptions {
  maxRedirects?: number
  maxBytes?: number
  timeoutMs?: number
  headers?: Record<string, string>
  /** Injectable for tests. Defaults to the real policy. */
  isBlocked?: (ip: string) => boolean
}

export interface SafeFetchResult {
  finalUrl: string
  status: number
  contentType: string
  body: Buffer
}

const REDIRECT_CODES = new Set([301, 302, 303, 307, 308])

function assertAllowedUrl(url: URL, isBlocked: (ip: string) => boolean) {
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new ProxyError("Only http and https URLs are allowed.", 400, "ERR_UNKNOWN_URL_SCHEME")
  }
  if (url.username || url.password) {
    throw new ProxyError("URLs with credentials are not allowed.", 400, "ERR_INVALID_URL")
  }
  // IP literals skip DNS (and so skip the safe lookup), so check them here.
  // IPv6 hostnames keep their brackets in URL.hostname: "[::1]".
  const host = url.hostname.replace(/^\[|\]$/g, "")
  if (net.isIP(host) && isBlocked(host)) {
    throw new ProxyError("Blocked: private or reserved address.", 403, "ERR_BLOCKED_BY_ADMINISTRATOR")
  }
}

function requestOnce(url: URL, opts: { headers: Record<string, string>; signal: AbortSignal; lookup: ReturnType<typeof createSafeLookup> }) {
  const client = url.protocol === "https:" ? https : http
  return new Promise<http.IncomingMessage>((resolve, reject) => {
    const req = client.request(url, {
      method: "GET",
      headers: opts.headers,
      signal: opts.signal,
      lookup: opts.lookup,
      // No connection pooling: every hop opens its own socket, so every connection is vetted
      // by `lookup`. Also avoids lingering sockets in a short-lived serverless function.
      agent: false,
    })
    req.on("response", resolve)
    req.on("error", reject)
    req.end()
  })
}

async function readBody(res: http.IncomingMessage, maxBytes: number): Promise<Buffer> {
  const encoding = String(res.headers["content-encoding"] ?? "").toLowerCase()
  let stream: Readable = res
  const decoder =
    encoding === "gzip" || encoding === "x-gzip"
      ? zlib.createGunzip()
      : encoding === "deflate"
        ? zlib.createInflate()
        : encoding === "br"
          ? zlib.createBrotliDecompress()
          : null
  if (decoder) {
    stream = pipeline(res, decoder, () => {}) // errors on `res` propagate into `decoder`
  }

  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of stream) {
    size += (chunk as Buffer).length
    if (size > maxBytes) {
      res.destroy()
      throw new ProxyError("Page too large.", 413, "ERR_FAILED")
    }
    chunks.push(chunk as Buffer)
  }
  return Buffer.concat(chunks)
}

export async function safeFetch(input: string, options: SafeFetchOptions = {}): Promise<SafeFetchResult> {
  const {
    maxRedirects = 5,
    maxBytes = 2_000_000,
    timeoutMs = 12_000,
    headers = {},
    isBlocked = isBlockedAddress,
  } = options

  let url: URL
  try {
    url = new URL(input)
  } catch {
    throw new ProxyError("Invalid URL.", 400, "ERR_INVALID_URL")
  }

  const signal = AbortSignal.timeout(timeoutMs) // one deadline across all redirect hops
  const lookup = createSafeLookup(isBlocked)
  const requestHeaders = { "accept-encoding": "gzip, deflate, br", ...headers }

  for (let hop = 0; ; hop++) {
    assertAllowedUrl(url, isBlocked)

    let res: http.IncomingMessage
    try {
      res = await requestOnce(url, { headers: requestHeaders, signal, lookup })
    } catch (err) {
      throw toProxyError(err)
    }

    const status = res.statusCode ?? 0
    const location = res.headers.location
    if (REDIRECT_CODES.has(status) && location) {
      res.resume() // discard the redirect body
      if (hop >= maxRedirects) throw new ProxyError("Too many redirects.", 508, "ERR_TOO_MANY_REDIRECTS")
      url = new URL(location, url) // relative Location headers resolve against the current URL
      continue // loop re-runs every check on the new URL
    }

    const contentType = String(res.headers["content-type"] ?? "")
    if (!contentType.toLowerCase().includes("text/html")) {
      res.resume()
      throw new ProxyError(`Unsupported content type: ${contentType || "unknown"}.`, 415, "ERR_UNSUPPORTED_CONTENT", contentType)
    }

    try {
      const body = await readBody(res, maxBytes)
      return { finalUrl: url.toString(), status, contentType, body }
    } catch (err) {
      throw toProxyError(err)
    }
  }
}

// Node's socket/DNS/TLS error codes, translated to the names Chrome shows for the same failure
const NETWORK_ERROR_CODES: Record<string, string> = {
  ENOTFOUND: "ERR_NAME_NOT_RESOLVED",
  EAI_AGAIN: "ERR_NAME_NOT_RESOLVED",
  ECONNREFUSED: "ERR_CONNECTION_REFUSED",
  ECONNRESET: "ERR_CONNECTION_RESET",
  ETIMEDOUT: "ERR_CONNECTION_TIMED_OUT",
  EHOSTUNREACH: "ERR_ADDRESS_UNREACHABLE",
  ENETUNREACH: "ERR_ADDRESS_UNREACHABLE",
  CERT_HAS_EXPIRED: "ERR_CERT_DATE_INVALID",
  DEPTH_ZERO_SELF_SIGNED_CERT: "ERR_CERT_AUTHORITY_INVALID",
  SELF_SIGNED_CERT_IN_CHAIN: "ERR_CERT_AUTHORITY_INVALID",
  UNABLE_TO_VERIFY_LEAF_SIGNATURE: "ERR_CERT_AUTHORITY_INVALID",
  ERR_TLS_CERT_ALTNAME_INVALID: "ERR_CERT_COMMON_NAME_INVALID",
}

/** Map low-level network errors to safe, user-facing ones (no internal details leak out). */
function toProxyError(err: unknown): ProxyError {
  if (err instanceof ProxyError) return err
  if (err instanceof Error && (err.name === "AbortError" || err.name === "TimeoutError")) {
    return new ProxyError("The page took too long to respond.", 504, "ERR_TIMED_OUT")
  }
  return new ProxyError("Could not reach the page.", 502, NETWORK_ERROR_CODES[(err as NodeJS.ErrnoException)?.code ?? ""] ?? "ERR_FAILED")
}
