import Link from "next/link";
import { Building2, CheckCircle2, ClipboardCheck, Home, Plus, ShieldCheck } from "lucide-react";
import {
  CommandHero,
  MetricCard,
  ProgressRow,
  SectionCard,
} from "@/features/admin/components/command-center";
import { AdminPropertyFilters } from "@/features/admin/properties/components/admin-property-filters";
import { AdminPropertyTable } from "@/features/admin/properties/components/admin-property-table";
import { getAdminProperties } from "@/features/admin/properties/queries";
import {
  parseAdminPropertyFilters,
  type AdminPropertySearchParamsInput,
} from "@/features/admin/properties/search-params";
import { getCurrentAdminUser } from "@/server/auth/current-admin";

type AdminPropertiesPageProps = {
  searchParams: Promise<AdminPropertySearchParamsInput>;
};

export default async function AdminPropertiesPage({ searchParams }: AdminPropertiesPageProps) {
  const admin = await getCurrentAdminUser();
  const filters = parseAdminPropertyFilters(await searchParams);
  const properties = admin ? await getAdminProperties(filters) : [];
  const pendingProperties = properties.filter((property) => property.status === "PENDING_REVIEW").length;
  const approvedProperties = properties.filter((property) => property.status === "APPROVED").length;
  const rejectedProperties = properties.filter((property) => property.status === "REJECTED").length;
  const verifiedProperties = properties.filter((property) => property.isVerified).length;

  return (
    <div className="grid gap-6">
      <CommandHero
        eyebrow="Admin command center"
        title="Properties"
        description="Review submitted listings, approve verified supply, and request corrections."
        actions={
          <Link
            href="/admin/properties/new"
            className="inline-flex h-10 items-center gap-2 rounded-md bg-white px-4 text-sm font-semibold text-slate-950 hover:bg-white/90"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create property
          </Link>
        }
      >
        <div className="grid gap-4 rounded-lg bg-white p-4 text-slate-950 md:grid-cols-3">
          <ProgressRow
            label="Approved"
            value={approvedProperties}
            total={Math.max(properties.length, 1)}
            tone="bg-emerald-500"
          />
          <ProgressRow
            label="Pending"
            value={pendingProperties}
            total={Math.max(properties.length, 1)}
            tone="bg-amber-500"
          />
          <ProgressRow
            label="Rejected"
            value={rejectedProperties}
            total={Math.max(properties.length, 1)}
            tone="bg-rose-500"
          />
        </div>
      </CommandHero>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Total properties"
          value={properties.length}
          helper="Listings in this view"
          icon={Building2}
          tone="blue"
        />
        <MetricCard
          label="Pending approval"
          value={pendingProperties}
          helper="Needs moderation"
          icon={ClipboardCheck}
          tone="amber"
        />
        <MetricCard
          label="Verified PGs"
          value={verifiedProperties}
          helper="Admin verified listings"
          icon={ShieldCheck}
          tone="emerald"
        />
        <MetricCard
          label="Live listings"
          value={approvedProperties}
          helper="Visible to seekers"
          icon={CheckCircle2}
          tone="emerald"
        />
      </section>

      {admin ? (
        <SectionCard
          title="Property & listing management"
          description="Filter supply, review status, and open the listing command panel."
          action={
            <span className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
              <Home className="h-3.5 w-3.5" aria-hidden="true" />
              {properties.length} results
            </span>
          }
        >
          <div className="grid gap-4">
            <AdminPropertyFilters filters={filters} resultCount={properties.length} />
            <AdminPropertyTable properties={properties} />
          </div>
        </SectionCard>
      ) : (
        <div className="rounded-lg border bg-card p-6">
          <h2 className="text-lg font-semibold">Admin user required</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            No active admin user is available for this session. Add an admin user or set
            DEV_ADMIN_USER_ID while auth is pending.
          </p>
        </div>
      )}
    </div>
  );
}
