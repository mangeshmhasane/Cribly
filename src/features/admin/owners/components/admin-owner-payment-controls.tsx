"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { formatInr } from "@/lib/format";
import {
  billingCycleLabels,
  billingCycles,
  discountTypes,
  ownerPackagePlanLabels,
  ownerPackagePlans,
  type BillingCycleValue,
  type OwnerPackagePlan,
} from "@/features/owner/packages/package-plans";
import {
  extendOwnerPlanValidity,
  markOwnerPlanPaymentPaid,
  renewOwnerPlanManually,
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
  currentPlan,
  pendingPayments,
}: AdminOwnerPaymentControlsProps) {
  const [markPaidState, markPaidAction] = useActionState(markOwnerPlanPaymentPaid, initialState);
  const [renewState, renewAction] = useActionState(renewOwnerPlanManually, initialState);
  const [extendState, extendAction] = useActionState(extendOwnerPlanValidity, initialState);

  return (
    <div className="grid gap-4">
      <form action={markPaidAction} className="grid gap-3 rounded-lg border bg-background p-4">
        <div>
          <h3 className="font-semibold">Mark payment received</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Activates the owner plan for a pending invoice.
          </p>
        </div>
        <select
          name="paymentId"
          className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          disabled={pendingPayments.length === 0}
        >
          {pendingPayments.length > 0 ? (
            pendingPayments.map((payment) => (
              <option key={payment.id} value={payment.id}>
                {payment.receiptNumber ?? payment.id} - {ownerPackagePlanLabels[payment.plan]} -{" "}
                {formatInr(payment.finalAmount)}
              </option>
            ))
          ) : (
            <option>No pending payment</option>
          )}
        </select>
        <input
          name="adminNote"
          placeholder="Admin note, optional"
          className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
        />
        <div className="flex items-center justify-between gap-3">
          <ActionMessage state={markPaidState} />
          <SubmitButton label="Mark paid" />
        </div>
      </form>

      <form action={renewAction} className="grid gap-3 rounded-lg border bg-background p-4">
        <input type="hidden" name="ownerId" value={ownerId} />
        <div>
          <h3 className="font-semibold">Manual renewal</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Creates a paid manual invoice and renews the owner plan.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <select
            name="plan"
            defaultValue={currentPlan === "FREE" ? "STARTER" : currentPlan}
            className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          >
            {ownerPackagePlans
              .filter((plan) => plan !== "FREE")
              .map((plan) => (
                <option key={plan} value={plan}>
                  {ownerPackagePlanLabels[plan]}
                </option>
              ))}
          </select>
          <select
            name="billingCycle"
            defaultValue="MONTHLY"
            className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          >
            {billingCycles.map((cycle) => (
              <option key={cycle} value={cycle}>
                {billingCycleLabels[cycle]}
              </option>
            ))}
          </select>
          <select
            name="discountType"
            defaultValue="NONE"
            className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          >
            {discountTypes.map((type) => (
              <option key={type} value={type}>
                {type === "NONE" ? "No discount" : type === "PERCENT" ? "Percent discount" : "Fixed discount"}
              </option>
            ))}
          </select>
          <input
            name="discountValue"
            type="number"
            min="0"
            defaultValue="0"
            className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <input
          name="adminNote"
          placeholder="Renewal note, optional"
          className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
        />
        <div className="flex items-center justify-between gap-3">
          <ActionMessage state={renewState} />
          <SubmitButton label="Renew plan" />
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
