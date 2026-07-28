import Link from "next/link";
import {
  Building2,
  Database,
  ListFilter,
  MapPinned,
  SlidersHorizontal,
  Tags,
} from "lucide-react";
import {
  CommandHero,
  MetricCard,
  SectionCard,
} from "@/features/admin/components/command-center";
import {
  deleteUnusedAmenityAction,
  upsertAmenityAction,
  upsertPlatformCityAction,
} from "@/features/admin/settings/actions";
import { getMasterDataModuleData } from "@/features/admin/platform-modules/queries";
import { formatDate } from "@/lib/format";
import { requireAdminPermission } from "@/server/auth/current-admin";

function localitiesText(value: unknown) {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string").join(", ")
    : "";
}

function groupedAmenities<T extends { category: string | null }>(amenities: T[]) {
  return amenities.reduce<Record<string, T[]>>((groups, amenity) => {
    const key = amenity.category ?? "Other";
    groups[key] = [...(groups[key] ?? []), amenity];
    return groups;
  }, {});
}

export default async function AdminMasterDataPage() {
  await requireAdminPermission("admin.settings.manage");
  const data = await getMasterDataModuleData();
  const amenitiesByCategory = groupedAmenities(data.amenities);

  return (
    <div className="grid gap-6">
      <CommandHero
        eyebrow="Platform taxonomy"
        title="City, Locality and Master Data"
        description="Manage CRIBLY city coverage, homepage destinations, locality suggestions, operational settings, and amenity/service master data from one place."
        actions={
          <Link
            href="/admin/modules/settings"
            className="inline-flex h-10 items-center rounded-md bg-white px-4 text-sm font-semibold text-slate-950 hover:bg-white/90"
          >
            Platform settings
          </Link>
        }
      >
        <div className="grid gap-4 rounded-lg bg-white p-4 text-slate-950 md:grid-cols-3">
          <div>
            <p className="text-sm font-medium text-slate-500">City master</p>
            <p className="mt-1 text-lg font-semibold">
              {data.stats.activeCities} active / {data.stats.cities} total
            </p>
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">Homepage destinations</p>
            <p className="mt-1 text-lg font-semibold">{data.stats.popularCities} popular cities</p>
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">Needs mapping</p>
            <p className="mt-1 text-lg font-semibold">{data.stats.unmanagedCities} property cities</p>
          </div>
        </div>
      </CommandHero>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <MetricCard label="Cities" value={data.stats.cities} helper="Master city records" icon={MapPinned} tone="blue" />
        <MetricCard label="Active cities" value={data.stats.activeCities} helper="Visible in forms/search" icon={Building2} tone="emerald" />
        <MetricCard label="Popular" value={data.stats.popularCities} helper="Homepage cards" icon={Tags} tone="purple" />
        <MetricCard label="Amenities" value={data.stats.amenities} helper="Amenity/service options" icon={Database} tone="amber" />
        <MetricCard label="Unused" value={data.stats.unusedAmenities} helper="Amenities not used yet" icon={ListFilter} tone="slate" />
      </section>

      <section className="grid gap-6 xl:grid-cols-[minmax(360px,0.85fr)_minmax(0,1.15fr)]">
        <SectionCard
          title="Add City"
          description="Add a city with localities and homepage destination controls."
          action={<MapPinned className="h-5 w-5 text-primary" aria-hidden="true" />}
        >
          <form action={upsertPlatformCityAction} className="grid gap-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1 text-sm">
                <span className="font-medium">City</span>
                <input name="city" required placeholder="Mumbai" className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring" />
              </label>
              <label className="grid gap-1 text-sm">
                <span className="font-medium">State</span>
                <input name="state" placeholder="Maharashtra" className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring" />
              </label>
            </div>
            <label className="grid gap-1 text-sm">
              <span className="font-medium">Description</span>
              <input name="description" placeholder="Popular work and student PG destination." className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring" />
            </label>
            <label className="grid gap-1 text-sm">
              <span className="font-medium">Image path or URL</span>
              <input name="imageUrl" placeholder="/images/destinations/mumbai.png" className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring" />
            </label>
            <label className="grid gap-1 text-sm">
              <span className="font-medium">Localities</span>
              <input name="localities" placeholder="Andheri, Powai, Navi Mumbai" className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring" />
            </label>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="grid gap-1 text-sm">
                <span className="font-medium">Popular</span>
                <select name="isPopular" defaultValue="true" className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring">
                  <option value="true">Yes</option>
                  <option value="false">No</option>
                </select>
              </label>
              <label className="grid gap-1 text-sm">
                <span className="font-medium">Active</span>
                <select name="isActive" defaultValue="true" className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring">
                  <option value="true">Yes</option>
                  <option value="false">No</option>
                </select>
              </label>
              <label className="grid gap-1 text-sm">
                <span className="font-medium">Sort</span>
                <input name="sortOrder" type="number" defaultValue="0" min="0" className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring" />
              </label>
            </div>
            <button type="submit" className="h-10 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90">
              Add city
            </button>
          </form>
        </SectionCard>

        <SectionCard
          title="City Master"
          description="Edit city metadata, localities, active status, homepage visibility, and sort order."
        >
          <div className="grid max-h-[760px] gap-3 overflow-y-auto pr-1">
            {data.cities.map((city) => (
              <form key={city.id} action={upsertPlatformCityAction} className="grid gap-3 rounded-lg border bg-background p-4">
                <input type="hidden" name="cityId" value={city.id} />
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold">{city.city}</h3>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {city.slug} | Updated {formatDate(city.updatedAt)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${city.isActive ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-700"}`}>
                      {city.isActive ? "Active" : "Inactive"}
                    </span>
                    {city.isPopular ? (
                      <span className="rounded-full bg-purple-50 px-2.5 py-1 text-xs font-semibold text-purple-700">
                        Homepage
                      </span>
                    ) : null}
                  </div>
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  <label className="grid gap-1 text-sm">
                    <span className="font-medium">City</span>
                    <input name="city" defaultValue={city.city} required className="h-10 rounded-md border bg-card px-3 outline-none focus:ring-2 focus:ring-ring" />
                  </label>
                  <label className="grid gap-1 text-sm">
                    <span className="font-medium">State</span>
                    <input name="state" defaultValue={city.state ?? ""} className="h-10 rounded-md border bg-card px-3 outline-none focus:ring-2 focus:ring-ring" />
                  </label>
                  <label className="grid gap-1 text-sm md:col-span-2">
                    <span className="font-medium">Description</span>
                    <input name="description" defaultValue={city.description ?? ""} className="h-10 rounded-md border bg-card px-3 outline-none focus:ring-2 focus:ring-ring" />
                  </label>
                  <label className="grid gap-1 text-sm md:col-span-2">
                    <span className="font-medium">Image</span>
                    <input name="imageUrl" defaultValue={city.imageUrl ?? ""} className="h-10 rounded-md border bg-card px-3 outline-none focus:ring-2 focus:ring-ring" />
                  </label>
                  <label className="grid gap-1 text-sm md:col-span-2">
                    <span className="font-medium">Localities</span>
                    <input name="localities" defaultValue={localitiesText(city.localities)} className="h-10 rounded-md border bg-card px-3 outline-none focus:ring-2 focus:ring-ring" />
                  </label>
                  <label className="grid gap-1 text-sm">
                    <span className="font-medium">Popular</span>
                    <select name="isPopular" defaultValue={city.isPopular ? "true" : "false"} className="h-10 rounded-md border bg-card px-3 outline-none focus:ring-2 focus:ring-ring">
                      <option value="true">Yes</option>
                      <option value="false">No</option>
                    </select>
                  </label>
                  <label className="grid gap-1 text-sm">
                    <span className="font-medium">Active</span>
                    <select name="isActive" defaultValue={city.isActive ? "true" : "false"} className="h-10 rounded-md border bg-card px-3 outline-none focus:ring-2 focus:ring-ring">
                      <option value="true">Yes</option>
                      <option value="false">No</option>
                    </select>
                  </label>
                  <label className="grid gap-1 text-sm">
                    <span className="font-medium">Sort</span>
                    <input name="sortOrder" type="number" defaultValue={city.sortOrder} min="0" className="h-10 rounded-md border bg-card px-3 outline-none focus:ring-2 focus:ring-ring" />
                  </label>
                  <div className="flex items-end">
                    <button type="submit" className="h-10 w-full rounded-md border bg-card px-4 text-sm font-medium hover:bg-secondary">
                      Save city
                    </button>
                  </div>
                </div>
              </form>
            ))}
          </div>
        </SectionCard>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1fr_0.8fr]">
        <SectionCard
          title="Property City Coverage"
          description="Inventory cities found in PG listings, compared with city master data."
        >
          <div className="grid gap-3 sm:grid-cols-2">
            {data.propertyCityGroups.map((city) => (
              <div key={city.city} className="flex items-center justify-between gap-3 rounded-lg border bg-background p-3">
                <div>
                  <p className="font-medium">{city.city}</p>
                  <p className="text-xs text-muted-foreground">
                    {data.unmanagedPropertyCities.some((item) => item.city === city.city)
                      ? "Needs master city mapping"
                      : "Mapped"}
                  </p>
                </div>
                <span className="text-xl font-semibold">{city.properties}</span>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard
          title="Operational Settings"
          description="Important platform settings surfaced here; edit full values from Platform Settings."
          action={<Link href="/admin/modules/settings" className="text-sm font-medium text-primary hover:underline">Edit settings</Link>}
        >
          <div className="grid gap-3">
            {data.settings.slice(0, 8).map((setting) => (
              <div key={setting.id} className="rounded-lg border bg-background p-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">{setting.label}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{setting.key}</p>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">
                    {setting.valueType}
                  </span>
                </div>
                <p className="mt-2 break-words text-sm text-muted-foreground">{setting.value}</p>
              </div>
            ))}
          </div>
        </SectionCard>
      </section>

      <SectionCard
        title="Amenities and Services Master"
        description="Usage count helps identify duplicate or unused options before filters and owner forms become noisy."
        action={<SlidersHorizontal className="h-5 w-5 text-primary" aria-hidden="true" />}
      >
        <form action={upsertAmenityAction} className="mb-5 grid gap-3 rounded-lg border bg-slate-50 p-4 md:grid-cols-[1fr_1fr_auto] md:items-end">
          <label className="grid gap-1 text-sm">
            <span className="font-medium">New amenity/service</span>
            <input
              name="name"
              placeholder="Study table + chair"
              className="h-10 rounded-md border bg-card px-3 outline-none focus:ring-2 focus:ring-ring"
              required
            />
          </label>
          <label className="grid gap-1 text-sm">
            <span className="font-medium">Category</span>
            <input
              name="category"
              placeholder="Room, Services, Utilities..."
              className="h-10 rounded-md border bg-card px-3 outline-none focus:ring-2 focus:ring-ring"
              required
            />
          </label>
          <button type="submit" className="h-10 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90">
            Add master
          </button>
        </form>

        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {Object.entries(amenitiesByCategory).map(([category, amenities]) => (
            <div key={category} className="rounded-lg border bg-background p-4">
              <h3 className="font-semibold">{category}</h3>
              <div className="mt-3 grid gap-2">
                {amenities.map((amenity) => (
                  <form key={amenity.id} action={upsertAmenityAction} className="grid gap-2 rounded-md border bg-card p-3">
                    <input type="hidden" name="amenityId" value={amenity.id} />
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <input
                          name="name"
                          defaultValue={amenity.name}
                          className="h-9 w-full rounded-md border bg-background px-2 text-sm font-medium outline-none focus:ring-2 focus:ring-ring"
                          required
                        />
                        <input
                          name="category"
                          defaultValue={amenity.category ?? "Other"}
                          className="mt-2 h-9 w-full rounded-md border bg-background px-2 text-xs text-muted-foreground outline-none focus:ring-2 focus:ring-ring"
                          required
                        />
                        <p className="mt-1 text-xs text-muted-foreground">{amenity.slug}</p>
                      </div>
                      <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${amenity._count.properties > 0 ? "bg-blue-50 text-blue-700" : "bg-amber-50 text-amber-700"}`}>
                        {amenity._count.properties}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button type="submit" className="h-8 rounded-md border px-3 text-xs font-semibold hover:bg-secondary">
                        Save
                      </button>
                      {amenity._count.properties === 0 ? (
                        <button
                          formAction={deleteUnusedAmenityAction}
                          name="amenityId"
                          value={amenity.id}
                          className="h-8 rounded-md border border-rose-200 px-3 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                        >
                          Delete unused
                        </button>
                      ) : null}
                    </div>
                  </form>
                ))}
              </div>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
