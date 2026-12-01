"use server"

// Server Actions for the admin dashboard.
//
// Every action re-checks the session itself. Server actions are public POST endpoints
// under the hood; anyone who knows an action's id can call it without ever loading
// /admin, so proxy.ts alone would not protect them.

import { redirect } from "next/navigation"
import { cleanContent, ContentSchema, type Content } from "@/content/schema"
import {
  checkPassword,
  clearFailedLogins,
  endSession,
  isAuthenticated,
  loginRetryAfter,
  recordFailedLogin,
  startSession,
} from "@/lib/admin/auth"
import { ConflictError, loadContent, saveContent, isProductionStorage } from "@/lib/admin/content-store"

// ---------------------------------------------------------------------------
// Login / logout
// ---------------------------------------------------------------------------

export interface LoginState {
  error?: string
}

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const retryAfter = await loginRetryAfter()
  if (retryAfter > 0) {
    return { error: `Too many attempts. Try again in ${Math.ceil(retryAfter / 60)} min.` }
  }

  if (!process.env.ADMIN_PASSWORD) {
    return { error: "ADMIN_PASSWORD is not configured on the server." }
  }

  const password = formData.get("password")
  if (typeof password !== "string" || !checkPassword(password)) {
    await recordFailedLogin()
    // Small fixed delay makes each guess slower without affecting real logins much.
    await new Promise((r) => setTimeout(r, 750))
    return { error: "Incorrect password." }
  }

  try {
    await startSession()
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Could not start session." }
  }
  await clearFailedLogins()
  // redirect() works by throwing, so it must be called outside try/catch.
  redirect("/admin")
}

export async function logout(): Promise<void> {
  await endSession()
  redirect("/admin/login")
}

// ---------------------------------------------------------------------------
// Save content
// ---------------------------------------------------------------------------

export type SaveResult =
  | { ok: true; version: string; message: string }
  | { ok: false; error: string; issues?: { path: string; message: string }[] }

const SECTION_LABELS: Record<keyof Content, string> = {
  profile: "profile",
  skills: "skills",
  experience: "experience",
  projects: "projects",
  education: "education",
  certifications: "certifications",
}

export async function saveContentAction(input: unknown, version: string): Promise<SaveResult> {
  // Don't redirect here: the client is mid-request and expects a result object.
  if (!(await isAuthenticated())) {
    return { ok: false, error: "Your session expired. Reload the page and log in again." }
  }

  // Never trust the client's validation alone: re-validate on the server.
  const parsed = ContentSchema.safeParse(input)
  if (!parsed.success) {
    return {
      ok: false,
      error: "Some fields are invalid.",
      issues: parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
    }
  }
  const next = cleanContent(parsed.data)

  try {
    const current = await loadContent()
    if (current.version !== version) throw new ConflictError()

    // Name the changed sections in the commit message, e.g.
    // "content: update experience, skills via admin dashboard"
    const changed = (Object.keys(SECTION_LABELS) as (keyof Content)[]).filter(
      (k) => JSON.stringify(current.content[k]) !== JSON.stringify(next[k]),
    )
    if (changed.length === 0) {
      return { ok: true, version, message: "No changes to save." }
    }

    const commitMessage = `content: update ${changed.map((k) => SECTION_LABELS[k]).join(", ")} via admin dashboard`
    const newVersion = await saveContent(next, version, commitMessage)

    return {
      ok: true,
      version: newVersion,
      message: isProductionStorage()
        ? "Saved! Vercel is redeploying, so changes go live in about 1–2 minutes."
        : "Saved to src/content/profile.json. Commit it to publish.",
    }
  } catch (err) {
    if (err instanceof ConflictError) return { ok: false, error: err.message }
    console.error("[admin] save failed", err)
    return { ok: false, error: err instanceof Error ? err.message : "Save failed." }
  }
}
