"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import {
  submitOwnerManualPaymentReference,
  type OwnerPaymentActionState,
} from "../actions";

type OwnerManualPaymentFormProps = {
  paymentId: string;
  defaultMethod?: string | null;
  defaultReference?: string | null;
  defaultNote?: string | null;
};

const initialState: OwnerPaymentActionState = {
  ok: false,
  message: "",
};

const manualPaymentMethodLabels = {
  UPI: "UPI",
  BANK_TRANSFER: "Bank transfer",
  CASH: "Cash",
  OTHER: "Other",
};

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" size="sm" disabled={pending}>
      {pending ? "Submitting..." : "Submit reference"}
    </Button>
  );
}

export function OwnerManualPaymentForm({
  paymentId,
  defaultMethod,
  defaultReference,
  defaultNote,
}: OwnerManualPaymentFormProps) {
  const [state, formAction] = useActionState(
    submitOwnerManualPaymentReference,
    initialState,
  );

  return (
    <form action={formAction} className="mt-4 grid gap-3 rounded-lg border bg-white/70 p-3">
      <input type="hidden" name="paymentId" value={paymentId} />
      <div className="grid gap-3 sm:grid-cols-[150px_1fr]">
        <label className="grid gap-1 text-xs font-medium">
          Payment mode
          <select
            name="manualPaymentMethod"
            defaultValue={defaultMethod ?? "UPI"}
            className="h-9 rounded-md border bg-background px-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          >
            {Object.entries(manualPaymentMethodLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>

        <label className="grid gap-1 text-xs font-medium">
          UTR / transaction / receipt reference
          <input
            name="paymentReference"
            defaultValue={defaultReference ?? ""}
            className="h-9 rounded-md border bg-background px-2 text-sm outline-none focus:ring-2 focus:ring-ring"
            placeholder="Example: UTR1234567890"
          />
        </label>
      </div>

      <label className="grid gap-1 text-xs font-medium">
        Note for CRIBLY admin
        <textarea
          name="ownerPaymentNote"
          defaultValue={defaultNote ?? ""}
          rows={2}
          className="rounded-md border bg-background px-2 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          placeholder="Optional: paid from this bank/account, screenshot shared on WhatsApp, etc."
        />
      </label>

      <div className="flex flex-wrap items-center justify-between gap-3">
        {state.message ? (
          <p className={state.ok ? "text-xs text-emerald-700" : "text-xs text-destructive"}>
            {state.message}
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">
            Admin will verify this before plan activation.
          </p>
        )}
        <SubmitButton />
      </div>
    </form>
  );
}
