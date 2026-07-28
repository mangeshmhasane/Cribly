import { PlusCircle, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { requestOwnerAddOnPayment } from "@/features/owner/payments/actions";
import { formatInr } from "@/lib/format";
import {
  getOwnerAddOnAmount,
  type OwnerAddOnType,
  type OwnerPackagePlan,
} from "../package-plans";

type OwnerAddOnRequestPanelProps = {
  currentPlan: OwnerPackagePlan;
  pendingAddOnTypes: string[];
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
}: OwnerAddOnRequestPanelProps) {
  return (
    <div className="rounded-2xl border bg-card p-5 shadow-sm">
      <p className="text-sm font-semibold text-primary">Optional add-ons</p>
      <h3 className="mt-1 text-xl font-semibold">Buy only when you need it.</h3>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">
        These create separate pending invoices. Pay manually today, or use Razorpay once keys are connected.
      </p>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {addOns.map((addOn) => {
          const Icon = addOn.icon;
          const amount = getOwnerAddOnAmount(currentPlan, addOn.type);
          const hasPendingInvoice = pendingAddOnTypes.includes(addOn.type);
          const disabled = !amount || hasPendingInvoice;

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
                  <form action={requestOwnerAddOnPayment} className="mt-4">
                    <input type="hidden" name="addOnType" value={addOn.type} />
                    <Button type="submit" size="sm" variant="outline" disabled={disabled}>
                      {hasPendingInvoice ? "Invoice pending" : "Request invoice"}
                    </Button>
                  </form>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
