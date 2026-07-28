"use client";

import { useActionState, useRef } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { uploadOwnerDocument, type OwnerDocumentActionState } from "../actions";
import { ownerDocumentTypeLabels, ownerDocumentTypeOptions } from "../document-labels";

const initialState: OwnerDocumentActionState = {
  ok: false,
  message: "",
};

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending}>
      {pending ? "Submitting..." : "Submit document"}
    </Button>
  );
}

export function OwnerDocumentUploadForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction] = useActionState(
    async (previousState: OwnerDocumentActionState, formData: FormData) => {
      const result = await uploadOwnerDocument(previousState, formData);

      if (result.ok) {
        formRef.current?.reset();
      }

      return result;
    },
    initialState,
  );

  return (
    <form ref={formRef} action={formAction} className="grid gap-4 rounded-lg border bg-card p-5">
      <div>
        <h2 className="text-lg font-semibold">KYC documents</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Upload, replace, or resubmit verification documents for CRIBLY admin review.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-[220px_minmax(220px,1fr)_auto]">
        <label className="grid gap-2 text-sm font-medium">
          Document type
          <select
            name="documentType"
            required
            className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          >
            {ownerDocumentTypeOptions.map((type) => (
              <option key={type} value={type}>
                {ownerDocumentTypeLabels[type]}
              </option>
            ))}
          </select>
        </label>

        <label className="grid gap-2 text-sm font-medium">
          File
          <input
            name="documentFile"
            type="file"
            accept="application/pdf,image/jpeg,image/png,image/webp"
            required
            className="h-10 rounded-md border bg-background px-3 py-2 text-sm file:mr-3 file:border-0 file:bg-transparent file:text-sm file:font-medium"
          />
        </label>

        <div className="self-end">
          <SubmitButton />
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        Accepted formats: PDF, JPG, PNG, WebP. Maximum file size: 5 MB. If the same
        document type already exists, the new upload replaces it and moves it to pending review.
      </p>

      {state.message ? (
        <p className={state.ok ? "text-sm text-green-700" : "text-sm text-destructive"}>
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
