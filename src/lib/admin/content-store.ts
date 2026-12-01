import "server-only"

import { createHash } from "node:crypto"
import { readFile, writeFile } from "node:fs/promises"
import path from "node:path"
import type { Content } from "@/content/schema"

// Where admin edits are stored.
//
// - `next dev`   → read/write src/content/profile.json on disk. Hot reload shows the
//                  change instantly, and you commit it yourself.
// - production   → read/write the same file in the GitHub repo via the Contents API.
//                  Each save is a commit, and Vercel redeploys automatically.
//
// Why production can't write to disk: Vercel functions run on a read-only filesystem,
// and even if they could write, the next deploy would wipe the change.
//
// Concurrency: load() returns a `version`; save() must be given that same version.
// If the file changed in between (e.g. you saved from another tab, or the admin page
// was open across a deploy), the save is rejected instead of silently overwriting
// newer edits. This is called *optimistic concurrency control*. GitHub implements it
// for us via the file's blob `sha`.

const REPO_PATH = "src/content/profile.json"

export interface Stored {
  content: Content
  version: string
}

export class ConflictError extends Error {
  constructor() {
    super("The content was changed somewhere else since you opened the dashboard. Reload to get the latest version.")
  }
}

const useGitHub = process.env.NODE_ENV === "production"

export function serialize(content: Content): string {
  return JSON.stringify(content, null, 2) + "\n"
}

export async function loadContent(): Promise<Stored> {
  return useGitHub ? github.load() : local.load()
}

/** Saves and returns the new version. Throws ConflictError if `version` is stale. */
export async function saveContent(content: Content, version: string, message: string): Promise<string> {
  return useGitHub ? github.save(content, version, message) : local.save(content, version)
}

// ---------------------------------------------------------------------------
// Local filesystem (development)
// ---------------------------------------------------------------------------

const local = {
  file: path.join(process.cwd(), REPO_PATH),

  hash(raw: string) {
    return createHash("sha1").update(raw).digest("hex")
  },

  async load(): Promise<Stored> {
    const raw = await readFile(this.file, "utf8")
    return { content: JSON.parse(raw), version: this.hash(raw) }
  },

  async save(content: Content, version: string): Promise<string> {
    const current = await readFile(this.file, "utf8")
    if (this.hash(current) !== version) throw new ConflictError()
    const raw = serialize(content)
    await writeFile(this.file, raw, "utf8")
    return this.hash(raw)
  },
}

// ---------------------------------------------------------------------------
// GitHub Contents API (production)
// https://docs.github.com/en/rest/repos/contents
// ---------------------------------------------------------------------------

function githubConfig() {
  const token = process.env.GITHUB_TOKEN
  const repo = process.env.GITHUB_REPO // "owner/name"
  const branch = process.env.GITHUB_BRANCH || "master"
  if (!token || !repo || !/^[\w.-]+\/[\w.-]+$/.test(repo)) {
    throw new Error("GITHUB_TOKEN and GITHUB_REPO (owner/name) must be set to save content in production")
  }
  return { token, repo, branch }
}

async function gh(url: string, init: RequestInit = {}) {
  const { token } = githubConfig()
  return fetch(url, {
    ...init,
    cache: "no-store", // always read the latest commit, never a cached copy
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      ...init.headers,
    },
  })
}

const github = {
  url() {
    const { repo } = githubConfig()
    return `https://api.github.com/repos/${repo}/contents/${REPO_PATH}`
  },

  async load(): Promise<Stored> {
    const { branch } = githubConfig()
    const res = await gh(`${this.url()}?ref=${encodeURIComponent(branch)}`)
    if (!res.ok) throw new Error(`GitHub read failed (${res.status}). Check GITHUB_TOKEN and GITHUB_REPO.`)
    const json = (await res.json()) as { content: string; sha: string }
    const raw = Buffer.from(json.content, "base64").toString("utf8")
    return { content: JSON.parse(raw), version: json.sha }
  },

  async save(content: Content, version: string, message: string): Promise<string> {
    const { branch } = githubConfig()
    const res = await gh(this.url(), {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message,
        branch,
        sha: version, // GitHub rejects the write with 409 if this isn't the current sha
        content: Buffer.from(serialize(content), "utf8").toString("base64"),
      }),
    })
    if (res.status === 409) throw new ConflictError()
    if (!res.ok) throw new Error(`GitHub save failed (${res.status}). Check the token has Contents: read & write.`)
    const json = (await res.json()) as { content: { sha: string } }
    return json.content.sha
  },
}

export function isProductionStorage(): boolean {
  return useGitHub
}
