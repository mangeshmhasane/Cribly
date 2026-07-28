import Link from "next/link";
import type { LegalPolicyAudience, LegalPolicyStatus } from "@prisma/client";
import {
  BookOpenCheck,
  Building2,
  CheckCircle2,
  CircleAlert,
  FileText,
  Image as ImageIcon,
  LayoutTemplate,
  Megaphone,
  PenLine,
  SearchCheck,
} from "lucide-react";
import {
  CommandHero,
  MetricCard,
  ProgressRow,
  SectionCard,
} from "@/features/admin/components/command-center";
import { getContentModuleData } from "@/features/admin/platform-modules/queries";
import { formatDate } from "@/lib/format";
import { requireAdminPermission } from "@/server/auth/current-admin";

type ContentModuleData = Awaited<ReturnType<typeof getContentModuleData>>;
type ContentPolicy = ContentModuleData["policies"][number];
type ContentCity = ContentModuleData["cities"][number];
type FeaturedProperty = ContentModuleData["featuredProperties"][number];
type ContentAuditLog = ContentModuleData["auditLogs"][number];

const policyStatusClass: Record<LegalPolicyStatus, string> = {
  PUBLISHED: "bg-emerald-50 text-emerald-700",
  DRAFT: "bg-amber-50 text-amber-700",
  INACTIVE: "bg-slate-100 text-slate-700",
};

const audienceLabels: Record<LegalPolicyAudience, string> = {
  USERS: "Users",
  OWNERS: "PG owners",
  BOTH: "Users + owners",
};

