export const ownerPackagePlans = [
  "FREE",
  "STARTER",
  "GROWTH",
  "PREMIUM",
  "ENTERPRISE",
] as const;

export const billingCycles = ["MONTHLY", "QUARTERLY", "HALF_YEARLY", "YEARLY"] as const;

export const discountTypes = ["NONE", "PERCENT", "FIXED"] as const;

export type OwnerPackagePlan = (typeof ownerPackagePlans)[number];
export type BillingCycleValue = (typeof billingCycles)[number];
export type DiscountTypeValue = (typeof discountTypes)[number];

export const ownerPackagePlanLabels: Record<OwnerPackagePlan, string> = {
  FREE: "Free",
  STARTER: "Starter",
  GROWTH: "Growth",
  PREMIUM: "Pro",
  ENTERPRISE: "Enterprise",
};

export const billingCycleLabels: Record<BillingCycleValue, string> = {
  MONTHLY: "Monthly",
  QUARTERLY: "Quarterly",
  HALF_YEARLY: "6 months",
  YEARLY: "Yearly",
};

export const billingCycleMonths: Record<BillingCycleValue, number> = {
  MONTHLY: 1,
  QUARTERLY: 3,
  HALF_YEARLY: 6,
  YEARLY: 12,
};

export const ownerPackagePlanConfig: Record<
  OwnerPackagePlan,
  {
    prices: Record<BillingCycleValue, number>;
    propertyLimit: number;
    dashboardLevel: "Basic" | "Advanced";
    whatsappLeadAccess: boolean;
    callbackAccess: boolean;
    leadExportAccess: boolean;
    listingLeadAccess: boolean;
    criblyLeadAccess: boolean;
    rankingPlacement: boolean;
    mapAccess: boolean;
    supportFromCribly: boolean;
    verifiedByCriblyFee: number | null;
    extraPropertyPrice: number | null;
    highlight: string;
    description: string;
  }
