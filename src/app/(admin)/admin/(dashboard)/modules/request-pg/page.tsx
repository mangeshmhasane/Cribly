import Link from "next/link";
import {
  CalendarDays,
  CheckCircle2,
  CircleAlert,
  Home,
  IndianRupee,
  MapPin,
  Phone,
  Search,
  UserCheck,
} from "lucide-react";
import {
  CommandHero,
  MetricCard,
  ProgressRow,
  SectionCard,
} from "@/features/admin/components/command-center";
import {
  adminLeadStatusLabels,
  type AdminLeadStatus,
} from "@/features/admin/leads/admin-lead-status";
import {
  getAdminRequestPgData,
  type AdminRequestPgFilters,
} from "@/features/admin/request-pg/queries";
import { formatDate, formatInr } from "@/lib/format";
import { requireCurrentAdminUser } from "@/server/auth/current-admin";

type AdminRequestPgPageProps = {
  searchParams?: Promise<{
    q?: string;
    status?: string;
    leadId?: string;
  }>;
};

const statusTabs = [
  { value: "ALL", label: "All" },
  { value: "NEW", label: "New" },
  { value: "ASSIGNED", label: "Assigned" },
  { value: "CONTACTED", label: "Contacted" },
  { value: "VISIT_SCHEDULED", label: "Visit" },
  { value: "CONVERTED", label: "Converted" },
  { value: "LOST", label: "Lost" },
  { value: "CLOSED", label: "Closed" },
] as const;

function normalizeStatus(value: string | undefined): NonNullable<AdminRequestPgFilters["status"]> {
  return (statusTabs.some((tab) => tab.value === value) ? value : "ALL") as NonNullable<
    AdminRequestPgFilters["status"]
  >;
}

function buildRequestPgHref(params: {
  q?: string;
  status?: string;
  leadId?: string;
}) {
  const searchParams = new URLSearchParams();

  if (params.q) {
    searchParams.set("q", params.q);
  }

  if (params.status && params.status !== "ALL") {
    searchParams.set("status", params.status);
  }

  if (params.leadId) {
    searchParams.set("leadId", params.leadId);
  }

  const query = searchParams.toString();

  return query ? `/admin/modules/request-pg?${query}` : "/admin/modules/request-pg";
}

function formatBudget(min: number | null, max: number | null) {
  if (min !== null && max !== null) {
    return `${formatInr(min)} - ${formatInr(max)}`;
  }

  if (min !== null) {
    return `${formatInr(min)}+`;
  }

  if (max !== null) {
    return `Up to ${formatInr(max)}`;
  }

  return "Not specified";
}

function getStatusTone(status: string) {
  if (status === "CONVERTED" || status === "BOOKED") {
    return "bg-emerald-50 text-emerald-700";
  }

  if (status === "VISIT_SCHEDULED") {
    return "bg-purple-50 text-purple-700";
  }

  if (status === "LOST" || status === "CLOSED" || status === "SPAM") {
    return "bg-rose-50 text-rose-700";
  }

  if (status === "ASSIGNED" || status === "CONTACTED") {
    return "bg-blue-50 text-blue-700";
  }

  return "bg-amber-50 text-amber-700";
}

function getWhatsAppNumber(phone: string) {
  const digits = phone.replace(/\D/g, "");

  if (digits.length === 10) {
    return `91${digits}`;
  }

  return digits;
}

