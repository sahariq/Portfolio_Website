"use client"

// Small form primitives for the admin dashboard.
// The `_components` folder name starts with an underscore, which tells the App
// Router it's a private folder: nothing in here becomes a route.

import { useState, type ComponentProps, type ReactNode } from "react"
import { Controller, get, useFormContext } from "react-hook-form"
import { ArrowDown, ArrowUp, ChevronDown, GripVertical, Plus, Trash2, X } from "lucide-react"
import { cn } from "@/lib/utils"
import type { ContentForm } from "@/content/schema"

export const inputClass =
  "w-full rounded-md border border-border bg-input px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/70 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/30 aria-[invalid=true]:border-destructive"

export function Button({
  variant = "secondary",
  size = "md",
  className,
  ...props
}: ComponentProps<"button"> & { variant?: "primary" | "secondary" | "ghost" | "danger"; size?: "sm" | "md" }) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded-md font-medium transition disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
        size === "sm" ? "h-7 px-2 text-xs" : "h-9 px-3.5 text-sm",
        variant === "primary" && "bg-primary text-primary-foreground hover:bg-primary/90",
        variant === "secondary" && "border border-border bg-secondary text-foreground hover:bg-white/10",
        variant === "ghost" && "text-muted-foreground hover:bg-white/10 hover:text-foreground",
        variant === "danger" && "text-muted-foreground hover:bg-destructive/15 hover:text-destructive",
        className,
      )}
      {...props}
    />
  )
}

type FieldErrorLike = { message?: string } | undefined

/** Looks up the error at a (possibly nested) path in RHF's errors object. */
function errorAt(errors: unknown, path: string): string | undefined {
  // RHF's `get` is typed loosely ({}), so state the shape we actually read.
  return (get(errors, path) as FieldErrorLike)?.message
}

/** Reads the validation error for a (possibly nested) field path, e.g. "projects.2.title". */
export function useFieldError(name: string): string | undefined {
  const {
    formState: { errors },
  } = useFormContext<ContentForm>()
  return errorAt(errors, name)
}

export function Field({
  label,
  name,
  hint,
  className,
  children,
}: {
  label: string
  name: string
  hint?: string
  className?: string
  children: ReactNode
}) {
  const error = useFieldError(name)
  return (
    <label className={cn("flex flex-col gap-1.5", className)}>
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      {children}
      {error ? (
        <span className="text-xs text-destructive">{error}</span>
      ) : hint ? (
        <span className="text-xs text-muted-foreground/70">{hint}</span>
      ) : null}
    </label>
  )
}

/** Text input bound to a form field. */
export function TextField({
  label,
  name,
  hint,
  className,
  multiline,
  ...props
}: { label: string; name: string; hint?: string; multiline?: boolean } & ComponentProps<"input">) {
  const { register } = useFormContext<ContentForm>()
  const invalid = !!useFieldError(name)
  return (
    <Field label={label} name={name} hint={hint} className={className}>
      {multiline ? (
        <textarea
          rows={4}
          className={cn(inputClass, "resize-y")}
          aria-invalid={invalid}
          {...register(name as never)}
        />
      ) : (
        <input className={inputClass} aria-invalid={invalid} {...props} {...register(name as never)} />
      )}
    </Field>
  )
}

/**
 * Chip-style editor for a list of short strings (skills, tech stack).
 * Type and press Enter or comma to add; Backspace on an empty input removes the last chip.
 */
export function TagInput({ name, placeholder = "Add and press Enter" }: { name: string; placeholder?: string }) {
  const { control } = useFormContext<ContentForm>()
  const [draft, setDraft] = useState("")

  return (
    <Controller
      control={control}
      name={name as never}
      render={({ field }) => {
        const tags = (field.value as string[] | undefined) ?? []
        const add = (raw: string) => {
          const parts = raw
            .split(",")
            .map((t) => t.trim())
            .filter((t) => t && !tags.some((x) => x.toLowerCase() === t.toLowerCase()))
          if (parts.length) field.onChange([...tags, ...parts])
          setDraft("")
        }
        return (
          <div className="flex min-h-10 flex-wrap items-center gap-1.5 rounded-md border border-border bg-input p-1.5 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/30">
            {tags.map((tag, i) => (
              <span
                key={`${tag}-${i}`}
                className="inline-flex items-center gap-1 rounded bg-primary/15 py-0.5 pl-2 pr-1 text-xs text-primary"
              >
                {tag}
                <button
                  type="button"
                  aria-label={`Remove ${tag}`}
                  className="rounded p-0.5 hover:bg-primary/25"
                  onClick={() => field.onChange(tags.filter((_, j) => j !== i))}
                >
                  <X className="size-3" />
                </button>
              </span>
            ))}
            <input
              value={draft}
              placeholder={tags.length ? "" : placeholder}
              className="min-w-32 flex-1 bg-transparent px-1.5 py-0.5 text-sm outline-none placeholder:text-muted-foreground/70"
              onChange={(e) => {
                // Pasting "React, Vue, Svelte" adds three tags at once.
                if (e.target.value.includes(",")) add(e.target.value)
                else setDraft(e.target.value)
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault() // don't submit the form
                  add(draft)
                } else if (e.key === "Backspace" && !draft && tags.length) {
                  field.onChange(tags.slice(0, -1))
                }
              }}
              onBlur={() => draft && add(draft)}
            />
          </div>
        )
      }}
    />
  )
}

