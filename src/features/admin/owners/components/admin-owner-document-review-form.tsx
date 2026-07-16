"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { reviewAdminOwnerDocument, type AdminOwnerActionState } from "../actions";
import { ownerDocumentStatusLabels, ownerDocumentStatusOptions } from "@/features/owner/profile/document-labels";

type AdminOwnerDocumentReviewFormProps = {
  document: {
    id: string;
    status: string;
    rejectionReason: string | null;
  };
};

const initialState: AdminOwnerActionState = {
  ok: false,
  message: "",
};

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending} size="sm">
      {pending ? "Saving..." : "Save review"}
    </Button>
  );
}

export function AdminOwnerDocumentReviewForm({
  document,
}: AdminOwnerDocumentReviewFormProps) {
  const [state, formAction] = useActionState(reviewAdminOwnerDocument, initialState);

  return (
    <form action={formAction} className="grid gap-2">
      <input type="hidden" name="documentId" value={document.id} />
      <div className="flex flex-wrap gap-2">
        <select
          name="status"
          defaultValue={document.status}
          className="h-9 rounded-md border bg-background px-2 text-sm outline-none focus:ring-2 focus:ring-ring"
        >
          {ownerDocumentStatusOptions.map((status) => (
            <option key={status} value={status}>
              {ownerDocumentStatusLabels[status]}
            </option>
          ))}
        </select>
        <SubmitButton />
      </div>
      <textarea
        name="rejectionReason"
        rows={2}
        defaultValue={document.rejectionReason ?? ""}
        placeholder="Rejection reason, required when rejecting"
        className="rounded-md border bg-background px-2 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
      />
      {state.message ? (
        <p className={state.ok ? "text-xs text-green-700" : "text-xs text-destructive"}>
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
