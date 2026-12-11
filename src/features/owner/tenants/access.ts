import type { OwnerPlan } from "@prisma/client";

import { ownerPackagePlanLabels } from "@/features/owner/packages/package-plans";

type TenantAccessOwner = {
  plan: OwnerPlan;
  planExpiresAt?: Date | null;
};

const tenantLimits: Record<OwnerPlan, number> = {
  FREE: 0,
  STARTER: 25,
  GROWTH: 100,
  PREMIUM: 250,
  ENTERPRISE: 1000,
};

export function getTenantFeatureAccess(owner: TenantAccessOwner, now = new Date()) {
  const isPaidPlan = owner.plan !== "FREE";
  const isExpired = Boolean(owner.planExpiresAt && owner.planExpiresAt.getTime() < now.getTime());
  const enabled = isPaidPlan && !isExpired;

  return {
    enabled,
    plan: owner.plan,
    planLabel: ownerPackagePlanLabels[owner.plan],
    tenantLimit: tenantLimits[owner.plan],
    documentsEnabled: enabled && owner.plan !== "STARTER",
    searchFiltersEnabled: enabled,
    rentNotificationsEnabled: enabled,
    reason: !isPaidPlan
      ? "Tenant management is available from Starter plan."
      : isExpired
        ? "Your paid plan has expired. Renew to restore tenant management."
        : "Tenant management is active for your plan.",
  };
}
