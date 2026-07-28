import type {
  SupportTicketCategory,
  SupportTicketPriority,
  SupportTicketStatus,
} from "@prisma/client";

export const supportEmail = "contact@cribly.in";

export const supportTicketStatuses = [
  "OPEN",
  "IN_PROGRESS",
  "WAITING_ON_USER",
  "WAITING_ON_OWNER",
  "RESOLVED",
  "CLOSED",
] as const satisfies readonly SupportTicketStatus[];

export const supportTicketPriorities = [
  "LOW",
  "MEDIUM",
  "HIGH",
  "URGENT",
] as const satisfies readonly SupportTicketPriority[];

export const supportTicketCategories = [
  "GENERAL",
  "ACCOUNT",
  "PROPERTY_LISTING",
  "KYC",
  "LEADS",
  "PAYMENT",
  "PACKAGE",
  "SAFETY",
  "TECHNICAL",
  "OTHER",
] as const satisfies readonly SupportTicketCategory[];

export const supportTicketStatusLabels: Record<SupportTicketStatus, string> = {
  OPEN: "Open",
  IN_PROGRESS: "In progress",
  WAITING_ON_USER: "Waiting on user",
  WAITING_ON_OWNER: "Waiting on owner",
  RESOLVED: "Resolved",
  CLOSED: "Closed",
};

export const supportTicketPriorityLabels: Record<SupportTicketPriority, string> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
  URGENT: "Urgent",
};

export const supportTicketCategoryLabels: Record<SupportTicketCategory, string> = {
  GENERAL: "General",
  ACCOUNT: "Account",
  PROPERTY_LISTING: "Property listing",
  KYC: "KYC",
  LEADS: "Leads",
  PAYMENT: "Payment",
  PACKAGE: "Package",
  SAFETY: "Safety",
  TECHNICAL: "Technical",
  OTHER: "Other",
};

export function isClosedSupportStatus(status: SupportTicketStatus) {
  return status === "RESOLVED" || status === "CLOSED";
}
