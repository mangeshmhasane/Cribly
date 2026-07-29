"use client";

import Link from "next/link";
import { Eye, EyeOff, LockKeyhole, Mail, ShieldCheck } from "lucide-react";
import { useActionState, useState } from "react";
import type { AuthFormState } from "@/features/auth/actions";
import { CriblyLogo } from "@/components/brand/cribly-logo";
import { Button } from "@/components/ui/button";

type LoginFormProps = {
  title: string;
  description: string;
  emailHint: string;
  passwordHint: string;
  initialMessage?: string;
  secondaryLink?: {
    href: string;
    label: string;
  };
  action?: (previousState: AuthFormState, formData: FormData) => Promise<AuthFormState>;
  submitPath?: string;
};

const initialState: AuthFormState = {};
const noopAction = async () => initialState;

export function LoginForm({
  title,
  description,
  emailHint,
  passwordHint,
  initialMessage,
  secondaryLink,
  action,
  submitPath,
}: LoginFormProps) {
  const [state, formAction, isPending] = useActionState(action ?? noopAction, initialState);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const message = state.message ?? initialMessage;

  function fillDemoLogin() {
    setEmail(emailHint);
    setPassword(passwordHint);
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 px-4 py-10">
      <div className="mx-auto grid min-h-[calc(100vh-5rem)] w-full max-w-5xl items-center gap-8 lg:grid-cols-[1fr_420px]">
        <section className="hidden text-white lg:grid lg:gap-5">
          <CriblyLogo showTagline className="rounded-lg bg-white/95 p-4" />
          <div>
            <p className="text-sm font-semibold uppercase tracking-normal text-white/60">
              Secure CRIBLY access
            </p>
            <h1 className="mt-3 max-w-xl text-4xl font-semibold tracking-normal">
              Manage listings, leads, approvals, and support from one verified login.
            </h1>
            <p className="mt-4 max-w-lg text-sm leading-6 text-white/70">
              Use your registered account credentials. Each portal opens only for its matching role,
              keeping user, owner, and admin sessions separated.
            </p>
          </div>
          <div className="grid max-w-lg gap-3 text-sm text-white/75">
            {[
              "Role-based session protection",
              "Secure password verification",
              "Clean redirect after sign in and logout",
            ].map((item) => (
              <div key={item} className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </section>

        <div className="rounded-lg border bg-card p-5 shadow-xl sm:p-6">
          <div className="space-y-2">
            <CriblyLogo showTagline />
            <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
            <p className="text-sm leading-6 text-muted-foreground">{description}</p>
          </div>

          <form
            action={submitPath ?? formAction}
            method={submitPath ? "post" : undefined}
            className="mt-6 grid gap-4"
          >
            <label className="grid gap-2 text-sm font-medium">
              Email
              <span className="relative">
                <Mail
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <input
                  name="email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.currentTarget.value)}
                  autoComplete="email"
                  placeholder={emailHint}
                  className="h-11 w-full rounded-md border bg-background pl-10 pr-3 text-sm outline-none focus:ring-2 focus:ring-ring"
                  required
                />
              </span>
            </label>

            <label className="grid gap-2 text-sm font-medium">
              Password
              <span className="relative">
                <LockKeyhole
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <input
                  name="password"
                  type={isPasswordVisible ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.currentTarget.value)}
                  autoComplete="current-password"
                  placeholder={passwordHint}
                  className="h-11 w-full rounded-md border bg-background pl-10 pr-11 text-sm outline-none focus:ring-2 focus:ring-ring"
                  required
                />
                <button
                  type="button"
                  onClick={() => setIsPasswordVisible((current) => !current)}
                  className="absolute right-2 top-1/2 rounded-md p-2 text-muted-foreground -translate-y-1/2 hover:bg-accent hover:text-foreground"
                  aria-label={isPasswordVisible ? "Hide password" : "Show password"}
                >
                  {isPasswordVisible ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </span>
            </label>

            {message ? (
              <p className="rounded-md border border-destructive/20 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {message}
              </p>
            ) : null}

            <Button type="submit" disabled={isPending || !email || !password} className="h-11">
              {isPending ? "Signing in..." : "Sign in"}
            </Button>
          </form>

          <div className="mt-4 grid gap-3 rounded-md border bg-muted/40 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-muted-foreground">Local test credentials available.</p>
              <button
                type="button"
                onClick={fillDemoLogin}
                className="text-xs font-medium text-primary hover:underline"
              >
                Fill test login
              </button>
            </div>
            <p className="break-all text-xs text-muted-foreground">
              {emailHint} / {passwordHint}
            </p>
          </div>

          {secondaryLink ? (
            <p className="mt-4 text-sm text-muted-foreground">
              <Link href={secondaryLink.href} className="font-medium text-foreground hover:underline">
                {secondaryLink.label}
              </Link>
            </p>
          ) : null}
        </div>
      </div>
    </main>
  );
}
