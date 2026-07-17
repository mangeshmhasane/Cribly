import { ShieldCheck, UserCheck, UserRoundPlus, UsersRound, WalletCards } from "lucide-react";
import {
  CommandHero,
  MetricCard,
  ProgressRow,
  SectionCard,
} from "@/features/admin/components/command-center";
import { AdminCreateOwnerForm } from "@/features/admin/owners/components/admin-create-owner-form";
import { AdminOwnerFilters } from "@/features/admin/owners/components/admin-owner-filters";
import { AdminOwnerTable } from "@/features/admin/owners/components/admin-owner-table";
import { getAdminOwners } from "@/features/admin/owners/queries";
import {
  parseAdminOwnerFilters,
  type AdminOwnerSearchParamsInput,
} from "@/features/admin/owners/search-params";

type AdminOwnersPageProps = {
  searchParams: Promise<AdminOwnerSearchParamsInput>;
};

export default async function AdminOwnersPage({ searchParams }: AdminOwnersPageProps) {
  const filters = parseAdminOwnerFilters(await searchParams);
  const owners = await getAdminOwners(filters);
  const pendingOwners = owners.filter((owner) =>
    ["PENDING", "UNDER_REVIEW"].includes(owner.verificationStatus),
  ).length;
  const verifiedOwners = owners.filter((owner) => owner.verificationStatus === "VERIFIED").length;
  const paidOwners = owners.filter((owner) => owner.plan !== "FREE").length;
  const whatsappEnabledOwners = owners.filter((owner) => owner.whatsappLeadAccess).length;

  return (
    <div className="grid gap-6">
      <CommandHero
        eyebrow="Admin command center"
        title="Owners"
        description="Control owner verification, packages, property limits, and lead access rights."
      >
        <div className="grid gap-4 rounded-lg bg-white p-4 text-slate-950 md:grid-cols-2">
          <ProgressRow
            label="Verified owners"
            value={verifiedOwners}
            total={Math.max(owners.length, 1)}
            tone="bg-emerald-500"
          />
          <ProgressRow
            label="Pending verification"
            value={pendingOwners}
            total={Math.max(owners.length, 1)}
            tone="bg-amber-500"
          />
        </div>
      </CommandHero>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Total owners"
          value={owners.length}
          helper="All registered owner accounts"
          icon={UsersRound}
          tone="blue"
        />
        <MetricCard
          label="Verified owners"
          value={verifiedOwners}
          helper="KYC approved owners"
          icon={ShieldCheck}
          tone="emerald"
        />
        <MetricCard
          label="Pending KYC"
          value={pendingOwners}
          helper="Needs admin review"
          icon={UserCheck}
          tone="amber"
        />
        <MetricCard
          label="Paid packages"
          value={paidOwners}
          helper={`${whatsappEnabledOwners} with WhatsApp access`}
          icon={WalletCards}
          tone="purple"
        />
      </section>

      <AdminCreateOwnerForm />

      <SectionCard
        title="Owner control table"
        description="Search owners, review package rights, and open detailed owner controls."
        action={
          <span className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
            <UserRoundPlus className="h-3.5 w-3.5" aria-hidden="true" />
            {owners.length} results
          </span>
        }
      >
        <div className="grid gap-4">
          <AdminOwnerFilters filters={filters} resultCount={owners.length} />
          <AdminOwnerTable owners={owners} />
        </div>
      </SectionCard>
    </div>
  );
}
