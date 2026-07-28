"use client";

import { useActionState, useMemo, useState } from "react";
import { useFormStatus } from "react-dom";
import {
  ArrowRight,
  CheckCircle2,
  Crown,
  IndianRupee,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatInr } from "@/lib/format";
import { requestOwnerPackageUpgrade, type OwnerPackageActionState } from "../actions";
import {
  billingCycleLabels,
  billingCycles,
  calculatePackageAmount,
  getBillingCycleSavings,
  getMonthlyEquivalent,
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
  recommendedPlan?: OwnerPackagePlan;
};

const initialState: OwnerPackageActionState = {
  ok: false,
  message: "",
};

const primaryFeatures = [
  "active propert",
  "Viewer and CRIBLY leads",
  "WhatsApp and callback access",
  "Featured placement",
];

function SubmitButton({ disabled, label }: { disabled: boolean; label: string }) {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending || disabled} className="w-full rounded-full px-6 sm:w-auto">
      {pending ? "Requesting..." : label}
      {!pending ? <ArrowRight className="ml-2 h-4 w-4" /> : null}
    </Button>
  );
}

function getPlanTone(plan: OwnerPackagePlan) {
  if (plan === "GROWTH") {
    return "border-violet-300 bg-violet-50/60";
  }

  if (plan === "PREMIUM") {
    return "border-blue-300 bg-blue-50/60";
  }

  if (plan === "ENTERPRISE") {
    return "border-slate-300 bg-slate-50/80";
  }

  return "border-border bg-card";
}

