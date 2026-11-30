"use client"

import { useEffect, useState, useTransition } from "react"
import { FormProvider, useForm, type FieldErrors } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as Tabs from "@radix-ui/react-tabs"
import { toast } from "sonner"
import { ExternalLink, Loader2, LogOut, RotateCcw, Save } from "lucide-react"
import { ContentFormSchema, fromForm, toForm, type Content, type ContentForm } from "@/content/schema"
import { logout, saveContentAction } from "../actions"
import { EducationSection, ExperienceSection, ProfileSection, ProjectsSection, SkillsSection } from "./sections"
import { Button } from "./ui"
import { cn } from "@/lib/utils"

const TABS = [
  { value: "profile", label: "Profile", sections: ["profile"], Component: ProfileSection },
  { value: "experience", label: "Experience", sections: ["experience"], Component: ExperienceSection },
  { value: "skills", label: "Skills", sections: ["skills"], Component: SkillsSection },
  { value: "projects", label: "Projects", sections: ["projects"], Component: ProjectsSection },
  { value: "education", label: "Education & Certs", sections: ["education", "certifications"], Component: EducationSection },
] as const

/** Counts leaf errors, so each tab can show how many problems it has. */
function countErrors(node: unknown): number {
  if (!node || typeof node !== "object") return 0
  if ("message" in node && typeof (node as { message: unknown }).message === "string") return 1
  return Object.values(node).reduce<number>((n, v) => n + countErrors(v), 0)
}

export function ContentEditor({
  initialContent,
  initialVersion,
  isProduction,
}: {
  initialContent: Content
  initialVersion: string
  isProduction: boolean
}) {
  const form = useForm<ContentForm>({
    resolver: zodResolver(ContentFormSchema),
    defaultValues: toForm(initialContent),
    mode: "onTouched", // validate a field after you leave it, then live as you fix it
  })
  const { formState, handleSubmit, reset } = form
  const [version, setVersion] = useState(initialVersion)
  const [tab, setTab] = useState<string>("profile")
  const [saving, startSaving] = useTransition()

  // Warn before closing the tab or navigating away with unsaved edits.
  useEffect(() => {
    if (!formState.isDirty) return
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener("beforeunload", onBeforeUnload)
    return () => window.removeEventListener("beforeunload", onBeforeUnload)
  }, [formState.isDirty])

  const onValid = (values: ContentForm) => {
    startSaving(async () => {
      const result = await saveContentAction(fromForm(values), version)
      if (result.ok) {
        setVersion(result.version)
        // Make the just-saved values the new baseline, so the form is no longer "dirty".
        reset(values)
        toast.success(result.message)
      } else {
        toast.error(result.error, {
          description: result.issues?.slice(0, 5).map((i) => `${i.path}: ${i.message}`).join("\n"),
          duration: 8000,
        })
      }
    })
  }

  const onInvalid = (errors: FieldErrors<ContentForm>) => {
    // Jump to the first tab that has a problem.
    const first = TABS.find((t) => t.sections.some((s) => errors[s as keyof ContentForm]))
    if (first) setTab(first.value)
    toast.error("Fix the highlighted fields before saving.")
  }

  return (
    <FormProvider {...form}>
      <form onSubmit={handleSubmit(onValid, onInvalid)} noValidate className="flex min-h-dvh flex-col">
        {/* Sticky top bar */}
        <header className="sticky top-0 z-10 border-b border-border bg-background/85 backdrop-blur">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-3 px-4 py-3">
            <div className="mr-auto">
              <h1 className="text-base font-semibold">Portfolio Admin</h1>
              <p className="text-xs text-muted-foreground">
                {isProduction ? "Saving commits to GitHub and redeploys the site" : "Dev mode: saves to profile.json locally"}
              </p>
            </div>
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-sm text-muted-foreground hover:bg-white/10 hover:text-foreground"
            >
              <ExternalLink className="size-4" /> <span className="hidden sm:inline">View site</span>
            </a>
            <Button
              variant="ghost"
              disabled={!formState.isDirty || saving}
              onClick={() => reset()}
              title="Discard unsaved changes"
            >
              <RotateCcw className="size-4" /> <span className="hidden sm:inline">Discard</span>
            </Button>
            <Button type="submit" variant="primary" disabled={!formState.isDirty || saving}>
              {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
              {saving ? "Saving…" : formState.isDirty ? "Save changes" : "Saved"}
            </Button>
            <Button
              variant="ghost"
              aria-label="Log out"
              title="Log out"
              onClick={() => {
                if (formState.isDirty && !confirm("You have unsaved changes. Log out anyway?")) return
                void logout()
              }}
            >
              <LogOut className="size-4" />
            </Button>
          </div>
        </header>

        <Tabs.Root value={tab} onValueChange={setTab} className="mx-auto w-full max-w-5xl flex-1 px-4 pb-16">
          <Tabs.List className="tabs-scroll-x sticky top-[61px] z-[5] -mx-4 mb-6 border-b border-border bg-background/85 px-4 pt-3 backdrop-blur">
            {TABS.map((t) => {
              const errors = t.sections.reduce((n, s) => n + countErrors(formState.errors[s as keyof ContentForm]), 0)
              return (
                <Tabs.Trigger
                  key={t.value}
                  value={t.value}
                  className={cn(
                    "relative flex shrink-0 items-center gap-1.5 whitespace-nowrap px-3 pb-2.5 pt-1 text-sm text-muted-foreground transition hover:text-foreground",
                    "data-[state=active]:text-foreground data-[state=active]:after:absolute data-[state=active]:after:inset-x-2 data-[state=active]:after:-bottom-px data-[state=active]:after:h-0.5 data-[state=active]:after:rounded-full data-[state=active]:after:bg-primary",
                  )}
                >
                  {t.label}
                  {errors > 0 && (
                    <span className="rounded-full bg-destructive px-1.5 text-[10px] font-semibold leading-4 text-white">
                      {errors}
                    </span>
                  )}
                </Tabs.Trigger>
              )
            })}
          </Tabs.List>

          {TABS.map(({ value, Component }) => (
            // forceMount + hidden keeps every tab's inputs mounted, so switching tabs
            // never loses focus state and validation errors stay attached to fields.
            <Tabs.Content key={value} value={value} forceMount hidden={tab !== value}>
              <Component />
            </Tabs.Content>
          ))}
        </Tabs.Root>
      </form>
    </FormProvider>
  )
}
