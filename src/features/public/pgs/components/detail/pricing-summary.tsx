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
    { label: "Rent", value: priceRange },
    { label: "Deposit", value: formatMoney(property.depositAmountNumber) },
    { label: "Maintenance", value: formatMoney(property.maintenanceAmountNumber) },
    {
      label: "Electricity",
      value: formatCharge(property.electricityChargeType),
    },
    {
      label: "Food",
      value: formatCharge(property.foodChargeType, property.foodChargeAmountNumber),
    },
    {
      label: "Available beds",
      value: property.availableBeds !== null ? String(property.availableBeds) : "Not listed",
    },
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <div key={item.label} className="rounded-lg border bg-card p-4">
          <p className="text-sm text-muted-foreground">{item.label}</p>
          <p className="mt-1 font-semibold">{item.value}</p>
        </div>
      ))}
    </div>
  );
}
