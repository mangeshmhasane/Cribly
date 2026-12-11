import {
  isOwnerPackagePlan,
  ownerPackagePlanConfig,
  type OwnerPackagePlan,
} from "@/features/owner/packages/package-plans";

export type OwnerLeadAccessInput = {
  plan: string;
  planExpiresAt: Date | null;
  whatsappLeadAccess: boolean;
};

function normalizePlan(plan: string): OwnerPackagePlan {
  return isOwnerPackagePlan(plan) ? plan : "FREE";
}

export function getOwnerPublicLeadAccess(owner: OwnerLeadAccessInput, now = new Date()) {
  const plan = normalizePlan(owner.plan);
  const config = ownerPackagePlanConfig[plan];
  const isPaidPlanActive =
    plan !== "FREE" && (!owner.planExpiresAt || owner.planExpiresAt.getTime() >= now.getTime());

  return {
    canRequestCallback: isPaidPlanActive && config.callbackAccess,
    canRequestWhatsApp:
      isPaidPlanActive && owner.whatsappLeadAccess && config.whatsappLeadAccess,
  };
}
