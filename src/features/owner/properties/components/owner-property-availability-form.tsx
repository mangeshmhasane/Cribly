"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import {
  updateOwnerPropertyAvailability,
  type OwnerPropertyQuickActionState,
} from "../actions";

type OwnerPropertyAvailabilityFormProps = {
  propertyId: string;
  availableBeds: number | null;
};

const initialState: OwnerPropertyQuickActionState = {
  ok: false,
  message: "",
};

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending} className="h-10 w-full sm:w-auto">
      {pending ? "Updating..." : "Update availability"}
    </Button>
  );
}

export function OwnerPropertyAvailabilityForm({
  propertyId,
  availableBeds,
}: OwnerPropertyAvailabilityFormProps) {
  const [state, formAction] = useActionState(updateOwnerPropertyAvailability, initialState);

  return (
    <form action={formAction} className="grid gap-4 rounded-lg border bg-card p-4 shadow-sm md:p-5">
      <input type="hidden" name="propertyId" value={propertyId} />
      <div>
        <h2 className="text-lg font-semibold">Quick availability update</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Update this whenever rooms or beds become available. This does not reopen the full listing form.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-[minmax(180px,1fr)_auto]">
        <label className="grid gap-2 text-sm font-medium">
          Available rooms / slots
          <input
            name="availableBeds"
            type="number"
            min="0"
            max="500"
            defaultValue={availableBeds ?? ""}
            placeholder="Example: 4"
            className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        </label>
        <div className="self-end">
          <SubmitButton />
        </div>
      </div>

      {state.message ? (
        <p className={state.ok ? "text-sm text-emerald-700" : "text-sm text-destructive"}>
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