/** Editor for a list of longer strings (bullet points, paragraphs), each its own textarea. */
export function StringList({ name, label, addLabel = "Add" }: { name: string; label: string; addLabel?: string }) {
  const { control } = useFormContext<ContentForm>()
  const {
    formState: { errors },
  } = useFormContext<ContentForm>()

  return (
    <Controller
      control={control}
      name={name as never}
      render={({ field }) => {
        const items = (field.value as string[] | undefined) ?? []
        const set = (next: string[]) => field.onChange(next)
        const move = (from: number, to: number) => {
          const next = [...items]
          const [x] = next.splice(from, 1)
          next.splice(to, 0, x)
          set(next)
        }
        return (
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">{label}</span>
            {items.map((item, i) => {
              const error = errorAt(errors, `${name}.${i}`)
              return (
                <div key={i} className="flex flex-col gap-1">
                  <div className="group flex items-start gap-1">
                    <GripVertical className="mt-2.5 size-4 shrink-0 text-muted-foreground/40" />
                    <textarea
                      rows={2}
                      value={item}
                      aria-invalid={!!error}
                      onChange={(e) => set(items.map((x, j) => (j === i ? e.target.value : x)))}
                      onBlur={field.onBlur}
                      className={cn(inputClass, "min-h-10 resize-y py-1.5")}
                    />
                    <div className="flex shrink-0 flex-col">
                      <Button size="sm" variant="ghost" aria-label="Move up" disabled={i === 0} onClick={() => move(i, i - 1)}>
                        <ArrowUp className="size-3.5" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label="Move down"
                        disabled={i === items.length - 1}
                        onClick={() => move(i, i + 1)}
                      >
                        <ArrowDown className="size-3.5" />
                      </Button>
                    </div>
                    <Button size="sm" variant="danger" aria-label="Remove" onClick={() => set(items.filter((_, j) => j !== i))}>
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                  {error && <span className="pl-5 text-xs text-destructive">{error}</span>}
                </div>
              )
            })}
            <Button size="sm" variant="ghost" className="self-start" onClick={() => set([...items, ""])}>
              <Plus className="size-3.5" /> {addLabel}
            </Button>
          </div>
        )
      }}
    />
  )
}

/** Collapsible card for one item in a list (a job, a project...) with reorder/delete controls. */
export function ItemCard({
  title,
  subtitle,
  index,
  count,
  onMove,
  onRemove,
  hasError,
  defaultOpen = false,
  children,
}: {
  title: string
  subtitle?: string
  index: number
  count: number
  onMove: (from: number, to: number) => void
  onRemove: () => void
  hasError?: boolean
  defaultOpen?: boolean
  children: ReactNode
}) {
  const [open, setOpen] = useState(defaultOpen)
  const [confirming, setConfirming] = useState(false)

  return (
    <div className={cn("rounded-lg border bg-card", hasError ? "border-destructive/60" : "border-border")}>
      <div className="flex items-center gap-2 p-3">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="flex min-w-0 flex-1 items-center gap-2 text-left"
          aria-expanded={open}
        >
          <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition", !open && "-rotate-90")} />
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium">{title || "Untitled"}</span>
            {subtitle && <span className="block truncate text-xs text-muted-foreground">{subtitle}</span>}
          </span>
          {hasError && <span className="ml-1 size-2 shrink-0 rounded-full bg-destructive" aria-label="Has errors" />}
        </button>
        <Button size="sm" variant="ghost" aria-label="Move up" disabled={index === 0} onClick={() => onMove(index, index - 1)}>
          <ArrowUp className="size-3.5" />
        </Button>
        <Button
          size="sm"
          variant="ghost"
          aria-label="Move down"
          disabled={index === count - 1}
          onClick={() => onMove(index, index + 1)}
        >
          <ArrowDown className="size-3.5" />
        </Button>
        {confirming ? (
          <span className="flex items-center gap-1">
            <Button size="sm" variant="danger" className="text-destructive" onClick={onRemove}>
              Delete
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setConfirming(false)}>
              Cancel
            </Button>
          </span>
        ) : (
          <Button size="sm" variant="danger" aria-label="Delete" onClick={() => setConfirming(true)}>
            <Trash2 className="size-3.5" />
          </Button>
        )}
      </div>
      {open && <div className="flex flex-col gap-4 border-t border-border p-4">{children}</div>}
    </div>
  )
}

export function SectionHeader({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="text-lg font-semibold">{title}</h2>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  )
}
