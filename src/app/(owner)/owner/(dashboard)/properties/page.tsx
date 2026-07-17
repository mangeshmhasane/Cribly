import Link from "next/link";
import {
  BadgeCheck,
  BedDouble,
  Building2,
  ClipboardList,
  Home,
  Plus,
  UsersRound,
} from "lucide-react";
import {
  CommandHero,
  MetricCard,
  ProgressRow,
  SectionCard,
} from "@/features/admin/components/command-center";
import { OwnerPropertyFilters } from "@/features/owner/properties/components/owner-property-filters";
import { OwnerPropertyTable } from "@/features/owner/properties/components/owner-property-table";
import {
  getOwnerProperties,
  getOwnerPropertyUsage,
} from "@/features/owner/properties/queries";
import {
  parseOwnerPropertyFilters,
  type OwnerPropertySearchParamsInput,
} from "@/features/owner/properties/search-params";
import { getCurrentOwnerProfile } from "@/server/auth/current-owner";

type OwnerPropertiesPageProps = {
  searchParams?: Promise<OwnerPropertySearchParamsInput>;
};

export default async function OwnerPropertiesPage({ searchParams }: OwnerPropertiesPageProps) {
  const owner = await getCurrentOwnerProfile();
  const filters = parseOwnerPropertyFilters((await searchParams) ?? {});
  const [properties, usage] = owner
    ? await Promise.all([getOwnerProperties(filters), getOwnerPropertyUsage()])
    : [[], null];
  const approvedCount = properties.filter((property) => property.status === "APPROVED").length;
  const pendingCount = properties.filter((property) => property.status === "PENDING_REVIEW").length;
  const rejectedCount = properties.filter((property) => property.status === "REJECTED").length;
  const totalLeads = properties.reduce((total, property) => total + property.leadCounts.total, 0);
  const totalAvailable = properties.reduce(
    (total, property) => total + (property.availableBeds ?? 0),
    0,
  );
  const propertyLimit = usage?.propertyLimit ?? 1;
  const usageTotal = usage?.totalProperties ?? properties.length;

  return (
    <div className="grid gap-6">
      <CommandHero
        eyebrow="Owner portal"
        title="My Properties"
        description="Manage listing quality, approval status, room inventory, photos, leads, and availability from one command view."
        actions={
          owner ? (
            <Link
              href="/owner/properties/new"
              className="inline-flex h-10 items-center gap-2 rounded-md bg-white px-4 text-sm font-semibold text-slate-950 hover:bg-white/90"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add property
            </Link>
          ) : null
        }
      >
        <div className="grid gap-4 rounded-lg bg-white p-4 text-slate-950 md:grid-cols-3">
          <ProgressRow
            label="Property slots used"
            value={usageTotal}
            total={Math.max(propertyLimit, 1)}
            tone="bg-blue-600"
          />
          <ProgressRow
            label="Active listings"
            value={approvedCount}
            total={Math.max(properties.length, 1)}
            tone="bg-emerald-500"
          />
          <ProgressRow
            label="Review queue"
            value={pendingCount}
            total={Math.max(properties.length, 1)}
            tone="bg-amber-500"
          />
        </div>
      </CommandHero>

      {owner ? (
        <>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <MetricCard
              label="Total Properties"
              value={usageTotal}
              helper={`${propertyLimit} package limit`}
              icon={Home}
              tone="blue"
            />
            <MetricCard
              label="Active Listings"
              value={approvedCount}
              helper="Visible to seekers"
              icon={BadgeCheck}
              tone="emerald"
            />
            <MetricCard
              label="Pending Review"
              value={pendingCount}
              helper={`${rejectedCount} rejected`}
              icon={ClipboardList}
              tone="amber"
            />
            <MetricCard
              label="Available Slots"
              value={totalAvailable}
              helper="Owner-updated availability"
              icon={BedDouble}
              tone="purple"
            />
            <MetricCard
              label="Total Leads"
              value={totalLeads}
              helper="Across properties"
              icon={UsersRound}
              tone="emerald"
            />
          </section>

          <OwnerPropertyFilters
            filters={filters}
            resultCount={properties.length}
            totalProperties={usageTotal}
            propertyLimit={propertyLimit}
            whatsappLeadAccess={usage?.whatsappLeadAccess ?? false}
            leadExportAccess={usage?.leadExportAccess ?? false}
          />

          <OwnerPropertyTable properties={properties} />

          <SectionCard
            title="Property Operations"
            description="Use this checklist before submitting changes or scaling to the next package."
          >
            <div className="grid gap-4 md:grid-cols-3">
              <div className="rounded-lg border p-4">
                <Building2 className="h-5 w-5 text-blue-600" aria-hidden="true" />
                <p className="mt-3 font-semibold">Listing health</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Keep photos, rent, amenities, food menu, and availability updated.
                </p>
              </div>
              <div className="rounded-lg border p-4">
                <ClipboardList className="h-5 w-5 text-amber-600" aria-hidden="true" />
                <p className="mt-3 font-semibold">Admin review</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Rejected listings should be corrected from the property overview page.
                </p>
              </div>
              <div className="rounded-lg border p-4">
                <UsersRound className="h-5 w-5 text-emerald-600" aria-hidden="true" />
                <p className="mt-3 font-semibold">Lead conversion</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Use lead counts to identify properties that need faster follow-up.
                </p>
              </div>
            </div>
          </SectionCard>
        </>
      ) : (
        <div className="rounded-lg border bg-card p-6">
          <h2 className="text-lg font-semibold">Owner profile required</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            No owner profile is available for this session. Add an owner profile or set
            DEV_OWNER_PROFILE_ID while the auth module is still pending.
          </p>
        </div>
      )}
    </div>
  );
}
