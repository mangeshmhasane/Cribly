"use client";

import { useActionState } from "react";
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
  const [state, formAction] = useActionState(createAdminOwner, initialState);

  return (
    <form action={formAction} className="grid gap-4 rounded-lg border bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Create owner account</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Add an owner directly and assign package rights from admin.
          </p>
        </div>
        <SubmitButton />
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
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
            minLength={8}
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
            minLength={8}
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

      {state.message ? (
        <p className={state.ok ? "text-sm text-green-700" : "text-sm text-destructive"}>
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