export default async function AdminContentModulePage() {
  await requireAdminPermission("admin.cms.manage");
  const data = await getContentModuleData();
  const readinessChecks = [
    {
      label: "Legal pages published",
      ok: data.stats.publishedPolicies === data.stats.policies,
      helper: `${data.stats.publishedPolicies}/${data.stats.policies} policies published`,
      href: "/admin/modules/legal",
    },
    {
      label: "Popular destination images",
      ok: data.cityCardsMissingImages.length === 0,
      helper:
        data.cityCardsMissingImages.length === 0
          ? "All popular destinations have images."
          : `${data.cityCardsMissingImages.length} popular city images missing`,
      href: "/admin/modules/master-data",
    },
    {
      label: "Featured PG supply",
      ok: data.featuredProperties.length >= 4,
      helper: `${data.featuredProperties.length} featured PGs available`,
      href: "/admin/properties",
    },
    {
      label: "Active homepage cities",
      ok: data.stats.popularCities >= 6,
      helper: `${data.stats.popularCities} active popular cities`,
      href: "/admin/modules/master-data",
    },
  ];

  return (
    <div className="grid gap-6">
      <CommandHero
        eyebrow="Marketing operations"
        title="Content Management"
        description="Control CRIBLY homepage readiness, legal content publishing, featured PG supply, and public content quality from one operational desk."
        actions={
          <>
            <Link
              href="/admin/modules/legal"
              className="inline-flex h-10 items-center rounded-md bg-white px-4 text-sm font-semibold text-slate-950 hover:bg-white/90"
            >
              Edit legal pages
            </Link>
            <Link
              href="/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-10 items-center rounded-md border border-white/20 px-4 text-sm font-semibold text-white hover:bg-white/10"
            >
              Preview homepage
            </Link>
          </>
        }
      >
        <div className="grid gap-4 rounded-lg bg-white p-4 text-slate-950 md:grid-cols-3">
          <ProgressRow
            label="Published legal pages"
            value={data.stats.publishedPolicies}
            total={Math.max(data.stats.policies, 1)}
            tone="bg-emerald-500"
          />
          <ProgressRow
            label="Homepage cities"
            value={data.stats.popularCities}
            total={Math.max(data.cities.length, 1)}
            tone="bg-blue-600"
          />
          <ProgressRow
            label="Content issues"
            value={data.stats.contentIssues}
            total={Math.max(data.stats.contentIssues + data.stats.publishedPolicies, 1)}
            tone="bg-amber-500"
          />
        </div>
      </CommandHero>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <MetricCard label="Policies" value={data.stats.policies} helper="Legal and agreement pages" icon={FileText} tone="blue" />
        <MetricCard label="Published" value={data.stats.publishedPolicies} helper={`${data.stats.draftPolicies} drafts`} icon={BookOpenCheck} tone="emerald" />
        <MetricCard label="Homepage cities" value={data.stats.popularCities} helper={`${data.stats.inactiveCities} inactive cities`} icon={LayoutTemplate} tone="purple" />
        <MetricCard label="Featured PGs" value={data.stats.featuredProperties} helper="Promotion supply" icon={Megaphone} tone="amber" />
        <MetricCard label="Issues" value={data.stats.contentIssues} helper="Needs content attention" icon={SearchCheck} tone="rose" />
      </section>

      <SectionCard
        title="Publishing Readiness"
        description="A quick content checklist before CRIBLY homepage, footer, and legal content is considered production-ready."
      >
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {readinessChecks.map((check) => {
            const Icon = check.ok ? CheckCircle2 : CircleAlert;

            return (
              <Link
                key={check.label}
                href={check.href}
                className="rounded-lg border bg-background p-4 transition hover:border-primary/50"
              >
                <Icon
                  className={check.ok ? "h-5 w-5 text-emerald-600" : "h-5 w-5 text-amber-600"}
                  aria-hidden="true"
                />
                <p className="mt-3 font-semibold">{check.label}</p>
                <p className="mt-1 text-sm text-muted-foreground">{check.helper}</p>
              </Link>
            );
          })}
        </div>
      </SectionCard>

      <section className="grid gap-6 xl:grid-cols-[1fr_0.9fr]">
        <SectionCard
          title="Legal and Policy Content"
          description="Published policies appear in public footer/login/legal routes. Drafts and inactive policies need review."
          action={<Link href="/admin/modules/legal" className="text-sm font-medium text-primary hover:underline">Open legal editor</Link>}
        >
          <div className="grid gap-3">
            {data.policies.map((policy: ContentPolicy) => (
              <div key={policy.id} className="rounded-lg border bg-background p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{policy.title}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {policy.routePath} | {audienceLabels[policy.audience]}
                    </p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${policyStatusClass[policy.status]}`}>
                    {policy.status.toLowerCase()}
                  </span>
                </div>
                <p className="mt-3 text-sm leading-6 text-muted-foreground">{policy.description}</p>
                <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                  <span>{policy._count.versions} versions</span>
                  <span>Updated {formatDate(policy.updatedAt)}</span>
                  {policy.publishedAt ? <span>Published {formatDate(policy.publishedAt)}</span> : null}
                  <Link href={policy.routePath} target="_blank" rel="noreferrer" className="font-medium text-primary hover:underline">
                    Preview
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard
          title="Homepage Destination Readiness"
          description="Popular city cards should be active and have strong images/descriptions."
          action={<Link href="/admin/modules/master-data" className="text-sm font-medium text-primary hover:underline">Manage cities</Link>}
        >
          <div className="grid gap-3">
            {data.cities
              .filter((city: ContentCity) => city.isPopular)
              .map((city: ContentCity) => (
                <div key={city.id} className="rounded-lg border bg-background p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                      {city.imageUrl ? (
                        <ImageIcon className="h-5 w-5" aria-hidden="true" />
                      ) : (
                        <PenLine className="h-5 w-5" aria-hidden="true" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <p className="font-semibold">{city.city}</p>
                        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${city.isActive ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-700"}`}>
                          {city.isActive ? "Active" : "Inactive"}
                        </span>
                      </div>
                      <p className="mt-1 text-sm leading-6 text-muted-foreground">
                        {city.description ?? "Description not written yet."}
                      </p>
                      <p className="mt-2 truncate text-xs text-muted-foreground">
                        {city.imageUrl ?? "Image missing"}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            {data.cityCardsMissingImages.length > 0 ? (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                Missing city card images: {data.cityCardsMissingImages.map((city: ContentCity) => city.city).join(", ")}
              </div>
            ) : null}
          </div>
        </SectionCard>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1fr_0.85fr]">
        <SectionCard
          title="Featured PG Supply"
          description="Listings used for homepage and promotional sections."
          action={<Link href="/admin/properties" className="text-sm font-medium text-primary hover:underline">Manage listings</Link>}
        >
          {data.featuredProperties.length > 0 ? (
            <div className="grid gap-3 md:grid-cols-2">
              {data.featuredProperties.map((property: FeaturedProperty) => {
                const cover = property.images[0];

                return (
                  <Link
                    key={property.id}
                    href={`/admin/properties/${property.id}`}
                    className="overflow-hidden rounded-lg border bg-background transition hover:border-primary/50"
                  >
                    <div className="aspect-[16/9] bg-muted">
                      {cover ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={cover.url}
                          alt={cover.altText ?? property.title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                          No photo
                        </div>
                      )}
                    </div>
                    <div className="p-4">
                      <p className="font-semibold">{property.title}</p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {property.locality}, {property.city}
                      </p>
                      <p className="mt-2 text-xs text-muted-foreground">
                        Updated {formatDate(property.updatedAt)}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <p className="rounded-lg border bg-background p-4 text-sm text-muted-foreground">
              No featured PGs are active right now.
            </p>
          )}
        </SectionCard>

        <SectionCard
          title="Content Audit"
          description="Latest legal, city, and feature-content admin activity."
          action={<Building2 className="h-5 w-5 text-primary" aria-hidden="true" />}
        >
          <div className="grid gap-3">
            {data.auditLogs.map((log: ContentAuditLog) => (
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
                Content activity will appear here after admin changes.
              </p>
            ) : null}
          </div>
        </SectionCard>
      </section>
    </div>
  );
}
