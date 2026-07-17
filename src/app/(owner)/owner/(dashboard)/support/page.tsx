import Link from "next/link";
import { FileWarning, Headphones, Inbox, MessageCircleQuestion } from "lucide-react";
import { CommandHero, MetricCard, SectionCard } from "@/features/admin/components/command-center";
import { ownerPackagePlanLabels } from "@/features/owner/packages/package-plans";
import { getOwnerSupportPageData } from "@/features/owner/portal/queries";
import { formatDate } from "@/lib/format";

export default async function OwnerSupportPage() {
  const data = await getOwnerSupportPageData();

  if (!data) {
    return <CommandHero eyebrow="Owner portal" title="Support" description="No owner profile is available." />;
  }

  return (
    <div className="grid gap-6">
      <CommandHero
        eyebrow="Owner portal"
        title="Support"
        description="Get help with rejected listings, pending KYC, package requests, and lead follow-up workflows."
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Open lead work" value={data.openLeads} helper="Needs follow-up" icon={Inbox} tone="blue" />
        <MetricCard label="Rejected listings" value={data.rejectedProperties.length} helper="Needs correction" icon={FileWarning} tone="rose" />
        <MetricCard label="KYC issues" value={data.pendingDocuments} helper="Pending/rejected docs" icon={MessageCircleQuestion} tone="amber" />
        <MetricCard label="Plan" value={ownerPackagePlanLabels[data.owner.plan]} helper="Support priority context" icon={Headphones} tone="purple" />
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <SectionCard title="Listing help" description="Rejected listings and admin correction notes.">
          <div className="grid gap-3">
            {data.rejectedProperties.length > 0 ? data.rejectedProperties.map((property) => (
              <Link key={property.id} href={`/owner/properties/${property.id}`} className="rounded-lg border p-4 text-sm hover:border-primary/60">
                <p className="font-semibold">{property.title}</p>
                <p className="mt-1 text-rose-700">{property.rejectedReason ?? "Admin requested corrections."}</p>
                <p className="mt-2 text-xs text-muted-foreground">{formatDate(property.updatedAt)}</p>
              </Link>
            )) : (
              <p className="rounded-md border bg-background p-4 text-sm text-muted-foreground">No rejected listings right now.</p>
            )}
          </div>
        </SectionCard>

        <SectionCard title="Package help" description="Pending package requests that may need admin support.">
          <div className="grid gap-3">
            {data.packageRequests.length > 0 ? data.packageRequests.map((request) => (
              <div key={request.id} className="rounded-lg border p-4 text-sm">
                <p className="font-semibold">Requested {ownerPackagePlanLabels[request.requestedPlan]}</p>
                <p className="mt-1 text-muted-foreground">{formatDate(request.createdAt)}</p>
              </div>
            )) : (
              <p className="rounded-md border bg-background p-4 text-sm text-muted-foreground">No pending package request.</p>
            )}
          </div>
        </SectionCard>
      </section>
    </div>
  );
}
