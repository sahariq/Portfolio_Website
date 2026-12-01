import { requireSession } from "@/lib/admin/auth"
import { isProductionStorage, loadContent, type Stored } from "@/lib/admin/content-store"
import { ContentEditor } from "./_components/editor"
import { logout } from "./actions"

export default async function AdminPage() {
  await requireSession()

  // Load from the source of truth (GitHub in production) instead of the bundled
  // profile.json, which can be a deploy behind right after a save.
  let stored: Stored
  try {
    stored = await loadContent()
  } catch (err) {
    // In production Next.js hides thrown error messages from the browser, so we
    // render the (non-secret) setup hint ourselves instead of a generic 500.
    return <SetupError message={err instanceof Error ? err.message : "Could not load content."} />
  }

  return (
    <ContentEditor
      initialContent={stored.content}
      initialVersion={stored.version}
      isProduction={isProductionStorage()}
    />
  )
}

function SetupError({ message }: { message: string }) {
  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <div className="flex max-w-md flex-col gap-3 rounded-xl border border-destructive/40 bg-card p-6">
        <h1 className="font-semibold">Couldn&apos;t load your content</h1>
        <p className="text-sm text-muted-foreground">{message}</p>
        <p className="text-xs text-muted-foreground">
          Check the environment variables in your Vercel project settings, then redeploy.
        </p>
        <form action={logout}>
          <button className="text-sm text-primary hover:underline">Log out</button>
        </form>
      </div>
    </main>
  )
}
