"use client";

import { useActionState, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useFormStatus } from "react-dom";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Crown,
  IndianRupee,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatInr } from "@/lib/format";
import { startOwnerRazorpayCheckout } from "@/features/owner/payments/components/owner-razorpay-client";
import {
  requestOwnerPackageUpgrade,
  validateOwnerSubscriptionCoupon,
  type OwnerCouponValidationState,
  type OwnerPackageActionState,
} from "../actions";
import {
  billingCycleLabels,
  billingCycles,
  calculatePackageAmount,
  getBillingCycleSavings,
  getMonthlyEquivalent,
  getOwnerAddOnAmount,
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
  pgVerificationStatus?: string | null;
};

const initialState: OwnerPackageActionState = {
  ok: false,
  message: "",
};

const initialCouponState: OwnerCouponValidationState = {
  ok: false,
  message: "",
};

const primaryFeatures = [
  "active property",
  "active properties",
  "Viewer and CRIBLY leads",
  "WhatsApp and callback access",
  "Featured placement",
];

function SubmitButton({ disabled, label }: { disabled: boolean; label: string }) {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending || disabled} className="w-full rounded-full px-6 sm:w-auto">
      {pending ? "Sending..." : label}
      {!pending ? <ArrowRight className="ml-2 h-4 w-4" /> : null}
    </Button>
  );
}

function CouponButton({ formAction }: { formAction: (formData: FormData) => void }) {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" formAction={formAction} variant="outline" disabled={pending}>
      {pending ? "Checking..." : "Verify"}
    </Button>
  );
}

