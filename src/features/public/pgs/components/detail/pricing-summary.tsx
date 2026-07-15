import {
  BedDouble,
  Bolt,
  IndianRupee,
  ReceiptText,
  Utensils,
  WalletCards,
} from "lucide-react";
import { formatInr } from "@/lib/format";
import type { PropertyDetailData } from "../../detail-queries";

type PricingSummaryProps = {
  property: PropertyDetailData;
};

const chargeLabels: Record<string, string> = {
  INCLUDED: "Included",
  EXTRA_FIXED: "Extra fixed",
  EXTRA_ACTUAL: "As per actuals",
  NOT_AVAILABLE: "Not available",
};

function formatMoney(value: number | null) {
  return value !== null ? formatInr(value) : "Not listed";
}

function formatCharge(type: string, amount?: number | null) {
  const label = chargeLabels[type] ?? type;

  if (amount !== null && amount !== undefined && type === "EXTRA_FIXED") {
    return `${label}: ${formatInr(amount)}`;
  }

  return label;
}

export function PricingSummary({ property }: PricingSummaryProps) {
  const priceRange =
    property.minPriceNumber !== null && property.maxPriceNumber !== null
      ? `${formatInr(property.minPriceNumber)} - ${formatInr(property.maxPriceNumber)}`
      : formatMoney(property.minPriceNumber);

  const items = [
    {
      label: "Rent",
      value: priceRange,
      Icon: IndianRupee,
      tone: "bg-orange-50 text-orange-600 border-orange-100",
    },
    {
      label: "Deposit",
      value: formatMoney(property.depositAmountNumber),
      Icon: WalletCards,
      tone: "bg-emerald-50 text-emerald-600 border-emerald-100",
    },
    {
      label: "Maintenance",
      value: formatMoney(property.maintenanceAmountNumber),
      Icon: ReceiptText,
      tone: "bg-sky-50 text-sky-600 border-sky-100",
    },
    {
      label: "Electricity",
      value: formatCharge(property.electricityChargeType),
      Icon: Bolt,
      tone: "bg-yellow-50 text-yellow-700 border-yellow-100",
    },
    {
      label: "Food",
      value: formatCharge(property.foodChargeType, property.foodChargeAmountNumber),
      Icon: Utensils,
      tone: "bg-rose-50 text-rose-600 border-rose-100",
    },
    {
      label: "Available beds",
      value: property.availableBeds !== null ? String(property.availableBeds) : "Not listed",
      Icon: BedDouble,
      tone: "bg-violet-50 text-violet-600 border-violet-100",
    },
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <div
          key={item.label}
          className="flex min-h-28 items-center gap-4 rounded-lg border bg-card p-4 shadow-sm"
        >
          <span
            className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border ${item.tone}`}
          >
            <item.Icon className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm text-muted-foreground">{item.label}</p>
            <p className="mt-1 text-lg font-semibold">{item.value}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
