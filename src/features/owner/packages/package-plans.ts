export const ownerPackagePlans = ["FREE", "STARTER", "GROWTH", "PREMIUM"] as const;

export type OwnerPackagePlan = (typeof ownerPackagePlans)[number];

export const ownerPackagePlanLabels: Record<OwnerPackagePlan, string> = {
  FREE: "Free",
  STARTER: "Starter",
  GROWTH: "Growth",
  PREMIUM: "Premium",
};

export const ownerPackagePlanConfig: Record<
  OwnerPackagePlan,
  {
    propertyLimit: number;
    whatsappLeadAccess: boolean;
    leadExportAccess: boolean;
    highlight: string;
    description: string;
  }
> = {
  FREE: {
    propertyLimit: 1,
    whatsappLeadAccess: false,
    leadExportAccess: false,
    highlight: "For first listing",
    description: "Start with one listing and basic lead management.",
  },
  STARTER: {
    propertyLimit: 3,
    whatsappLeadAccess: false,
    leadExportAccess: false,
    highlight: "For small owners",
    description: "Manage a small set of active PG or hostel listings.",
  },
  GROWTH: {
    propertyLimit: 10,
    whatsappLeadAccess: true,
    leadExportAccess: true,
    highlight: "Best for growing supply",
    description: "Unlock WhatsApp leads and CSV export for faster follow-up.",
  },
  PREMIUM: {
    propertyLimit: 50,
    whatsappLeadAccess: true,
    leadExportAccess: true,
    highlight: "For operators",
    description: "Scale listings with the highest limits and premium lead tools.",
  },
};

export const packageRequestStatusLabels: Record<string, string> = {
  PENDING: "Pending",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  CANCELLED: "Cancelled",
};

export function isOwnerPackagePlan(value: string): value is OwnerPackagePlan {
  return ownerPackagePlans.includes(value as OwnerPackagePlan);
}