function getPlanTone(plan: OwnerPackagePlan) {
  if (plan === "GROWTH") {
    return "border-emerald-200 bg-emerald-50/40";
  }

  if (plan === "PREMIUM") {
    return "border-green-300 bg-green-50/70";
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
  pgVerificationStatus,
}: OwnerPackageRequestFormProps) {
  const [selectedPlan, setSelectedPlan] = useState<OwnerPackagePlan>(recommendedPlan);
  const [billingCycle, setBillingCycle] = useState<BillingCycleValue>("MONTHLY");
  const [couponCode, setCouponCode] = useState("");
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [includePgVerification, setIncludePgVerification] = useState(false);
  const [includeExtraProperty, setIncludeExtraProperty] = useState(false);
  const [extraPropertyQuantity, setExtraPropertyQuantity] = useState(1);
  const [checkoutMessage, setCheckoutMessage] = useState("");
  const startedPaymentIdRef = useRef<string | null>(null);
  const [isRazorpayPending, startRazorpayTransition] = useTransition();
  const router = useRouter();
  const [state, formAction] = useActionState(requestOwnerPackageUpgrade, initialState);
  const [couponState, couponFormAction] = useActionState(
    validateOwnerSubscriptionCoupon,
    initialCouponState,
  );
  const selectedConfig = ownerPackagePlanConfig[selectedPlan];
  const amount = calculatePackageAmount({ plan: selectedPlan, billingCycle });
  const billingSavings = getBillingCycleSavings(selectedPlan, billingCycle);
  const isCurrentPlan = selectedPlan === currentPlan;
  const isSameCurrentCycle = isCurrentPlan && billingCycle === currentBillingCycle;
  const requestDisabled = Boolean(pendingPlan) || selectedPlan === "FREE" || isSameCurrentCycle;
  const selectedFeatures = getOwnerPlanFeatureRows(selectedPlan);
  const selectedMonthlyEquivalent = getMonthlyEquivalent(selectedPlan, billingCycle);
  const appliedCoupon =
    couponState.ok &&
    couponState.couponCode === couponCode.trim().toUpperCase() &&
    couponState.requestedPlan === selectedPlan &&
    couponState.billingCycle === billingCycle
      ? couponState
      : null;
  const couponDiscount = appliedCoupon?.discountAmount ?? 0;
  const invoiceAmount = appliedCoupon?.finalAmount ?? amount.finalAmount;
  const pgVerificationAmount = getOwnerAddOnAmount(selectedPlan, "PG_VERIFICATION") ?? 0;
  const extraPropertyUnitAmount = getOwnerAddOnAmount(selectedPlan, "EXTRA_PROPERTY") ?? 0;
  const extraPropertyAmount = includeExtraProperty
    ? extraPropertyUnitAmount * extraPropertyQuantity
    : 0;
  const addOnAmount =
    (includePgVerification && !pgVerificationStatus ? pgVerificationAmount : 0) +
    extraPropertyAmount;
  const suggestedFeatures = useMemo(
    () =>
      selectedFeatures.filter((feature) =>
        primaryFeatures.some((primaryFeature) => feature.label.includes(primaryFeature)),
      ),
    [selectedFeatures],
  );

  useEffect(() => {
    if (!state.ok || !state.paymentId || startedPaymentIdRef.current === state.paymentId) {
      return;
    }

    startedPaymentIdRef.current = state.paymentId;
    const paymentId = state.paymentId;
    const timeoutId = window.setTimeout(() => {
      setCheckoutOpen(false);
      setCheckoutMessage("Opening Razorpay checkout...");
      startRazorpayTransition(async () => {
        await startOwnerRazorpayCheckout({
          paymentId,
          onMessage: setCheckoutMessage,
          onSuccess: () => router.refresh(),
        });
      });
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [router, state.ok, state.paymentId]);

  return (
    <form action={formAction} className="grid gap-6">
      <input type="hidden" name="requestedPlan" value={selectedPlan} />
      <input type="hidden" name="billingCycle" value={billingCycle} />

      <section className="overflow-hidden rounded-2xl border bg-card shadow-sm">
        <div className="flex flex-col gap-4 border-b bg-gradient-to-r from-slate-50 via-emerald-50 to-green-50 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm font-semibold text-emerald-700">Purchase plan</p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight">Choose how CRIBLY should grow your PG leads.</h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
              Compare slots, lead visibility, and add-ons before CRIBLY creates the Razorpay invoice.
            </p>
          </div>

          <div className="rounded-xl border bg-white p-1 shadow-sm">
            <div className="grid grid-cols-2 gap-1 sm:grid-cols-4">
              {billingCycles.map((cycle) => {
                const savings = getBillingCycleSavings(selectedPlan, cycle);
                const active = billingCycle === cycle;

                return (
                  <button
                    key={cycle}
                    type="button"
                    onClick={() => setBillingCycle(cycle)}
                    className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${
                      active ? "bg-green-600 text-white shadow-sm" : "text-muted-foreground hover:bg-muted"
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

        <div className="mx-4 mt-4 grid gap-3 rounded-xl bg-emerald-50 p-4 text-emerald-950 sm:mx-5 sm:grid-cols-[auto_1fr_auto] sm:items-center">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white text-emerald-700 shadow-sm">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="font-semibold">Razorpay-only checkout after CRIBLY approval</p>
            <p className="mt-1 text-sm leading-6 text-emerald-800/80">
              Your selected plan becomes payable only after CRIBLY confirms pricing and eligibility.
            </p>
          </div>
          <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-emerald-700 shadow-sm">
            Secure online payment
          </span>
        </div>

        <div className="grid gap-4 p-4 sm:p-5 lg:grid-cols-5">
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
                className={`relative flex min-h-[390px] flex-col overflow-hidden rounded-2xl border p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${
                  isSelected ? "border-green-500 bg-green-50/80 ring-2 ring-green-500/20" : getPlanTone(plan)
                }`}
              >
                {plan === recommendedPlan && !isCurrent ? (
                  <span className="absolute right-4 top-0 rounded-b-lg bg-green-600 px-3 py-1 text-xs font-semibold text-white shadow-sm">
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
                      <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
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
                    <p className="mt-2 inline-flex rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-emerald-700 shadow-sm">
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
                  className={`mt-auto inline-flex items-center justify-center rounded-lg border px-4 py-2 text-sm font-semibold ${
                    isSelected ? "border-green-600 bg-green-600 text-white" : "bg-background"
                  }`}
                >
                  {isSelected ? "Chosen plan" : "Select plan"}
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
                  {selectedConfig.propertyLimit} active{" "}
                  {selectedConfig.propertyLimit === 1 ? "property" : "properties"},{" "}
                  {selectedConfig.dashboardLevel.toLowerCase()} dashboard,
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
          <p className="text-sm font-semibold text-emerald-700">Checkout summary</p>
          <div className="mt-4 grid gap-3 text-sm">
            <div className="flex items-center justify-between gap-4">
              <span className="text-muted-foreground">Subscription</span>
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
                <span className="font-semibold">Invoice amount</span>
                <span className="text-2xl font-semibold">{formatInr(invoiceAmount)}</span>
              </div>
              {couponDiscount > 0 ? (
                <div className="mt-2 flex items-center justify-between gap-4 text-emerald-700">
                  <span>Coupon discount</span>
                  <span className="font-semibold">-{formatInr(couponDiscount)}</span>
                </div>
              ) : null}
              {selectedConfig.prices[billingCycle] > 0 ? (
                <p className="mt-1 text-xs text-muted-foreground">
                  Effective monthly: {formatInr(selectedMonthlyEquivalent)}
                </p>
              ) : null}
              <p className="mt-2 text-xs leading-5 text-muted-foreground">
                CRIBLY reviews pricing. After approval, pay securely online through Razorpay.
              </p>
            </div>
          </div>

          <textarea
            name="message"
            rows={4}
            placeholder="Optional: mention your properties or subscription requirement."
            className="mt-4 w-full rounded-xl border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          />

          <label className="mt-4 grid gap-1.5 text-sm">
            <span className="font-medium">Coupon code</span>
            <span className="flex gap-2">
              <input
                name="couponCode"
                value={couponCode}
                onChange={(event) => setCouponCode(event.target.value.toUpperCase())}
                placeholder="Example: CRIBLY20"
                className="h-11 min-w-0 flex-1 rounded-xl border bg-background px-3 text-sm uppercase outline-none focus:ring-2 focus:ring-ring"
              />
              <CouponButton formAction={couponFormAction} />
            </span>
          </label>
          {couponState.message ? (
            <p className={couponState.ok ? "mt-2 text-sm text-emerald-700" : "mt-2 text-sm text-destructive"}>
              {couponState.message}
            </p>
          ) : null}
          {couponState.ok && !appliedCoupon ? (
            <p className="mt-2 text-xs text-amber-700">
              Plan or billing cycle changed after coupon verification. Please verify the coupon again.
            </p>
          ) : null}

          {pendingPlan ? (
            <p className="mt-3 text-sm text-amber-700">
              You already have a subscription approval pending for {ownerPackagePlanLabels[pendingPlan as OwnerPackagePlan] ?? pendingPlan}.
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
          {checkoutMessage ? (
            <p className="mt-3 text-sm text-muted-foreground">{checkoutMessage}</p>
          ) : null}

          <div className="mt-4">
            <Button
              type="button"
              disabled={requestDisabled}
              onClick={() => setCheckoutOpen(true)}
              className="w-full rounded-full px-6 sm:w-auto"
            >
              {isRazorpayPending ? "Opening Razorpay..." : "Proceed to Razorpay"}
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        </aside>
      </section>

      {checkoutOpen ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4">
          <section className="w-full max-w-2xl overflow-hidden rounded-2xl border bg-background shadow-2xl">
            <div className="border-b p-5">
              <p className="text-sm font-semibold text-emerald-700">Checkout</p>
              <h2 className="mt-1 text-2xl font-semibold">Confirm plan and add-ons</h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                CRIBLY will create the plan invoice and open Razorpay immediately. PG Verification Inspection and Extra Property Slot are paid directly from the add-on cards below.
              </p>
            </div>

            <div className="grid max-h-[70vh] gap-4 overflow-y-auto p-5">
              <div className="rounded-xl border bg-card p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold">{ownerPackagePlanLabels[selectedPlan]}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{billingCycleLabels[billingCycle]} billing</p>
                  </div>
                  <p className="text-xl font-semibold">{formatInr(invoiceAmount)}</p>
                </div>
                {couponDiscount > 0 ? (
                  <p className="mt-2 text-sm text-emerald-700">
                    Coupon discount applied: {formatInr(couponDiscount)}
                  </p>
                ) : null}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className={`rounded-xl border p-4 ${pgVerificationStatus ? "bg-muted/60" : "bg-card"}`}>
                  <span className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={includePgVerification && !pgVerificationStatus}
                      disabled={Boolean(pgVerificationStatus)}
                      onChange={(event) => setIncludePgVerification(event.target.checked)}
                      className="mt-1 h-4 w-4"
                    />
                    <span>
                      <span className="block font-semibold">PG Verification Inspection</span>
                      <span className="mt-1 block text-sm text-muted-foreground">
                        {pgVerificationStatus === "PAID"
                          ? "Already purchased for your account."
                          : pgVerificationStatus === "PENDING"
                            ? "Payment is already pending."
                            : "Optional trust inspection payment."}
                      </span>
                      <span className="mt-2 block font-semibold">
                        {pgVerificationStatus ? pgVerificationStatus : formatInr(pgVerificationAmount)}
                      </span>
                    </span>
                  </span>
                </label>

                <label className="rounded-xl border bg-card p-4">
                  <span className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      name="includeExtraProperty"
                      checked={includeExtraProperty}
                      onChange={(event) => setIncludeExtraProperty(event.target.checked)}
                      className="mt-1 h-4 w-4"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">Extra Property Slot</span>
                      <span className="mt-1 block text-sm text-muted-foreground">
                        Add more listing slots if your plan limit is not enough.
                      </span>
                      <span className="mt-3 grid max-w-36 gap-1 text-sm">
                        <span className="font-medium">How many slots?</span>
                        <input
                          type="number"
                          min={1}
                          max={25}
                          value={extraPropertyQuantity}
                          disabled={!includeExtraProperty}
                          onChange={(event) =>
                            setExtraPropertyQuantity(Math.max(1, Number(event.target.value) || 1))
                          }
                          className="h-10 rounded-lg border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
                        />
                      </span>
                      <span className="mt-2 block font-semibold">
                        {extraPropertyUnitAmount
                          ? `${formatInr(extraPropertyUnitAmount)} per slot`
                          : "Paid plans only"}
                      </span>
                    </span>
                  </span>
                </label>
              </div>

              <div className="rounded-xl border bg-muted/40 p-4">
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-muted-foreground">Plan invoice</span>
                  <span className="font-semibold">{formatInr(invoiceAmount)}</span>
                </div>
                {addOnAmount > 0 ? (
                  <div className="mt-2 flex items-center justify-between gap-3 text-sm">
                    <span className="text-muted-foreground">Add-ons to pay separately</span>
                    <span className="font-semibold">{formatInr(addOnAmount)}</span>
                  </div>
                ) : null}
                <div className="mt-3 border-t pt-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-semibold">Plan payment now</span>
                    <span className="text-xl font-semibold">{formatInr(invoiceAmount)}</span>
                  </div>
                <p className="mt-2 text-xs leading-5 text-muted-foreground">
                    This button opens Razorpay for the plan. Use the add-on Pay buttons below for PG Verification Inspection and Extra Property Slot.
                </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col-reverse gap-3 border-t p-5 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" onClick={() => setCheckoutOpen(false)}>
                Cancel
              </Button>
              <SubmitButton disabled={requestDisabled || isRazorpayPending} label="Pay with Razorpay" />
            </div>
          </section>
        </div>
      ) : null}
    </form>
  );
}
