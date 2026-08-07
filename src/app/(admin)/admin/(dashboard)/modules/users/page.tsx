import Link from "next/link";
import {
  BookmarkCheck,
  Building2,
  CircleAlert,
  Mail,
  Phone,
  ShieldCheck,
  UserRound,
  UserRoundCheck,
  UsersRound,
} from "lucide-react";
import {
  CommandHero,
  MetricCard,
  ProgressRow,
  SectionCard,
} from "@/features/admin/components/command-center";
import { getAdminUsersData } from "@/features/admin/users/queries";
import { ownerPlanLabels, ownerVerificationStatusLabels } from "@/features/admin/owners/owner-labels";
import { adminLeadStatusLabels, leadTypeLabels } from "@/features/admin/leads/admin-lead-status";
import { formatDate } from "@/lib/format";

type AdminUsersPageProps = {
  searchParams?: Promise<{
    userId?: string;
  }>;
};

function getStatusTone(status: string) {
  if (status === "ACTIVE" || status === "VERIFIED") {
    return "bg-emerald-50 text-emerald-700";
  }

  if (status === "SUSPENDED" || status === "INACTIVE") {
    return "bg-rose-50 text-rose-700";
  }

  return "bg-amber-50 text-amber-700";
}

function formatLabel(value: string | null) {
  return value ? value.replaceAll("_", " ") : "Not listed";
}

