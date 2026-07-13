import type { LeadStatus, LeadType } from "@prisma/client";

export const requestTypeLabels: Record<LeadType, string> = {
  PROPERTY_INQUIRY: "Property inquiry",
  CALLBACK_REQUEST: "Callback request",
  REQUEST_PG: "PG help request",
  VISIT_REQUEST: "Visit request",
};

export type UserRequestStatusView = {
  label: string;
  description: string;
  progress: number;
  tone: "info" | "success" | "closed";
};

export function getUserRequestStatusView(status: LeadStatus): UserRequestStatusView {
  switch (status) {
    case "NEW":
      return {
        label: "Submitted",
        description: "We have received your request.",
        progress: 25,
        tone: "info",
      };
    case "ASSIGNED":
      return {
        label: "In review",
        description: "Our team is checking suitable PG options.",
        progress: 45,
        tone: "info",
      };
    case "CONTACTED":
      return {
        label: "Contacted",
        description: "Our team has contacted you for the next step.",
        progress: 65,
        tone: "info",
      };
    case "VISIT_SCHEDULED":
      return {
        label: "Visit scheduled",
        description: "A property visit is being arranged.",
        progress: 80,
        tone: "info",
      };
    case "BOOKED":
    case "CONVERTED":
      return {
        label: "Completed",
        description: "This request has been completed.",
        progress: 100,
        tone: "success",
      };
    case "LOST":
    case "CLOSED":
    case "SPAM":
      return {
        label: "Closed",
        description: "This request is closed.",
        progress: 100,
        tone: "closed",
      };
  }
}
