import {
  Building2,
  CheckCircle2,
  Database,
  MapPinned,
  Settings2,
  SlidersHorizontal,
} from "lucide-react";
import {
  CommandHero,
  MetricCard,
  SectionCard,
} from "@/features/admin/components/command-center";
import {
  updatePlatformSettingAction,
  upsertPlatformCityAction,
} from "@/features/admin/settings/actions";
import { getPlatformSettingsData } from "@/features/admin/settings/queries";
import { formatDate } from "@/lib/format";
import { requireAdminPermission } from "@/server/auth/current-admin";

function settingInputType(valueType: string) {
  if (valueType === "number") {
    return "number";
  }

  if (valueType === "email") {
    return "email";
  }

  if (valueType === "phone") {
    return "tel";
  }

  return "text";
}

function localitiesText(value: unknown) {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string").join(", ")
    : "";
}

function groupSettings<T extends { group: string }>(settings: T[]) {
  return settings.reduce<Record<string, T[]>>((groups, setting) => {
    groups[setting.group] = [...(groups[setting.group] ?? []), setting];
    return groups;
  }, {});
}

export default async function AdminPlatformSettingsPage() {
  await requireAdminPermission("admin.settings.manage");
  const data = await getPlatformSettingsData();
  const groupedSettings = groupSettings(data.settings);

  return (
    <div className="grid gap-6">
      <CommandHero
        eyebrow="Configuration"
        title="Platform Settings"
        description="Control CRIBLY support contacts, SLA rules, upload limits, popular destinations, and public city coverage from one admin-safe place."
      >
        <div className="grid gap-4 rounded-lg bg-white p-4 text-slate-950 md:grid-cols-3">
          <div>
            <p className="text-sm font-medium text-slate-500">Support email</p>
            <p className="mt-1 text-lg font-semibold">
              {data.settings.find((setting) => setting.key === "support.email")?.value ??
                "contact@cribly.in"}
            </p>
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">Homepage cities</p>
            <p className="mt-1 text-lg font-semibold">
              {data.stats.popularCities} popular / {data.stats.activeCities} active
            </p>
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">Property image limit</p>
            <p className="mt-1 text-lg font-semibold">
              {data.settings.find((setting) => setting.key === "property.upload.maxImages")
                ?.value ?? "10"}{" "}
              images
            </p>
          </div>
        </div>
      </CommandHero>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Settings"
          value={data.stats.settings}
          helper="Editable platform values"
          icon={Settings2}
          tone="blue"
        />
        <MetricCard
          label="Active cities"
          value={data.stats.activeCities}
          helper={`${data.stats.cities} total city records`}
          icon={MapPinned}
          tone="emerald"
        />
        <MetricCard
          label="Popular cities"
          value={data.stats.popularCities}
          helper="Shown on homepage"
          icon={Building2}
          tone="purple"
        />
        <MetricCard
          label="Amenities"
          value={data.stats.amenities}
          helper="Property option master data"
          icon={Database}
          tone="amber"
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <SectionCard
          title="Config Values"
          description="Edit operational values without touching code. Changes are audited and pages are revalidated."
          action={<SlidersHorizontal className="h-5 w-5 text-primary" aria-hidden="true" />}
        >
          <div className="grid gap-5">
            {Object.entries(groupedSettings).map(([group, settings]) => (
              <div key={group} className="grid gap-3">
                <h3 className="text-sm font-semibold uppercase tracking-normal text-muted-foreground">
                  {group}
                </h3>
                <div className="grid gap-3">
                  {settings.map((setting) => (
                    <form
                      key={setting.id}
                      action={updatePlatformSettingAction}
                      className="grid gap-3 rounded-lg border bg-background p-3 md:grid-cols-[1fr_220px_auto] md:items-end"
                    >
                      <input type="hidden" name="settingId" value={setting.id} />
                      <div>
                        <p className="font-medium">{setting.label}</p>
                        <p className="mt-1 text-xs text-muted-foreground">{setting.key}</p>
                        {setting.description ? (
                          <p className="mt-2 text-sm leading-6 text-muted-foreground">
                            {setting.description}
                          </p>
                        ) : null}
                      </div>
                      <label className="grid gap-1 text-sm">
                        <span className="font-medium">Value</span>
                        <input
                          name="value"
                          type={settingInputType(setting.valueType)}
                          defaultValue={setting.value}
                          disabled={!setting.isEditable}
                          className="h-10 rounded-md border bg-card px-3 text-sm outline-none focus:ring-2 focus:ring-ring disabled:opacity-60"
                        />
                      </label>
                      <button
                        type="submit"
                        disabled={!setting.isEditable}
                        className="h-10 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        Save
                      </button>
                    </form>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard
          title="Popular Destination Cities"
          description="Manage the cities and city cards shown on the CRIBLY homepage."
          action={<MapPinned className="h-5 w-5 text-primary" aria-hidden="true" />}
        >
          <div className="grid gap-4">
            <form
              action={upsertPlatformCityAction}
              className="grid gap-3 rounded-lg border bg-gradient-to-br from-blue-50 via-white to-orange-50 p-4"
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-semibold">Add city</h3>
                  <p className="text-sm text-muted-foreground">
                    New active popular cities can appear on the homepage immediately.
                  </p>
                </div>
                <button
                  type="submit"
                  className="h-10 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                >
                  Add city
                </button>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <label className="grid gap-1 text-sm">
                  <span className="font-medium">City</span>
                  <input
                    name="city"
                    required
                    placeholder="Mumbai"
                    className="h-10 rounded-md border bg-card px-3 outline-none focus:ring-2 focus:ring-ring"
                  />
                </label>
                <label className="grid gap-1 text-sm">
                  <span className="font-medium">State</span>
                  <input
                    name="state"
                    placeholder="Maharashtra"
                    className="h-10 rounded-md border bg-card px-3 outline-none focus:ring-2 focus:ring-ring"
                  />
                </label>
                <label className="grid gap-1 text-sm md:col-span-2">
                  <span className="font-medium">Description</span>
                  <input
                    name="description"
                    placeholder="Financial capital, colleges, and fast-moving work hubs."
                    className="h-10 rounded-md border bg-card px-3 outline-none focus:ring-2 focus:ring-ring"
                  />
                </label>
                <label className="grid gap-1 text-sm md:col-span-2">
                  <span className="font-medium">Image path or URL</span>
                  <input
                    name="imageUrl"
                    placeholder="/images/destinations/mumbai.png"
                    className="h-10 rounded-md border bg-card px-3 outline-none focus:ring-2 focus:ring-ring"
                  />
                </label>
                <label className="grid gap-1 text-sm md:col-span-2">
                  <span className="font-medium">Localities</span>
                  <input
                    name="localities"
                    placeholder="Andheri, Powai, Hitech City"
                    className="h-10 rounded-md border bg-card px-3 outline-none focus:ring-2 focus:ring-ring"
                  />
                </label>
                <label className="grid gap-1 text-sm">
                  <span className="font-medium">Popular</span>
                  <select
                    name="isPopular"
                    defaultValue="true"
                    className="h-10 rounded-md border bg-card px-3 outline-none focus:ring-2 focus:ring-ring"
                  >
                    <option value="true">Yes</option>
                    <option value="false">No</option>
                  </select>
                </label>
                <label className="grid gap-1 text-sm">
                  <span className="font-medium">Active</span>
                  <select
                    name="isActive"
                    defaultValue="true"
                    className="h-10 rounded-md border bg-card px-3 outline-none focus:ring-2 focus:ring-ring"
                  >
                    <option value="true">Yes</option>
                    <option value="false">No</option>
                  </select>
                </label>
                <label className="grid gap-1 text-sm">
                  <span className="font-medium">Sort order</span>
                  <input
                    name="sortOrder"
                    type="number"
                    defaultValue="0"
                    min="0"
                    className="h-10 rounded-md border bg-card px-3 outline-none focus:ring-2 focus:ring-ring"
                  />
                </label>
              </div>
            </form>

            <div className="grid gap-3">
              {data.cities.map((city) => (
                <form
                  key={city.id}
                  action={upsertPlatformCityAction}
                  className="grid gap-3 rounded-lg border bg-background p-4"
                >
                  <input type="hidden" name="cityId" value={city.id} />
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-semibold">{city.city}</h3>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {city.slug} - Updated {formatDate(city.updatedAt)}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2 text-xs font-medium">
                      {city.isActive ? (
                        <span className="rounded-full bg-emerald-50 px-3 py-1 text-emerald-700">
                          Active
                        </span>
                      ) : (
                        <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-600">
                          Inactive
                        </span>
                      )}
                      {city.isPopular ? (
                        <span className="rounded-full bg-purple-50 px-3 py-1 text-purple-700">
                          Homepage
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <div className="grid gap-3 md:grid-cols-2">
                    <label className="grid gap-1 text-sm">
                      <span className="font-medium">City</span>
                      <input
                        name="city"
                        defaultValue={city.city}
                        required
                        className="h-10 rounded-md border bg-card px-3 outline-none focus:ring-2 focus:ring-ring"
                      />
                    </label>
                    <label className="grid gap-1 text-sm">
                      <span className="font-medium">State</span>
                      <input
                        name="state"
                        defaultValue={city.state ?? ""}
                        className="h-10 rounded-md border bg-card px-3 outline-none focus:ring-2 focus:ring-ring"
                      />
                    </label>
                    <label className="grid gap-1 text-sm md:col-span-2">
                      <span className="font-medium">Description</span>
                      <input
                        name="description"
                        defaultValue={city.description ?? ""}
                        className="h-10 rounded-md border bg-card px-3 outline-none focus:ring-2 focus:ring-ring"
                      />
                    </label>
                    <label className="grid gap-1 text-sm md:col-span-2">
                      <span className="font-medium">Image path or URL</span>
                      <input
                        name="imageUrl"
                        defaultValue={city.imageUrl ?? ""}
                        className="h-10 rounded-md border bg-card px-3 outline-none focus:ring-2 focus:ring-ring"
                      />
                    </label>
                    <label className="grid gap-1 text-sm md:col-span-2">
                      <span className="font-medium">Localities</span>
                      <input
                        name="localities"
                        defaultValue={localitiesText(city.localities)}
                        className="h-10 rounded-md border bg-card px-3 outline-none focus:ring-2 focus:ring-ring"
                      />
                    </label>
                    <label className="grid gap-1 text-sm">
                      <span className="font-medium">Popular</span>
                      <select
                        name="isPopular"
                        defaultValue={city.isPopular ? "true" : "false"}
                        className="h-10 rounded-md border bg-card px-3 outline-none focus:ring-2 focus:ring-ring"
                      >
                        <option value="true">Yes</option>
                        <option value="false">No</option>
                      </select>
                    </label>
                    <label className="grid gap-1 text-sm">
                      <span className="font-medium">Active</span>
                      <select
                        name="isActive"
                        defaultValue={city.isActive ? "true" : "false"}
                        className="h-10 rounded-md border bg-card px-3 outline-none focus:ring-2 focus:ring-ring"
                      >
                        <option value="true">Yes</option>
                        <option value="false">No</option>
                      </select>
                    </label>
                    <label className="grid gap-1 text-sm">
                      <span className="font-medium">Sort order</span>
                      <input
                        name="sortOrder"
                        type="number"
                        defaultValue={city.sortOrder}
                        min="0"
                        className="h-10 rounded-md border bg-card px-3 outline-none focus:ring-2 focus:ring-ring"
                      />
                    </label>
                    <div className="flex items-end">
                      <button
                        type="submit"
                        className="h-10 w-full rounded-md border bg-card px-4 text-sm font-medium hover:bg-secondary"
                      >
                        Save city
                      </button>
                    </div>
                  </div>
                </form>
              ))}
            </div>
          </div>
        </SectionCard>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1fr_0.8fr]">
        <SectionCard
          title="Amenities Master"
          description="Current amenity and service options used by properties. This view helps spot duplicate or unused options."
        >
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {data.amenities.map((amenity) => (
              <div
                key={amenity.id}
                className="flex items-start justify-between gap-3 rounded-lg border bg-background p-3"
              >
                <div>
                  <p className="font-medium">{amenity.name}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {amenity.category} - {amenity.slug}
                  </p>
                </div>
                <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                  {amenity._count.properties}
                </span>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard
          title="Recent Config Activity"
          description="Latest setting and city changes recorded in admin audit."
          action={<CheckCircle2 className="h-5 w-5 text-emerald-600" aria-hidden="true" />}
        >
          <div className="grid gap-3">
            {data.auditLogs.map((log) => (
              <div key={log.id} className="rounded-lg border bg-background p-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">{log.action.replaceAll("_", " ")}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{log.entityType}</p>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {formatDate(log.createdAt)}
                  </span>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  By {log.adminUser?.name ?? log.adminUser?.email ?? "Admin"}
                </p>
              </div>
            ))}
            {data.auditLogs.length === 0 ? (
              <p className="rounded-lg border bg-background p-4 text-sm text-muted-foreground">
                Setting changes will appear here after admin updates.
              </p>
            ) : null}
          </div>
        </SectionCard>
      </section>
    </div>
  );
}
