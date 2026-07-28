"use client";

import { useActionState, useMemo, useState } from "react";
import type { BillingCycle, OwnerPlan, OwnerPurchaseType } from "@prisma/client";
import { ReceiptText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createAdminOwnerPaymentInvoice } from "@/features/admin/payments/actions";
import {
  billingCycleLabels,
  billingCycles,
  discountTypes,
  ownerPackagePlanLabels,
  ownerPackagePlans,
} from "@/features/owner/packages/package-plans";
import {
  getOwnerPurchaseTypeHelper,
  getOwnerPurchaseTypeLabel,
} from "@/features/payments/owner-payment-types";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

type InvoiceOwnerOption = {
  id: string;
  ownerName: string;
  contactPhone: string | null;
  contactEmail: string | null;
  plan: OwnerPlan;
  billingCycle: BillingCycle;
  propertyLimit: number;
  planExpiresAt: Date | null;
  _count: {
    properties: number;
  };
};

type AdminCreateOwnerInvoiceFormProps = {
  owners: InvoiceOwnerOption[];
};

const initialState = {
  ok: false,
  message: "",
};

const purchaseTypes: OwnerPurchaseType[] = ["PLAN", "PG_VERIFICATION", "EXTRA_PROPERTY"];

const fieldClass =
  "h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring";

export function AdminCreateOwnerInvoiceForm({ owners }: AdminCreateOwnerInvoiceFormProps) {
  const [state, formAction, pending] = useActionState(
    createAdminOwnerPaymentInvoice,
    initialState,
  );
  const [selectedOwnerId, setSelectedOwnerId] = useState(owners[0]?.id ?? "");
  const [purchaseType, setPurchaseType] = useState<OwnerPurchaseType>("PLAN");
  const selectedOwner = useMemo(
    () => owners.find((owner) => owner.id === selectedOwnerId) ?? owners[0],
    [owners, selectedOwnerId],
  );
  const isPlanInvoice = purchaseType === "PLAN";

  return (
    <form action={formAction} className="grid gap-4">
      {!isPlanInvoice && selectedOwner ? (
        <>
          <input type="hidden" name="plan" value={selectedOwner.plan} />
          <input type="hidden" name="billingCycle" value={selectedOwner.billingCycle} />
        </>
      ) : null}

      <div className="grid gap-3 md:grid-cols-2">
        <label className="grid gap-1.5 text-sm">
          <span className="font-medium">Owner</span>
          <select
            name="ownerId"
            value={selectedOwnerId}
            onChange={(event) => setSelectedOwnerId(event.target.value)}
            className={fieldClass}
            required
          >
            {owners.map((owner) => (
              <option key={owner.id} value={owner.id}>
                {owner.ownerName}
              </option>
            ))}
          </select>
        </label>

        <label className="grid gap-1.5 text-sm">
          <span className="font-medium">Invoice purpose</span>
          <select
            name="purchaseType"
            value={purchaseType}
            onChange={(event) => setPurchaseType(event.target.value as OwnerPurchaseType)}
            className={fieldClass}
          >
            {purchaseTypes.map((type) => (
              <option key={type} value={type}>
                {getOwnerPurchaseTypeLabel(type)}
              </option>
            ))}
          </select>
        </label>
      </div>

      {selectedOwner ? (
        <div className="rounded-lg border bg-muted/30 p-3 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-semibold">{selectedOwner.ownerName}</p>
              <p className="mt-1 text-muted-foreground">
                {selectedOwner.contactPhone ?? selectedOwner.contactEmail ?? "No contact"} -{" "}
                {ownerPackagePlanLabels[selectedOwner.plan]}
              </p>
            </div>
            <span className="rounded-full bg-background px-2.5 py-1 text-xs font-semibold">
              {selectedOwner._count.properties}/{selectedOwner.propertyLimit} properties
            </span>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            {selectedOwner.planExpiresAt
              ? `Plan expires ${formatDate(selectedOwner.planExpiresAt)}`
              : "No paid plan expiry recorded yet."}
          </p>
        </div>
      ) : null}

      <p className="rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 text-sm text-blue-800">
        {getOwnerPurchaseTypeHelper(purchaseType)}{" "}
        {!isPlanInvoice
          ? "Add-on pricing uses the owner current package."
          : "The selected package and billing cycle will be used."}
      </p>

      <div className="grid gap-3 md:grid-cols-3">
        <label className="grid gap-1.5 text-sm">
          <span className="font-medium">Plan</span>
          <select name="plan" defaultValue="GROWTH" className={fieldClass} disabled={!isPlanInvoice}>
            {ownerPackagePlans
              .filter((plan) => plan !== "FREE")
              .map((plan) => (
                <option key={plan} value={plan}>
                  {ownerPackagePlanLabels[plan]}
                </option>
              ))}
          </select>
        </label>

        <label className="grid gap-1.5 text-sm">
          <span className="font-medium">Billing cycle</span>
          <select
            name="billingCycle"
            defaultValue="MONTHLY"
            className={fieldClass}
            disabled={!isPlanInvoice}
          >
            {billingCycles.map((cycle) => (
              <option key={cycle} value={cycle}>
                {billingCycleLabels[cycle]}
              </option>
            ))}
          </select>
        </label>

        <label className="grid gap-1.5 text-sm">
          <span className="font-medium">Quantity</span>
          <input
            type="number"
            name="quantity"
            min={1}
            max={25}
            defaultValue={1}
            className={fieldClass}
            disabled={isPlanInvoice}
          />
        </label>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <label className="grid gap-1.5 text-sm">
          <span className="font-medium">Discount type</span>
          <select name="discountType" defaultValue="NONE" className={fieldClass}>
            {discountTypes.map((type) => (
              <option key={type} value={type}>
                {type === "NONE" ? "No discount" : type === "PERCENT" ? "Percentage" : "Fixed amount"}
              </option>
            ))}
          </select>
        </label>

        <label className="grid gap-1.5 text-sm">
          <span className="font-medium">Discount value</span>
          <input
            type="number"
            name="discountValue"
            min={0}
            defaultValue={0}
            className={fieldClass}
            placeholder="0"
          />
        </label>
      </div>

      <label className="grid gap-1.5 text-sm">
        <span className="font-medium">Admin note</span>
        <textarea
          name="adminNote"
          rows={3}
          className="rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          placeholder="Reason for invoice or discount"
        />
      </label>

      {state.message ? (
        <p
          className={cn(
            "rounded-md px-3 py-2 text-sm",
            state.ok ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700",
          )}
        >
          {state.message}
        </p>
      ) : null}

      <Button type="submit" disabled={pending || owners.length === 0} className="w-fit">
        <ReceiptText className="h-4 w-4" aria-hidden="true" />
        {pending ? "Creating invoice..." : "Create invoice"}
      </Button>
    </form>
  );
}