> = {
  FREE: {
    prices: { MONTHLY: 0, QUARTERLY: 0, HALF_YEARLY: 0, YEARLY: 0 },
    propertyLimit: 1,
    dashboardLevel: "Basic",
    whatsappLeadAccess: false,
    callbackAccess: false,
    leadExportAccess: false,
    listingLeadAccess: false,
    criblyLeadAccess: false,
    rankingPlacement: false,
    mapAccess: false,
    supportFromCribly: false,
    verifiedByCriblyFee: 999,
    extraPropertyPrice: null,
    highlight: "Try CRIBLY",
    description: "One listing with basic dashboard access. Best for testing the platform.",
  },
  STARTER: {
    prices: { MONTHLY: 999, QUARTERLY: 2999, HALF_YEARLY: 5999, YEARLY: 11999 },
    propertyLimit: 1,
    dashboardLevel: "Basic",
    whatsappLeadAccess: false,
    callbackAccess: false,
    leadExportAccess: false,
    listingLeadAccess: false,
    criblyLeadAccess: false,
    rankingPlacement: false,
    mapAccess: true,
    supportFromCribly: true,
    verifiedByCriblyFee: 999,
    extraPropertyPrice: 699,
    highlight: "For one verified listing",
    description: "Adds map visibility, CRIBLY support, and verification support for one PG.",
  },
  GROWTH: {
    prices: { MONTHLY: 1999, QUARTERLY: 5999, HALF_YEARLY: 11999, YEARLY: 23999 },
    propertyLimit: 1,
    dashboardLevel: "Advanced",
    whatsappLeadAccess: true,
    callbackAccess: true,
    leadExportAccess: true,
    listingLeadAccess: true,
    criblyLeadAccess: true,
    rankingPlacement: false,
    mapAccess: true,
    supportFromCribly: true,
    verifiedByCriblyFee: 999,
    extraPropertyPrice: 1499,
    highlight: "Best for lead conversion",
    description: "Unlocks viewer leads, CRIBLY leads, WhatsApp/callback access, and advanced dashboard.",
  },
  PREMIUM: {
    prices: { MONTHLY: 3499, QUARTERLY: 10499, HALF_YEARLY: 20999, YEARLY: 41999 },
    propertyLimit: 2,
    dashboardLevel: "Advanced",
    whatsappLeadAccess: true,
    callbackAccess: true,
    leadExportAccess: true,
    listingLeadAccess: true,
    criblyLeadAccess: true,
    rankingPlacement: true,
    mapAccess: true,
    supportFromCribly: true,
    verifiedByCriblyFee: 999,
    extraPropertyPrice: 1499,
    highlight: "For priority growth",
    description: "Adds featured/ranking placement for owners who want more visibility.",
  },
  ENTERPRISE: {
    prices: { MONTHLY: 9999, QUARTERLY: 29999, HALF_YEARLY: 59999, YEARLY: 119999 },
    propertyLimit: 5,
    dashboardLevel: "Advanced",
    whatsappLeadAccess: true,
    callbackAccess: true,
    leadExportAccess: true,
    listingLeadAccess: true,
    criblyLeadAccess: true,
    rankingPlacement: true,
    mapAccess: true,
    supportFromCribly: true,
    verifiedByCriblyFee: 999,
    extraPropertyPrice: 1499,
    highlight: "For multi-property operators",
    description: "Highest base limit with full revenue features for larger PG portfolios.",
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

export function isBillingCycle(value: string): value is BillingCycleValue {
  return billingCycles.includes(value as BillingCycleValue);
}

export function isDiscountType(value: string): value is DiscountTypeValue {
  return discountTypes.includes(value as DiscountTypeValue);
}

export function getPlanPrice(plan: OwnerPackagePlan, billingCycle: BillingCycleValue) {
  return ownerPackagePlanConfig[plan].prices[billingCycle];
}

export function calculateDiscountAmount(
  baseAmount: number,
  discountType: DiscountTypeValue,
  discountValue: number,
) {
  if (discountType === "PERCENT") {
    return Math.min(baseAmount, Math.round((baseAmount * Math.max(discountValue, 0)) / 100));
  }

  if (discountType === "FIXED") {
    return Math.min(baseAmount, Math.max(discountValue, 0));
  }

  return 0;
}

export function calculatePackageAmount(args: {
  plan: OwnerPackagePlan;
  billingCycle: BillingCycleValue;
  discountType?: DiscountTypeValue;
  discountValue?: number;
}) {
  const baseAmount = getPlanPrice(args.plan, args.billingCycle);
  const discountType = args.discountType ?? "NONE";
  const discountValue = args.discountValue ?? 0;
  const discountAmount = calculateDiscountAmount(baseAmount, discountType, discountValue);

  return {
    baseAmount,
    discountAmount,
    finalAmount: Math.max(baseAmount - discountAmount, 0),
  };
}

export function getPlanExpiryDate(startDate: Date, billingCycle: BillingCycleValue) {
  const expiresAt = new Date(startDate);
  expiresAt.setMonth(expiresAt.getMonth() + billingCycleMonths[billingCycle]);
  return expiresAt;
}

export function getOwnerPlanFeatureRows(plan: OwnerPackagePlan) {
  const config = ownerPackagePlanConfig[plan];

  return [
    {
      label: `${config.propertyLimit} active propert${config.propertyLimit === 1 ? "y" : "ies"}`,
      enabled: true,
      helper: "Listing limit included in this plan.",
    },
    {
      label: `${config.dashboardLevel} dashboard`,
      enabled: true,
      helper: "Controls how much analytics and lead context the owner can see.",
    },
    {
      label: "Map visibility",
      enabled: config.mapAccess,
      helper: "Shows location/map actions on public listing views.",
    },
    {
      label: "CRIBLY support",
      enabled: config.supportFromCribly,
      helper: "Support from CRIBLY team for listing and lead follow-up.",
    },
    {
      label: "Viewer and CRIBLY leads",
      enabled: config.listingLeadAccess && config.criblyLeadAccess,
      helper: "Access to enquiry/callback lead flow.",
    },
    {
      label: "WhatsApp and callback access",
      enabled: config.whatsappLeadAccess && config.callbackAccess,
      helper: "Direct high-intent lead contact features.",
    },
    {
      label: "Lead export",
      enabled: config.leadExportAccess,
      helper: "Download leads for offline calling and follow-up.",
    },
    {
      label: "Featured placement",
      enabled: config.rankingPlacement,
      helper: "Improves visibility in relevant listing contexts.",
    },
  ];
}

export function getOwnerPlanActionLabel(args: {
  selectedPlan: OwnerPackagePlan;
  currentPlan: string;
  billingCycle: BillingCycleValue;
  currentBillingCycle: string;
}) {
  if (args.selectedPlan === args.currentPlan && args.billingCycle !== args.currentBillingCycle) {
    return "Request billing-cycle change";
  }

  if (args.selectedPlan === args.currentPlan) {
    return "Request renewal";
  }

  return "Request upgrade";
}

export function getOwnerPlanNotifications(owner: {
  plan: OwnerPackagePlan;
  planExpiresAt?: Date | null;
  pendingPaymentCount?: number;
  pendingPaymentAmount?: number;
}) {
  return getOwnerBillingNotifications(owner).map((notification) => ({
    title: notification.title,
    message: notification.message,
    tone: notification.tone,
  }));
}

export type OwnerBillingNotification = {
  key: string;
  title: string;
  message: string;
  tone: "amber" | "rose" | "blue" | "emerald";
  href: string;
  actionLabel: string;
  priority: "high" | "medium" | "low";
};

export function getOwnerBillingNotifications(owner: {
  plan: OwnerPackagePlan;
  planExpiresAt?: Date | null;
  pendingPaymentCount?: number;
  pendingPaymentAmount?: number;
}) {
  const notifications: OwnerBillingNotification[] = [];
  const now = Date.now();

  if (owner.pendingPaymentCount && owner.pendingPaymentCount > 0) {
    const amountText =
      owner.pendingPaymentAmount && owner.pendingPaymentAmount > 0
        ? ` worth Rs ${owner.pendingPaymentAmount.toLocaleString("en-IN")}`
        : "";

    notifications.push({
      key: "pending-payment",
      title: "Payment pending",
      message: `${owner.pendingPaymentCount} invoice${
        owner.pendingPaymentCount === 1 ? "" : "s"
      }${amountText} awaiting confirmation. Submit payment reference to activate plan access faster.`,
      tone: "amber",
      href: "/owner/payments",
      actionLabel: "Open payments",
      priority: "high",
    });
  }

  if (owner.plan === "FREE") {
    notifications.push({
      key: "activate-paid-plan",
      title: "Activate a paid plan",
      message: "Paid plans unlock map visibility, CRIBLY support, and lead access based on package.",
      tone: "blue",
      href: "/owner/packages#request-package",
      actionLabel: "View plans",
      priority: "medium",
    });
  }

  if (owner.plan === "STARTER") {
    notifications.push({
      key: "upgrade-for-leads",
      title: "Upgrade for leads",
      message: "Growth and above unlock WhatsApp/callback access and CRIBLY lead flow.",
      tone: "blue",
      href: "/owner/packages#request-package",
      actionLabel: "Upgrade plan",
      priority: "low",
    });
  }

  if (owner.plan !== "FREE" && owner.planExpiresAt) {
    const daysLeft = Math.ceil((owner.planExpiresAt.getTime() - now) / 86400000);

    if (daysLeft < 0) {
      notifications.push({
        key: "plan-expired",
        title: "Plan expired",
        message: "Renew the package to keep paid visibility and lead access active.",
        tone: "rose",
        href: "/owner/packages#request-package",
        actionLabel: "Renew now",
        priority: "high",
      });
    } else if (daysLeft <= 15) {
      notifications.push({
        key: "plan-expiring-soon",
        title: "Plan expiring soon",
        message: `${daysLeft} day${daysLeft === 1 ? "" : "s"} left. Renew early to avoid lead access interruption.`,
        tone: "amber",
        href: "/owner/packages#request-package",
        actionLabel: "Renew early",
        priority: "medium",
      });
    }
  }

  return notifications;
}
