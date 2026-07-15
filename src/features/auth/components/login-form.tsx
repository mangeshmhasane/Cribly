"use client";

import { useActionState } from "react";
import type { AuthFormState } from "@/features/auth/actions";
import { CriblyLogo } from "@/components/brand/cribly-logo";
import { Button } from "@/components/ui/button";

type LoginFormProps = {
  title: string;
  description: string;
  emailHint: string;
  passwordHint: string;
  secondaryLink?: {
    href: string;
    label: string;
  };
  action: (previousState: AuthFormState, formData: FormData) => Promise<AuthFormState>;
};

const initialState: AuthFormState = {};

export function LoginForm({
  title,
  description,
  emailHint,
  passwordHint,
  secondaryLink,
  action,
}: LoginFormProps) {
  const [state, formAction, isPending] = useActionState(action, initialState);

  return (
    <main className="min-h-screen bg-background px-4 py-12">
      <div className="mx-auto w-full max-w-md rounded-lg border bg-card p-6 shadow-sm">
        <div className="space-y-2">
          <CriblyLogo showTagline />
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>

        <form action={formAction} className="mt-6 grid gap-4">
          <label className="grid gap-2 text-sm font-medium">
            Email
            <input
              name="email"
              type="email"
              placeholder={emailHint}
              className="rounded-md border bg-background px-3 py-2 text-sm outline-none focus:border-foreground"
              required
            />
          </label>

          <label className="grid gap-2 text-sm font-medium">
            Password
            <input
              name="password"
              type="password"
              placeholder={passwordHint}
              className="rounded-md border bg-background px-3 py-2 text-sm outline-none focus:border-foreground"
              required
            />
          </label>

          {state.message ? (
            <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {state.message}
            </p>
          ) : null}

          <Button type="submit" disabled={isPending}>
            {isPending ? "Signing in..." : "Sign in"}
          </Button>
        </form>

        <p className="mt-4 text-xs text-muted-foreground">
          Seed login for local testing: {emailHint} / {passwordHint}
        </p>
        {secondaryLink ? (
          <p className="mt-4 text-sm">
            <a href={secondaryLink.href} className="font-medium hover:underline">
              {secondaryLink.label}
            </a>
          </p>
        ) : null}
      </div>
    </main>
  );
}
