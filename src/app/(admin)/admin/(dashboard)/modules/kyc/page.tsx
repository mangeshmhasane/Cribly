import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  FileCheck2,
  FileWarning,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  UsersRound,
  XCircle,
} from "lucide-react";
import {
  CommandHero,
  MetricCard,
  ProgressRow,
  SectionCard,
} from "@/features/admin/components/command-center";
import { AdminOwnerControlsForm } from "@/features/admin/owners/components/admin-owner-controls-form";
import { AdminOwnerDocumentReviewForm } from "@/features/admin/owners/components/admin-owner-document-review-form";
import {
  ownerPlanLabels,
  ownerVerificationStatusLabels,
} from "@/features/admin/owners/owner-labels";
import { getAdminKycQueueData } from "@/features/admin/kyc/queries";
import {
  ownerDocumentStatusLabels,
  ownerDocumentTypeLabels,
} from "@/features/owner/profile/document-labels";
import { formatDate } from "@/lib/format";

type AdminKycQueuePageProps = {
  searchParams?: Promise<{
    ownerId?: string;
  }>;
};

function getStatusTone(status: string) {
  if (status === "VERIFIED" || status === "APPROVED") {
    return "bg-emerald-50 text-emerald-700";
  }

  if (status === "SUSPENDED" || status === "REJECTED") {
    return "bg-rose-50 text-rose-700";
  }

  if (status === "UNDER_REVIEW") {
    return "bg-blue-50 text-blue-700";
  }

  return "bg-amber-50 text-amber-700";
}

function getRiskTone(score: number) {
  if (score >= 70) {
    return "text-rose-700";
  }

  if (score >= 45) {
    return "text-amber-700";
  }

  return "text-emerald-700";
}

