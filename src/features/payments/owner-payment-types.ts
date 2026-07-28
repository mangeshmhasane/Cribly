import type { OwnerPurchaseType } from "@prisma/client";

export const ownerPurchaseTypeLabels: Record<OwnerPurchaseType, string> = {
  PLAN: "Plan subscription",
  PG_VERIFICATION: "PG verification",
  EXTRA_PROPERTY: "Extra property slot",
};

export const ownerPurchaseTypeHelpers: Record<OwnerPurchaseType, string> = {
  PLAN: "Activates or renews the selected owner plan.",
  PG_VERIFICATION: "One-time CRIBLY verification inspection payment.",
  EXTRA_PROPERTY: "Adds one listing slot to the active owner package.",
};

export function getOwnerPurchaseTypeLabel(value: OwnerPurchaseType | string | null | undefined) {
  if (!value) {
    return ownerPurchaseTypeLabels.PLAN;
  }

  return ownerPurchaseTypeLabels[value as OwnerPurchaseType] ?? value;
}

export function getOwnerPurchaseTypeHelper(value: OwnerPurchaseType | string | null | undefined) {
  if (!value) {
    return ownerPurchaseTypeHelpers.PLAN;
  }

  return ownerPurchaseTypeHelpers[value as OwnerPurchaseType] ?? "Owner payment invoice.";
}
