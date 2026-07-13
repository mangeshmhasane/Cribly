export const ownerLeadStatusOptions = [
  "NEW",
  "CONTACTED",
  "VISIT_SCHEDULED",
  "BOOKED",
  "LOST",
  "SPAM",
] as const;

export type OwnerLeadStatus = (typeof ownerLeadStatusOptions)[number];

export const ownerLeadStatusLabels: Record<OwnerLeadStatus, string> = {
  NEW: "New",
  CONTACTED: "Contacted",
  VISIT_SCHEDULED: "Visit scheduled",
  BOOKED: "Booked",
  LOST: "Lost",
  SPAM: "Spam",
};

export const leadTypeLabels: Record<string, string> = {
  PROPERTY_INQUIRY: "Property inquiry",
  CALLBACK_REQUEST: "Callback request",
  REQUEST_PG: "Request PG",
  VISIT_REQUEST: "Visit request",
};

export const sharingTypeLabels: Record<string, string> = {
  SINGLE: "Single",
  DOUBLE: "Double",
  TRIPLE: "Triple",
  FOUR_SHARING: "4 sharing",
  FOUR_PLUS: "4+ sharing",
};

export function isOwnerLeadStatus(value: unknown): value is OwnerLeadStatus {
  return (
    typeof value === "string" &&
    ownerLeadStatusOptions.includes(value as OwnerLeadStatus)
  );
}
