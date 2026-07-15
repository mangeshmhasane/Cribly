import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { OwnerLeadStatusForm } from "@/features/owner/leads/components/owner-lead-status-form";
import {
  leadTypeLabels,
  ownerLeadStatusLabels,
} from "@/features/owner/leads/lead-status";
import { getOwnerLeadById } from "@/features/owner/leads/queries";
import { LeadDetailView } from "@/features/shared/leads/lead-detail-view";

type OwnerLeadDetailPageProps = {
  params: Promise<{
    id: string;
  }>;
};

export default async function OwnerLeadDetailPage({ params }: OwnerLeadDetailPageProps) {
  const { id } = await params;
  const lead = await getOwnerLeadById(id);

  if (!lead) {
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

      <OwnerLeadStatusForm leadId={lead.id} currentStatus={lead.status} />

      <LeadDetailView
        lead={lead}
        statusLabel={
          ownerLeadStatusLabels[lead.status as keyof typeof ownerLeadStatusLabels] ??
          lead.status
        }
        typeLabel={leadTypeLabels[lead.type] ?? lead.type}
      />
    </div>
  );
}
