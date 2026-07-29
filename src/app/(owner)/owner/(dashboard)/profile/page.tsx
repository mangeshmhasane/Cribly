import Link from "next/link";
import { BadgeCheck, BriefcaseBusiness, FileCheck2, FileClock, FileX2, ShieldCheck, WalletCards } from "lucide-react";
import {
  CommandHero,
  MetricCard,
  ProgressRow,
  SectionCard,
} from "@/features/admin/components/command-center";
import { OwnerDocumentList } from "@/features/owner/profile/components/owner-document-list";
import { OwnerDocumentUploadForm } from "@/features/owner/profile/components/owner-document-upload-form";
import { OwnerKycOverview } from "@/features/owner/profile/components/owner-kyc-overview";
import { requiredOwnerDocumentTypes } from "@/features/owner/profile/document-labels";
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
  const approvedDocuments = documents.filter((document) => document.status === "APPROVED").length;
  const pendingDocuments = documents.filter((document) => document.status === "PENDING").length;
  const rejectedDocuments = documents.filter((document) => document.status === "REJECTED").length;
  const latestByType = new Map<string, (typeof documents)[number]>();

  for (const document of documents) {
    const current = latestByType.get(document.documentType);

    if (!current || document.updatedAt > current.updatedAt) {
      latestByType.set(document.documentType, document);
    }
  }

  const approvedRequiredDocuments = requiredOwnerDocumentTypes.filter(
    (type) => latestByType.get(type)?.status === "APPROVED",
  ).length;
  const completion = Math.round((approvedRequiredDocuments / requiredOwnerDocumentTypes.length) * 100);
  const ownerName = owner.businessName ?? owner.displayName ?? owner.contactName ?? "Owner profile";

  return (
    <div className="grid gap-6">
      <CommandHero
        eyebrow="Profile & KYC"
        title={ownerName}
        description="Manage your business profile, KYC documents, package access, and verification readiness."
        actions={
          <Link
            href="/owner/subscription"
            className="inline-flex h-10 items-center rounded-md bg-white px-4 text-sm font-semibold text-slate-950 hover:bg-white/90"
          >
            Manage subscription
          </Link>
        }
      >
        <div className="grid gap-4 rounded-lg bg-white p-4 text-slate-950 md:grid-cols-3">
          <ProgressRow
            label="KYC completion"
            value={approvedRequiredDocuments}
            total={requiredOwnerDocumentTypes.length}
            tone="bg-emerald-500"
          />
          <ProgressRow
            label="Pending documents"
            value={pendingDocuments}
            total={Math.max(documents.length, 1)}
            tone="bg-amber-500"
          />
          <ProgressRow
            label="Rejected documents"
            value={rejectedDocuments}
            total={Math.max(documents.length, 1)}
            tone="bg-rose-500"
          />
        </div>
      </CommandHero>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <MetricCard
          label="Verification"
          value={formatLabel(owner.verificationStatus)}
          helper={`${completion}% KYC complete`}
          icon={ShieldCheck}
          tone={owner.verificationStatus === "VERIFIED" ? "emerald" : "amber"}
        />
        <MetricCard
          label="Documents"
          value={documents.length}
          helper={`${approvedDocuments} approved`}
          icon={FileCheck2}
          tone="blue"
        />
        <MetricCard
          label="Pending"
          value={pendingDocuments}
          helper="Waiting for admin"
          icon={FileClock}
          tone="amber"
        />
        <MetricCard
          label="Rejected"
          value={rejectedDocuments}
          helper="Needs correction"
          icon={FileX2}
          tone="rose"
        />
        <MetricCard
          label="Package"
          value={formatLabel(plan)}
          helper={`${propertyLimit} property limit`}
          icon={WalletCards}
          tone="purple"
        />
      </section>

      <SectionCard
        title="Business information"
        description="These details are used by CRIBLY admins during verification and support."
      >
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
          <div>
            <p className="text-sm text-muted-foreground">Business name</p>
            <p className="mt-1 font-medium">{owner.businessName ?? "Not listed"}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Profile updated</p>
            <p className="mt-1 font-medium">
              {new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(owner.updatedAt)}
            </p>
          </div>
        </div>
      </SectionCard>

      <section className="grid gap-4 rounded-lg border bg-card p-5 shadow-sm">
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
          <p className="flex items-center gap-2">
            <BadgeCheck className={whatsappLeadAccess ? "h-4 w-4 text-emerald-600" : "h-4 w-4 text-muted-foreground"} />
            WhatsApp lead access: {whatsappLeadAccess ? "Enabled" : "Not enabled"}
          </p>
          <p className="flex items-center gap-2">
            <BriefcaseBusiness className={leadExportAccess ? "h-4 w-4 text-emerald-600" : "h-4 w-4 text-muted-foreground"} />
            Lead export access: {leadExportAccess ? "Enabled" : "Not enabled"}
          </p>
        </div>
        <Link
          href="/owner/subscription"
          className="inline-flex h-10 w-fit items-center rounded-md border px-4 text-sm font-medium hover:bg-accent"
        >
          Manage subscription
        </Link>
      </section>

      <OwnerKycOverview documents={documents} />
      <OwnerDocumentUploadForm />
      <OwnerDocumentList documents={documents} />
    </div>
  );
}
