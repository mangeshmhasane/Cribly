import type { TenantRentStatus } from "@prisma/client";

type DecimalLike = {
  toNumber?: () => number;
  toString: () => string;
};

export function decimalToNumber(value: DecimalLike | number | string | null | undefined) {
  if (value === null || value === undefined) {
    return null;
  }

  if (typeof value === "number") {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  if (typeof value.toNumber === "function") {
    return value.toNumber();
  }

  const parsed = Number(value.toString());
  return Number.isFinite(parsed) ? parsed : null;
}

export function getCurrentRentPeriod(now = new Date(), rentCycleDay = 1) {
  const day = Math.min(Math.max(rentCycleDay, 1), 28);
  const currentMonthDue = new Date(now.getFullYear(), now.getMonth(), day);
  const periodStart =
    now >= currentMonthDue
      ? currentMonthDue
      : new Date(now.getFullYear(), now.getMonth() - 1, day);
  const periodEnd = new Date(periodStart.getFullYear(), periodStart.getMonth() + 1, day - 1);
  const dueDate = new Date(periodStart.getFullYear(), periodStart.getMonth() + 1, day);

  return {
    periodStart,
    periodEnd,
    dueDate,
    label: periodStart.toLocaleString("en-IN", {
      month: "short",
      year: "numeric",
    }),
  };
}

export function getTenantRentStatus(args: {
  status?: TenantRentStatus | null;
  dueDate: Date;
  paidAt?: Date | null;
  now?: Date;
}) {
  if (args.status === "PAID" || args.paidAt) {
    return {
      label: "Paid",
      tone: "emerald" as const,
    };
  }

  if (args.status === "PARTIAL") {
    return {
      label: "Partially paid",
      tone: "amber" as const,
    };
  }

  if (args.status === "WAIVED") {
    return {
      label: "Waived",
      tone: "slate" as const,
    };
  }

  const now = args.now ?? new Date();
  const daysLeft = Math.ceil((args.dueDate.getTime() - now.getTime()) / 86400000);

  if (daysLeft < 0) {
    const overdueDays = Math.abs(daysLeft);

    return {
      label: `Overdue by ${overdueDays} day${overdueDays === 1 ? "" : "s"}`,
      tone: "rose" as const,
    };
  }

  if (daysLeft === 0) {
    return {
      label: "Due today",
      tone: "amber" as const,
    };
  }

  if (daysLeft <= 3) {
    return {
      label: `Due in ${daysLeft} day${daysLeft === 1 ? "" : "s"}`,
      tone: "amber" as const,
    };
  }

  return {
    label: `Due in ${daysLeft} days`,
    tone: "blue" as const,
  };
}
