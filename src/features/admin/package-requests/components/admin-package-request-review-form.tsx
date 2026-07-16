"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import {
  reviewAdminPackageRequest,
  type AdminPackageRequestActionState,
} from "../actions";

type AdminPackageRequestReviewFormProps = {
  requestId: string;
  disabled: boolean;
};

const initialState: AdminPackageRequestActionState = {
  ok: false,
  message: "",
};

function SubmitButton({
  decision,
  disabled,
}: {
  decision: "APPROVED" | "REJECTED";
  disabled: boolean;
}) {
  const { pending } = useFormStatus();

  return (
    <Button
      type="submit"
      name="decision"
      value={decision}
      variant={decision === "APPROVED" ? "default" : "outline"}
      disabled={pending || disabled}
      size="sm"
    >
      {pending ? "Saving..." : decision === "APPROVED" ? "Approve" : "Reject"}
    </Button>
  );
}

export function AdminPackageRequestReviewForm({
  requestId,
  disabled,
}: AdminPackageRequestReviewFormProps) {
  const [state, formAction] = useActionState(reviewAdminPackageRequest, initialState);

  return (
    <form action={formAction} className="grid gap-2">
      <input type="hidden" name="requestId" value={requestId} />
      <textarea
        name="adminNote"
        rows={2}
        placeholder="Optional admin note"
        className="rounded-md border bg-background px-2 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
        disabled={disabled}
      />
      <div className="flex flex-wrap justify-end gap-2">
        <SubmitButton decision="REJECTED" disabled={disabled} />
        <SubmitButton decision="APPROVED" disabled={disabled} />
      </div>
      {state.message ? (
        <p className={state.ok ? "text-xs text-green-700" : "text-xs text-destructive"}>
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
