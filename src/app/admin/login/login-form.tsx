"use client"

import { useActionState } from "react"
import { Loader2, Lock } from "lucide-react"
import { login, type LoginState } from "../actions"
import { Button, inputClass } from "../_components/ui"

export function LoginForm() {
  // useActionState wires a server action to a form: it gives us the action's last
  // return value (the error message) and a `pending` flag while it runs.
  const [state, formAction, pending] = useActionState<LoginState, FormData>(login, {})

  return (
    <form action={formAction} className="flex w-full max-w-sm flex-col gap-4 rounded-xl border border-border bg-card p-6 shadow-xl">
      <div className="flex items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-full bg-primary/15 text-primary">
          <Lock className="size-5" />
        </span>
        <div>
          <h1 className="text-base font-semibold">Portfolio Admin</h1>
          <p className="text-xs text-muted-foreground">Enter your password to continue</p>
        </div>
      </div>

      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-medium text-muted-foreground">Password</span>
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          autoFocus
          className={inputClass}
          aria-invalid={!!state.error}
          aria-describedby={state.error ? "login-error" : undefined}
        />
      </label>

      {state.error && (
        <p id="login-error" role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}

      <Button type="submit" variant="primary" disabled={pending}>
        {pending && <Loader2 className="size-4 animate-spin" />}
        {pending ? "Checking…" : "Log in"}
      </Button>
    </form>
  )
}
