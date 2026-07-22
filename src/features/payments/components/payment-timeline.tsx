import {
  CalendarClock,
  CheckCircle2,
  CircleDashed,
  ReceiptText,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

type TimelinePayment = {
  status: string;
  createdAt: Date;
  paymentSubmittedAt: Date | null;
  paidAt: Date | null;
  expiresAt: Date | null;
  paymentReference: string | null;
  adminNote?: string | null;
};

type PaymentTimelineEvent = {
  label: string;
  helper: string;
  date: Date | null;
  tone: "blue" | "amber" | "emerald" | "rose" | "slate";
  icon: LucideIcon;
};

function buildPaymentTimeline(payment: TimelinePayment) {
  const events: PaymentTimelineEvent[] = [
    {
      label: "Invoice created",
      helper: "Payment request generated",
      date: payment.createdAt,
      tone: "blue",
      icon: ReceiptText,
    },
  ];

  if (payment.paymentSubmittedAt) {
    events.push({
      label: "Reference submitted",
      helper: payment.paymentReference ?? "Owner submitted payment proof",
      date: payment.paymentSubmittedAt,
      tone: "amber",
      icon: CalendarClock,
    });
  }

  if (payment.paidAt) {
    events.push({
      label: "Payment verified",
      helper: payment.adminNote ?? "Plan activated by CRIBLY admin",
      date: payment.paidAt,
      tone: "emerald",
      icon: CheckCircle2,
    });
  } else if (["FAILED", "CANCELLED", "EXPIRED"].includes(payment.status)) {
    events.push({
      label: payment.status.charAt(0) + payment.status.slice(1).toLowerCase(),
      helper: payment.adminNote ?? "Payment was closed by admin",
      date: payment.paymentSubmittedAt ?? payment.createdAt,
      tone: "rose",
      icon: XCircle,
    });
  } else {
    events.push({
      label: "Awaiting admin verification",
      helper: "CRIBLY team will verify the reference",
      date: null,
      tone: "slate",
      icon: CircleDashed,
    });
  }

  if (payment.expiresAt && payment.status === "PAID") {
    events.push({
      label: "Plan expiry",
      helper: "Renew before this date to avoid access interruption",
      date: payment.expiresAt,
      tone: "slate",
      icon: CalendarClock,
    });
  }

  return events;
}

const toneClasses: Record<string, string> = {
  blue: "bg-blue-50 text-blue-700",
  amber: "bg-amber-50 text-amber-700",
  emerald: "bg-emerald-50 text-emerald-700",
  rose: "bg-rose-50 text-rose-700",
  slate: "bg-slate-100 text-slate-700",
};

export function PaymentTimeline({ payment }: { payment: TimelinePayment }) {
  const events = buildPaymentTimeline(payment);

  return (
    <ol className="grid gap-3">
      {events.map((event, index) => {
        const Icon = event.icon;

        return (
          <li key={`${event.label}-${index}`} className="flex gap-3">
            <span
              className={cn(
                "mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
                toneClasses[event.tone],
              )}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-sm font-semibold">{event.label}</span>
              <span className="mt-0.5 block text-xs leading-5 text-muted-foreground">
                {event.helper}
                {event.date ? ` | ${formatDate(event.date)}` : ""}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
