"use client"

import type { ReactNode } from "react"
import { get, useFieldArray, useFormContext, useWatch } from "react-hook-form"
import { Plus } from "lucide-react"
import type { ContentForm } from "@/content/schema"
import { Button, ItemCard, SectionHeader, StringList, TagInput, TextField } from "./ui"

// useFieldArray gives each list item a stable `id` (used as the React key), plus
// append / remove / move helpers. Stable keys matter: with index keys, deleting the
// 2nd job would make React reuse the 2nd card's open/closed state for the 3rd job.

function useHasError(path: string) {
  const {
    formState: { errors },
  } = useFormContext<ContentForm>()
  return !!get(errors, path)
}

// ---------------------------------------------------------------------------

export function ProfileSection() {
  return (
    <section>
      <SectionHeader title="Profile" description="Your name, headline, contact details and about text." />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Name" name="profile.name" />
        <TextField label="Headline" name="profile.headline" />
        <TextField label="Location" name="profile.location" />
        <TextField label="Email" name="profile.email" type="email" />
        <TextField label="Phone" name="profile.phone" hint="Optional" />
        <TextField label="Resume file" name="profile.resumeFile" hint="Path under /public" />
        <TextField label="LinkedIn URL" name="profile.links.linkedin" type="url" />
        <TextField label="GitHub URL" name="profile.links.github" type="url" />
        <TextField label="Portfolio URL" name="profile.links.portfolio" type="url" className="sm:col-span-2" />
        <TextField label="Summary" name="profile.summary" multiline className="sm:col-span-2" />
        <div className="sm:col-span-2">
          <StringList name="profile.aboutParagraphs" label="About paragraphs" addLabel="Add paragraph" />
        </div>
      </div>
    </section>
  )
}

// ---------------------------------------------------------------------------

function ExperienceCard({ index, count, id, isNew, onMove, onRemove }: CardProps) {
  const { control } = useFormContext<ContentForm>()
  const job = useWatch({ control, name: `experience.${index}` })
  const hasError = useHasError(`experience.${index}`)
  return (
    <ItemCard
      key={id}
      title={job?.role ? `${job.role} · ${job.company}` : job?.company}
      subtitle={job?.period}
      index={index}
      count={count}
      onMove={onMove}
      onRemove={onRemove}
      hasError={hasError}
      defaultOpen={isNew}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Role" name={`experience.${index}.role`} />
        <TextField label="Company" name={`experience.${index}.company`} />
        <TextField label="Period" name={`experience.${index}.period`} hint='e.g. "Jun 2026 – Present"' />
        <TextField label="Location" name={`experience.${index}.location`} hint="Optional" />
      </div>
      <StringList name={`experience.${index}.bullets`} label="Bullet points" addLabel="Add bullet" />
    </ItemCard>
  )
}

export function ExperienceSection() {
  const { control } = useFormContext<ContentForm>()
  const { fields, prepend, remove, move } = useFieldArray({ control, name: "experience" })

  return (
    <section>
      <SectionHeader
        title="Experience"
        description="Listed top to bottom in this order. Put your current job first."
        action={
          <Button
            variant="primary"
            onClick={() => {
              prepend({ company: "", role: "", period: "", location: "", bullets: [] })
            }}
          >
            <Plus className="size-4" /> Add job
          </Button>
        }
      />
      <div className="flex flex-col gap-3">
        {fields.map((f, i) => {
          // A freshly added (still empty) item opens expanded; ItemCard only reads this on mount.
          const isNew = !f.company && !f.role
          return (
            <ExperienceCard
              key={f.id}
              id={f.id}
              index={i}
              count={fields.length}
              isNew={isNew}
              onMove={move}
              onRemove={() => remove(i)}
            />
          )
        })}
        {fields.length === 0 && <Empty>No jobs yet.</Empty>}
      </div>
    </section>
  )
}

// ---------------------------------------------------------------------------

function SkillGroupCard({ index, count, id, isNew, onMove, onRemove }: CardProps) {
  const { control } = useFormContext<ContentForm>()
  const group = useWatch({ control, name: `skills.${index}` })
  const hasError = useHasError(`skills.${index}`)
  return (
    <ItemCard
      key={id}
      title={group?.name}
      subtitle={`${group?.items?.length ?? 0} skills`}
      index={index}
      count={count}
      onMove={onMove}
      onRemove={onRemove}
      hasError={hasError}
      defaultOpen={isNew}
    >
      <TextField label="Category name" name={`skills.${index}.name`} />
      <TagInput name={`skills.${index}.items`} placeholder="Type a skill and press Enter (or paste a comma-separated list)" />
    </ItemCard>
  )
}

export function SkillsSection() {
  const { control } = useFormContext<ContentForm>()
  const { fields, append, remove, move } = useFieldArray({ control, name: "skills" })

  return (
    <section>
      <SectionHeader
        title="Skills"
        description="Grouped by category. Click a category to add or remove skills."
        action={
          <Button variant="primary" onClick={() => append({ name: "", items: [] })}>
            <Plus className="size-4" /> Add category
          </Button>
        }
      />
      <div className="flex flex-col gap-3">
        {fields.map((f, i) => {
          // A freshly added (still empty) item opens expanded; ItemCard only reads this on mount.
          const isNew = !f.name && f.items.length === 0
          return (
            <SkillGroupCard
              key={f.id}
              id={f.id}
              index={i}
              count={fields.length}
              isNew={isNew}
              onMove={move}
              onRemove={() => remove(i)}
            />
          )
        })}
        {fields.length === 0 && <Empty>No skill categories yet.</Empty>}
      </div>
    </section>
  )
}