export default async function AdminKycQueuePage({ searchParams }: AdminKycQueuePageProps) {
  const params = (await searchParams) ?? {};
  const data = await getAdminKycQueueData(params.ownerId);
  const selectedOwner = data.selectedOwner;

  return (
    <div className="grid gap-6">
      <CommandHero
        eyebrow="Trust operations"
        title="KYC & Verification Queue"
        description="Review owner applications, documents, package context, and risk signals before approving CRIBLY supply."
      >
        <div className="grid gap-4 rounded-lg bg-white p-4 text-slate-950 md:grid-cols-3">
          <ProgressRow
            label="Verified owners"
            value={data.stats.verifiedOwners}
            total={Math.max(data.stats.totalOwners, 1)}
            tone="bg-emerald-500"
          />
          <ProgressRow
            label="Pending / review"
            value={data.stats.pendingOwners + data.stats.underReviewOwners}
            total={Math.max(data.stats.totalOwners, 1)}
            tone="bg-amber-500"
          />
          <ProgressRow
            label="Document issues"
            value={data.stats.pendingDocuments + data.stats.rejectedDocuments}
            total={Math.max(data.stats.pendingDocuments + data.stats.rejectedDocuments + 1, 1)}
            tone="bg-rose-500"
          />
        </div>
      </CommandHero>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-6">
        <MetricCard
          label="Total owners"
          value={data.stats.totalOwners}
          helper="All owner accounts"
          icon={UsersRound}
          tone="blue"
        />
        <MetricCard
          label="Pending"
          value={data.stats.pendingOwners}
          helper="New applications"
          icon={Clock3}
          tone="amber"
        />
        <MetricCard
          label="Under review"
          value={data.stats.underReviewOwners}
          helper="Admin checking"
          icon={ShieldAlert}
          tone="blue"
        />
        <MetricCard
          label="Verified"
          value={data.stats.verifiedOwners}
          helper="Trusted owners"
          icon={ShieldCheck}
          tone="emerald"
        />
        <MetricCard
          label="Pending docs"
          value={data.stats.pendingDocuments}
          helper="Awaiting review"
          icon={FileWarning}
          tone="amber"
        />
        <MetricCard
          label="Rejected docs"
          value={data.stats.rejectedDocuments}
          helper="Need correction"
          icon={XCircle}
          tone="rose"
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-[minmax(360px,0.9fr)_minmax(0,1.25fr)]">
        <SectionCard
          title={`Owner verification queue (${data.owners.length})`}
          description="Select an owner to review KYC progress, document status, and risk signals."
        >
          <div className="grid max-h-[760px] gap-2 overflow-y-auto pr-1">
            {data.owners.map((owner) => (
              <Link
                key={owner.id}
                href={`/admin/modules/kyc?ownerId=${owner.id}`}
                className={`rounded-lg border p-3 transition hover:border-primary/60 ${
                  selectedOwner?.id === owner.id ? "border-primary bg-blue-50/60" : "bg-background"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{owner.ownerName}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {owner.contactPhone ?? owner.user.phone ?? "Phone not listed"}
                    </p>
                  </div>
                  <span className={`rounded-full px-2 py-1 text-xs font-semibold ${getStatusTone(owner.verificationStatus)}`}>
                    {ownerVerificationStatusLabels[owner.verificationStatus]}
                  </span>
                </div>
                <div className="mt-3 grid gap-2">
                  <ProgressRow
                    label="Document completion"
                    value={owner.approvedRequiredDocuments}
                    total={owner.requiredDocumentCount}
                    tone="bg-emerald-500"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span>{ownerPlanLabels[owner.plan]}</span>
                    <span className={getRiskTone(owner.riskScore)}>Risk {owner.riskScore}/100</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </SectionCard>

        {selectedOwner ? (
          <div className="grid gap-6">
            <SectionCard
              title={selectedOwner.ownerName}
              description="Owner profile, contact details, KYC score, package rights, and action controls."
              action={
                <Link
                  href={`/admin/owners/${selectedOwner.id}`}
                  className="inline-flex h-9 items-center rounded-md border px-3 text-sm font-medium hover:bg-accent"
                >
                  Open full owner page
                </Link>
              }
            >
              <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
                <div className="grid gap-4">
                  <div className="grid gap-3 text-sm sm:grid-cols-2">
                    <p>
                      <span className="font-medium">Contact:</span>{" "}
                      {selectedOwner.contactName ?? selectedOwner.user.name ?? "Not listed"}
                    </p>
                    <p>
                      <span className="font-medium">Phone:</span>{" "}
                      {selectedOwner.contactPhone ?? selectedOwner.user.phone ?? "Not listed"}
                    </p>
                    <p>
                      <span className="font-medium">Email:</span>{" "}
                      {selectedOwner.contactEmail ?? selectedOwner.user.email ?? "Not listed"}
                    </p>
                    <p>
                      <span className="font-medium">Account:</span> {selectedOwner.user.status}
                    </p>
                    <p>
                      <span className="font-medium">Package:</span>{" "}
                      {ownerPlanLabels[selectedOwner.plan]}
                    </p>
                    <p>
                      <span className="font-medium">Properties:</span>{" "}
                      {selectedOwner._count.properties} / {selectedOwner.propertyLimit}
                    </p>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="rounded-md border p-3">
                      <p className="text-xs text-muted-foreground">KYC completion</p>
                      <p className="mt-1 text-2xl font-semibold">{selectedOwner.completion}%</p>
                    </div>
                    <div className="rounded-md border p-3">
                      <p className="text-xs text-muted-foreground">Risk score</p>
                      <p className={`mt-1 text-2xl font-semibold ${getRiskTone(selectedOwner.riskScore)}`}>
                        {selectedOwner.riskScore}/100
                      </p>
                    </div>
                    <div className="rounded-md border p-3">
                      <p className="text-xs text-muted-foreground">Lead access</p>
                      <p className="mt-1 text-sm font-semibold">
                        {selectedOwner.whatsappLeadAccess ? "WhatsApp on" : "WhatsApp off"} ·{" "}
                        {selectedOwner.leadExportAccess ? "Export on" : "Export off"}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="rounded-lg border bg-slate-50 p-4">
                  <p className="font-semibold">Risk signals</p>
                  <div className="mt-3 grid gap-2 text-sm">
                    {selectedOwner.pendingDocumentCount > 0 ? (
                      <p className="flex items-center gap-2 text-amber-700">
                        <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                        {selectedOwner.pendingDocumentCount} documents pending
                      </p>
                    ) : null}
                    {selectedOwner.rejectedDocumentCount > 0 ? (
                      <p className="flex items-center gap-2 text-rose-700">
                        <XCircle className="h-4 w-4" aria-hidden="true" />
                        {selectedOwner.rejectedDocumentCount} documents rejected
                      </p>
                    ) : null}
                    {selectedOwner.verificationStatus === "SUSPENDED" ? (
                      <p className="flex items-center gap-2 text-rose-700">
                        <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                        Owner account suspended
                      </p>
                    ) : null}
                    {selectedOwner.pendingDocumentCount === 0 &&
                    selectedOwner.rejectedDocumentCount === 0 &&
                    selectedOwner.verificationStatus !== "SUSPENDED" ? (
                      <p className="flex items-center gap-2 text-emerald-700">
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        No active risk signal
                      </p>
                    ) : null}
                  </div>
                </div>
              </div>
            </SectionCard>

            <AdminOwnerControlsForm
              owner={{
                id: selectedOwner.id,
                verificationStatus: selectedOwner.verificationStatus,
                plan: selectedOwner.plan,
                propertyLimit: selectedOwner.propertyLimit,
                whatsappLeadAccess: selectedOwner.whatsappLeadAccess,
                leadExportAccess: selectedOwner.leadExportAccess,
              }}
            />

            <SectionCard
              title="Document checklist"
              description="Approve, reject, or request corrections for owner KYC documents."
            >
              <div className="grid gap-3">
                {selectedOwner.missingRequiredDocumentTypes.length > 0 ? (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                    Missing required documents:{" "}
                    {selectedOwner.missingRequiredDocumentTypes
                      .map((type) => ownerDocumentTypeLabels[type] ?? type)
                      .join(", ")}
                  </div>
                ) : null}
                {selectedOwner.documents.map((document) => (
                  <article key={document.id} className="grid gap-4 rounded-lg border p-4 lg:grid-cols-[1fr_340px]">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <FileCheck2 className="h-4 w-4 text-blue-600" aria-hidden="true" />
                        <h3 className="font-semibold">
                          {ownerDocumentTypeLabels[document.documentType] ?? document.documentType}
                        </h3>
                        <span className={`rounded-full px-2 py-1 text-xs font-semibold ${getStatusTone(document.status)}`}>
                          {ownerDocumentStatusLabels[document.status] ?? document.status}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-muted-foreground">
                        {document.fileName ?? "Uploaded document"} · {formatDate(document.createdAt)}
                      </p>
                      {document.rejectionReason ? (
                        <p className="mt-2 text-sm text-rose-700">{document.rejectionReason}</p>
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
                {selectedOwner.documents.length === 0 ? (
                  <p className="rounded-md border bg-background p-4 text-sm text-muted-foreground">
                    No KYC documents uploaded yet.
                  </p>
                ) : null}
              </div>
            </SectionCard>

            <section className="grid gap-6 lg:grid-cols-2">
              <SectionCard title="Package context" description="Recent plan requests from this owner.">
                {selectedOwner.packageRequests.length > 0 ? (
                  <div className="grid gap-3">
                    {selectedOwner.packageRequests.map((request) => (
                      <div key={request.id} className="rounded-md border p-3 text-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="font-semibold">
                            {ownerPlanLabels[request.currentPlan]} → {ownerPlanLabels[request.requestedPlan]}
                          </p>
                          <span className={`rounded-full px-2 py-1 text-xs font-semibold ${getStatusTone(request.status)}`}>
                            {request.status.replaceAll("_", " ")}
                          </span>
                        </div>
                        {request.message ? (
                          <p className="mt-2 text-muted-foreground">{request.message}</p>
                        ) : null}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="rounded-md border bg-background p-4 text-sm text-muted-foreground">
                    No recent package requests.
                  </p>
                )}
              </SectionCard>

              <SectionCard title="Application timeline" description="Latest KYC and owner activity.">
                {data.selectedOwnerAuditLogs.length > 0 ? (
                  <div className="grid gap-3">
                    {data.selectedOwnerAuditLogs.map((log) => (
                      <div key={log.id} className="flex gap-3 rounded-md border p-3 text-sm">
                        <UserCheck className="mt-0.5 h-4 w-4 text-blue-600" aria-hidden="true" />
                        <div>
                          <p className="font-medium">{log.action.replaceAll("_", " ")}</p>
                          <p className="text-xs text-muted-foreground">
                            {formatDate(log.createdAt)} · {log.adminUser?.name ?? "System"}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="rounded-md border bg-background p-4 text-sm text-muted-foreground">
                    No audit activity yet.
                  </p>
                )}
              </SectionCard>
            </section>
          </div>
        ) : (
          <SectionCard title="No owners found" description="Create owners or run the demo seed.">
            <p className="text-sm text-muted-foreground">The KYC queue is empty.</p>
          </SectionCard>
        )}
      </section>
    </div>
  );
}
