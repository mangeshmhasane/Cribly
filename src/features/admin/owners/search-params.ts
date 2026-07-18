import type { AccountStatus, OwnerPlan, OwnerVerificationStatus } from "@prisma/client";

export type AdminOwnerSearchParamsInput = Record<
  string,
  string | string[] | undefined
>;

export type AdminOwnerFilters = {
  q?: string;
  verificationStatus?: OwnerVerificationStatus;
  plan?: OwnerPlan;
  accountStatus?: AccountStatus;
};

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function cleanText(value: string | undefined) {
  const trimmed = value?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : undefined;
}

const verificationStatuses = [
  "PENDING",
  "UNDER_REVIEW",
  "VERIFIED",
  "REJECTED",
  "SUSPENDED",
] as const;

const ownerPlans = ["FREE", "STARTER", "GROWTH", "PREMIUM", "ENTERPRISE"] as const;
const accountStatuses = ["ACTIVE", "INACTIVE", "SUSPENDED"] as const;

export function parseAdminOwnerFilters(
  input: AdminOwnerSearchParamsInput,
): AdminOwnerFilters {
  const verificationStatus = cleanText(firstValue(input.verificationStatus));
  const plan = cleanText(firstValue(input.plan));
  const accountStatus = cleanText(firstValue(input.accountStatus));

  return {
    q: cleanText(firstValue(input.q)),
    verificationStatus:
      verificationStatus &&
      verificationStatuses.includes(
        verificationStatus as (typeof verificationStatuses)[number],
      )
        ? (verificationStatus as OwnerVerificationStatus)
        : undefined,
    plan:
      plan && ownerPlans.includes(plan as (typeof ownerPlans)[number])
        ? (plan as OwnerPlan)
        : undefined,
    accountStatus:
      accountStatus &&
      accountStatuses.includes(accountStatus as (typeof accountStatuses)[number])
        ? (accountStatus as AccountStatus)
        : undefined,
  };
}

export const adminOwnerVerificationStatusOptions = verificationStatuses;
export const adminOwnerPlanOptions = ownerPlans;
export const adminOwnerAccountStatusOptions = accountStatuses;
