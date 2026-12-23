import { KeyRound, ShieldCheck, UserCog, UsersRound } from "lucide-react";
import {
  CommandHero,
  MetricCard,
  SectionCard,
} from "@/features/admin/components/command-center";
import {
  createAdminUserAction,
  resetPortalPasswordAction,
  updateAdminUserRoleAction,
} from "@/features/admin/roles/actions";
import {
  adminPermissionLabels,
  adminRoleDescriptions,
  adminRoleLabels,
  adminRoleOptions,
  adminStatusLabels,
} from "@/features/admin/roles/admin-role-labels";
import { getAdminRolesData } from "@/features/admin/roles/queries";
import { formatDate } from "@/lib/format";
import { requireAdminPermission } from "@/server/auth/current-admin";

function statusTone(status: string) {
  if (status === "ACTIVE") {
    return "bg-emerald-50 text-emerald-700";
  }

  if (status === "SUSPENDED") {
    return "bg-rose-50 text-rose-700";
  }

  return "bg-slate-100 text-slate-700";
}

export default async function AdminRolesPage() {
  await requireAdminPermission("admin.roles.manage");
  const data = await getAdminRolesData();

  return (
    <div className="grid gap-6">
      <CommandHero
        eyebrow="Access control"
        title="Admin Roles and Permissions"
        description="Create admin accounts, assign operational roles, control access boundaries, and keep an audit trail for sensitive authority changes."
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Admin users" value={data.stats.totalAdmins} helper="All admin accounts" icon={UsersRound} tone="blue" />
        <MetricCard label="Active admins" value={data.stats.activeAdmins} helper="Can access admin portal" icon={ShieldCheck} tone="emerald" />
        <MetricCard label="Super admins" value={data.stats.superAdmins} helper="Full authority" icon={KeyRound} tone="purple" />
        <MetricCard label="Permissions" value={data.stats.totalPermissions} helper="Platform controls" icon={UserCog} tone="amber" />
      </section>

      <section className="grid gap-6 xl:grid-cols-[minmax(360px,0.8fr)_minmax(0,1.2fr)]">
        <SectionCard title="Create Admin" description="Use a temporary password and ask the admin to change it after first login.">
          <form action={createAdminUserAction} className="grid gap-3">
            <input
              name="name"
              required
              minLength={2}
              placeholder="Full name"
              className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
            />
            <input
              name="email"
              type="email"
              required
              placeholder="name@cribly.in"
              className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
            />
            <input
              name="password"
              type="password"
              required
              minLength={16}
              placeholder="Temporary password"
              className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
            />
            <select name="role" defaultValue="SUPPORT" className="h-10 rounded-md border bg-background px-3 text-sm">
              {adminRoleOptions.map((role) => (
                <option key={role} value={role}>{adminRoleLabels[role]}</option>
              ))}
            </select>
            <button type="submit" className="h-10 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90">
              Create admin
            </button>
          </form>
        </SectionCard>

        <SectionCard title={`Admin Accounts (${data.admins.length})`} description="Update role and access status without deleting audit history.">
          <div className="grid max-h-[620px] gap-3 overflow-y-auto pr-1">
            {data.admins.map((admin) => (
              <form key={admin.id} action={updateAdminUserRoleAction} className="grid gap-3 rounded-lg border bg-background p-4 lg:grid-cols-[1fr_180px_150px_auto]">
                <input type="hidden" name="adminId" value={admin.id} />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold">{admin.name ?? admin.email}</p>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusTone(admin.status)}`}>
                      {adminStatusLabels[admin.status]}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{admin.email}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Last login: {admin.lastLoginAt ? formatDate(admin.lastLoginAt) : "Not yet"}
                  </p>
                </div>
                <select name="role" defaultValue={admin.role} className="h-10 rounded-md border bg-card px-3 text-sm">
                  {adminRoleOptions.map((role) => (
                    <option key={role} value={role}>{adminRoleLabels[role]}</option>
                  ))}
                </select>
                <select name="status" defaultValue={admin.status} className="h-10 rounded-md border bg-card px-3 text-sm">
                  {Object.entries(adminStatusLabels).map(([status, label]) => (
                    <option key={status} value={status}>{label}</option>
                  ))}
                </select>
                <button type="submit" className="h-10 rounded-md border px-4 text-sm font-semibold hover:bg-accent">
                  Save
                </button>
              </form>
            ))}
          </div>
        </SectionCard>
      </section>

      <SectionCard title="Controlled password reset" description="Verify the account holder through the approved support process before resetting. Record the support ticket and share the new password through an approved secure channel.">
        <form action={resetPortalPasswordAction} className="grid gap-3 sm:grid-cols-2">
          <select name="role" aria-label="Account type" className="h-10 rounded-md border bg-background px-3 text-sm">
            <option value="owner">Owner</option>
            <option value="admin">Administrator</option>
          </select>
          <input name="email" type="email" required placeholder="Account email" aria-label="Account email" className="h-10 rounded-md border bg-background px-3 text-sm" />
          <input name="ticket" required minLength={8} maxLength={100} placeholder="Support ticket reference" aria-label="Support ticket reference" className="h-10 rounded-md border bg-background px-3 text-sm" />
          <input name="actorPassword" type="password" required autoComplete="current-password" placeholder="Your current password" aria-label="Your current password" className="h-10 rounded-md border bg-background px-3 text-sm" />
          <input name="password" type="password" required minLength={16} maxLength={80} autoComplete="new-password" placeholder="New password" aria-label="New password" className="h-10 rounded-md border bg-background px-3 text-sm" />
          <input name="confirmPassword" type="password" required minLength={16} maxLength={80} autoComplete="new-password" placeholder="Confirm new password" aria-label="Confirm new password" className="h-10 rounded-md border bg-background px-3 text-sm" />
          <button type="submit" className="h-10 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90">Reset password and sign out sessions</button>
        </form>
      </SectionCard>

      <SectionCard title="Permission Matrix" description="This is the authority map CRIBLY uses to separate support, finance, operations, and review work.">
        <div className="grid gap-4 lg:grid-cols-2">
          {data.roleSummaries.map((summary) => (
            <article key={summary.role} className="rounded-lg border bg-background p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-semibold">{adminRoleLabels[summary.role]}</h2>
                  <p className="mt-1 text-sm leading-6 text-muted-foreground">
                    {adminRoleDescriptions[summary.role]}
                  </p>
                </div>
                <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                  {summary.permissionCount} permissions
                </span>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {summary.permissions.map((permission) => (
                  <span key={permission} className="rounded-full border bg-card px-2.5 py-1 text-xs">
                    {adminPermissionLabels[permission]}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </div>
      </SectionCard>

      <SectionCard title="Recent Role Activity" description="Sensitive admin access changes are written to the audit history.">
        <div className="grid gap-2">
          {data.auditLogs.map((log) => (
            <div key={log.id} className="rounded-md border bg-background p-3 text-sm">
              <p className="font-semibold">{log.action.replaceAll("_", " ")}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {formatDate(log.createdAt)} by {log.adminUser?.name ?? log.adminUser?.email ?? "System"}
              </p>
            </div>
          ))}
          {data.auditLogs.length === 0 ? (
            <p className="rounded-md border bg-background p-3 text-sm text-muted-foreground">
              No role activity yet.
            </p>
          ) : null}
        </div>
      </SectionCard>
    </div>
  );
}
