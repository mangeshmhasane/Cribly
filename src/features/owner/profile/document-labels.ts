export const ownerDocumentTypeLabels: Record<string, string> = {
  ID_PROOF: "ID proof",
  ADDRESS_PROOF: "Address proof",
  BUSINESS_PROOF: "Business proof",
  PROPERTY_PROOF: "Property proof",
  OTHER: "Other document",
};

export const ownerDocumentStatusLabels: Record<string, string> = {
  PENDING: "Pending review",
  APPROVED: "Approved",
  REJECTED: "Rejected",
};

export const ownerDocumentTypeOptions = [
  "ID_PROOF",
  "ADDRESS_PROOF",
  "BUSINESS_PROOF",
  "PROPERTY_PROOF",
  "OTHER",
] as const;

export const requiredOwnerDocumentTypes = ["ID_PROOF", "ADDRESS_PROOF", "PROPERTY_PROOF"] as const;

export const ownerDocumentStatusOptions = ["PENDING", "APPROVED", "REJECTED"] as const;
