"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { formatInr } from "@/lib/format";
import {
  ownerPackagePlanLabels,
  type BillingCycleValue,
  type OwnerPackagePlan,
} from "@/features/owner/packages/package-plans";
import {
  extendOwnerPlanValidity,
  updateOwnerPlanPaymentStatus,
  type AdminOwnerActionState,
} from "../actions";

type AdminOwnerPaymentControlsProps = {
  ownerId: string;
  currentPlan: OwnerPackagePlan;
  pendingPayments: Array<{
    id: string;
    receiptNumber: string | null;
    plan: OwnerPackagePlan;
    billingCycle: BillingCycleValue;
    finalAmount: number;
    manualPaymentMethod: string | null;
    paymentReference: string | null;
    ownerPaymentNote: string | null;
    paymentSubmittedAt: Date | null;
    createdAt: Date;
  }>;
};

const initialState: AdminOwnerActionState = {
  ok: false,
  message: "",
};

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" size="sm" disabled={pending}>
      {pending ? "Saving..." : label}
    </Button>
  );
}

function ActionMessage({ state }: { state: AdminOwnerActionState }) {
  if (!state.message) {
    return null;
  }

  return (
    <p className={state.ok ? "text-xs text-emerald-700" : "text-xs text-destructive"}>
      {state.message}
    </p>
  );
}

export function AdminOwnerPaymentControls({
  ownerId,
  pendingPayments,
}: AdminOwnerPaymentControlsProps) {
  const [statusState, statusAction] = useActionState(updateOwnerPlanPaymentStatus, initialState);
  const [extendState, extendAction] = useActionState(extendOwnerPlanValidity, initialState);

  return (
    <div className="grid gap-4">
      <section className="grid gap-3 rounded-lg border bg-background p-4">
        <div>
          <h3 className="font-semibold">Pending Razorpay invoices</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Owners must complete these invoices through Razorpay. Successful payments activate automatically.
          </p>
        </div>
        {pendingPayments.length > 0 ? (
          <div className="grid gap-2">
            {pendingPayments.map((payment) => (
              <div key={payment.id} className="rounded-md border bg-card p-3 text-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{payment.receiptNumber ?? payment.id}</p>
                    <p className="mt-1 text-muted-foreground">
                      {ownerPackagePlanLabels[payment.plan]} - {formatInr(payment.finalAmount)}
                    </p>
                  </div>
                  <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
                    Pending online payment
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="rounded-md border bg-card p-3 text-sm text-muted-foreground">
            No pending online invoices for this owner.
          </p>
        )}
      </section>

      <form action={statusAction} className="grid gap-3 rounded-lg border bg-background p-4">
        <div>
          <h3 className="font-semibold">Close pending invoice</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Use this when payment is invalid, cancelled, or expired.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <select
            name="paymentId"
            className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
            disabled={pendingPayments.length === 0}
          >
            {pendingPayments.length > 0 ? (
              pendingPayments.map((payment) => (
                <option key={payment.id} value={payment.id}>
                  {payment.receiptNumber ?? payment.id} - {formatInr(payment.finalAmount)}
                </option>
              ))
            ) : (
              <option>No pending payment</option>
            )}
          </select>
          <select
            name="status"
            className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="FAILED">Failed</option>
            <option value="CANCELLED">Cancelled</option>
            <option value="EXPIRED">Expired</option>
          </select>
        </div>
        <input
          name="adminNote"
          placeholder="Reason, optional"
          className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
        />
        <div className="flex items-center justify-between gap-3">
          <ActionMessage state={statusState} />
          <SubmitButton label="Update status" />
        </div>
      </form>

      <form action={extendAction} className="grid gap-3 rounded-lg border bg-background p-4">
        <input type="hidden" name="ownerId" value={ownerId} />
        <div>
          <h3 className="font-semibold">Extend validity</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Adds extra days to the current paid plan without creating a new invoice.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-[120px_1fr]">
          <input
            name="days"
            type="number"
            min="1"
            max="365"
            defaultValue="7"
            className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
          <input
            name="adminNote"
            placeholder="Extension reason, optional"
            className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <div className="flex items-center justify-between gap-3">
          <ActionMessage state={extendState} />
          <SubmitButton label="Extend" />
        </div>
      </form>
    </div>
  );
}
