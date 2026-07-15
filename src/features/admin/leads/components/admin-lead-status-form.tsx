"use client";

import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import {
  updateAdminLeadStatus,
  type AdminLeadActionState,
} from "../actions";
import {
  adminLeadStatusLabels,
  adminLeadStatusOptions,
} from "../admin-lead-status";

type AdminLeadStatusFormProps = {
  leadId: string;
  currentStatus: string;
};

const initialState: AdminLeadActionState = {
  ok: false,
  message: "",
};

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className="h-10 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {pending ? "Saving..." : "Update lead"}
    </button>
  );
}

export function AdminLeadStatusForm({
  leadId,
  currentStatus,
}: AdminLeadStatusFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction] = useActionState(updateAdminLeadStatus, initialState);

  useEffect(() => {
    if (state.ok) {
      formRef.current?.reset();
    }
  }, [state.ok]);

  return (
    <form ref={formRef} action={formAction} className="grid gap-3 rounded-lg border bg-card p-4">
      <input type="hidden" name="leadId" value={leadId} />
      <div>
        <h2 className="text-lg font-semibold">Admin action</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Update the lead status and add an internal note.
        </p>
      </div>
      <label className="grid gap-2 text-sm">
        <span className="font-medium">Status</span>
        <select
          name="status"
          defaultValue={currentStatus}
          className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
        >
          {adminLeadStatusOptions.map((status) => (
            <option key={status} value={status}>
              {adminLeadStatusLabels[status]}
            </option>
          ))}
        </select>
      </label>
      <label className="grid gap-2 text-sm">
        <span className="font-medium">Internal note</span>
        <textarea
          name="note"
          rows={4}
          placeholder="Example: Called seeker and shared two matching PGs."
          className="rounded-md border bg-background px-3 py-2 outline-none focus:ring-2 focus:ring-ring"
        />
      </label>
      {state.message ? (
        <p className={state.ok ? "text-sm text-green-700" : "text-sm text-destructive"}>
          {state.message}
        </p>
      ) : null}
      <SubmitButton />
    </form>
  );
}
