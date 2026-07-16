"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import {
  ownerPlanDefaults,
  ownerPlanLabels,
  ownerVerificationStatusLabels,
} from "../owner-labels";
import {
  updateAdminOwnerControls,
  type AdminOwnerActionState,
} from "../actions";

type AdminOwnerControlsFormProps = {
  owner: {
    id: string;
    verificationStatus: string;
    plan: string;
    propertyLimit: number;
    whatsappLeadAccess: boolean;
    leadExportAccess: boolean;
  };
};

const initialState: AdminOwnerActionState = {
  ok: false,
  message: "",
};

function SubmitButton() {
  const { pending } = useFormStatus();

  return <Button disabled={pending}>{pending ? "Saving..." : "Save owner controls"}</Button>;
}

export function AdminOwnerControlsForm({ owner }: AdminOwnerControlsFormProps) {
  const [state, formAction] = useActionState(updateAdminOwnerControls, initialState);

  return (
    <form action={formAction} className="grid gap-4 rounded-lg border bg-card p-5">
      <input type="hidden" name="ownerId" value={owner.id} />
      <div>
        <h2 className="text-lg font-semibold">Owner authority controls</h2>
        <p className="text-sm text-muted-foreground">
          Admin can verify, suspend, change package, and enable paid rights.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-2 text-sm font-medium">
          Verification status
          <select
            name="verificationStatus"
            defaultValue={owner.verificationStatus}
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
            defaultValue={owner.plan}
            className="h-10 rounded-md border bg-background px-3 text-sm"
          >
            {Object.entries(ownerPlanLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label} - default {ownerPlanDefaults[value]} properties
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
            defaultValue={owner.propertyLimit}
            className="h-10 rounded-md border bg-background px-3 text-sm"
          />
        </label>

        <label className="grid gap-2 text-sm font-medium">
          WhatsApp lead access
          <select
            name="whatsappLeadAccess"
            defaultValue={String(owner.whatsappLeadAccess)}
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
            defaultValue={String(owner.leadExportAccess)}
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

      <SubmitButton />
    </form>
  );
}
