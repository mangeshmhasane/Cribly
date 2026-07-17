"use client";

import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import {
  updateOwnerLeadStatus,
  type OwnerLeadActionState,
} from "../actions";
import {
  isOwnerLeadStatus,
  ownerLeadStatusLabels,
  ownerLeadStatusOptions,
} from "../lead-status";

type OwnerLeadStatusFormProps = {
  leadId: string;
  currentStatus: string;
  compact?: boolean;
  showNote?: boolean;
};

const initialState: OwnerLeadActionState = {
  ok: false,
  message: "",
};

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className="h-9 rounded-md border px-3 text-sm font-medium hover:bg-accent hover:text-accent-foreground disabled:cursor-not-allowed disabled:opacity-60"
    >
      {pending ? "Saving..." : "Update"}
    </button>
  );
}

export function OwnerLeadStatusForm({
  leadId,
  currentStatus,
  compact = false,
  showNote = true,
}: OwnerLeadStatusFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction] = useActionState(updateOwnerLeadStatus, initialState);
  const selectableStatus = isOwnerLeadStatus(currentStatus) ? currentStatus : "NEW";

  useEffect(() => {
    if (state.ok) {
      formRef.current?.reset();
    }
  }, [state.ok]);

  return (
    <form ref={formRef} action={formAction} className={compact ? "grid gap-2" : "grid min-w-64 gap-2"}>
      <input type="hidden" name="leadId" value={leadId} />
      <div className={compact ? "grid gap-2" : "flex flex-wrap gap-2"}>
        <select
          name="status"
          defaultValue={selectableStatus}
          className="h-9 rounded-md border bg-background px-2 text-sm outline-none focus:ring-2 focus:ring-ring"
        >
          {ownerLeadStatusOptions.map((status) => (
            <option key={status} value={status}>
              {ownerLeadStatusLabels[status]}
            </option>
          ))}
        </select>
        <SubmitButton />
      </div>
      {showNote ? (
        <textarea
          name="note"
          rows={2}
          placeholder="Internal note"
          className="rounded-md border bg-background px-2 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
        />
      ) : null}
      {state.message ? (
        <p className={state.ok ? "text-xs text-green-700" : "text-xs text-destructive"}>
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
