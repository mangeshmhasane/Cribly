import Link from "next/link";
import {
  AlertTriangle,
  Building2,
  FileWarning,
  History,
  ShieldAlert,
  ShieldCheck,
  UserX,
} from "lucide-react";
import {
  CommandHero,
  MetricCard,
  ProgressRow,
  SectionCard,
} from "@/features/admin/components/command-center";
import { getTrustModuleData } from "@/features/admin/platform-modules/queries";
import { formatDate } from "@/lib/format";
import { requireAdminPermission } from "@/server/auth/current-admin";

function statusClass(status: string) {
  if (status === "APPROVED" || status === "VERIFIED" || status === "ACTIVE") {
    return "bg-emerald-50 text-emerald-700";
  }

  if (status === "REJECTED" || status === "SUSPENDED") {
    return "bg-rose-50 text-rose-700";
  }

  return "bg-amber-50 text-amber-700";
}

function ownerName(owner: {
  businessName: string | null;
  displayName: string | null;
  contactName: string | null;
  user: { name: string | null };
}) {
  return owner.businessName ?? owner.displayName ?? owner.contactName ?? owner.user.name ?? "Owner";
}

function propertyOwnerName(owner: {
  businessName: string | null;
  displayName: string | null;
  contactName: string | null;
}) {
  return owner.businessName ?? owner.displayName ?? owner.contactName ?? "Owner";
}

function riskTone(score: number) {
  if (score >= 70) {
    return "bg-rose-50 text-rose-700";
  }

  if (score >= 40) {
    return "bg-amber-50 text-amber-700";
  }

  return "bg-blue-50 text-blue-700";
}

function ownerRiskScore(owner: {
  verificationStatus: string;
  _count: {
    documents: number;
    properties: number;
  };
}) {
  let score = 0;

  if (owner.verificationStatus === "SUSPENDED") score += 85;
  if (owner.verificationStatus === "REJECTED") score += 65;
  if (owner.verificationStatus === "UNDER_REVIEW") score += 35;
  if (owner._count.documents === 0) score += 20;
  if (owner._count.properties === 0) score += 10;

  return Math.min(score, 100);
}

function propertyRiskScore(property: {
  status: string;
  isVerified: boolean;
  contactName: string | null;
  contactPhone: string | null;
  rejectedReason: string | null;
  _count: {
    images: number;
  };
}) {
  let score = 0;

  if (property.status === "REJECTED") score += 45;
  if (property.status === "PENDING_REVIEW") score += 20;
  if (!property.isVerified && property.status === "APPROVED") score += 25;
  if (property._count.images === 0) score += 25;
  if (!property.contactName || !property.contactPhone) score += 20;
  if (property.rejectedReason) score += 10;

  return Math.min(score, 100);
}

