"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { formatInr } from "@/lib/format";
import { requestOwnerPackageUpgrade, type OwnerPackageActionState } from "../actions";
import {
  billingCycleLabels,
  billingCycles,
  calculatePackageAmount,
  getOwnerPlanActionLabel,
  getOwnerPlanFeatureRows,
  ownerPackagePlanConfig,
  ownerPackagePlanLabels,
  ownerPackagePlans,
  type BillingCycleValue,
  type OwnerPackagePlan,
} from "../package-plans";

type OwnerPackageRequestFormProps = {
  currentPlan: string;
  currentBillingCycle: string;
  pendingPlan?: string | null;
};

const initialState: OwnerPackageActionState = {
  ok: false,
  message: "",
};

function SubmitButton({ disabled, label }: { disabled: boolean; label: string }) {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending || disabled}>
      {pending ? "Requesting..." : label}
    </Button>
  );
}

export function OwnerPackageRequestForm({
  currentPlan,
  currentBillingCycle,
  pendingPlan,
}: OwnerPackageRequestFormProps) {
  const [selectedPlan, setSelectedPlan] = useState<OwnerPackagePlan>("GROWTH");
  const [billingCycle, setBillingCycle] = useState<BillingCycleValue>("MONTHLY");
  const [state, formAction] = useActionState(requestOwnerPackageUpgrade, initialState);
  const selectedConfig = ownerPackagePlanConfig[selectedPlan];
  const amount = calculatePackageAmount({ plan: selectedPlan, billingCycle });
  const isCurrentPlan = selectedPlan === currentPlan;
  const isSameCurrentCycle = isCurrentPlan && billingCycle === currentBillingCycle;
  const requestDisabled = Boolean(pendingPlan) || selectedPlan === "FREE" || isSameCurrentCycle;
  const requestLabel = getOwnerPlanActionLabel({
    selectedPlan,
    currentPlan,
    billingCycle,
    currentBillingCycle,
  });
  const selectedFeatures = getOwnerPlanFeatureRows(selectedPlan);

  return (
    <form action={formAction} className="grid gap-5">
      <input type="hidden" name="requestedPlan" value={selectedPlan} />
      <input type="hidden" name="billingCycle" value={billingCycle} />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        {ownerPackagePlans.map((plan) => {
          const config = ownerPackagePlanConfig[plan];
          const isCurrent = plan === currentPlan;
          const isPending = plan === pendingPlan;
          const isSelected = plan === selectedPlan;

          return (
            <button
              key={plan}
              type="button"
              onClick={() => setSelectedPlan(plan)}
              className={`grid min-h-56 gap-4 rounded-lg border bg-card p-5 text-left transition-colors hover:border-primary/60 ${
                isSelected ? "border-primary ring-2 ring-primary/20" : ""
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-semibold">{ownerPackagePlanLabels[plan]}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">{config.highlight}</p>
                  <p className="mt-3 text-2xl font-semibold">
                    {formatInr(config.prices.MONTHLY)}
                    <span className="text-sm font-normal text-muted-foreground"> / month</span>
                  </p>
                </div>
                {isCurrent ? (
                  <span className="rounded-md bg-primary/10 px-2 py-1 text-xs font-semibold text-primary">
                    Current
                  </span>
                ) : null}
                {isPending ? (
                  <span className="rounded-md bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-700">
                    Pending
                  </span>
                ) : null}
              </div>
              <p className="text-sm leading-6 text-muted-foreground">{config.description}</p>
              <div className="grid gap-2 text-sm">
                {getOwnerPlanFeatureRows(plan)
                  .slice(0, 4)
                  .map((feature) => (
                    <span
                      key={feature.label}
                      className={feature.enabled ? "text-foreground" : "text-muted-foreground"}
                    >
                      {feature.enabled ? "Included: " : "Not included: "}
                      {feature.label}
                    </span>
                  ))}
              </div>
            </button>
          );
        })}
      </div>

      <section className="grid gap-3 rounded-lg border bg-card p-5">
        <div>
          <h2 className="text-lg font-semibold">
            {requestLabel}: {ownerPackagePlanLabels[selectedPlan]}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {selectedConfig.propertyLimit} listings, {selectedConfig.dashboardLevel.toLowerCase()} dashboard,
            WhatsApp/callback {selectedConfig.whatsappLeadAccess ? "enabled" : "disabled"}, and{" "}
            {selectedConfig.rankingPlacement ? "featured placement" : "standard ranking"}.
          </p>
        </div>
        <div className="grid gap-2 rounded-md border bg-background p-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
          {selectedFeatures.map((feature) => (
            <div key={feature.label}>
              <p className={feature.enabled ? "font-semibold text-emerald-700" : "font-semibold text-muted-foreground"}>
                {feature.enabled ? "Yes" : "No"} - {feature.label}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">{feature.helper}</p>
            </div>
          ))}
        </div>
        <div className="grid gap-2 sm:grid-cols-4">
          {billingCycles.map((cycle) => (
            <button
              key={cycle}
              type="button"
              onClick={() => setBillingCycle(cycle)}
              className={`rounded-md border px-3 py-2 text-left text-sm ${
                billingCycle === cycle ? "border-primary bg-primary/10" : "bg-background"
              }`}
            >
              <span className="font-semibold">{billingCycleLabels[cycle]}</span>
              <span className="mt-1 block text-muted-foreground">
                {formatInr(selectedConfig.prices[cycle])}
              </span>
            </button>
          ))}
        </div>
        <div className="rounded-md border bg-background p-3 text-sm">
          <p className="font-semibold">Request amount: {formatInr(amount.finalAmount)}</p>
          <p className="mt-1 text-muted-foreground">
            This creates a pending invoice. Admin can confirm payment and apply a discount before activation.
          </p>
        </div>
        <textarea
          name="message"
          rows={3}
          placeholder="Optional message for admin, for example number of properties you want to onboard."
          className="rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
        />
        {pendingPlan ? (
          <p className="text-sm text-amber-700">
            You already have a pending request for {ownerPackagePlanLabels[pendingPlan as OwnerPackagePlan] ?? pendingPlan}.
          </p>
        ) : null}
        {isSameCurrentCycle ? (
          <p className="text-sm text-amber-700">
            You are already on this plan and billing cycle. Choose another cycle to renew differently.
          </p>
        ) : null}
        {state.message ? (
          <p className={state.ok ? "text-sm text-green-700" : "text-sm text-destructive"}>
            {state.message}
          </p>
        ) : null}
        <div>
          <SubmitButton disabled={requestDisabled} label={requestLabel} />
        </div>
      </section>
    </form>
  );
}
