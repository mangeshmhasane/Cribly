import { PageHeader } from "@/components/layout/page-header";
import Link from "next/link";
import { OwnerDocumentList } from "@/features/owner/profile/components/owner-document-list";
import { OwnerDocumentUploadForm } from "@/features/owner/profile/components/owner-document-upload-form";
import { getOwnerDocuments } from "@/features/owner/profile/queries";
import { requireCurrentOwnerProfile } from "@/server/auth/current-owner";

function formatLabel(value: string) {
  return value.replaceAll("_", " ");
}

export default async function OwnerProfilePage() {
  const [owner, documents] = await Promise.all([
    requireCurrentOwnerProfile(),
    getOwnerDocuments(),
  ]);
  const plan = owner.plan ?? "FREE";
  const propertyLimit = owner.propertyLimit ?? 1;
  const whatsappLeadAccess = owner.whatsappLeadAccess ?? false;
  const leadExportAccess = owner.leadExportAccess ?? false;

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Owner dashboard"
        title="Owner profile"
        description="Review your business details, verification status, and current CRIBLY package."
      />

      <section className="grid gap-4 rounded-lg border bg-card p-5">
        <div>
          <p className="text-sm text-muted-foreground">Business name</p>
          <p className="mt-1 text-lg font-semibold">{owner.businessName ?? "Not listed"}</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-sm text-muted-foreground">Contact name</p>
            <p className="mt-1 font-medium">
              {owner.contactName ?? owner.displayName ?? "Not listed"}
            </p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Contact phone</p>
            <p className="mt-1 font-medium">{owner.contactPhone ?? "Not listed"}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Contact email</p>
            <p className="mt-1 font-medium">{owner.contactEmail ?? "Not listed"}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Verification</p>
            <p className="mt-1 font-medium">{formatLabel(owner.verificationStatus)}</p>
          </div>
        </div>
      </section>

      <section className="grid gap-4 rounded-lg border bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm text-muted-foreground">Current package</p>
            <h2 className="mt-1 text-2xl font-semibold">{formatLabel(plan)}</h2>
          </div>
          <span className="rounded-full bg-primary/10 px-3 py-1 text-sm font-semibold text-primary">
            {propertyLimit} property limit
          </span>
        </div>
        <div className="grid gap-3 text-sm text-muted-foreground sm:grid-cols-2">
          <p>WhatsApp lead access: {whatsappLeadAccess ? "Enabled" : "Not enabled"}</p>
          <p>Lead export access: {leadExportAccess ? "Enabled" : "Not enabled"}</p>
        </div>
        <Link
          href="/owner/packages"
          className="inline-flex h-10 w-fit items-center rounded-md border px-4 text-sm font-medium hover:bg-accent"
        >
          Manage package
        </Link>
      </section>

      <OwnerDocumentUploadForm />
      <OwnerDocumentList documents={documents} />
    </div>
  );
}