export default async function AdminRequestPgPage({ searchParams }: AdminRequestPgPageProps) {
  await requireCurrentAdminUser();
  const params = (await searchParams) ?? {};
  const query = params.q?.trim() ?? "";
  const activeStatus = normalizeStatus(params.status);
  const data = await getAdminRequestPgData(
    {
      q: query,
      status: activeStatus,
    },
    params.leadId,
  );
  const selectedLead = data.selectedLead;

  return (
    <div className="grid gap-6">
      <CommandHero
        eyebrow="Seeker assistance"
        title="Request PG Management"
        description="Track users who asked CRIBLY to help them find a PG, assign follow-up, and shortlist matching verified stays."
      >
        <div className="grid gap-4 rounded-lg bg-white p-4 text-slate-950 md:grid-cols-3">
          <ProgressRow
            label="Needs response"
            value={data.stats.new + data.stats.assigned}
            total={Math.max(data.stats.total, 1)}
            tone="bg-amber-500"
          />
          <ProgressRow
            label="Contacted"
            value={data.stats.contacted}
            total={Math.max(data.stats.total, 1)}
            tone="bg-blue-600"
          />
          <ProgressRow
            label="Converted"
            value={data.stats.converted}
            total={Math.max(data.stats.total, 1)}
            tone="bg-emerald-500"
          />
        </div>
      </CommandHero>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <MetricCard label="Total requests" value={data.stats.total} helper="All Request PG leads" icon={Home} tone="blue" />
        <MetricCard label="New" value={data.stats.new} helper="Needs first response" icon={CircleAlert} tone="amber" />
        <MetricCard label="Assigned" value={data.stats.assigned} helper="Admin ownership set" icon={UserCheck} tone="blue" />
        <MetricCard label="Visit scheduled" value={data.stats.visitScheduled} helper="High-intent seekers" icon={CalendarDays} tone="purple" />
        <MetricCard label="Converted" value={data.stats.converted} helper={`${data.stats.closed} closed/lost`} icon={CheckCircle2} tone="emerald" />
      </section>

      <section className="grid gap-6 xl:grid-cols-[minmax(360px,0.9fr)_minmax(0,1.25fr)]">
        <SectionCard
          title={`Request queue (${data.leads.length})`}
          description="Search, filter, and choose one request to match with suitable PGs."
        >
          <form action="/admin/modules/request-pg" className="mb-4 grid gap-3">
            <label className="relative block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <input
                name="q"
                defaultValue={query}
                placeholder="Search seeker, phone, locality, requirement"
                className="h-10 w-full rounded-md border bg-background pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-ring"
              />
            </label>
            {activeStatus !== "ALL" ? <input type="hidden" name="status" value={activeStatus} /> : null}
            <button
              type="submit"
              className="inline-flex h-10 items-center justify-center rounded-md bg-slate-950 px-4 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Apply search
            </button>
          </form>

          <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
            {statusTabs.map((tab) => (
              <Link
                key={tab.value}
                href={buildRequestPgHref({ q: query, status: tab.value })}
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
            {data.leads.map((lead) => (
              <Link
                key={lead.id}
                href={buildRequestPgHref({
                  q: query,
                  status: activeStatus,
                  leadId: lead.id,
                })}
                className={`rounded-lg border p-3 transition hover:border-primary/60 ${
                  selectedLead?.id === lead.id ? "border-primary bg-blue-50/60" : "bg-background"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{lead.name}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{lead.phone}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2 py-1 text-xs font-semibold ${getStatusTone(lead.status)}`}>
                    {adminLeadStatusLabels[lead.status as AdminLeadStatus] ?? lead.status}
                  </span>
                </div>
                <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">
                  {lead.preferredLocality ?? "Locality not specified"} · {formatBudget(lead.budgetMinNumber, lead.budgetMaxNumber)}
                </p>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span>{lead.assignedAdmin?.name ?? "Unassigned"}</span>
                  <span>{formatDate(lead.createdAt)}</span>
                </div>
              </Link>
            ))}
            {data.leads.length === 0 ? (
              <p className="rounded-md border bg-background p-4 text-sm text-muted-foreground">
                No Request PG leads match these filters.
              </p>
            ) : null}
          </div>
        </SectionCard>

        {selectedLead ? (
          <div className="grid gap-6">
            <SectionCard
              title={selectedLead.name}
              description="Requirement summary, contact actions, and matching context."
              action={
                <Link
                  href={`/admin/leads/${selectedLead.id}`}
                  className="inline-flex h-9 items-center rounded-md bg-slate-950 px-3 text-sm font-semibold text-white hover:bg-slate-800"
                >
                  Open lead workflow
                </Link>
              }
            >
              <div className="grid gap-4 lg:grid-cols-[1fr_260px]">
                <div className="grid gap-3 text-sm sm:grid-cols-2">
                  <p><span className="font-medium">Phone:</span> {selectedLead.phone}</p>
                  <p><span className="font-medium">Email:</span> {selectedLead.email ?? "Not listed"}</p>
                  <p><span className="font-medium">Locality:</span> {selectedLead.preferredLocality ?? "Not specified"}</p>
                  <p><span className="font-medium">Budget:</span> {formatBudget(selectedLead.budgetMinNumber, selectedLead.budgetMaxNumber)}</p>
                  <p><span className="font-medium">Sharing:</span> {selectedLead.sharingType?.replaceAll("_", " ") ?? "Not specified"}</p>
                  <p><span className="font-medium">Move-in:</span> {selectedLead.moveInDate ? formatDate(selectedLead.moveInDate) : "Not specified"}</p>
                  <p><span className="font-medium">Assigned:</span> {selectedLead.assignedAdmin?.name ?? selectedLead.assignedAdmin?.email ?? "Unassigned"}</p>
                  <p><span className="font-medium">Visits:</span> {selectedLead.visitBookings.length}</p>
                </div>
                <div className="grid gap-2 rounded-lg border bg-slate-50 p-3">
                  <a
                    href={`tel:${selectedLead.phone}`}
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                  >
                    <Phone className="h-4 w-4" aria-hidden="true" />
                    Call seeker
                  </a>
                  <a
                    href={`https://wa.me/${getWhatsAppNumber(selectedLead.phone)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-10 items-center justify-center rounded-md border bg-background px-4 text-sm font-medium hover:bg-accent"
                  >
                    WhatsApp seeker
                  </a>
                </div>
              </div>
              {selectedLead.message ? (
                <p className="mt-4 rounded-md bg-muted p-3 text-sm leading-6 text-muted-foreground">
                  {selectedLead.message}
                </p>
              ) : null}
              {selectedLead.notes[0] ? (
                <p className="mt-3 rounded-md border p-3 text-sm text-muted-foreground">
                  Last note: {selectedLead.notes[0].note}
                </p>
              ) : null}
            </SectionCard>

            <SectionCard
              title={`Suggested PG matches (${data.suggestedProperties.length})`}
              description="Suggestions are ranked using locality, budget, gender/sharing fit, verified status, photo readiness, and availability."
            >
              {data.suggestedProperties.length > 0 ? (
                <div className="grid gap-3 md:grid-cols-2">
                  {data.suggestedProperties.map((property) => (
                    <article key={property.id} className="overflow-hidden rounded-lg border bg-background">
                      {property.images[0] ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={property.images[0].url}
                          alt={property.images[0].altText ?? property.title}
                          className="h-36 w-full object-cover"
                        />
                      ) : (
                        <div className="grid h-36 place-items-center bg-muted text-sm text-muted-foreground">
                          No photo
                        </div>
                      )}
                      <div className="grid gap-3 p-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h3 className="line-clamp-1 font-semibold">{property.title}</h3>
                            <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
                              <MapPin className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
                              {property.locality}, {property.city}
                            </p>
                          </div>
                          <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700">
                            {property.matchScore}% fit
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-sm">
                          <p>
                            <span className="block text-xs text-muted-foreground">Rent</span>
                            <span className="font-semibold">
                              {property.minPriceNumber !== null ? formatInr(property.minPriceNumber) : "Not listed"}
                            </span>
                          </p>
                          <p>
                            <span className="block text-xs text-muted-foreground">Beds</span>
                            <span className="font-semibold">{property.availableBeds ?? "NA"}</span>
                          </p>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Owner: {property.ownerName}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {property.isVerified ? (
                            <span className="rounded-full bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700">
                              Verified
                            </span>
                          ) : null}
                          <span className="rounded-full bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-700">
                            {property.propertyType.replaceAll("_", " ")}
                          </span>
                          <span className="rounded-full bg-purple-50 px-2 py-1 text-xs font-semibold text-purple-700">
                            {property.genderAllowed}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <Link
                            href={`/admin/properties/${property.id}`}
                            className="inline-flex h-9 items-center justify-center rounded-md border text-sm font-medium hover:bg-accent"
                          >
                            Admin view
                          </Link>
                          <Link
                            href={`/pgs/${property.slug}`}
                            className="inline-flex h-9 items-center justify-center rounded-md border text-sm font-medium hover:bg-accent"
                          >
                            Public view
                          </Link>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="rounded-lg border bg-background p-5 text-sm text-muted-foreground">
                  No approved PG matched this exact request yet. Try searching the full PG list or widen budget/locality criteria.
                  <div className="mt-3">
                    <Link
                      href={`/admin/properties?q=${encodeURIComponent(selectedLead.preferredLocality ?? "")}`}
                      className="inline-flex h-9 items-center gap-2 rounded-md border px-3 font-medium hover:bg-accent"
                    >
                      <IndianRupee className="h-4 w-4" aria-hidden="true" />
                      Search properties
                    </Link>
                  </div>
                </div>
              )}
            </SectionCard>
          </div>
        ) : (
          <SectionCard title="No request selected" description="Create Request PG leads from the public request form.">
            <p className="text-sm text-muted-foreground">The Request PG queue is empty.</p>
          </SectionCard>
        )}
      </section>
    </div>
  );
}