export default async function AdminUsersPage({ searchParams }: AdminUsersPageProps) {
  const params = (await searchParams) ?? {};
  const data = await getAdminUsersData(params.userId);
  const selectedUser = data.selectedUser;

  return (
    <div className="grid gap-6">
      <CommandHero
        eyebrow="People operations"
        title="Admin Users"
        description="Manage platform users, owners, account status, contact identity, saved PG activity, and request history."
      >
        <div className="grid gap-4 rounded-lg bg-white p-4 text-slate-950 md:grid-cols-3">
          <ProgressRow
            label="Active users"
            value={data.stats.activeUsers}
            total={Math.max(data.stats.totalUsers, 1)}
            tone="bg-emerald-500"
          />
          <ProgressRow
            label="Seekers"
            value={data.stats.seekers}
            total={Math.max(data.stats.totalUsers, 1)}
            tone="bg-blue-600"
          />
          <ProgressRow
            label="Owners"
            value={data.stats.owners}
            total={Math.max(data.stats.totalUsers, 1)}
            tone="bg-purple-500"
          />
        </div>
      </CommandHero>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <MetricCard
          label="Total users"
          value={data.stats.totalUsers}
          helper="Owners and seekers"
          icon={UsersRound}
          tone="blue"
        />
        <MetricCard
          label="Active"
          value={data.stats.activeUsers}
          helper="Can use platform"
          icon={UserRoundCheck}
          tone="emerald"
        />
        <MetricCard
          label="Seekers"
          value={data.stats.seekers}
          helper="PG discovery users"
          icon={UserRound}
          tone="blue"
        />
        <MetricCard
          label="Owners"
          value={data.stats.owners}
          helper="Business accounts"
          icon={Building2}
          tone="purple"
        />
        <MetricCard
          label="Suspended"
          value={data.stats.suspendedUsers}
          helper="Restricted accounts"
          icon={CircleAlert}
          tone="rose"
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-[minmax(360px,0.95fr)_minmax(0,1.2fr)]">
        <SectionCard title={`Users (${data.users.length})`} description="Select a user to inspect account and activity.">
          <div className="grid max-h-[760px] gap-2 overflow-y-auto pr-1">
            {data.users.map((user) => (
              <Link
                key={user.id}
                href={`/admin/modules/users?userId=${user.id}`}
                className={`rounded-lg border p-3 transition hover:border-primary/60 ${
                  selectedUser?.id === user.id ? "border-primary bg-blue-50/60" : "bg-background"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{user.displayName}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {user.phone ?? user.email ?? "Contact not listed"}
                    </p>
                  </div>
                  <span className={`rounded-full px-2 py-1 text-xs font-semibold ${getStatusTone(user.status)}`}>
                    {formatLabel(user.status)}
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span>{formatLabel(user.role)}</span>
                  <span>{user._count.leads} leads - {user._count.savedProperties} saved</span>
                </div>
              </Link>
            ))}
          </div>
        </SectionCard>

        {selectedUser ? (
          <div className="grid gap-6">
            <SectionCard
              title={selectedUser.displayName}
              description="Identity, account status, contact details, owner linkage, and latest activity."
              action={
                selectedUser.ownerProfile ? (
                  <Link
                    href={`/admin/owners/${selectedUser.ownerProfile.id}`}
                    className="inline-flex h-9 items-center rounded-md border px-3 text-sm font-medium hover:bg-accent"
                  >
                    Open owner controls
                  </Link>
                ) : null
              }
            >
              <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
                <div className="grid gap-3 text-sm sm:grid-cols-2">
                  <p className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-blue-600" aria-hidden="true" />
                    {selectedUser.phone ?? "Phone not listed"}
                  </p>
                  <p className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-blue-600" aria-hidden="true" />
                    {selectedUser.email ?? "Email not listed"}
                  </p>
                  <p>
                    <span className="font-medium">Role:</span> {formatLabel(selectedUser.role)}
                  </p>
                  <p>
                    <span className="font-medium">City:</span> {selectedUser.city ?? "Not listed"}
                  </p>
                  <p>
                    <span className="font-medium">Occupation:</span>{" "}
                    {selectedUser.occupation ?? "Not listed"}
                  </p>
                  <p>
                    <span className="font-medium">Preferred sharing:</span>{" "}
                    {formatLabel(selectedUser.preferredSharingType)}
                  </p>
                </div>
                <div className="rounded-lg border bg-slate-50 p-4">
                  <p className="font-semibold">Activity summary</p>
                  <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                    <div className="rounded-md bg-white p-3">
                      <p className="text-xs text-muted-foreground">Leads</p>
                      <p className="mt-1 text-xl font-semibold">{selectedUser._count.leads}</p>
                    </div>
                    <div className="rounded-md bg-white p-3">
                      <p className="text-xs text-muted-foreground">Saved PGs</p>
                      <p className="mt-1 text-xl font-semibold">{selectedUser._count.savedProperties}</p>
                    </div>
                    <div className="rounded-md bg-white p-3">
                      <p className="text-xs text-muted-foreground">Visits</p>
                      <p className="mt-1 text-xl font-semibold">{selectedUser._count.visitBookings}</p>
                    </div>
                    <div className="rounded-md bg-white p-3">
                      <p className="text-xs text-muted-foreground">Reviews</p>
                      <p className="mt-1 text-xl font-semibold">{selectedUser._count.reviews}</p>
                    </div>
                  </div>
                </div>
              </div>
            </SectionCard>

            {selectedUser.ownerProfile ? (
              <SectionCard title="Owner account linkage" description="Business and package status for owner users.">
                <div className="grid gap-4 sm:grid-cols-4">
                  <div className="rounded-md border p-3">
                    <p className="text-xs text-muted-foreground">Verification</p>
                    <p className="mt-1 font-semibold">
                      {ownerVerificationStatusLabels[selectedUser.ownerProfile.verificationStatus]}
                    </p>
                  </div>
                  <div className="rounded-md border p-3">
                    <p className="text-xs text-muted-foreground">Package</p>
                    <p className="mt-1 font-semibold">{ownerPlanLabels[selectedUser.ownerProfile.plan]}</p>
                  </div>
                  <div className="rounded-md border p-3">
                    <p className="text-xs text-muted-foreground">Properties</p>
                    <p className="mt-1 font-semibold">
                      {selectedUser.ownerProfile._count.properties} / {selectedUser.ownerProfile.propertyLimit}
                    </p>
                  </div>
                  <div className="rounded-md border p-3">
                    <p className="text-xs text-muted-foreground">KYC docs</p>
                    <p className="mt-1 font-semibold">{selectedUser.ownerProfile._count.documents}</p>
                  </div>
                </div>
              </SectionCard>
            ) : null}

            <section className="grid gap-6 lg:grid-cols-2">
              <SectionCard
                title="Recent leads / requests"
                description="Latest inquiries created by or linked to this user."
                action={<ShieldCheck className="h-5 w-5 text-primary" aria-hidden="true" />}
              >
                {selectedUser.leads.length > 0 ? (
                  <div className="grid gap-3">
                    {selectedUser.leads.map((lead) => (
                      <div key={lead.id} className="rounded-md border p-3 text-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="font-semibold">{leadTypeLabels[lead.type] ?? lead.type}</p>
                          <span className="rounded-full bg-secondary px-2 py-1 text-xs font-semibold">
                            {adminLeadStatusLabels[lead.status] ?? lead.status}
                          </span>
                        </div>
                        <p className="mt-1 text-muted-foreground">
                          {lead.property
                            ? `${lead.property.title}, ${lead.property.locality}`
                            : lead.preferredLocality ?? "Area not listed"}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">{formatDate(lead.createdAt)}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="rounded-md border bg-background p-4 text-sm text-muted-foreground">
                    No leads or requests yet.
                  </p>
                )}
              </SectionCard>

              <SectionCard
                title="Saved properties"
                description="Recent PGs saved by seeker users."
                action={<BookmarkCheck className="h-5 w-5 text-primary" aria-hidden="true" />}
              >
                {selectedUser.savedProperties.length > 0 ? (
                  <div className="grid gap-3">
                    {selectedUser.savedProperties.map((saved) => (
                      <Link
                        key={`${selectedUser.id}-${saved.property.id}`}
                        href={`/admin/properties/${saved.property.id}`}
                        className="rounded-md border p-3 text-sm hover:border-primary/60"
                      >
                        <p className="font-semibold">{saved.property.title}</p>
                        <p className="mt-1 text-muted-foreground">
                          {saved.property.locality}, {saved.property.city}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">{formatDate(saved.createdAt)}</p>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p className="rounded-md border bg-background p-4 text-sm text-muted-foreground">
                    No saved properties yet.
                  </p>
                )}
              </SectionCard>
            </section>
          </div>
        ) : (
          <SectionCard title="No users found" description="Users will appear here after seeker or owner signup.">
            <p className="text-sm text-muted-foreground">The user queue is empty.</p>
          </SectionCard>
        )}
      </section>
    </div>
  );
}
