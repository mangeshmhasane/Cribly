"use client";

import { useActionState } from "react";
import {
  updatePlatformPaymentSettings,
  type AdminPaymentSettingsActionState,
} from "@/features/admin/payments/actions";
import type { PlatformPaymentInstructions } from "@/features/payments/platform-payment-settings";

const initialState: AdminPaymentSettingsActionState = {
  ok: false,
  message: "",
};

export function AdminPaymentSettingsForm({
  instructions,
}: {
  instructions: PlatformPaymentInstructions;
}) {
  const [state, formAction, pending] = useActionState(updatePlatformPaymentSettings, initialState);

  return (
    <form action={formAction} className="grid gap-4">
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <label className="grid gap-1 text-sm">
          <span className="font-medium">UPI ID</span>
          <input
            name="upiId"
            defaultValue={instructions.upiId ?? ""}
            className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
            placeholder="payments@cribly"
          />
        </label>
        <label className="grid gap-1 text-sm">
          <span className="font-medium">Account name</span>
          <input
            name="accountName"
            defaultValue={instructions.accountName ?? ""}
            className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
            placeholder="CRIBLY"
          />
        </label>
        <label className="grid gap-1 text-sm">
          <span className="font-medium">Bank name</span>
          <input
            name="bankName"
            defaultValue={instructions.bankName ?? ""}
            className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
            placeholder="HDFC Bank"
          />
        </label>
        <label className="grid gap-1 text-sm">
          <span className="font-medium">Account number</span>
          <input
            name="accountNumber"
            defaultValue={instructions.accountNumber ?? ""}
            className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
            placeholder="000000000000"
          />
        </label>
        <label className="grid gap-1 text-sm">
          <span className="font-medium">IFSC</span>
          <input
            name="ifscCode"
            defaultValue={instructions.ifscCode ?? ""}
            className="h-10 rounded-md border bg-background px-3 uppercase outline-none focus:ring-2 focus:ring-ring"
            placeholder="HDFC0000000"
          />
        </label>
        <label className="grid gap-1 text-sm">
          <span className="font-medium">Branch</span>
          <input
            name="branchName"
            defaultValue={instructions.branchName ?? ""}
            className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
            placeholder="Hyderabad"
          />
        </label>
        <label className="grid gap-1 text-sm">
          <span className="font-medium">QR / payment link</span>
          <input
            name="paymentQrUrl"
            defaultValue={instructions.paymentQrUrl ?? ""}
            className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
            placeholder="https://..."
          />
        </label>
        <label className="grid gap-1 text-sm">
          <span className="font-medium">Support phone</span>
          <input
            name="supportPhone"
            defaultValue={instructions.supportPhone ?? ""}
            className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
            placeholder="+91..."
          />
        </label>
        <label className="grid gap-1 text-sm md:col-span-2">
          <span className="font-medium">Support email</span>
          <input
            name="supportEmail"
            defaultValue={instructions.supportEmail ?? ""}
            className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
            placeholder="support@cribly.in"
          />
        </label>
        <label className="grid gap-1 text-sm md:col-span-2">
          <span className="font-medium">Cash instructions</span>
          <input
            name="cashInstructions"
            defaultValue={instructions.cashInstructions ?? ""}
            className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
            placeholder="Collect receipt before submitting cash reference"
          />
        </label>
      </div>

      <label className="grid gap-1 text-sm">
        <span className="font-medium">Owner payment instructions</span>
        <textarea
          name="instructions"
          defaultValue={instructions.instructions ?? ""}
          rows={4}
          className="rounded-md border bg-background px-3 py-2 outline-none focus:ring-2 focus:ring-ring"
          placeholder="Tell owners how to pay and what reference to submit."
        />
      </label>

      <div className="flex flex-wrap items-center justify-between gap-3">
        {state.message ? (
          <p className={state.ok ? "text-sm font-medium text-emerald-700" : "text-sm font-medium text-rose-700"}>
            {state.message}
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">
            These details appear on owner Payments and Subscriptions pages.
          </p>
        )}
        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {pending ? "Saving..." : "Save payment instructions"}
        </button>
      </div>
    </form>
  );
}
