"use client";

import { useActionState, useRef, useState } from "react";
import { Plus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { createAdminOwner, type AdminOwnerActionState } from "../actions";
import {
  ownerPlanDefaults,
  ownerPlanLabels,
  ownerVerificationStatusLabels,
} from "../owner-labels";

const initialState: AdminOwnerActionState = {
  ok: false,
  message: "",
};

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending}>
      {pending ? "Creating..." : "Create owner"}
    </Button>
  );
}

export function AdminCreateOwnerForm() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction] = useActionState(
    async (previousState: AdminOwnerActionState, formData: FormData) => {
      const result = await createAdminOwner(previousState, formData);

      if (result.ok) {
        formRef.current?.reset();
        setIsOpen(false);
        router.refresh();
      }

      return result;
    },
    initialState,
  );

  return (
    <section className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-5">
      <div>
        <h2 className="text-lg font-semibold">Owner accounts</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Add a new owner and assign package rights from admin.
        </p>
        {state.ok && state.message ? (
          <p className="mt-2 text-sm text-green-700">{state.message}</p>
        ) : null}
      </div>

      <Button type="button" onClick={() => setIsOpen(true)}>
        <Plus className="h-4 w-4" aria-hidden="true" />
        Create owner
      </Button>

      {isOpen ? (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-owner-title"
        >
          <form
            ref={formRef}
            action={formAction}
            className="grid max-h-[90vh] w-full max-w-5xl overflow-hidden rounded-lg border bg-card shadow-xl"
          >
            <div className="flex items-start justify-between gap-4 border-b p-5">
              <div>
                <h2 id="create-owner-title" className="text-lg font-semibold">
                  Create owner account
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Fill owner login, business details, package rights, and lead access.
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Close create owner popup"
                onClick={() => setIsOpen(false)}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>

            <div className="grid max-h-[calc(90vh-138px)] gap-4 overflow-y-auto p-5">
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                <label className="grid gap-2 text-sm font-medium">
                  Owner name
                  <input
                    name="name"
                    required
                    className="h-10 rounded-md border bg-background px-3 text-sm"
                    placeholder="Owner full name"
                  />
                </label>

                <label className="grid gap-2 text-sm font-medium">
                  Business name
                  <input
                    name="businessName"
                    required
                    className="h-10 rounded-md border bg-background px-3 text-sm"
                    placeholder="Stay business name"
                  />
                </label>

                <label className="grid gap-2 text-sm font-medium">
                  Email
                  <input
                    name="email"
                    type="email"
                    required
                    className="h-10 rounded-md border bg-background px-3 text-sm"
                    placeholder="owner@cribly.in"
                  />
                </label>

                <label className="grid gap-2 text-sm font-medium">
                  Mobile number
                  <input
                    name="phone"
                    required
                    inputMode="numeric"
                    className="h-10 rounded-md border bg-background px-3 text-sm"
                    placeholder="10 digit mobile"
                  />
                </label>

                <label className="grid gap-2 text-sm font-medium">
                  Temporary password
                  <input
                    name="password"
                    type="password"
                    required
                    minLength={16}
                    className="h-10 rounded-md border bg-background px-3 text-sm"
                    placeholder="Minimum 8 characters"
                  />
                </label>

                <label className="grid gap-2 text-sm font-medium">
                  Confirm password
                  <input
                    name="confirmPassword"
                    type="password"
                    required
                    minLength={16}
                    className="h-10 rounded-md border bg-background px-3 text-sm"
                    placeholder="Repeat password"
                  />
                </label>

                <label className="grid gap-2 text-sm font-medium">
                  Verification
                  <select
                    name="verificationStatus"
                    defaultValue="PENDING"
                    className="h-10 rounded-md border bg-background px-3 text-sm"
                  >
                    {Object.entries(ownerVerificationStatusLabels).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="grid gap-2 text-sm font-medium">
                  Package
                  <select
                    name="plan"
                    defaultValue="FREE"
                    className="h-10 rounded-md border bg-background px-3 text-sm"
                  >
                    {Object.entries(ownerPlanLabels).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label} - {ownerPlanDefaults[value]} properties
                      </option>
                    ))}
                  </select>
                </label>

                <label className="grid gap-2 text-sm font-medium">
                  Property limit
                  <input
                    name="propertyLimit"
                    type="number"
                    min={0}
                    max={500}
                    defaultValue={ownerPlanDefaults.FREE}
                    className="h-10 rounded-md border bg-background px-3 text-sm"
                  />
                </label>

                <label className="grid gap-2 text-sm font-medium">
                  WhatsApp lead access
                  <select
                    name="whatsappLeadAccess"
                    defaultValue="false"
                    className="h-10 rounded-md border bg-background px-3 text-sm"
                  >
                    <option value="false">Disabled</option>
                    <option value="true">Enabled</option>
                  </select>
                </label>

                <label className="grid gap-2 text-sm font-medium">
                  Lead export access
                  <select
                    name="leadExportAccess"
                    defaultValue="false"
                    className="h-10 rounded-md border bg-background px-3 text-sm"
                  >
                    <option value="false">Disabled</option>
                    <option value="true">Enabled</option>
                  </select>
                </label>
              </div>

              {state.message && !state.ok ? (
                <p className="text-sm text-destructive">{state.message}</p>
              ) : null}
            </div>

            <div className="flex flex-wrap justify-end gap-3 border-t p-5">
              <Button type="button" variant="outline" onClick={() => setIsOpen(false)}>
                Cancel
              </Button>
              <SubmitButton />
            </div>
          </form>
        </div>
      ) : null}
    </section>
  );
}
