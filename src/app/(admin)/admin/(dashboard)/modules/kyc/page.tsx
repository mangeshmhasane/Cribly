import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  Filter,
  FileCheck2,
  FileWarning,
  Search,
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
  requiredOwnerDocumentTypes,
} from "@/features/owner/profile/document-labels";
import { formatDate } from "@/lib/format";

type AdminKycQueuePageProps = {
  searchParams?: Promise<{
    ownerId?: string;
    q?: string;
    status?: string;
    documentStatus?: string;
  }>;
};

const kycStatusTabs = [
  { value: "ALL", label: "All" },
  { value: "PENDING", label: "Pending" },
  { value: "UNDER_REVIEW", label: "Under review" },
  { value: "VERIFIED", label: "Verified" },
  { value: "REJECTED", label: "Rejected" },
  { value: "SUSPENDED", label: "Suspended" },
] as const;

const documentStatusOptions = [
  { value: "ALL", label: "All documents" },
  { value: "PENDING", label: "Pending docs" },
  { value: "APPROVED", label: "Approved docs" },
  { value: "REJECTED", label: "Rejected docs" },
  { value: "MISSING", label: "Missing required" },
] as const;

type KycStatusFilter = (typeof kycStatusTabs)[number]["value"];
type KycDocumentStatusFilter = (typeof documentStatusOptions)[number]["value"];

function normalizeKycStatus(value: string | undefined) {
  return (kycStatusTabs.some((tab) => tab.value === value) ? value : "ALL") as KycStatusFilter;
}

function normalizeDocumentStatus(value: string | undefined) {
  return (
    documentStatusOptions.some((option) => option.value === value) ? value : "ALL"
  ) as KycDocumentStatusFilter;
}

function buildKycHref(params: {
  q?: string;
  status?: string;
  documentStatus?: string;
  ownerId?: string;
}) {
  const searchParams = new URLSearchParams();

  if (params.q) {
    searchParams.set("q", params.q);
  }

  if (params.status && params.status !== "ALL") {
    searchParams.set("status", params.status);
  }

  if (params.documentStatus && params.documentStatus !== "ALL") {
    searchParams.set("documentStatus", params.documentStatus);
  }

  if (params.ownerId) {
    searchParams.set("ownerId", params.ownerId);
  }

  const query = searchParams.toString();

  return query ? `/admin/modules/kyc?${query}` : "/admin/modules/kyc";
}

function getLatestDocumentByType(
  documents: NonNullable<Awaited<ReturnType<typeof getAdminKycQueueData>>["selectedOwner"]>["documents"],
  documentType: string,
): NonNullable<Awaited<ReturnType<typeof getAdminKycQueueData>>["selectedOwner"]>["documents"][number] | null {
  const [latestDocument] = documents
    .filter((document) => document.documentType === documentType)
    .sort((first, second) => second.updatedAt.getTime() - first.updatedAt.getTime());

  return latestDocument ?? null;
}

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
  const activeStatus = normalizeKycStatus(params.status);
  const activeDocumentStatus = normalizeDocumentStatus(params.documentStatus);
  const query = params.q?.trim() ?? "";
  const data = await getAdminKycQueueData(params.ownerId, {
    q: query,
    status: activeStatus,
    documentStatus: activeDocumentStatus,
  });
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
          description={`${data.allOwnerCount} total owner profiles. Select an owner to review KYC progress, document status, and risk signals.`}
        >
          <form action="/admin/modules/kyc" className="mb-4 grid gap-3">
            <label className="relative block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <input
                name="q"
                defaultValue={query}
                placeholder="Search owner, phone, email, business"
                className="h-10 w-full rounded-md border bg-background pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-ring"
              />
            </label>
            <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
              <label className="flex items-center gap-2 rounded-md border bg-background px-3">
                <Filter className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                <select
                  name="documentStatus"
                  defaultValue={activeDocumentStatus}
                  className="h-10 flex-1 bg-transparent text-sm outline-none"
                >
                  {documentStatusOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="submit"
                className="inline-flex h-10 items-center justify-center rounded-md bg-slate-950 px-4 text-sm font-semibold text-white hover:bg-slate-800"
              >
                Apply
              </button>
            </div>
            {activeStatus !== "ALL" ? <input type="hidden" name="status" value={activeStatus} /> : null}
          </form>

          <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
            {kycStatusTabs.map((tab) => (
              <Link
                key={tab.value}
                href={buildKycHref({
                  q: query,
                  status: tab.value,
                  documentStatus: activeDocumentStatus,
                })}
                className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                  activeStatus === tab.value
                    ? "border-slate-950 bg-slate-950 text-white"
                    : "bg-background hover:border-primary"
                }`}
              >
                {tab.label}
              </Link>
            ))}
          </div>

          <div className="grid max-h-[760px] gap-2 overflow-y-auto pr-1">
            {data.owners.map((owner) => (
              <Link
                key={owner.id}
                href={buildKycHref({
                  q: query,
                  status: activeStatus,
                  documentStatus: activeDocumentStatus,
                  ownerId: owner.id,
                })}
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
            {data.owners.length === 0 ? (
              <p className="rounded-md border bg-background p-4 text-sm text-muted-foreground">
                No owners match the selected KYC filters.
              </p>
            ) : null}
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
                <div className="grid gap-3 md:grid-cols-3">
                  {requiredOwnerDocumentTypes.map((type) => {
                    const latestDocument = getLatestDocumentByType(selectedOwner.documents, type);
                    const status: KycDocumentStatusFilter = latestDocument?.status ?? "MISSING";

                    return (
                      <div key={type} className="rounded-lg border bg-slate-50 p-3">
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-semibold">
                            {ownerDocumentTypeLabels[type] ?? type}
                          </p>
                          <span
                            className={`rounded-full px-2 py-1 text-xs font-semibold ${
                              status === "MISSING"
                                ? "bg-amber-50 text-amber-700"
                                : getStatusTone(status)
                            }`}
                          >
                            {status === "MISSING"
                              ? "Missing"
                              : ownerDocumentStatusLabels[status] ?? status}
                          </span>
                        </div>
                        <p className="mt-2 text-xs text-muted-foreground">
                          {latestDocument
                            ? `Last updated ${formatDate(latestDocument.updatedAt)}`
                            : "Owner has not uploaded this required document."}
                        </p>
                      </div>
                    );
                  })}
                </div>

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
                        href={`/admin/modules/kyc/documents/${document.id}/open`}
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
          <SectionCard title="No owners found" description="Owner KYC records will appear here after owner signup.">
            <p className="text-sm text-muted-foreground">The KYC queue is empty.</p>
          </SectionCard>
        )}
      </section>
    </div>
  );
}
