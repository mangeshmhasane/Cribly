import type {
  BillingCycle,
  OwnerPaymentStatus,
  OwnerPlan,
  PaymentProvider,
} from "@prisma/client";

export type AdminPaymentSearchParamsInput = Record<string, string | string[] | undefined>;

export type AdminPaymentFilters = {
  q?: string;
  status?: OwnerPaymentStatus;
  plan?: OwnerPlan;
  billingCycle?: BillingCycle;
  provider?: PaymentProvider;
  from?: string;
  to?: string;
};

const paymentStatuses = ["PENDING", "PAID", "FAILED", "CANCELLED", "EXPIRED"] as const;
const ownerPlans = ["FREE", "STARTER", "GROWTH", "PREMIUM", "ENTERPRISE"] as const;
const billingCycles = ["MONTHLY", "QUARTERLY", "HALF_YEARLY", "YEARLY"] as const;
const paymentProviders = ["MANUAL", "RAZORPAY"] as const;

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function cleanText(value: string | undefined) {
  const trimmed = value?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : undefined;
}

function cleanDate(value: string | undefined) {
  const cleaned = cleanText(value);

  if (!cleaned || !/^\d{4}-\d{2}-\d{2}$/.test(cleaned)) {
    return undefined;
  }

  const date = new Date(`${cleaned}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ? undefined : cleaned;
}

export function parseAdminPaymentFilters(
  input: AdminPaymentSearchParamsInput,
): AdminPaymentFilters {
  const status = cleanText(firstValue(input.status));
  const plan = cleanText(firstValue(input.plan));
  const billingCycle = cleanText(firstValue(input.billingCycle));
  const provider = cleanText(firstValue(input.provider));

  return {
    q: cleanText(firstValue(input.q)),
    status:
      status && paymentStatuses.includes(status as (typeof paymentStatuses)[number])
        ? (status as OwnerPaymentStatus)
        : undefined,
    plan:
      plan && ownerPlans.includes(plan as (typeof ownerPlans)[number])
        ? (plan as OwnerPlan)
        : undefined,
    billingCycle:
      billingCycle && billingCycles.includes(billingCycle as (typeof billingCycles)[number])
        ? (billingCycle as BillingCycle)
        : undefined,
    provider:
      provider && paymentProviders.includes(provider as (typeof paymentProviders)[number])
        ? (provider as PaymentProvider)
        : undefined,
    from: cleanDate(firstValue(input.from)),
    to: cleanDate(firstValue(input.to)),
  };
}

export const adminPaymentStatusOptions = paymentStatuses;
export const adminPaymentPlanOptions = ownerPlans;
export const adminPaymentBillingCycleOptions = billingCycles;
export const adminPaymentProviderOptions = paymentProviders;