export default async function AdminTrustSafetyPage() {
  await requireAdminPermission("admin.properties.review");
  const data = await getTrustModuleData();
  const resolvedTrustBase =
    data.stats.verifiedProperties +
    data.stats.rejectedProperties +
    data.stats.pendingProperties +
    data.stats.propertiesWithNoImages;

  return (
    <div className="grid gap-6">
      <CommandHero
        eyebrow="Risk controls"
        title="Trust, Safety and Fraud"
        description="Monitor owner verification risk, listing quality issues, safety tickets, and sensitive admin activity before problems reach users."
        actions={
          <Link
            href="/admin/properties?status=PENDING_REVIEW"
            className="inline-flex h-10 items-center rounded-md bg-white px-4 text-sm font-semibold text-slate-950 hover:bg-white/90"
          >
            Review pending PGs
          </Link>
        }
      >
        <div className="grid gap-4 rounded-lg bg-white p-4 text-slate-950 md:grid-cols-3">
          <ProgressRow
            label="Verified PG coverage"
            value={data.stats.verifiedProperties}
            total={Math.max(resolvedTrustBase, 1)}
            tone="bg-emerald-500"
          />
          <ProgressRow
            label="Risk queue"
            value={data.stats.riskQueue}
            total={Math.max(data.stats.riskQueue + data.stats.verifiedProperties, 1)}
            tone="bg-rose-500"
          />
          <ProgressRow
            label="KYC issues"
            value={data.stats.pendingKycDocuments + data.stats.rejectedKycDocuments}
            total={Math.max(
              data.stats.pendingKycDocuments + data.stats.rejectedKycDocuments + data.stats.verifiedProperties,
              1,
            )}
            tone="bg-amber-500"
          />
        </div>
      </CommandHero>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Risk queue"
          value={data.stats.riskQueue}
          helper="Owners, docs, listings and safety issues"
          icon={ShieldAlert}
          tone="rose"
        />
        <MetricCard
          label="Suspended owners"
          value={data.stats.suspendedOwners}
          helper={`${data.stats.rejectedOwners} rejected owners`}
          icon={UserX}
          tone="rose"
        />
        <MetricCard
          label="Listing issues"
          value={data.stats.propertiesWithNoImages + data.stats.propertiesMissingContact}
          helper="Missing photos or contact details"
          icon={Building2}
          tone="amber"
        />
        <MetricCard
          label="Verified PGs"
          value={data.stats.verifiedProperties}
          helper="Approved trust badge supply"
          icon={ShieldCheck}
          tone="emerald"
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <SectionCard
          title="Owner Risk Queue"
          description="Owners needing KYC review, rejection follow-up, or suspension review."
          action={<Link href="/admin/owners" className="text-sm font-medium text-primary hover:underline">Open owners</Link>}
        >
          <div className="grid gap-3">
            {data.riskyOwners.map((owner) => (
              <Link key={owner.id} href={`/admin/owners/${owner.id}`} className="rounded-lg border bg-background p-4 transition hover:border-primary/50">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{ownerName(owner)}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {owner.contactPhone ?? owner.user.phone ?? "Phone not listed"} |{" "}
                      {owner.user.email ?? "Email not listed"}
                    </p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusClass(owner.verificationStatus)}`}>
                    {owner.verificationStatus.replaceAll("_", " ")}
                  </span>
                </div>
                <div className="mt-3 grid gap-2 text-xs text-muted-foreground sm:grid-cols-4">
                  <span>{owner._count.properties} properties</span>
                  <span>{owner._count.documents} documents</span>
                  <span>{owner._count.leads} leads</span>
                  <span className={`rounded-full px-2.5 py-1 text-center font-semibold ${riskTone(ownerRiskScore(owner))}`}>
                    Risk {ownerRiskScore(owner)}
                  </span>
                </div>
              </Link>
            ))}
            {data.riskyOwners.length === 0 ? (
              <p className="rounded-lg border bg-background p-4 text-sm text-muted-foreground">
                No risky owners found right now.
              </p>
            ) : null}
          </div>
        </SectionCard>

        <SectionCard
          title="Listing Risk Queue"
          description="Listings with rejection, missing photos, missing contact details, or approved-but-unverified risk."
          action={<Link href="/admin/properties" className="text-sm font-medium text-primary hover:underline">Open properties</Link>}
        >
          <div className="grid gap-3">
            {data.riskyProperties.map((property) => (
              <Link
                key={property.id}
                href={`/admin/properties/${property.id}`}
                className="rounded-lg border bg-background p-4 transition hover:border-primary/50"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{property.title}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {property.locality}, {property.city} | {propertyOwnerName(property.owner)}
                    </p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusClass(property.status)}`}>
                    {property.status.replaceAll("_", " ")}
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2 text-xs">
                  <span className={`rounded-full px-2.5 py-1 font-semibold ${riskTone(propertyRiskScore(property))}`}>
                    Risk {propertyRiskScore(property)}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-700">
                    {property._count.images} photos
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-700">
                    {property._count.leads} leads
                  </span>
                  {!property.isVerified ? (
                    <span className="rounded-full bg-amber-50 px-2.5 py-1 text-amber-700">
                      Not verified
                    </span>
                  ) : null}
                  {!property.contactName || !property.contactPhone ? (
                    <span className="rounded-full bg-rose-50 px-2.5 py-1 text-rose-700">
                      Contact missing
                    </span>
                  ) : null}
                </div>
                {property.rejectedReason ? (
                  <p className="mt-3 text-sm text-rose-700">{property.rejectedReason}</p>
                ) : null}
              </Link>
            ))}
            {data.riskyProperties.length === 0 ? (
              <p className="rounded-lg border bg-background p-4 text-sm text-muted-foreground">
                No risky listings found right now.
              </p>
            ) : null}
          </div>
        </SectionCard>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <SectionCard title="Trust Checks" description="Operational checks admins should resolve first.">
          <div className="grid gap-3">
            {[
              ["Safety tickets", data.stats.urgentSafetyTickets, "High or urgent safety tickets still open"],
              ["Pending KYC docs", data.stats.pendingKycDocuments, "Owner documents awaiting review"],
              ["Rejected KYC docs", data.stats.rejectedKycDocuments, "Owners need correction follow-up"],
              ["Rejected listings", data.stats.rejectedProperties, "Listings requiring owner resubmission"],
              ["No-photo listings", data.stats.propertiesWithNoImages, "Listings missing basic visual proof"],
              ["Missing contact listings", data.stats.propertiesMissingContact, "Listings missing owner contact context"],
            ].map(([label, value, helper]) => (
              <div key={label} className="flex items-center justify-between gap-3 rounded-lg border bg-background p-3">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="mt-0.5 h-4 w-4 text-amber-600" aria-hidden="true" />
                  <div>
                    <p className="font-medium">{label}</p>
                    <p className="text-sm text-muted-foreground">{helper}</p>
                  </div>
                </div>
                <span className="text-xl font-semibold">{value}</span>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard
          title="Trust Audit"
          description="Recent owner, document, and property-sensitive actions."
          action={<History className="h-5 w-5 text-primary" aria-hidden="true" />}
        >
          <div className="grid gap-3">
            {data.recentAuditLogs.map((log) => (
              <div key={log.id} className="rounded-lg border bg-background p-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2">
                    <FileWarning className="mt-0.5 h-4 w-4 text-blue-600" aria-hidden="true" />
                    <div>
                      <p className="font-medium">{log.action.replaceAll("_", " ")}</p>
                      <p className="text-sm text-muted-foreground">{log.entityType}</p>
                    </div>
                  </div>
                  <span className="text-xs text-muted-foreground">{formatDate(log.createdAt)}</span>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  By {log.adminUser?.name ?? log.adminUser?.email ?? "System"}
                </p>
              </div>
            ))}
          </div>
        </SectionCard>
      </section>
    </div>
  );
}
