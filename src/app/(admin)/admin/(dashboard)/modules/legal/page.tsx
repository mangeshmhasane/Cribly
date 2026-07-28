import Link from "next/link";
import { BookOpenCheck, Clock3, FileCheck2, FileText, History, ShieldCheck } from "lucide-react";
import {
  CommandHero,
  MetricCard,
  SectionCard,
} from "@/features/admin/components/command-center";
import { updateLegalPolicyAction } from "@/features/legal/actions";
import { getAdminLegalPoliciesData } from "@/features/legal/queries";
import { formatDate } from "@/lib/format";
import { requireAdminPermission } from "@/server/auth/current-admin";

const audienceLabels = {
  USERS: "Users",
  OWNERS: "PG owners",
  BOTH: "Users + owners",
};

const statusClasses = {
  PUBLISHED: "bg-emerald-50 text-emerald-700",
  DRAFT: "bg-amber-50 text-amber-700",
  INACTIVE: "bg-slate-100 text-slate-700",
};

export default async function AdminLegalPoliciesPage() {
  await requireAdminPermission("admin.cms.manage");
  const data = await getAdminLegalPoliciesData();

  return (
    <div className="grid gap-6">
      <CommandHero
        eyebrow="Legal compliance"
        title="Legal & Policies"
        description="Manage CRIBLY legal pages from admin: edit copy, publish public versions, keep history, and audit policy changes without touching code."
      >
        <div className="grid gap-4 rounded-lg bg-white p-4 text-slate-950 md:grid-cols-3">
          <div>
            <p className="text-sm font-medium text-slate-500">Published pages</p>
            <p className="mt-1 text-lg font-semibold">
              {data.stats.published} / {data.stats.total}
            </p>
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">Version snapshots</p>
            <p className="mt-1 text-lg font-semibold">{data.stats.versions}</p>
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">Public footer</p>
            <p className="mt-1 text-lg font-semibold">Auto-linked</p>
          </div>
        </div>
      </CommandHero>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Policies"
          value={data.stats.total}
          helper="Managed legal documents"
          icon={FileText}
          tone="blue"
        />
        <MetricCard
          label="Published"
          value={data.stats.published}
          helper="Visible on public pages"
          icon={FileCheck2}
          tone="emerald"
        />
        <MetricCard
          label="Drafts"
          value={data.stats.drafts}
          helper="Saved but not public"
          icon={Clock3}
          tone="amber"
        />
        <MetricCard
          label="Versions"
          value={data.stats.versions}
          helper="Policy history records"
          icon={History}
          tone="purple"
        />
      </section>

      <section className="grid gap-6">
        {data.policies.map((policy) => (
          <SectionCard
            key={policy.id}
            title={policy.title}
            description={`${policy.routePath} - ${audienceLabels[policy.audience]}`}
            action={
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusClasses[policy.status]}`}>
                  {policy.status.toLowerCase()}
                </span>
                <Link
                  href={policy.routePath}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-md border bg-background px-3 py-1.5 text-xs font-semibold hover:bg-accent"
                >
                  Preview
                </Link>
              </div>
            }
          >
            <div className="grid gap-5 xl:grid-cols-[1fr_320px]">
              <form action={updateLegalPolicyAction} className="grid gap-4">
                <input type="hidden" name="policyId" value={policy.id} />
                <div className="grid gap-3 md:grid-cols-[1fr_220px]">
                  <label className="grid gap-1 text-sm">
                    <span className="font-medium">Title</span>
                    <input
                      name="title"
                      defaultValue={policy.title}
                      className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
                      required
                    />
                  </label>
                  <label className="grid gap-1 text-sm">
                    <span className="font-medium">Audience</span>
                    <select
                      name="audience"
                      defaultValue={policy.audience}
                      className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
                    >
                      <option value="USERS">Users</option>
                      <option value="OWNERS">PG owners</option>
                      <option value="BOTH">Users + owners</option>
                    </select>
                  </label>
                </div>
                <label className="grid gap-1 text-sm">
                  <span className="font-medium">Description</span>
                  <input
                    name="description"
                    defaultValue={policy.description}
                    className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
                    required
                  />
                </label>
                <label className="grid gap-1 text-sm">
                  <span className="font-medium">Policy content</span>
                  <textarea
                    name="content"
                    defaultValue={policy.content}
                    rows={14}
                    className="min-h-80 rounded-md border bg-background px-3 py-2 font-mono text-sm leading-6 outline-none focus:ring-2 focus:ring-ring"
                    required
                  />
                </label>
                <label className="grid gap-1 text-sm">
                  <span className="font-medium">Change note</span>
                  <input
                    name="changeNote"
                    placeholder="Example: Updated refund wording after legal review"
                    className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
                  />
                </label>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="submit"
                    name="actionType"
                    value="SAVE_DRAFT"
                    className="h-10 rounded-md border bg-background px-4 text-sm font-medium hover:bg-accent"
                  >
                    Save draft
                  </button>
                  <button
                    type="submit"
                    name="actionType"
                    value="PUBLISH"
                    className="h-10 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                  >
                    Publish
                  </button>
                  <button
                    type="submit"
                    name="actionType"
                    value="DEACTIVATE"
                    className="h-10 rounded-md border border-rose-200 bg-rose-50 px-4 text-sm font-medium text-rose-700 hover:bg-rose-100"
                  >
                    Deactivate
                  </button>
                </div>
              </form>

              <div className="grid content-start gap-4">
                <div className="rounded-lg border bg-background p-4">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-5 w-5 text-emerald-600" aria-hidden="true" />
                    <h3 className="font-semibold">Publishing status</h3>
                  </div>
                  <dl className="mt-4 grid gap-3 text-sm">
                    <div>
                      <dt className="text-muted-foreground">Last updated</dt>
                      <dd className="font-medium">{formatDate(policy.updatedAt)}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Published on</dt>
                      <dd className="font-medium">
                        {policy.publishedAt ? formatDate(policy.publishedAt) : "Not published"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Updated by</dt>
                      <dd className="font-medium">
                        {policy.updatedBy?.name ?? policy.updatedBy?.email ?? "System"}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="rounded-lg border bg-background p-4">
                  <div className="flex items-center gap-2">
                    <BookOpenCheck className="h-5 w-5 text-blue-600" aria-hidden="true" />
                    <h3 className="font-semibold">Recent versions</h3>
                  </div>
                  <div className="mt-4 grid gap-3">
                    {policy.versions.map((version) => (
                      <div key={version.id} className="rounded-md border bg-card p-3 text-sm">
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-semibold">v{version.version}</p>
                          <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${statusClasses[version.status]}`}>
                            {version.status.toLowerCase()}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {formatDate(version.createdAt)} by{" "}
                          {version.createdBy?.name ?? version.createdBy?.email ?? "System"}
                        </p>
                        {version.changeNote ? (
                          <p className="mt-2 text-xs leading-5 text-muted-foreground">
                            {version.changeNote}
                          </p>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </SectionCard>
        ))}
      </section>

      <SectionCard
        title="Recent Legal Audit"
        description="Latest legal policy save, publish, and deactivate actions."
      >
        <div className="grid gap-3">
          {data.auditLogs.map((log) => (
            <div key={log.id} className="rounded-lg border bg-background p-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-medium">{log.action.replaceAll("_", " ")}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{log.entityType}</p>
                </div>
                <span className="text-xs text-muted-foreground">{formatDate(log.createdAt)}</span>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                By {log.adminUser?.name ?? log.adminUser?.email ?? "Admin"}
              </p>
            </div>
          ))}
          {data.auditLogs.length === 0 ? (
            <p className="rounded-lg border bg-background p-4 text-sm text-muted-foreground">
              Legal policy activity will appear here after admin updates.
            </p>
          ) : null}
        </div>
      </SectionCard>
    </div>
  );
}
