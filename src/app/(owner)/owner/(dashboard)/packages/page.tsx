import { PageHeader } from "@/components/layout/page-header";
import { OwnerPackageRequestForm } from "@/features/owner/packages/components/owner-package-request-form";
import { OwnerPackageRequestHistory } from "@/features/owner/packages/components/owner-package-request-history";
import { getOwnerPackagePageData } from "@/features/owner/packages/queries";
import { ownerPackagePlanLabels } from "@/features/owner/packages/package-plans";

function formatDateValue(value: Date | null | undefined) {
  if (!value) {
    return "Not set";
  }

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
  }).format(value);
}

export default async function OwnerPackagesPage() {
  const data = await getOwnerPackagePageData();

  if (!data) {
    return (
      <PageHeader
        eyebrow="Owner dashboard"
        title="Packages"
        description="No owner profile is available for this session."
      />
    );
  }

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Owner dashboard"
        title="Packages"
        description="Review your current CRIBLY package and request an upgrade."
      />

      <section className="grid gap-4 rounded-lg border bg-card p-5 md:grid-cols-4">
        <div>
          <p className="text-sm text-muted-foreground">Current package</p>
          <p className="mt-2 text-2xl font-semibold">
            {ownerPackagePlanLabels[data.owner.plan]}
          </p>
        </div>
        <div>
          <p className="text-sm text-muted-foreground">Property limit</p>
          <p className="mt-2 text-2xl font-semibold">{data.owner.propertyLimit}</p>
        </div>
        <div>
          <p className="text-sm text-muted-foreground">WhatsApp leads</p>
          <p className="mt-2 text-lg font-semibold">
            {data.owner.whatsappLeadAccess ? "Enabled" : "Disabled"}
          </p>
        </div>
        <div>
          <p className="text-sm text-muted-foreground">Plan started</p>
          <p className="mt-2 text-lg font-semibold">
            {formatDateValue(data.owner.planStartedAt)}
          </p>
        </div>
      </section>

      <OwnerPackageRequestForm
        currentPlan={data.owner.plan}
        pendingPlan={data.pendingRequest?.requestedPlan ?? null}
      />

      <OwnerPackageRequestHistory requests={data.packageRequests} />
    </div>
  );
}
