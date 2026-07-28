import type { SupportTicketPriority, SupportTicketStatus } from "@prisma/client";

const prioritySlaHours: Record<SupportTicketPriority, number> = {
  LOW: 48,
  MEDIUM: 24,
  HIGH: 8,
  URGENT: 2,
};

function formatDuration(milliseconds: number) {
  const totalMinutes = Math.max(1, Math.round(milliseconds / 60000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours <= 0) {
    return `${minutes}m`;
  }

  if (minutes === 0) {
    return `${hours}h`;
  }

  return `${hours}h ${minutes}m`;
}

export function getSupportSlaState(
  priority: SupportTicketPriority,
  status: SupportTicketStatus,
  updatedAt: Date,
  now = new Date(),
) {
  if (status === "RESOLVED" || status === "CLOSED") {
    return {
      label: "SLA complete",
      helper: "Ticket is resolved",
      tone: "emerald",
      dueAt: null,
    } as const;
  }

  if (status === "WAITING_ON_USER" || status === "WAITING_ON_OWNER") {
    return {
      label: "SLA paused",
      helper: "Waiting for requester",
      tone: "slate",
      dueAt: null,
    } as const;
  }

  const dueAt = new Date(updatedAt.getTime() + prioritySlaHours[priority] * 60 * 60 * 1000);
  const remaining = dueAt.getTime() - now.getTime();

  if (remaining <= 0) {
    return {
      label: "Overdue",
      helper: `${formatDuration(Math.abs(remaining))} late`,
      tone: "rose",
      dueAt,
    } as const;
  }

  if (remaining <= 60 * 60 * 1000) {
    return {
      label: "Due soon",
      helper: `${formatDuration(remaining)} left`,
      tone: "amber",
      dueAt,
    } as const;
  }

  return {
    label: "On track",
    helper: `${formatDuration(remaining)} left`,
    tone: "blue",
    dueAt,
  } as const;
}
