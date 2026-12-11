import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { OwnerLeadCommandPanel } from "@/features/owner/leads/components/owner-lead-command-panel";
import { OwnerLeadStatusForm } from "@/features/owner/leads/components/owner-lead-status-form";
import { OwnerTenantCreateForm } from "@/features/owner/tenants/components/owner-tenant-forms";
import {
  leadTypeLabels,
  ownerLeadStatusLabels,
} from "@/features/owner/leads/lead-status";
import { getOwnerLeadById } from "@/features/owner/leads/queries";
import { LeadDetailView } from "@/features/shared/leads/lead-detail-view";
import { getCurrentOwnerProfile } from "@/server/auth/current-owner";

type OwnerLeadDetailPageProps = {
  params: Promise<{
    id: string;
  }>;
};

export default async function OwnerLeadDetailPage({ params }: OwnerLeadDetailPageProps) {
  const { id } = await params;
  const [lead, owner] = await Promise.all([getOwnerLeadById(id), getCurrentOwnerProfile()]);

  if (!lead || !owner) {
    notFound();
  }

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <PageHeader
          eyebrow="Owner dashboard"
          title="Lead details"
          description="Review seeker details, update lead status, and keep follow-up notes."
        />
        <Link
          href="/owner/leads"
          className="inline-flex h-10 items-center rounded-md border px-4 text-sm font-medium hover:bg-accent"
        >
          Back to leads
        </Link>
      </div>

      <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="grid gap-4 rounded-lg border bg-card p-4">
          <div>
            <h2 className="text-lg font-semibold">Lead status</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Update pipeline stage and optionally add a status note.
            </p>
          </div>
          <OwnerLeadStatusForm leadId={lead.id} currentStatus={lead.status} />
        </div>
        <OwnerLeadCommandPanel
          lead={lead}
          whatsappLeadAccess={owner.whatsappLeadAccess}
          leadExportAccess={owner.leadExportAccess}
        />
      </section>

      <LeadDetailView
        lead={lead}
        statusLabel={
          ownerLeadStatusLabels[lead.status as keyof typeof ownerLeadStatusLabels] ??
          lead.status
        }
        typeLabel={leadTypeLabels[lead.type] ?? lead.type}
        showWhatsAppAction={false}
      />

      {lead.property ? (
        <section className="grid gap-4 rounded-lg border bg-card p-4">
          <div>
            <h2 className="text-lg font-semibold">Convert to tenant</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {lead.convertedTenant
                ? "This lead is already connected to a tenant record."
                : "If this seeker has moved in, create a tenant record with lead details pre-filled."}
            </p>
          </div>
          {lead.convertedTenant ? (
            <Link
              href={`/owner/tenants#tenant-${lead.convertedTenant.id}`}
              className="inline-flex h-10 w-fit items-center rounded-md border px-4 text-sm font-medium hover:bg-accent"
            >
              Open tenant
            </Link>
          ) : (
            <OwnerTenantCreateForm
              properties={[
                {
                  id: lead.property.id,
                  title: lead.property.title,
                  locality: lead.property.locality,
                  city: lead.property.city,
                  status: lead.property.status,
                },
              ]}
              defaults={{
                leadId: lead.id,
                propertyId: lead.property.id,
                name: lead.name,
                phone: lead.phone,
                email: lead.email,
                moveInDate: lead.moveInDate?.toISOString().slice(0, 10),
                sharingType: lead.sharingType,
              }}
            />
          )}
        </section>
      ) : null}
    </div>
  );
}
