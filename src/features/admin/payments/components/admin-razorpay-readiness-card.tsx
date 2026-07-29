import { CheckCircle2, CircleAlert, KeyRound, Webhook } from "lucide-react";
import { getRazorpayReadiness } from "@/features/payments/razorpay";

type ReadinessRowProps = {
  label: string;
  ready: boolean;
  helper: string;
};

function ReadinessRow({ label, ready, helper }: ReadinessRowProps) {
  return (
    <div className="flex items-start gap-3 rounded-lg border bg-background p-3">
      <span
        className={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
          ready ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
        }`}
      >
        {ready ? <CheckCircle2 className="h-4 w-4" /> : <CircleAlert className="h-4 w-4" />}
      </span>
      <span>
        <span className="block text-sm font-semibold">{label}</span>
        <span className="mt-0.5 block text-xs leading-5 text-muted-foreground">{helper}</span>
      </span>
    </div>
  );
}

export function AdminRazorpayReadinessCard() {
  const readiness = getRazorpayReadiness();

  return (
    <div className="grid gap-4">
      <div className="grid gap-3 md:grid-cols-3">
        <ReadinessRow
          label="Key ID"
          ready={readiness.hasKeyId}
          helper="Set RAZORPAY_KEY_ID in deployment environment."
        />
        <ReadinessRow
          label="Key secret"
          ready={readiness.hasKeySecret}
          helper="Set RAZORPAY_KEY_SECRET securely. Do not expose it in UI."
        />
        <ReadinessRow
          label="Webhook secret"
          ready={readiness.hasWebhookSecret}
          helper="Set RAZORPAY_WEBHOOK_SECRET for server-to-server verification."
        />
      </div>

      <div className="grid gap-3 rounded-lg border bg-background p-4 text-sm">
        <div className="flex items-start gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
            <Webhook className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="font-semibold">Webhook endpoint</p>
            <p className="mt-1 break-all rounded-md bg-muted px-3 py-2 font-mono text-xs">
              /api/razorpay/webhook
            </p>
            <p className="mt-2 text-xs leading-5 text-muted-foreground">
              In Razorpay Dashboard, add this path with your live domain, for example
              https://cribly.in/api/razorpay/webhook. Enable payment captured and payment failed events.
            </p>
          </div>
        </div>
      </div>

      <div
        className={`flex items-start gap-3 rounded-lg border p-4 text-sm ${
          readiness.fullyReady
            ? "border-emerald-200 bg-emerald-50 text-emerald-950"
            : "border-amber-200 bg-amber-50 text-amber-950"
        }`}
      >
        <KeyRound className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <div>
          <p className="font-semibold">
            {readiness.fullyReady ? "Razorpay automation is ready" : "Razorpay automation is not fully configured"}
          </p>
          <p className="mt-1 opacity-80">
            {readiness.fullyReady
              ? "Owners can pay online, and webhook events can verify payments even if the browser closes."
              : "Owners cannot complete online payments until checkout keys and webhook secret are configured."}
          </p>
        </div>
      </div>
    </div>
  );
}
