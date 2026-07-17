import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { AdminLeadCommandPanel } from "@/features/admin/leads/components/admin-lead-command-panel";
import { AdminLeadStatusForm } from "@/features/admin/leads/components/admin-lead-status-form";
import {
  adminLeadStatusLabels,
  leadTypeLabels,
} from "@/features/admin/leads/admin-lead-status";
import {
  getAdminLeadById,
  getAssignableAdminUsers,
} from "@/features/admin/leads/queries";
import { LeadDetailView } from "@/features/shared/leads/lead-detail-view";

type AdminLeadDetailPageProps = {
  params: Promise<{
    id: string;
  }>;
};

export default async function AdminLeadDetailPage({ params }: AdminLeadDetailPageProps) {
  const { id } = await params;
  const [lead, admins] = await Promise.all([
    getAdminLeadById(id),
    getAssignableAdminUsers(),
  ]);

  if (!lead) {
    notFound();
  }

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <PageHeader
          eyebrow="Admin dashboard"
          title="Lead details"
          description="Track request progress, update status, and record internal follow-up."
        />
        <Link
          href="/admin/leads"
          className="inline-flex h-10 items-center rounded-md border px-4 text-sm font-medium hover:bg-accent"
        >
          Back to leads
        </Link>
      </div>

      <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <AdminLeadStatusForm leadId={lead.id} currentStatus={lead.status} />
        <AdminLeadCommandPanel lead={lead} admins={admins} />
      </section>

      <LeadDetailView
        lead={lead}
        statusLabel={
          adminLeadStatusLabels[lead.status as keyof typeof adminLeadStatusLabels] ??
          lead.status
        }
        typeLabel={leadTypeLabels[lead.type] ?? lead.type}
        ownerName={lead.ownerName}
      />
    </div>
  );
}
