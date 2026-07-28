export type PropertyReviewChecklistInput = {
  title: string;
  description: string | null;
  city: string;
  locality: string;
  address: string;
  landmark?: string | null;
  pincode?: string | null;
  contactName: string | null;
  contactPhone: string | null;
  minPriceNumber: number | null;
  maxPriceNumber?: number | null;
  depositAmountNumber: number | null;
  maintenanceAmountNumber: number | null;
  availableBeds: number | null;
  owner: {
    verificationStatus: string;
    contactName?: string | null;
    contactPhone: string | null;
    user: {
      phone: string | null;
    };
  };
  images: Array<unknown>;
  roomTypes: Array<{
    monthlyRentNumber: number | null;
  }>;
  amenities: Array<unknown>;
  rules: Array<unknown>;
};

export type PropertyReviewChecklistItem = {
  key: string;
  label: string;
  ok: boolean;
  severity: "required" | "recommended";
  ownerFix: string;
  adminHelper: string;
};

export function getPropertyReviewChecklist(
  property: PropertyReviewChecklistInput,
): PropertyReviewChecklistItem[] {
  const hasRent =
    property.minPriceNumber !== null ||
    property.maxPriceNumber !== null ||
    property.roomTypes.some((roomType) => roomType.monthlyRentNumber !== null);
  const hasContact = Boolean(
    property.contactPhone || property.owner.contactPhone || property.owner.user.phone,
  );

  return [
    {
      key: "owner-verification",
      label: "Owner verification",
      ok: property.owner.verificationStatus === "VERIFIED",
      severity: "required",
      ownerFix: "Complete owner KYC and wait for CRIBLY admin verification.",
      adminHelper: "Owner must be verified before the listing can carry strong trust signals.",
    },
    {
      key: "address",
      label: "Address completeness",
      ok: Boolean(property.address && property.locality && property.city),
      severity: "required",
      ownerFix: "Add complete address, locality, and city.",
      adminHelper: "Address, locality, and city should be clear enough for seekers and map intent.",
    },
    {
      key: "pricing",
      label: "Rent transparency",
      ok: hasRent,
      severity: "required",
      ownerFix: "Add rent for at least one room type or property rent range.",
      adminHelper: "At least one rent value should be visible through property pricing or room types.",
    },
    {
      key: "room-options",
      label: "Room options",
      ok: property.roomTypes.length > 0,
      severity: "required",
      ownerFix: "Add at least one room sharing option with rent.",
      adminHelper: "Room sharing and rent options are needed before approval.",
    },
    {
      key: "photos",
      label: "Photos",
      ok: property.images.length >= 3,
      severity: "required",
      ownerFix: "Upload at least 3 clear photos of rooms, building, and common areas.",
      adminHelper: "Prefer at least 3 real property photos before approval.",
    },
    {
      key: "contact",
      label: "Contact details",
      ok: hasContact,
      severity: "required",
      ownerFix: "Add a valid owner/property contact number.",
      adminHelper: "Admin needs a valid owner/property contact path.",
    },
    {
      key: "charges",
      label: "Deposit and charges",
      ok: property.depositAmountNumber !== null || property.maintenanceAmountNumber !== null,
      severity: "recommended",
      ownerFix: "Add deposit, maintenance, electricity, or food charge details.",
      adminHelper: "Charges should be understandable to avoid seeker confusion.",
    },
    {
      key: "amenities",
      label: "Amenities and services",
      ok: property.amenities.length > 0,
      severity: "recommended",
      ownerFix: "Select available amenities and services.",
      adminHelper: "Relevant amenities/services should be selected by owner.",
    },
    {
      key: "rules",
      label: "Property rules",
      ok: property.rules.length > 0,
      severity: "recommended",
      ownerFix: "Add property rules such as visitors, smoking, pets, or curfew.",
      adminHelper: "House rules should be visible for seeker trust.",
    },
    {
      key: "description",
      label: "Description quality",
      ok: Boolean(property.description && property.description.trim().length >= 40),
      severity: "recommended",
      ownerFix: "Write a short description covering stay quality, location, rooms, and services.",
      adminHelper: "A useful description reduces repeated seeker questions.",
    },
  ];
}

export function getPropertyReviewSummary(items: PropertyReviewChecklistItem[]) {
  const requiredItems = items.filter((item) => item.severity === "required");
  const requiredPassed = requiredItems.filter((item) => item.ok).length;
  const passed = items.filter((item) => item.ok).length;

  return {
    passed,
    total: items.length,
    requiredPassed,
    requiredTotal: requiredItems.length,
    requiredIssues: requiredItems.filter((item) => !item.ok),
    recommendedIssues: items.filter((item) => !item.ok && item.severity === "recommended"),
    canApprove: requiredPassed === requiredItems.length,
  };
}

export function buildPropertyCorrectionNote(items: PropertyReviewChecklistItem[]) {
  const summary = getPropertyReviewSummary(items);
  const issues = [...summary.requiredIssues, ...summary.recommendedIssues];

  if (issues.length === 0) {
    return "Listing looks ready for approval. Keep rent, photos, availability, amenities, and contact details updated.";
  }

  return [
    "Please update the following before approval:",
    ...issues.map((item, index) => `${index + 1}. ${item.ownerFix}`),
  ].join("\n");
}
