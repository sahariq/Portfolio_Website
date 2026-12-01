// Single source of truth for portfolio content.
// About, Projects, Start menu and Terminal should import from here instead of hard-coding text.
//
// The data itself lives in profile.json so the admin dashboard (/admin) can edit it
// without touching code. The shape is defined and validated by ./schema.ts.
// This file just re-exports the JSON with proper types, so consumers don't need to change.

import data from "./profile.json"
import type { Content } from "./schema"

export type { Experience, Project, Education } from "./schema"

const content = data as Content

export const profile = content.profile
export const skills = content.skills
export const experience = content.experience
export const projects = content.projects
export const education = content.education
export const certifications = content.certifications
