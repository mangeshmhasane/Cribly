export const ownerVerificationStatusLabels: Record<string, string> = {
  PENDING: "Pending",
  UNDER_REVIEW: "Under review",
  VERIFIED: "Verified",
  REJECTED: "Rejected",
  SUSPENDED: "Suspended",
};

export const ownerPlanLabels: Record<string, string> = {
  FREE: "Free",
  STARTER: "Starter",
  GROWTH: "Growth",
  PREMIUM: "Pro",
  ENTERPRISE: "Enterprise",
};

export const ownerPlanDefaults: Record<string, number> = {
  FREE: 1,
  STARTER: 1,
  GROWTH: 1,
  PREMIUM: 2,
  ENTERPRISE: 5,
};