export function OwnerPackageRequestForm({
  currentPlan,
  currentBillingCycle,
  pendingPlan,
  recommendedPlan = "GROWTH",
}: OwnerPackageRequestFormProps) {
  const [selectedPlan, setSelectedPlan] = useState<OwnerPackagePlan>(recommendedPlan);
  const [billingCycle, setBillingCycle] = useState<BillingCycleValue>("MONTHLY");
  const [state, formAction] = useActionState(requestOwnerPackageUpgrade, initialState);
  const selectedConfig = ownerPackagePlanConfig[selectedPlan];
  const amount = calculatePackageAmount({ plan: selectedPlan, billingCycle });
  const billingSavings = getBillingCycleSavings(selectedPlan, billingCycle);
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
  const suggestedFeatures = useMemo(
    () =>
      selectedFeatures.filter((feature) =>
        primaryFeatures.some((primaryFeature) => feature.label.includes(primaryFeature)),
      ),
    [selectedFeatures],
  );
  return (
    <form action={formAction} className="grid gap-6">
      <input type="hidden" name="requestedPlan" value={selectedPlan} />
      <input type="hidden" name="billingCycle" value={billingCycle} />

      <section className="rounded-2xl border bg-card p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-semibold text-primary">Plans for PG owners</p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight">Pick the plan that matches your growth.</h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
              Start simple, upgrade when leads increase, and keep verification or extra-property purchases as
              separate add-ons.
            </p>
          </div>

          <div className="rounded-full border bg-background p-1">
            <div className="grid grid-cols-2 gap-1 sm:grid-cols-4">
              {billingCycles.map((cycle) => {
                const savings = getBillingCycleSavings(selectedPlan, cycle);
                const active = billingCycle === cycle;

                return (
                  <button
                    key={cycle}
                    type="button"
                    onClick={() => setBillingCycle(cycle)}
                    className={`rounded-full px-3 py-2 text-xs font-semibold transition ${
                      active ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-muted"
                    }`}
                  >
                    {billingCycleLabels[cycle]}
                    {savings.savingsPercent > 0 ? (
                      <span className="ml-1 opacity-80">-{savings.savingsPercent}%</span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-5 grid gap-4 lg:grid-cols-5">
          {ownerPackagePlans.map((plan) => {
            const config = ownerPackagePlanConfig[plan];
            const isCurrent = plan === currentPlan;
            const isPending = plan === pendingPlan;
            const isSelected = plan === selectedPlan;
            const planSavings = getBillingCycleSavings(plan, billingCycle);
            const monthlyEquivalent = getMonthlyEquivalent(plan, billingCycle);
            const planFeatures = getOwnerPlanFeatureRows(plan);

            return (
              <button
                key={plan}
                type="button"
                onClick={() => setSelectedPlan(plan)}
                className={`relative flex min-h-[420px] flex-col rounded-2xl border p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${
                  isSelected ? "border-primary ring-2 ring-primary/20" : getPlanTone(plan)
                }`}
              >
                {plan === recommendedPlan && !isCurrent ? (
                  <span className="absolute -top-3 left-4 rounded-full bg-violet-600 px-3 py-1 text-xs font-semibold text-white shadow-sm">
                    Recommended
                  </span>
                ) : null}
                <div className="flex items-start justify-between gap-3">
                  <div className="grid gap-2">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      {plan === "PREMIUM" || plan === "ENTERPRISE" ? (
                        <Crown className="h-5 w-5" />
                      ) : plan === "GROWTH" ? (
                        <Sparkles className="h-5 w-5" />
                      ) : (
                        <IndianRupee className="h-5 w-5" />
                      )}
                    </span>
                    <div>
                      <h3 className="text-xl font-semibold">{ownerPackagePlanLabels[plan]}</h3>
                      <p className="mt-1 text-sm text-muted-foreground">{config.highlight}</p>
                    </div>
                  </div>
                  <div className="grid gap-1 text-right">
                    {isCurrent ? (
                      <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                        Current
                      </span>
                    ) : null}
                    {isPending ? (
                      <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
                        Pending
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="mt-5">
                  <p className="text-3xl font-semibold">
                    {formatInr(config.prices[billingCycle])}
                    <span className="text-sm font-normal text-muted-foreground"> / {billingCycleLabels[billingCycle]}</span>
                  </p>
                  {billingCycle !== "MONTHLY" && config.prices[billingCycle] > 0 ? (
                    <p className="mt-1 text-xs text-muted-foreground">
                      {formatInr(monthlyEquivalent)} effective monthly
                    </p>
                  ) : null}
                  {planSavings.savings > 0 ? (
                    <p className="mt-2 inline-flex rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                      Save {formatInr(planSavings.savings)}
                    </p>
                  ) : null}
                </div>

                <p className="mt-4 min-h-16 text-sm leading-6 text-muted-foreground">{config.description}</p>

                <div className="mt-4 grid gap-2 text-sm">
                  {planFeatures.slice(0, 5).map((feature) => (
                    <span key={feature.label} className="flex gap-2">
                      <CheckCircle2
                        className={`mt-0.5 h-4 w-4 shrink-0 ${
                          feature.enabled ? "text-emerald-600" : "text-muted-foreground/50"
                        }`}
                      />
                      <span className={feature.enabled ? "text-foreground" : "text-muted-foreground"}>
                        {feature.label}
                      </span>
                    </span>
                  ))}
                </div>

                <span
                  className={`mt-auto inline-flex items-center justify-center rounded-full border px-4 py-2 text-sm font-semibold ${
                    isSelected ? "border-primary bg-primary text-primary-foreground" : "bg-background"
                  }`}
                >
                  {isSelected ? "Selected" : "Choose plan"}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="grid gap-5 lg:grid-cols-[1.4fr_0.8fr]">
        <div className="grid gap-4">
          <div className="rounded-2xl border bg-card p-5 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-primary">Selected plan</p>
                <h2 className="mt-1 text-2xl font-semibold">{ownerPackagePlanLabels[selectedPlan]}</h2>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  {selectedConfig.propertyLimit} active propert
                  {selectedConfig.propertyLimit === 1 ? "y" : "ies"}, {selectedConfig.dashboardLevel.toLowerCase()} dashboard,
                  and {selectedConfig.rankingPlacement ? "featured visibility" : "standard visibility"}.
                </p>
              </div>
              <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold">
                {billingCycleLabels[billingCycle]}
              </span>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {suggestedFeatures.map((feature) => (
                <div key={feature.label} className="rounded-xl border bg-background p-3">
                  <p
                    className={
                      feature.enabled ? "font-semibold text-emerald-700" : "font-semibold text-muted-foreground"
                    }
                  >
                    {feature.enabled ? "Included" : "Not included"}: {feature.label}
                  </p>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">{feature.helper}</p>
                </div>
              ))}
            </div>
          </div>

        </div>

        <aside className="h-fit rounded-2xl border bg-card p-5 shadow-sm lg:sticky lg:top-24">
          <p className="text-sm font-semibold text-primary">Request summary</p>
          <div className="mt-4 grid gap-3 text-sm">
            <div className="flex items-center justify-between gap-4">
              <span className="text-muted-foreground">Plan</span>
              <span className="font-semibold">{ownerPackagePlanLabels[selectedPlan]}</span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-muted-foreground">Billing</span>
              <span className="font-semibold">{billingCycleLabels[billingCycle]}</span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-muted-foreground">Base amount</span>
              <span className="font-semibold">{formatInr(amount.baseAmount)}</span>
            </div>
            {billingSavings.savings > 0 ? (
              <div className="flex items-center justify-between gap-4 text-emerald-700">
                <span>Cycle saving</span>
                <span className="font-semibold">{formatInr(billingSavings.savings)}</span>
              </div>
            ) : null}
            <div className="border-t pt-3">
              <div className="flex items-center justify-between gap-4">
                <span className="font-semibold">Amount to approve</span>
                <span className="text-2xl font-semibold">{formatInr(amount.finalAmount)}</span>
              </div>
              <p className="mt-2 text-xs leading-5 text-muted-foreground">
                Admin can apply discount and confirm payment. Razorpay checkout will later replace manual payment
                confirmation.
              </p>
            </div>
          </div>

          <textarea
            name="message"
            rows={4}
            placeholder="Optional: mention properties, discount request, PG verification, or extra property requirement."
            className="mt-4 w-full rounded-xl border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          />

          {pendingPlan ? (
            <p className="mt-3 text-sm text-amber-700">
              You already have a pending request for {ownerPackagePlanLabels[pendingPlan as OwnerPackagePlan] ?? pendingPlan}.
            </p>
          ) : null}
          {isSameCurrentCycle ? (
            <p className="mt-3 text-sm text-amber-700">
              You are already on this plan and billing cycle. Choose another plan or billing cycle.
            </p>
          ) : null}
          {state.message ? (
            <p className={state.ok ? "mt-3 text-sm text-green-700" : "mt-3 text-sm text-destructive"}>
              {state.message}
            </p>
          ) : null}

          <div className="mt-4">
            <SubmitButton disabled={requestDisabled} label={requestLabel} />
          </div>
        </aside>
      </section>
    </form>
  );
}
