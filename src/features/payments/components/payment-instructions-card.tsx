import {
  BadgeIndianRupee,
  Building2,
  Headphones,
  Landmark,
  QrCode,
  Wallet,
} from "lucide-react";
import type { PlatformPaymentInstructions } from "@/features/payments/platform-payment-settings";
import { formatDate } from "@/lib/format";

function FieldValue({ label, value }: { label: string; value: string | null }) {
  if (!value) {
    return null;
  }

  return (
    <div className="rounded-lg border bg-background p-3">
      <p className="text-xs font-medium uppercase tracking-normal text-muted-foreground">{label}</p>
      <p className="mt-1 break-words text-sm font-semibold">{value}</p>
    </div>
  );
}

export function PaymentInstructionsCard({
  instructions,
  title = "How to pay CRIBLY",
  description = "Use the details below, then submit your UTR/reference number for admin verification.",
}: {
  instructions: PlatformPaymentInstructions;
  title?: string;
  description?: string;
}) {
  const hasBankDetails =
    instructions.accountName ||
    instructions.bankName ||
    instructions.accountNumber ||
    instructions.ifscCode ||
    instructions.branchName;

  return (
    <section className="rounded-lg border bg-card p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
            <BadgeIndianRupee className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-lg font-semibold tracking-normal">{title}</h2>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">{description}</p>
          </div>
        </div>
        {instructions.updatedAt ? (
          <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-muted-foreground">
            Updated {formatDate(instructions.updatedAt)}
          </span>
        ) : null}
      </div>

      {instructions.instructions ? (
        <p className="mt-4 rounded-lg bg-blue-50 p-3 text-sm leading-6 text-blue-950">
          {instructions.instructions}
        </p>
      ) : null}

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="rounded-lg border bg-background p-4">
          <div className="flex items-center gap-2">
            <Wallet className="h-5 w-5 text-purple-600" aria-hidden="true" />
            <p className="font-semibold">UPI</p>
          </div>
          <div className="mt-3">
            <FieldValue label="UPI ID" value={instructions.upiId} />
          </div>
        </div>

        <div className="rounded-lg border bg-background p-4 lg:col-span-2">
          <div className="flex items-center gap-2">
            <Landmark className="h-5 w-5 text-blue-600" aria-hidden="true" />
            <p className="font-semibold">Bank transfer</p>
          </div>
          {hasBankDetails ? (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <FieldValue label="Account name" value={instructions.accountName} />
              <FieldValue label="Bank" value={instructions.bankName} />
              <FieldValue label="Account number" value={instructions.accountNumber} />
              <FieldValue label="IFSC" value={instructions.ifscCode} />
              <FieldValue label="Branch" value={instructions.branchName} />
            </div>
          ) : (
            <p className="mt-3 text-sm text-muted-foreground">
              Bank details are not configured yet. Use UPI or contact CRIBLY support.
            </p>
          )}
        </div>
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-3">
        {instructions.paymentQrUrl ? (
          <a
            href={instructions.paymentQrUrl}
            target="_blank"
            rel="noreferrer"
            className="flex items-start gap-3 rounded-lg border bg-background p-3 text-sm hover:border-primary/50"
          >
            <QrCode className="mt-0.5 h-5 w-5 shrink-0 text-slate-700" aria-hidden="true" />
            <span>
              <span className="block font-semibold">Open payment QR</span>
              <span className="mt-1 block text-muted-foreground">Use only official CRIBLY QR details.</span>
            </span>
          </a>
        ) : null}
        {instructions.cashInstructions ? (
          <div className="flex items-start gap-3 rounded-lg border bg-background p-3 text-sm">
            <Building2 className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
            <span>
              <span className="block font-semibold">Cash payment</span>
              <span className="mt-1 block text-muted-foreground">{instructions.cashInstructions}</span>
            </span>
          </div>
        ) : null}
        {instructions.supportPhone || instructions.supportEmail ? (
          <div className="flex items-start gap-3 rounded-lg border bg-background p-3 text-sm">
            <Headphones className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
            <span>
              <span className="block font-semibold">Need help?</span>
              <span className="mt-1 block text-muted-foreground">
                {instructions.supportPhone ?? instructions.supportEmail}
              </span>
            </span>
          </div>
        ) : null}
      </div>
    </section>
  );
}
