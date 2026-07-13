export const adminLeadStatusOptions = [
  "NEW",
  "ASSIGNED",
  "CONTACTED",
  "VISIT_SCHEDULED",
  "BOOKED",
  "CONVERTED",
  "LOST",
  "CLOSED",
  "SPAM",
] as const;

export type AdminLeadStatus = (typeof adminLeadStatusOptions)[number];

export const adminLeadStatusLabels: Record<AdminLeadStatus, string> = {
  NEW: "New",
  ASSIGNED: "Assigned",
  CONTACTED: "Contacted",
  VISIT_SCHEDULED: "Visit scheduled",
  BOOKED: "Booked",
  CONVERTED: "Converted",
  LOST: "Lost",
  CLOSED: "Closed",
  SPAM: "Spam",
};

export const leadTypeLabels: Record<string, string> = {
  PROPERTY_INQUIRY: "Property inquiry",
  CALLBACK_REQUEST: "Callback request",
  REQUEST_PG: "Request PG",
  VISIT_REQUEST: "Visit request",
};
