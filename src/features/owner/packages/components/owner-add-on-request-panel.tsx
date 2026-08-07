"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { PlusCircle, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { requestOwnerAddOnPayment } from "@/features/owner/payments/actions";
import { startOwnerRazorpayCheckout } from "@/features/owner/payments/components/owner-razorpay-client";
import { formatInr } from "@/lib/format";
import {
  getOwnerAddOnAmount,
  type OwnerAddOnType,
  type OwnerPackagePlan,
} from "../package-plans";

type OwnerAddOnRequestPanelProps = {
  currentPlan: OwnerPackagePlan;
  pendingAddOnTypes: string[];
  pgVerificationStatus?: string | null;
};

const addOns: Array<{
  type: OwnerAddOnType;
  title: string;
  helper: string;
  icon: typeof ShieldCheck;
  tone: string;
}> = [
  {
    type: "PG_VERIFICATION",
    title: "PG Verification Inspection",
    helper: "One-time CRIBLY inspection payment for a stronger trust badge after verification.",
    icon: ShieldCheck,
    tone: "bg-emerald-50 text-emerald-700",
  },
  {
    type: "EXTRA_PROPERTY",
    title: "Extra Property Slot",
    helper: "Add one more listing slot. The extra slot should follow the active package validity.",
    icon: PlusCircle,
    tone: "bg-blue-50 text-blue-700",
  },
];

export function OwnerAddOnRequestPanel({
  currentPlan,
  pendingAddOnTypes,
  pgVerificationStatus,
}: OwnerAddOnRequestPanelProps) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [isPending, startTransition] = useTransition();

  function payAddOn(formData: FormData) {
    setMessage("");

    startTransition(async () => {
      const result = await requestOwnerAddOnPayment(formData);

      if (!result.ok || !result.paymentId) {
        setMessage(result.message);
        return;
      }

      setMessage("Opening Razorpay checkout...");
      await startOwnerRazorpayCheckout({
        paymentId: result.paymentId,
        onMessage: setMessage,
        onSuccess: () => router.refresh(),
      });
    });
  }

  return (
    <div className="rounded-2xl border bg-card p-5 shadow-sm">
      <p className="text-sm font-semibold text-primary">Add-ons</p>
      <h3 className="mt-1 text-xl font-semibold">Buy extra access when you need it.</h3>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">
        Choose an add-on, pay online through Razorpay, and CRIBLY will activate it after payment confirmation.
      </p>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {addOns.map((addOn) => {
          const Icon = addOn.icon;
          const amount = getOwnerAddOnAmount(currentPlan, addOn.type);
          const hasPendingInvoice = pendingAddOnTypes.includes(addOn.type);
          const hasPgVerification = addOn.type === "PG_VERIFICATION" && Boolean(pgVerificationStatus);
          const disabled = !amount || hasPendingInvoice || hasPgVerification;
          const actionLabel =
            addOn.type === "PG_VERIFICATION" && pgVerificationStatus === "PAID"
              ? "Already purchased"
              : addOn.type === "PG_VERIFICATION" && pgVerificationStatus === "PENDING"
                ? "Payment pending"
                : hasPendingInvoice
                  ? "Payment pending"
                  : "Buy add-on";

          return (
            <article key={addOn.type} className="rounded-2xl border bg-background p-4">
              <div className="flex items-start gap-3">
                <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${addOn.tone}`}>
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <h4 className="font-semibold">{addOn.title}</h4>
                  <p className="mt-1 text-2xl font-semibold">
                    {amount ? formatInr(amount) : "Paid plans only"}
                  </p>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{addOn.helper}</p>
                  <form action={payAddOn} className="mt-4">
                    <input type="hidden" name="addOnType" value={addOn.type} />
                    {addOn.type === "EXTRA_PROPERTY" ? (
                      <label className="mb-3 grid max-w-40 gap-1 text-sm">
                        <span className="font-medium">Slots</span>
                        <input
                          name="quantity"
                          type="number"
                          min={1}
                          max={25}
                          defaultValue={1}
                          className="h-10 rounded-lg border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
                        />
                      </label>
                    ) : null}
                    <Button type="submit" size="sm" variant="outline" disabled={disabled || isPending}>
                      {isPending && !disabled ? "Opening Razorpay..." : actionLabel}
                    </Button>
                  </form>
                </div>
              </div>
            </article>
          );
        })}
      </div>
      {message ? <p className="mt-3 text-sm text-muted-foreground">{message}</p> : null}
    </div>
  );
}
