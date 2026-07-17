import { CheckCircle2, CircleAlert } from "lucide-react";
import type { AdminPropertyDetail } from "../queries";

type AdminPropertyReviewChecklistProps = {
  property: AdminPropertyDetail;
};

type ChecklistItem = {
  label: string;
  ok: boolean;
  helper: string;
};

function getChecklistItems(property: AdminPropertyDetail): ChecklistItem[] {
  return [
    {
      label: "Owner verification",
      ok: property.owner.verificationStatus === "VERIFIED",
      helper:
        property.owner.verificationStatus === "VERIFIED"
          ? "Owner is verified."
          : "Owner KYC or verification is still pending.",
    },
    {
      label: "Address completeness",
      ok: Boolean(property.address && property.locality && property.city),
      helper: "Address, locality and city should be clear.",
    },
    {
      label: "Rent transparency",
      ok: property.minPriceNumber !== null || property.roomTypes.length > 0,
      helper: "Rent should be visible through property pricing or room types.",
    },
    {
      label: "Deposit and charges",
      ok: property.depositAmountNumber !== null || property.maintenanceAmountNumber !== null,
      helper: "Deposit, maintenance, electricity and food charges should be understandable.",
    },
    {
      label: "Room options",
      ok: property.roomTypes.length > 0,
      helper: "At least one room sharing and rent option should be listed.",
    },
    {
      label: "Photos",
      ok: property.images.length >= 3,
      helper: "Prefer at least 3 clear property photos before approval.",
    },
    {
      label: "Amenities and services",
      ok: property.amenities.length > 0,
      helper: "Relevant amenities/services should be selected by owner.",
    },
    {
      label: "Rules",
      ok: property.rules.length > 0,
      helper: "House rules should be visible for seeker trust.",
    },
    {
      label: "Contact details",
      ok: Boolean(property.contactPhone || property.owner.contactPhone || property.owner.user.phone),
      helper: "Admin should have a valid owner/property contact path.",
    },
  ];
}

export function AdminPropertyReviewChecklist({
  property,
}: AdminPropertyReviewChecklistProps) {
  const items = getChecklistItems(property);
  const passed = items.filter((item) => item.ok).length;

  return (
    <section className="grid gap-4 rounded-lg border bg-card p-4">
      <div>
        <h2 className="text-lg font-semibold">Review checklist</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {passed} of {items.length} checks look ready for moderation.
        </p>
      </div>

      <div className="grid gap-3">
        {items.map((item) => {
          const Icon = item.ok ? CheckCircle2 : CircleAlert;

          return (
            <div key={item.label} className="flex gap-3 rounded-md border p-3">
              <span
                className={
                  item.ok
                    ? "mt-0.5 text-emerald-600"
                    : "mt-0.5 text-amber-600"
                }
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="font-medium">{item.label}</p>
                <p className="mt-1 text-sm text-muted-foreground">{item.helper}</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
