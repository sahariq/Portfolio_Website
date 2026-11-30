// Stateless, signed session tokens for the admin dashboard.
//
// Format: base64url(JSON payload) + "." + base64url(HMAC-SHA256 signature)
//
// This is the same idea as a JWT, minus the header: the server signs a small
// payload with a secret only it knows. The browser stores it in an httpOnly cookie
// but can't forge or modify it, because changing a single byte breaks the signature.
// No database is needed: verifying = recomputing the signature.
//
// Uses the Web Crypto API (crypto.subtle) rather than node:crypto so the exact same
// code runs in proxy.ts and in server actions.

export const SESSION_COOKIE = "admin_session"
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7 // 7 days, in seconds

interface SessionPayload {
  /** Expiry, unix seconds */
  exp: number
}

const encoder = new TextEncoder()

function toBase64Url(bytes: Uint8Array): string {
  let bin = ""
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
}

function fromBase64Url(str: string): Uint8Array<ArrayBuffer> {
  const b64 = str.replace(/-/g, "+").replace(/_/g, "/")
  const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4))
  return Uint8Array.from(bin, (c) => c.charCodeAt(0))
}

function getSecret(): string {
  const secret = process.env.SESSION_SECRET
  // Fail closed: a missing or short secret would make tokens guessable.
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET must be set and at least 32 characters long")
  }
  return secret
}

async function getKey(): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(getSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  )
}

export async function createSessionToken(): Promise<string> {
  const payload: SessionPayload = { exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE }
  const body = toBase64Url(encoder.encode(JSON.stringify(payload)))
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", await getKey(), encoder.encode(body)))
  return `${body}.${toBase64Url(sig)}`
}

/** Returns true only for a correctly signed, unexpired token. Never throws. */
export async function verifySessionToken(token: string | undefined): Promise<boolean> {
  if (!token) return false
  try {
    const [body, sig] = token.split(".")
    if (!body || !sig) return false

    // crypto.subtle.verify compares in constant time, so an attacker can't learn
    // the correct signature byte-by-byte from response timing.
    const valid = await crypto.subtle.verify("HMAC", await getKey(), fromBase64Url(sig), encoder.encode(body))
    if (!valid) return false

    const payload = JSON.parse(new TextDecoder().decode(fromBase64Url(body))) as SessionPayload
    return typeof payload.exp === "number" && payload.exp > Date.now() / 1000
  } catch {
    return false
  }
}
