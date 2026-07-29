"use client";

import { useActionState } from "react";
import { useMemo, useState } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { formatInr } from "@/lib/format";
import {
  reviewAdminPackageRequest,
  type AdminPackageRequestActionState,
} from "../actions";
import {
  billingCycleLabels,
  billingCycles,
  calculatePackageAmount,
  discountTypes,
  type BillingCycleValue,
  type DiscountTypeValue,
  type OwnerPackagePlan,
} from "@/features/owner/packages/package-plans";

type AdminPackageRequestReviewFormProps = {
  requestId: string;
  requestedPlan: OwnerPackagePlan;
  defaultBillingCycle: BillingCycleValue;
  disabled: boolean;
};

const initialState: AdminPackageRequestActionState = {
  ok: false,
  message: "",
};

const discountPresets: Array<{
  label: string;
  discountType: DiscountTypeValue;
  discountValue: number;
  helper: string;
}> = [
  {
    label: "No discount",
    discountType: "NONE",
    discountValue: 0,
    helper: "Standard price",
  },
  {
    label: "Launch 10%",
    discountType: "PERCENT",
    discountValue: 10,
    helper: "Common first-sale offer",
  },
  {
    label: "Growth 15%",
    discountType: "PERCENT",
    discountValue: 15,
    helper: "For serious multi-month buyers",
  },
  {
    label: "Rs 500 off",
    discountType: "FIXED",
    discountValue: 500,
    helper: "Small admin adjustment",
  },
];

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
  requestedPlan,
  defaultBillingCycle,
  disabled,
}: AdminPackageRequestReviewFormProps) {
  const [state, formAction] = useActionState(reviewAdminPackageRequest, initialState);
  const [billingCycle, setBillingCycle] = useState<BillingCycleValue>(defaultBillingCycle);
  const [discountType, setDiscountType] = useState<DiscountTypeValue>("NONE");
  const [discountValue, setDiscountValue] = useState(0);
  const amount = useMemo(
    () =>
      calculatePackageAmount({
        plan: requestedPlan,
        billingCycle,
        discountType,
        discountValue,
      }),
    [billingCycle, discountType, discountValue, requestedPlan],
  );

  return (
    <form action={formAction} className="grid gap-3 rounded-md border bg-background p-3">
      <input type="hidden" name="requestId" value={requestId} />
      <div>
        <h3 className="text-sm font-semibold">Subscription approval</h3>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">
          Approving creates or updates a Razorpay invoice. Owner rights activate after payment.
        </p>
      </div>
      <div className="grid gap-2">
        <label className="text-xs font-medium text-muted-foreground" htmlFor={`${requestId}-cycle`}>
          Billing cycle
        </label>
        <select
          id={`${requestId}-cycle`}
          name="billingCycle"
          value={billingCycle}
          onChange={(event) => setBillingCycle(event.target.value as BillingCycleValue)}
          className="h-9 rounded-md border bg-background px-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          disabled={disabled}
        >
          {billingCycles.map((cycle) => (
            <option key={cycle} value={cycle}>
              {billingCycleLabels[cycle]}
            </option>
          ))}
        </select>
      </div>
      <div className="grid gap-2">
        <p className="text-xs font-medium text-muted-foreground">Discount presets</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {discountPresets.map((preset) => (
            <button
              key={preset.label}
              type="button"
              disabled={disabled}
              onClick={() => {
                setDiscountType(preset.discountType);
                setDiscountValue(preset.discountValue);
              }}
              className="rounded-md border bg-card p-2 text-left text-xs transition hover:border-primary/60 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span className="font-semibold">{preset.label}</span>
              <span className="mt-0.5 block text-muted-foreground">{preset.helper}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="grid gap-2 sm:grid-cols-[1fr_100px]">
        <div className="grid gap-2">
          <label className="text-xs font-medium text-muted-foreground" htmlFor={`${requestId}-discount-type`}>
            Discount
          </label>
          <select
            id={`${requestId}-discount-type`}
            value={discountType}
            onChange={(event) => setDiscountType(event.target.value as DiscountTypeValue)}
            className="h-9 rounded-md border bg-background px-2 text-sm outline-none focus:ring-2 focus:ring-ring"
            disabled={disabled}
          >
            {discountTypes.map((type) => (
              <option key={type} value={type}>
                {type === "NONE" ? "No discount" : type === "PERCENT" ? "Percent" : "Fixed"}
              </option>
            ))}
          </select>
        </div>
        <div className="grid gap-2">
          <label className="text-xs font-medium text-muted-foreground" htmlFor={`${requestId}-discount-value`}>
            Value
          </label>
          <input
            id={`${requestId}-discount-value`}
            type="number"
            min="0"
            value={discountValue}
            onChange={(event) => setDiscountValue(Number(event.target.value))}
            className="h-9 rounded-md border bg-background px-2 text-sm outline-none focus:ring-2 focus:ring-ring"
            disabled={disabled || discountType === "NONE"}
          />
        </div>
      </div>
      <input type="hidden" name="discountValue" value={discountType === "NONE" ? 0 : discountValue} />
      <input type="hidden" name="discountType" value={discountType} />
      <div className="rounded-md bg-muted p-3 text-sm">
        <p className="font-semibold">{formatInr(amount.finalAmount)} payable</p>
        <p className="mt-1 text-xs text-muted-foreground">
          Base {formatInr(amount.baseAmount)}
          {amount.discountAmount > 0 ? `, discount ${formatInr(amount.discountAmount)}` : ""}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Owner access starts after Razorpay payment and follows the selected billing cycle.
        </p>
      </div>
      <input
        name="discountNote"
        placeholder="Discount reason, optional"
        className="h-9 rounded-md border bg-background px-2 text-sm outline-none focus:ring-2 focus:ring-ring"
        disabled={disabled}
      />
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
