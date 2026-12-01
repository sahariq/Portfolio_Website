import "server-only"

import { createHash, timingSafeEqual } from "node:crypto"
import { cookies, headers } from "next/headers"
import { redirect } from "next/navigation"
import { createSessionToken, SESSION_COOKIE, SESSION_MAX_AGE, verifySessionToken } from "./session"

// `import "server-only"` makes the build fail if a client component ever imports
// this file, so the password check can't accidentally ship to the browser.

/** Constant-time password comparison. */
export function checkPassword(input: string): boolean {
  const expected = process.env.ADMIN_PASSWORD
  if (!expected) return false // fail closed if not configured

  // Hash both sides first: timingSafeEqual needs equal-length buffers, and hashing
  // also hides the real password's length from timing measurements.
  const a = createHash("sha256").update(input).digest()
  const b = createHash("sha256").update(expected).digest()
  return timingSafeEqual(a, b)
}

export async function startSession(): Promise<void> {
  const cookieStore = await cookies()
  cookieStore.set(SESSION_COOKIE, await createSessionToken(), {
    httpOnly: true, // JavaScript in the page can't read it, so XSS can't steal it
    secure: process.env.NODE_ENV === "production", // HTTPS only (localhost is plain http)
    sameSite: "strict", // never sent on cross-site requests, which blocks CSRF
    path: "/",
    maxAge: SESSION_MAX_AGE,
  })
}

export async function endSession(): Promise<void> {
  ;(await cookies()).delete(SESSION_COOKIE)
}

export async function isAuthenticated(): Promise<boolean> {
  return verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value)
}

/**
 * Call at the top of every admin page AND every admin server action.
 *
 * proxy.ts redirects unauthenticated visitors away from /admin, but server actions
 * are plain POST endpoints that can be called directly, bypassing the page entirely.
 * So the real security check has to live right next to the data access.
 */
export async function requireSession(): Promise<void> {
  if (!(await isAuthenticated())) redirect("/admin/login")
}

// ---------------------------------------------------------------------------
// Login rate limiting (best effort)
//
// In-memory, so on Vercel each serverless instance keeps its own counter and it
// resets on cold starts. It still slows down a naive brute-force script a lot.
// A strong ADMIN_PASSWORD is the real protection; for a shared limit you'd move
// this counter to Redis (e.g. Upstash).
// ---------------------------------------------------------------------------

const MAX_ATTEMPTS = 5
const WINDOW_MS = 15 * 60 * 1000
const attempts = new Map<string, { count: number; resetAt: number }>()

async function clientKey(): Promise<string> {
  const h = await headers()
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown"
}

/** Returns seconds until the client may try again, or 0 if allowed. */
export async function loginRetryAfter(): Promise<number> {
  const entry = attempts.get(await clientKey())
  if (!entry || entry.resetAt < Date.now()) return 0
  return entry.count >= MAX_ATTEMPTS ? Math.ceil((entry.resetAt - Date.now()) / 1000) : 0
}

export async function recordFailedLogin(): Promise<void> {
  const key = await clientKey()
  const now = Date.now()
  const entry = attempts.get(key)
  if (!entry || entry.resetAt < now) attempts.set(key, { count: 1, resetAt: now + WINDOW_MS })
  else entry.count++
}

export async function clearFailedLogins(): Promise<void> {
  attempts.delete(await clientKey())
}
