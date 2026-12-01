// Writes the text files that File Explorer shows under Documents, from the same
// profile.json that feeds the rest of the site. Run it again after editing content:
//
//   npm run generate:files
//
// Generating them (instead of writing them by hand) keeps one source of truth: the files
// can't drift out of date with the About, Projects and Terminal apps.

import { mkdir, readFile, rm, writeFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const content = JSON.parse(await readFile(path.join(root, "src/content/profile.json"), "utf8"))
const documents = path.join(root, "public/files/Documents")

const rule = (text) => `${text}\n${"=".repeat(text.length)}\n`
const bullets = (items) => items.map((item) => `  - ${item}`).join("\n")
// Windows text files use CRLF line endings, which is what Notepad's status bar claims
const write = (file, text) => writeFile(path.join(documents, file), text.replace(/\r?\n/g, "\r\n"))
// Characters Windows doesn't allow in file names
const safeName = (name) => name.replace(/[<>:"/\\|?*]/g, "").trim()

const { profile, skills, experience, projects, education, certifications } = content

await mkdir(documents, { recursive: true })

await write(
  "About Me.txt",
  [
    rule(profile.name),
    `${profile.headline}\n${profile.location}\n`,
    profile.aboutParagraphs.join("\n\n"),
    `\nContact\n-------\nEmail     ${profile.email}\nGitHub    ${profile.links.github}\nLinkedIn  ${profile.links.linkedin}\n`,
  ].join("\n"),
)

await write(
  "Experience.txt",
  [
    rule("Experience"),
    ...experience.map((job) => `${job.role}, ${job.company}\n${job.period} | ${job.location}\n${bullets(job.bullets)}\n`),
    rule("Education"),
    ...education.map((e) => Object.values(e).filter((v) => typeof v === "string").join(" | ")),
    ...(certifications?.length ? ["", rule("Certifications"), bullets(certifications.map((c) => (typeof c === "string" ? c : Object.values(c).join(" | "))))] : []),
    "",
  ].join("\n"),
)

await write(
  "Skills.txt",
  [rule("Skills"), ...Object.entries(skills).map(([group, items]) => `${group}\n${bullets(items)}\n`)].join("\n"),
)

// One file per project, in its own folder. The folder is rebuilt so renamed or removed
// projects don't leave stale files behind.
await rm(path.join(documents, "Projects"), { recursive: true, force: true })
await mkdir(path.join(documents, "Projects"), { recursive: true })
for (const project of projects) {
  // "Aegis — AI-Driven Threat Detection…" becomes "Aegis.txt"
  const short = safeName(project.title.split(/\s[—–-]\s/)[0])
  await write(
    `Projects/${short}.txt`,
    [
      rule(project.title),
      [project.org, project.period].filter(Boolean).join(" | "),
      "",
      project.summary,
      "",
      "Highlights",
      bullets(project.highlights ?? []),
      "",
      `Stack   ${(project.stack ?? []).join(", ")}`,
      project.github ? `Source  ${project.github}` : "",
      "",
    ].join("\n"),
  )
}

console.log(`Wrote About Me, Experience, Skills and ${projects.length} project files to public/files/Documents`)
