import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { AdminOwnerControlsForm } from "@/features/admin/owners/components/admin-owner-controls-form";
import { AdminOwnerDocumentReviewForm } from "@/features/admin/owners/components/admin-owner-document-review-form";
import {
  ownerPlanLabels,
  ownerVerificationStatusLabels,
} from "@/features/admin/owners/owner-labels";
import {
  ownerDocumentStatusLabels,
  ownerDocumentTypeLabels,
} from "@/features/owner/profile/document-labels";
import { getAdminOwnerDetail } from "@/features/admin/owners/queries";
import { adminLeadStatusLabels, leadTypeLabels } from "@/features/admin/leads/admin-lead-status";
import { formatDate } from "@/lib/format";

type AdminOwnerDetailPageProps = {
  params: Promise<{
    id: string;
  }>;
};

function formatStatus(status: string) {
  return status.replaceAll("_", " ");
}

export default async function AdminOwnerDetailPage({ params }: AdminOwnerDetailPageProps) {
  const { id } = await params;
  const owner = await getAdminOwnerDetail(id);

  if (!owner) {
    notFound();
  }

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageHeader
          eyebrow="Owner control"
          title={owner.ownerName}
          description="Manage owner verification, package rights, properties, and lead activity."
        />
        <Link
          href="/admin/owners"
          className="inline-flex h-10 items-center rounded-md border px-4 text-sm font-medium hover:bg-accent"
        >
          Back to owners
        </Link>
      </div>

      <section className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-lg border bg-card p-4">
          <p className="text-sm text-muted-foreground">Verification</p>
          <p className="mt-2 text-lg font-semibold">
            {ownerVerificationStatusLabels[owner.verificationStatus]}
          </p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <p className="text-sm text-muted-foreground">Package</p>
          <p className="mt-2 text-lg font-semibold">{ownerPlanLabels[owner.plan]}</p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <p className="text-sm text-muted-foreground">Properties</p>
          <p className="mt-2 text-lg font-semibold">
            {owner._count.properties} / {owner.propertyLimit}
          </p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <p className="text-sm text-muted-foreground">Leads</p>
          <p className="mt-2 text-lg font-semibold">{owner._count.leads}</p>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="grid gap-4 rounded-lg border bg-card p-5">
          <h2 className="text-lg font-semibold">Owner details</h2>
          <div className="grid gap-3 text-sm sm:grid-cols-2">
            <p><span className="font-medium">Contact:</span> {owner.contactName ?? owner.displayName ?? "Not listed"}</p>
            <p><span className="font-medium">Phone:</span> {owner.contactPhone ?? owner.user.phone ?? "Not listed"}</p>
            <p><span className="font-medium">Email:</span> {owner.contactEmail ?? owner.user.email ?? "Not listed"}</p>
            <p><span className="font-medium">User status:</span> {owner.user.status}</p>
            <p><span className="font-medium">WhatsApp:</span> {owner.whatsappLeadAccess ? "Enabled" : "Disabled"}</p>
            <p><span className="font-medium">Export:</span> {owner.leadExportAccess ? "Enabled" : "Disabled"}</p>
          </div>
        </div>

        <AdminOwnerControlsForm
          owner={{
            id: owner.id,
            verificationStatus: owner.verificationStatus,
            plan: owner.plan,
            propertyLimit: owner.propertyLimit,
            whatsappLeadAccess: owner.whatsappLeadAccess,
            leadExportAccess: owner.leadExportAccess,
          }}
        />
      </section>

      <section className="grid gap-4 rounded-lg border bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">KYC documents</h2>
            <p className="text-sm text-muted-foreground">
              Review owner uploaded documents and update their verification status.
            </p>
          </div>
          <span className="rounded-md bg-secondary px-2 py-1 text-xs font-semibold">
            {owner.documents.length}
          </span>
        </div>
        {owner.documents.length > 0 ? (
          <div className="grid gap-3">
            {owner.documents.map((document) => (
              <article key={document.id} className="grid gap-4 rounded-md border p-4 lg:grid-cols-[1fr_340px]">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold">
                      {ownerDocumentTypeLabels[document.documentType] ?? document.documentType}
                    </h3>
                    <span className="rounded-md bg-secondary px-2 py-1 text-xs font-medium">
                      {ownerDocumentStatusLabels[document.status] ?? document.status}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {document.fileName ?? "Uploaded document"} - {formatDate(document.createdAt)}
                  </p>
                  {document.rejectionReason ? (
                    <p className="mt-2 text-sm text-destructive">
                      {document.rejectionReason}
                    </p>
                  ) : null}
                  <a
                    href={document.fileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-flex h-9 items-center rounded-md border px-3 text-sm font-medium hover:bg-accent"
                  >
                    Open document
                  </a>
                </div>
                <AdminOwnerDocumentReviewForm document={document} />
              </article>
            ))}
          </div>
        ) : (
          <p className="rounded-md border bg-background p-4 text-sm text-muted-foreground">
            This owner has not uploaded KYC documents yet.
          </p>
        )}
      </section>

      <section className="grid gap-4 rounded-lg border bg-card p-5">
        <h2 className="text-lg font-semibold">Owner properties</h2>
        {owner.properties.length > 0 ? (
          <div className="overflow-hidden rounded-md border">
            <table className="w-full border-collapse text-sm">
              <thead className="bg-muted text-left">
                <tr>
                  <th className="px-4 py-3 font-medium">Property</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Availability</th>
                  <th className="px-4 py-3 font-medium">Flags</th>
                  <th className="px-4 py-3 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody>
                {owner.properties.map((property) => (
                  <tr key={property.id} className="border-t">
                    <td className="px-4 py-3">
                      <p className="font-medium">{property.title}</p>
                      <p className="text-muted-foreground">
                        {property.locality}, {property.city}
                      </p>
                    </td>
                    <td className="px-4 py-3">{formatStatus(property.status)}</td>
                    <td className="px-4 py-3">
                      {property.availableBeds !== null
                        ? `${property.availableBeds} rooms / slots`
                        : "Not listed"}
                    </td>
                    <td className="px-4 py-3">
                      <div className="grid gap-1 text-xs text-muted-foreground">
                        <span>Verified: {property.isVerified ? "Yes" : "No"}</span>
                        <span>Featured: {property.isFeatured ? "Yes" : "No"}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link href={`/admin/properties/${property.id}`} className="font-medium hover:underline">
                        Review
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="rounded-md border bg-background p-4 text-sm text-muted-foreground">
            This owner has not created properties yet.
          </p>
        )}
      </section>

      <section className="grid gap-4 rounded-lg border bg-card p-5">
        <h2 className="text-lg font-semibold">Recent leads</h2>
        {owner.leads.length > 0 ? (
          <div className="grid gap-3">
            {owner.leads.map((lead) => (
              <Link
                key={lead.id}
                href={`/admin/leads/${lead.id}`}
                className="rounded-md border p-3 hover:border-primary/60"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-medium">{lead.name}</p>
                  <span className="rounded-md bg-secondary px-2 py-1 text-xs">
                    {adminLeadStatusLabels[lead.status] ?? lead.status}
                  </span>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  {leadTypeLabels[lead.type] ?? lead.type} - {lead.phone}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {lead.property
                    ? `${lead.property.title}, ${lead.property.locality}`
                    : "Not linked"}{" "}
                  - {formatDate(lead.createdAt)}
                </p>
              </Link>
            ))}
          </div>
        ) : (
          <p className="rounded-md border bg-background p-4 text-sm text-muted-foreground">
            No leads for this owner yet.
          </p>
        )}
      </section>
    </div>
  );
}
