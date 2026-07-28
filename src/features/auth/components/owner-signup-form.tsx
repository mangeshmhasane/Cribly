"use client";

import Link from "next/link";
import { useActionState } from "react";
import type { AuthFormState } from "@/features/auth/actions";
import { CriblyLogo } from "@/components/brand/cribly-logo";
import { Button } from "@/components/ui/button";

type OwnerSignupFormProps = {
  action: (previousState: AuthFormState, formData: FormData) => Promise<AuthFormState>;
};

const initialState: AuthFormState = {};

function FieldError({ message }: { message?: string }) {
  if (!message) {
    return null;
  }

  return <p className="text-xs text-destructive">{message}</p>;
}

export function OwnerSignupForm({ action }: OwnerSignupFormProps) {
  const [state, formAction, isPending] = useActionState(action, initialState);

  return (
    <main className="min-h-screen bg-background px-4 py-12">
      <div className="mx-auto w-full max-w-2xl rounded-lg border bg-card p-6 shadow-sm">
        <div className="space-y-2">
          <CriblyLogo showTagline />
          <h1 className="text-2xl font-semibold tracking-tight">Create owner account</h1>
          <p className="text-sm text-muted-foreground">
            Start with a free owner account. Add your first PG, submit it for review, and upgrade
            later when you need more listings or WhatsApp lead access.
          </p>
        </div>

        <form action={formAction} className="mt-6 grid gap-4 sm:grid-cols-2">
          <label className="grid gap-2 text-sm font-medium">
            Owner name
            <input
              name="name"
              className="rounded-md border bg-background px-3 py-2 text-sm outline-none focus:border-foreground"
              placeholder="Your name"
            />
            <FieldError message={state.fieldErrors?.name} />
          </label>

          <label className="grid gap-2 text-sm font-medium">
            Business name
            <input
              name="businessName"
              className="rounded-md border bg-background px-3 py-2 text-sm outline-none focus:border-foreground"
              placeholder="Example: Sai PG Homes"
            />
            <FieldError message={state.fieldErrors?.businessName} />
          </label>

          <label className="grid gap-2 text-sm font-medium">
            Email
            <input
              name="email"
              type="email"
              className="rounded-md border bg-background px-3 py-2 text-sm outline-none focus:border-foreground"
              placeholder="owner@example.com"
            />
            <FieldError message={state.fieldErrors?.email} />
          </label>

          <label className="grid gap-2 text-sm font-medium">
            Mobile number
            <input
              name="phone"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              pattern="[6-9][0-9]{9}"
              className="rounded-md border bg-background px-3 py-2 text-sm outline-none focus:border-foreground"
              placeholder="10-digit mobile number"
            />
            <FieldError message={state.fieldErrors?.phone} />
          </label>

          <label className="grid gap-2 text-sm font-medium">
            Password
            <input
              name="password"
              type="password"
              className="rounded-md border bg-background px-3 py-2 text-sm outline-none focus:border-foreground"
              placeholder="Minimum 8 characters"
            />
            <FieldError message={state.fieldErrors?.password} />
          </label>

          <label className="grid gap-2 text-sm font-medium">
            Confirm password
            <input
              name="confirmPassword"
              type="password"
              className="rounded-md border bg-background px-3 py-2 text-sm outline-none focus:border-foreground"
              placeholder="Re-enter password"
            />
            <FieldError message={state.fieldErrors?.confirmPassword} />
          </label>

          <div className="rounded-md border bg-muted/40 p-4 text-sm text-muted-foreground sm:col-span-2">
            Free plan starts with 1 property. Admin approval is required before any listing becomes
            public.
          </div>

          <label className="flex items-start gap-2 text-xs leading-5 text-muted-foreground sm:col-span-2">
            <input name="acceptPolicies" type="checkbox" value="true" required className="mt-1 h-4 w-4 shrink-0" />
            <span>
              I confirm the owner details are accurate and agree to CRIBLY&apos;s{" "}
              <Link
                href="/terms"
                target="_blank"
                rel="noreferrer"
                className="font-medium text-foreground hover:underline"
              >
                Terms
              </Link>
              ,{" "}
              <Link
                href="/privacy-policy"
                target="_blank"
                rel="noreferrer"
                className="font-medium text-foreground hover:underline"
              >
                Privacy Policy
              </Link>
              ,{" "}
              <Link
                href="/refund-policy"
                target="_blank"
                rel="noreferrer"
                className="font-medium text-foreground hover:underline"
              >
                Refund Policy
              </Link>
              ,{" "}
              <Link
                href="/pg-owner-listing-agreement"
                target="_blank"
                rel="noreferrer"
                className="font-medium text-foreground hover:underline"
              >
                PG Owner Listing Agreement
              </Link>
              , and{" "}
              <Link
                href="/listing-policy"
                target="_blank"
                rel="noreferrer"
                className="font-medium text-foreground hover:underline"
              >
                Listing Policy
              </Link>
              .
            </span>
          </label>
          <div className="sm:col-span-2">
            <FieldError message={state.fieldErrors?.acceptPolicies} />
          </div>

          {state.message ? (
            <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive sm:col-span-2">
              {state.message}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
            <Button type="submit" disabled={isPending}>
              {isPending ? "Creating account..." : "Create account"}
            </Button>
            <Link href="/owner/login" className="text-sm font-medium hover:underline">
              Already have an owner account?
            </Link>
          </div>
        </form>
      </div>
    </main>
  );
}