// ---------------------------------------------------------------------------

function ProjectCard({ index, count, id, isNew, onMove, onRemove }: CardProps) {
  const { control, register } = useFormContext<ContentForm>()
  const project = useWatch({ control, name: `projects.${index}` })
  const hasError = useHasError(`projects.${index}`)
  const p = `projects.${index}` as const
  return (
    <ItemCard
      key={id}
      title={project?.title}
      subtitle={[project?.period, project?.featured ? "★ Featured" : ""].filter(Boolean).join(" · ")}
      index={index}
      count={count}
      onMove={onMove}
      onRemove={onRemove}
      hasError={hasError}
      defaultOpen={isNew}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Title" name={`${p}.title`} className="sm:col-span-2" />
        <TextField label="ID (slug)" name={`${p}.id`} hint="Unique, e.g. my-project" />
        <TextField label="Period" name={`${p}.period`} />
        <TextField label="Organisation" name={`${p}.org`} hint="Optional" />
        <TextField label="Category" name={`${p}.category`} hint="Optional, groups projects, e.g. AI & ML" />
        <label className="flex items-center gap-2 self-end pb-2 text-sm">
          <input type="checkbox" className="size-4 accent-[var(--primary)]" {...register(`${p}.featured`)} />
          Featured project
        </label>
        <TextField label="GitHub URL" name={`${p}.github`} hint="Optional" type="url" />
        <TextField label="Live URL" name={`${p}.live`} hint="Optional" type="url" />
        <TextField label="Icon" name={`${p}.icon`} hint="Optional path under /public, e.g. /icons/projects/ai.png" />
        <TextField label="Summary" name={`${p}.summary`} multiline className="sm:col-span-2" />
      </div>
      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-medium text-muted-foreground">Tech stack</span>
        <TagInput name={`${p}.stack`} />
      </div>
      <StringList name={`${p}.highlights`} label="Highlights" addLabel="Add highlight" />
      <StringList name={`${p}.screenshots`} label="Screenshots (paths under /public, e.g. /images/projects/aegis-1.png)" addLabel="Add screenshot" />
    </ItemCard>
  )
}

export function ProjectsSection() {
  const { control } = useFormContext<ContentForm>()
  const { fields, prepend, remove, move } = useFieldArray({ control, name: "projects" })

  return (
    <section>
      <SectionHeader
        title="Projects"
        description="Shown in this order in the Projects app."
        action={
          <Button
            variant="primary"
            onClick={() =>
              prepend({ id: "", title: "", period: "", stack: [], summary: "", highlights: [], featured: false })
            }
          >
            <Plus className="size-4" /> Add project
          </Button>
        }
      />
      <div className="flex flex-col gap-3">
        {fields.map((f, i) => {
          // A freshly added (still empty) item opens expanded; ItemCard only reads this on mount.
          const isNew = !f.id && !f.title
          return (
            <ProjectCard
              key={f.id}
              id={f.id}
              index={i}
              count={fields.length}
              isNew={isNew}
              onMove={move}
              onRemove={() => remove(i)}
            />
          )
        })}
        {fields.length === 0 && <Empty>No projects yet.</Empty>}
      </div>
    </section>
  )
}

// ---------------------------------------------------------------------------

function EducationCard({ index, count, id, isNew, onMove, onRemove }: CardProps) {
  const { control } = useFormContext<ContentForm>()
  const edu = useWatch({ control, name: `education.${index}` })
  const hasError = useHasError(`education.${index}`)
  return (
    <ItemCard
      key={id}
      title={edu?.school}
      subtitle={edu?.degree}
      index={index}
      count={count}
      onMove={onMove}
      onRemove={onRemove}
      hasError={hasError}
      defaultOpen={isNew}
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <TextField label="School" name={`education.${index}.school`} />
        <TextField label="Degree" name={`education.${index}.degree`} />
        <TextField label="Period" name={`education.${index}.period`} />
      </div>
    </ItemCard>
  )
}

export function EducationSection() {
  const { control } = useFormContext<ContentForm>()
  const { fields, append, remove, move } = useFieldArray({ control, name: "education" })

  return (
    <section className="flex flex-col gap-10">
      <div>
        <SectionHeader
          title="Education"
          action={
            <Button variant="primary" onClick={() => append({ school: "", degree: "", period: "" })}>
              <Plus className="size-4" /> Add education
            </Button>
          }
        />
        <div className="flex flex-col gap-3">
          {fields.map((f, i) => {
            // A freshly added (still empty) item opens expanded; ItemCard only reads this on mount.
            const isNew = !f.school && !f.degree
            return (
              <EducationCard
                key={f.id}
                id={f.id}
                index={i}
                count={fields.length}
                isNew={isNew}
                onMove={move}
                onRemove={() => remove(i)}
              />
            )
          })}
          {fields.length === 0 && <Empty>No education entries yet.</Empty>}
        </div>
      </div>
      <div>
        <SectionHeader title="Certifications" />
        <StringList name="certifications" label="One certification per line" addLabel="Add certification" />
      </div>
    </section>
  )
}

// ---------------------------------------------------------------------------

interface CardProps {
  index: number
  count: number
  id: string
  isNew: boolean
  onMove: (from: number, to: number) => void
  onRemove: () => void
}

function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
      {children}
    </p>
  )
}
