import { z } from "zod"

// Zod schema for everything in profile.json.
//
// Why a schema at all: the admin dashboard writes this file and the live site
// renders it. Validating on every save means a typo or an empty field is rejected
// in the dashboard instead of breaking the deployed portfolio.
//
// Conventions:
// - Optional text fields accept "" in the form (an empty input) and are stripped
//   to `undefined` by `cleanContent()` before saving, so the JSON stays tidy.
// - URLs must be http(s). `z.string().url()` alone would accept `javascript:...`,
//   which becomes an XSS vector the moment it lands in an <a href>.

const text = z.string().trim().min(1, "Required")

const httpUrl = z
  .string()
  .trim()
  .url("Must be a valid URL")
  .refine((v) => /^https?:\/\//i.test(v), "Must start with http:// or https://")

const optionalUrl = z.union([z.literal(""), httpUrl]).optional()

// Paths to files served from /public, e.g. "/icons/projects/ai.png".
const publicPath = z
  .string()
  .trim()
  .regex(/^\/[A-Za-z0-9._~\-\/]*$/, "Must be a path under /public, e.g. /icons/foo.png")

const optionalPublicPath = z.union([z.literal(""), publicPath]).optional()

const textList = z.array(text)

export const ExperienceSchema = z.object({
  company: text,
  role: text,
  period: text,
  location: z.string().trim().optional(),
  bullets: textList,
})

export const ProjectSchema = z.object({
  id: z
    .string()
    .trim()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Lowercase letters, numbers and dashes only (e.g. my-project)"),
  title: text,
  period: text,
  stack: textList,
  summary: text,
  highlights: textList,
  github: optionalUrl,
  live: optionalUrl,
  org: z.string().trim().optional(),
  /** Groups projects in the Projects app, e.g. "AI & ML". Projects without one go under "Other". */
  category: z.string().trim().optional(),
  featured: z.boolean().optional(),
  /** Optional: path under /public. Falls back to /folder.png */
  icon: optionalPublicPath,
  /** Optional: paths under /public, shown as the Store-style screenshot strip. The first is also the hero art. */
  screenshots: z.array(publicPath).optional(),
})

export const EducationSchema = z.object({
  school: text,
  degree: text,
  period: text,
})

export const ProfileSchema = z.object({
  name: text,
  headline: text,
  location: text,
  email: z.string().trim().email("Must be a valid email"),
  phone: z.string().trim().optional(),
  links: z.object({
    linkedin: httpUrl,
    github: httpUrl,
    portfolio: httpUrl,
  }),
  resumeFile: publicPath,
  summary: text,
  aboutParagraphs: textList,
})

const sections = {
  profile: ProfileSchema,
  skills: z.record(text, textList),
  experience: z.array(ExperienceSchema),
  projects: z.array(ProjectSchema),
  education: z.array(EducationSchema),
  certifications: textList,
}

function uniqueProjectIds(data: { projects: { id: string }[] }, ctx: z.RefinementCtx) {
  // Project ids are used as React keys and window ids, so they must be unique.
  const seen = new Set<string>()
  data.projects.forEach((p, i) => {
    if (seen.has(p.id)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["projects", i, "id"], message: "Duplicate project id" })
    }
    seen.add(p.id)
  })
}

/** The shape stored in profile.json. */
export const ContentSchema = z.object(sections).superRefine(uniqueProjectIds)

/**
 * The shape the admin form edits. Identical except skills is an ordered list of
 * { name, items } instead of a { [category]: items } object, because form libraries
 * handle arrays (add / remove / reorder) far better than objects with dynamic keys.
 */
export const ContentFormSchema = z
  .object({
    ...sections,
    skills: z.array(z.object({ name: text, items: textList })),
  })
  .superRefine((data, ctx) => {
    uniqueProjectIds(data, ctx)
    const seen = new Set<string>()
    data.skills.forEach((g, i) => {
      const key = g.name.trim().toLowerCase()
      if (seen.has(key)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["skills", i, "name"], message: "Duplicate category" })
      }
      seen.add(key)
    })
  })

export type ContentForm = z.infer<typeof ContentFormSchema>

export function toForm(content: Content): ContentForm {
  return { ...content, skills: Object.entries(content.skills).map(([name, items]) => ({ name, items })) }
}

export function fromForm(form: ContentForm): Content {
  return { ...form, skills: Object.fromEntries(form.skills.map((g) => [g.name.trim(), g.items])) }
}

export type Content = z.infer<typeof ContentSchema>
export type Experience = z.infer<typeof ExperienceSchema>
export type Project = z.infer<typeof ProjectSchema>
export type Education = z.infer<typeof EducationSchema>

/** Drop empty optional strings so the saved JSON doesn't fill up with `"github": ""`. */
export function cleanContent(content: Content): Content {
  const strip = <T extends Record<string, unknown>>(obj: T): T =>
    Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== "" && v !== undefined)) as T

  return {
    ...content,
    profile: strip(content.profile),
    experience: content.experience.map(strip),
    projects: content.projects.map((p) => strip({ ...p, featured: p.featured || undefined })),
  }
}
