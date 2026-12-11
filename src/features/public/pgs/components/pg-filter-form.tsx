"use client";

import type { ChangeEvent, ReactNode } from "react";
import { useState } from "react";
import Link from "next/link";
import { ArrowUpDown, SlidersHorizontal, X } from "lucide-react";
import {
  acPreferenceLabels,
  acPreferenceOptions,
  budgetRangeLabels,
  budgetRangeOptions,
  commonAmenityLabels,
  commonAmenityOptions,
  genderAllowedLabels,
  genderAllowedOptions,
  noticePeriodLabels,
  noticePeriodOptions,
  pgRuleLabels,
  pgRuleOptions,
  propertyTypeLabels,
  propertyTypeOptions,
  quickFilterLabels,
  quickFilterOptions,
  roomFeatureLabels,
  roomFeatureOptions,
  serviceLabels,
  serviceOptions,
  sharingTypeLabels,
  sharingTypeOptions,
  sortLabels,
  sortOptions,
  type PgFilters,
  type PgSortOption,
} from "../search-params";
import { WhereAutocomplete } from "./where-autocomplete";

type PgFilterFormProps = {
  filters: PgFilters;
  locationSuggestions?: string[];
  cityOptions?: Array<{
    city: string;
    state: string | null;
  }>;
};

function hiddenValue(value: unknown) {
  return value === undefined || value === null || value === false ? "" : String(value);
}

function getSearchText(filters: PgFilters) {
  return filters.locality ?? filters.city ?? "";
}

function appendValue(params: URLSearchParams, key: string, value: unknown) {
  if (value !== undefined && value !== null && value !== "") {
    params.append(key, String(value));
  }
}

function appendFilterValues(params: URLSearchParams, filters: PgFilters) {
  const entries = {
    city: filters.city,
    locality: filters.locality,
    minRent: filters.minRent,
    maxRent: filters.maxRent,
    budgetRange: filters.budgetRange,
    genderAllowed: filters.genderAllowed,
    propertyType: filters.propertyType,
    foodAvailable: filters.foodAvailable ? "true" : undefined,
    wifiAvailable: filters.wifiAvailable ? "true" : undefined,
    acPreference: filters.acPreference,
    noticePeriod: filters.noticePeriod,
  };

  for (const [key, value] of Object.entries(entries)) {
    appendValue(params, key, value);
  }

  for (const value of filters.quickFilters) appendValue(params, "quickFilter", value);
  for (const value of filters.sharingTypes) appendValue(params, "sharingType", value);
  for (const value of filters.roomFeatures) appendValue(params, "roomFeature", value);
  for (const value of filters.commonAmenities) appendValue(params, "commonAmenity", value);
  for (const value of filters.services) appendValue(params, "service", value);
  for (const value of filters.pgRules) appendValue(params, "pgRule", value);
}

function buildSortHref(filters: PgFilters, sort: PgSortOption) {
  const params = new URLSearchParams();
  appendFilterValues(params, filters);
  params.set("sort", sort);

  return `/pgs?${params.toString()}`;
}

function buildCityHref(filters: PgFilters, city?: string) {
  const params = new URLSearchParams();
  appendFilterValues(params, {
    ...filters,
    city: undefined,
    locality: undefined,
  });

  if (city) {
    params.set("city", city);
  }

  return `/pgs?${params.toString()}`;
}

function submitFilterChange(event: ChangeEvent<HTMLInputElement>) {
  event.currentTarget.form?.requestSubmit();
}

function HiddenArrayInputs({
  name,
  values,
}: {
  name: string;
  values: readonly string[];
}) {
  return (
    <>
      {values.map((value) => (
        <input key={`${name}-${value}`} type="hidden" name={name} value={value} />
      ))}
    </>
  );
}

function HiddenFilterInputs({ filters }: { filters: PgFilters }) {
  return (
    <>
      <input type="hidden" name="city" value={hiddenValue(filters.city)} />
      <input type="hidden" name="locality" value={hiddenValue(filters.locality ?? filters.city)} />
      <input type="hidden" name="foodAvailable" value={filters.foodAvailable ? "true" : ""} />
      <input type="hidden" name="wifiAvailable" value={filters.wifiAvailable ? "true" : ""} />
    </>
  );
}

function FilterCheckbox({
  name,
  value,
  label,
  checked,
}: {
  name: string;
  value: string;
  label: string;
  checked: boolean;
}) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <input
        name={name}
        value={value}
        type="checkbox"
        defaultChecked={checked}
        onChange={submitFilterChange}
      />
      {label}
    </label>
  );
}

function MobileFilterChip({
  name,
  value,
  label,
  checked,
}: {
  name: string;
  value: string;
  label: string;
  checked: boolean;
}) {
  return (
    <label className="inline-flex cursor-pointer">
      <input
        name={name}
        value={value}
        type="checkbox"
        defaultChecked={checked}
        className="peer sr-only"
      />
      <span className="inline-flex min-h-9 items-center rounded-md border border-border bg-background px-3 py-2 text-xs font-medium text-muted-foreground transition peer-checked:border-orange-500 peer-checked:bg-orange-50 peer-checked:text-orange-700">
        {label}
      </span>
    </label>
  );
}

function MobileRadioChip({
  name,
  value,
  label,
  checked,
}: {
  name: string;
  value: string;
  label: string;
  checked: boolean;
}) {
  return (
    <label className="inline-flex cursor-pointer">
      <input
        name={name}
        value={value}
        type="radio"
        defaultChecked={checked}
        className="peer sr-only"
      />
      <span className="inline-flex min-h-9 items-center rounded-md border border-border bg-background px-3 py-2 text-xs font-medium text-muted-foreground transition peer-checked:border-orange-500 peer-checked:bg-orange-50 peer-checked:text-orange-700">
        {label}
      </span>
    </label>
  );
}

function MobileFilterSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <fieldset className="grid gap-3 border-b pb-4 last:border-0">
      <legend className="text-sm font-semibold text-foreground">{title}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

const mobileRoomFeatureOptions = roomFeatureOptions.filter(
  (option) => option !== "AC" && option !== "NON_AC",
);
const visibleQuickFilterOptions = quickFilterOptions.filter(
  (option) => !["NO_BROKER", "NEAR_COLLEGE", "NEAR_OFFICE"].includes(option),
);

export function PgTopSearchForm({ filters, locationSuggestions }: PgFilterFormProps) {
  const selectedTopSharing = filters.sharingTypes[0] ?? "";

  return (
    <form
      action="/pgs"
      className="grid gap-3 bg-orange-500 p-4 text-white md:grid-cols-[minmax(220px,1fr)_180px_160px_auto]"
    >
      <input type="hidden" name="budgetRange" value={hiddenValue(filters.budgetRange)} />
      <input type="hidden" name="minRent" value={hiddenValue(filters.minRent)} />
      <input type="hidden" name="maxRent" value={hiddenValue(filters.maxRent)} />
      <input type="hidden" name="genderAllowed" value={hiddenValue(filters.genderAllowed)} />
      <input type="hidden" name="propertyType" value={hiddenValue(filters.propertyType)} />
      <input type="hidden" name="foodAvailable" value={filters.foodAvailable ? "true" : ""} />
      <input type="hidden" name="wifiAvailable" value={filters.wifiAvailable ? "true" : ""} />
      <input type="hidden" name="noticePeriod" value={hiddenValue(filters.noticePeriod)} />
      <input type="hidden" name="sort" value={filters.sort} />
      <HiddenArrayInputs name="quickFilter" values={filters.quickFilters} />
      <HiddenArrayInputs name="roomFeature" values={filters.roomFeatures} />
      <HiddenArrayInputs name="commonAmenity" values={filters.commonAmenities} />
      <HiddenArrayInputs name="service" values={filters.services} />
      <HiddenArrayInputs name="pgRule" values={filters.pgRules} />

      <label className="grid gap-1 text-xs font-semibold uppercase tracking-normal">
        Area, landmark or property name
        <WhereAutocomplete
          key={getSearchText(filters)}
          name="locality"
          defaultValue={getSearchText(filters)}
          suggestions={locationSuggestions}
          className="h-11 rounded-md border-0 bg-white px-3 text-sm font-medium text-foreground outline-none focus:ring-2 focus:ring-white/60"
          placeholder="Area, landmark, college, office or PG name"
        />
      </label>

      <label className="grid gap-1 text-xs font-semibold uppercase tracking-normal">
        Sharing
        <select
          name="sharingType"
          defaultValue={selectedTopSharing}
          className="h-11 rounded-md border-0 bg-white px-3 text-sm font-medium text-foreground outline-none focus:ring-2 focus:ring-white/60"
        >
          <option value="">Any sharing</option>
          {sharingTypeOptions.map((option) => (
            <option key={option} value={option}>
              {sharingTypeLabels[option]}
            </option>
          ))}
        </select>
      </label>

      <label className="grid gap-1 text-xs font-semibold uppercase tracking-normal">
        AC / Non-AC
        <select
          name="acPreference"
          defaultValue={filters.acPreference ?? ""}
          className="h-11 rounded-md border-0 bg-white px-3 text-sm font-medium text-foreground outline-none focus:ring-2 focus:ring-white/60"
        >
          <option value="">Any</option>
          {acPreferenceOptions.map((option) => (
            <option key={option} value={option}>
              {acPreferenceLabels[option]}
            </option>
          ))}
        </select>
      </label>

      <button
        type="submit"
        className="h-11 self-end rounded-md bg-white px-6 text-sm font-semibold text-primary shadow-sm hover:bg-orange-50"
      >
        Update Search
      </button>
    </form>
  );
}

export function PgSortBar({ filters }: PgFilterFormProps) {
  return (
    <div className="flex flex-wrap items-center gap-2 border-b bg-background px-4 py-3">
      <span className="mr-1 text-sm font-semibold text-foreground">Sort By:</span>
      {sortOptions.map((sort) => {
        const isActive = filters.sort === sort;

        return (
          <Link
            key={sort}
            href={buildSortHref(filters, sort)}
            className={
              isActive
                ? "rounded-full bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground"
                : "rounded-full border border-primary/50 px-3 py-1.5 text-sm font-medium text-primary hover:bg-primary/10"
            }
          >
            {sortLabels[sort]}
          </Link>
        );
      })}
    </div>
  );
}

export function PgSidebarFilters({ filters, cityOptions = [] }: PgFilterFormProps) {
  return (
    <form action="/pgs" className="flex max-h-none flex-col rounded-lg border bg-card lg:max-h-[calc(100vh-2rem)]">
      <div className="flex shrink-0 items-center justify-between border-b p-4">
        <h2 className="text-sm font-semibold uppercase tracking-normal">Filters</h2>
        <Link href="/pgs" className="text-xs font-medium text-muted-foreground hover:text-foreground">
          Clear
        </Link>
      </div>

      <input type="hidden" name="city" value={hiddenValue(filters.city)} />
      <input type="hidden" name="locality" value={hiddenValue(filters.locality ?? filters.city)} />
      <input type="hidden" name="sort" value={filters.sort} />

      <div className="grid gap-5 overflow-y-auto p-4 lg:max-h-[calc(100vh-6rem)]" style={{ scrollbarGutter: "stable" }}>
        <fieldset className="grid gap-3">
          <legend className="text-sm font-semibold">Quick filters</legend>
          {visibleQuickFilterOptions.map((option) => (
            <FilterCheckbox
              key={option}
              name="quickFilter"
              value={option}
              label={quickFilterLabels[option]}
              checked={filters.quickFilters.includes(option)}
            />
          ))}
        </fieldset>

        {cityOptions.length > 0 ? (
          <fieldset className="grid gap-3">
            <legend className="text-sm font-semibold">Supported cities</legend>
            <Link
              href={buildCityHref(filters)}
              className={!filters.city ? "text-sm font-semibold text-primary" : "text-sm hover:text-primary"}
            >
              All cities
            </Link>
            {cityOptions.map((option) => (
              <Link
                key={option.city}
                href={buildCityHref(filters, option.city)}
                className={
                  filters.city === option.city
                    ? "text-sm font-semibold text-primary"
                    : "text-sm text-muted-foreground hover:text-primary"
                }
              >
                {option.state ? `${option.city}, ${option.state}` : option.city}
              </Link>
            ))}
          </fieldset>
        ) : null}

        <fieldset className="grid gap-3">
          <legend className="text-sm font-semibold">Budget</legend>
          <label className="flex items-center gap-2 text-sm">
            <input
              name="budgetRange"
              type="radio"
              value=""
              defaultChecked={!filters.budgetRange}
              onChange={submitFilterChange}
            />
            Any budget
          </label>
          {budgetRangeOptions.map((option) => (
            <label key={option} className="flex items-center gap-2 text-sm">
              <input
                name="budgetRange"
                type="radio"
                value={option}
                defaultChecked={filters.budgetRange === option}
                onChange={submitFilterChange}
              />
              {budgetRangeLabels[option]}
            </label>
          ))}
        </fieldset>

        <fieldset className="grid gap-3">
          <legend className="text-sm font-semibold">Sharing</legend>
          {sharingTypeOptions.map((option) => (
            <FilterCheckbox
              key={option}
              name="sharingType"
              value={option}
              label={sharingTypeLabels[option]}
              checked={filters.sharingTypes.includes(option)}
            />
          ))}
        </fieldset>

        <fieldset className="grid gap-3">
          <legend className="text-sm font-semibold">Gender</legend>
          <label className="flex items-center gap-2 text-sm">
            <input
              name="genderAllowed"
              type="radio"
              value=""
              defaultChecked={!filters.genderAllowed}
              onChange={submitFilterChange}
            />
            Any
          </label>
          {genderAllowedOptions.map((option) => (
            <label key={option} className="flex items-center gap-2 text-sm">
              <input
                name="genderAllowed"
                type="radio"
                value={option}
                defaultChecked={filters.genderAllowed === option}
                onChange={submitFilterChange}
              />
              {genderAllowedLabels[option]}
            </label>
          ))}
        </fieldset>

        <fieldset className="grid gap-3">
          <legend className="text-sm font-semibold">Room features</legend>
          {roomFeatureOptions.map((option) => (
            <FilterCheckbox
              key={option}
              name="roomFeature"
              value={option}
              label={roomFeatureLabels[option]}
              checked={filters.roomFeatures.includes(option)}
            />
          ))}
        </fieldset>

        <fieldset className="grid gap-3">
          <legend className="text-sm font-semibold">Common amenities</legend>
          {commonAmenityOptions.map((option) => (
            <FilterCheckbox
              key={option}
              name="commonAmenity"
              value={option}
              label={commonAmenityLabels[option]}
              checked={filters.commonAmenities.includes(option)}
            />
          ))}
        </fieldset>

        <fieldset className="grid gap-3">
          <legend className="text-sm font-semibold">Services</legend>
          {serviceOptions.map((option) => (
            <FilterCheckbox
              key={option}
              name="service"
              value={option}
              label={serviceLabels[option]}
              checked={filters.services.includes(option)}
            />
          ))}
        </fieldset>

        <fieldset className="grid gap-3">
          <legend className="text-sm font-semibold">Property type</legend>
          <label className="flex items-center gap-2 text-sm">
            <input
              name="propertyType"
              type="radio"
              value=""
              defaultChecked={!filters.propertyType}
              onChange={submitFilterChange}
            />
            Any type
          </label>
          {propertyTypeOptions.map((option) => (
            <label key={option} className="flex items-center gap-2 text-sm">
              <input
                name="propertyType"
                type="radio"
                value={option}
                defaultChecked={filters.propertyType === option}
                onChange={submitFilterChange}
              />
              {propertyTypeLabels[option]}
            </label>
          ))}
        </fieldset>

        <fieldset className="grid gap-3">
          <legend className="text-sm font-semibold">PG rules</legend>
          {pgRuleOptions.map((option) => (
            <FilterCheckbox
              key={option}
              name="pgRule"
              value={option}
              label={pgRuleLabels[option]}
              checked={filters.pgRules.includes(option)}
            />
          ))}
        </fieldset>

        <fieldset className="grid gap-3">
          <legend className="text-sm font-semibold">Notice period</legend>
          <label className="flex items-center gap-2 text-sm">
            <input
              name="noticePeriod"
              type="radio"
              value=""
              defaultChecked={!filters.noticePeriod}
              onChange={submitFilterChange}
            />
            Any
          </label>
          {noticePeriodOptions.map((option) => (
            <label key={option} className="flex items-center gap-2 text-sm">
              <input
                name="noticePeriod"
                type="radio"
                value={option}
                defaultChecked={filters.noticePeriod === option}
                onChange={submitFilterChange}
              />
              {noticePeriodLabels[option]}
            </label>
          ))}
        </fieldset>

        <p className="text-xs leading-5 text-muted-foreground">
          Results update automatically when you select a filter.
        </p>
      </div>
    </form>
  );
}

export function PgMobileFilterSortControls({
  filters,
}: PgFilterFormProps & {
  resultCount: number;
}) {
  const [openSheet, setOpenSheet] = useState<"filters" | "sort" | null>(null);
  const activeFilterCount =
    filters.quickFilters.length +
    filters.sharingTypes.length +
    filters.roomFeatures.length +
    filters.commonAmenities.length +
    filters.services.length +
    filters.pgRules.length +
    (filters.budgetRange ? 1 : 0) +
    (filters.genderAllowed ? 1 : 0) +
    (filters.propertyType ? 1 : 0) +
    (filters.acPreference ? 1 : 0) +
    (filters.noticePeriod ? 1 : 0);

  return (
    <>
      <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 px-4 py-3 shadow-[0_-8px_24px_rgba(15,23,42,0.18)] backdrop-blur lg:hidden">
        <div className="mx-auto grid max-w-sm grid-cols-2 overflow-hidden rounded-lg bg-slate-950 text-white shadow-lg">
          <button
            type="button"
            onClick={() => setOpenSheet("filters")}
            className="inline-flex h-12 items-center justify-center gap-2 border-r border-white/15 text-sm font-semibold"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            Filters
            {activeFilterCount > 0 ? (
              <span className="rounded-full bg-orange-500 px-1.5 py-0.5 text-[10px] leading-none">
                {activeFilterCount}
              </span>
            ) : null}
          </button>
          <button
            type="button"
            onClick={() => setOpenSheet("sort")}
            className="inline-flex h-12 items-center justify-center gap-2 text-sm font-semibold"
          >
            <ArrowUpDown className="h-4 w-4" aria-hidden="true" />
            Sort
          </button>
        </div>
      </div>

      {openSheet === "filters" ? (
        <MobileFilterSheet
          filters={filters}
          onClose={() => setOpenSheet(null)}
        />
      ) : null}

      {openSheet === "sort" ? (
        <MobileSortSheet filters={filters} onClose={() => setOpenSheet(null)} />
      ) : null}
    </>
  );
}

function MobileFilterSheet({
  filters,
  onClose,
}: {
  filters: PgFilters;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 bg-black/55 lg:hidden" role="dialog" aria-modal="true" aria-label="Mobile filters">
      <form action="/pgs" className="absolute inset-x-0 bottom-0 grid max-h-[92vh] rounded-t-2xl bg-background shadow-xl">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              aria-label="Close filters"
              className="rounded-md p-1 text-foreground hover:bg-muted"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
            <h2 className="text-base font-semibold">Filters</h2>
          </div>
          <Link href="/pgs" className="text-xs font-semibold text-primary">
            Clear
          </Link>
        </div>

        <HiddenFilterInputs filters={filters} />
        <input type="hidden" name="sort" value={filters.sort} />

        <div className="grid max-h-[calc(92vh-8.5rem)] gap-4 overflow-y-auto px-4 py-4">
          <MobileFilterSection title="Quick filters">
            {visibleQuickFilterOptions.map((option) => (
              <MobileFilterChip
                key={option}
                name="quickFilter"
                value={option}
                label={quickFilterLabels[option]}
                checked={filters.quickFilters.includes(option)}
              />
            ))}
          </MobileFilterSection>

          <MobileFilterSection title="Budget">
            <MobileRadioChip name="budgetRange" value="" label="Any" checked={!filters.budgetRange} />
            {budgetRangeOptions.map((option) => (
              <MobileRadioChip
                key={option}
                name="budgetRange"
                value={option}
                label={budgetRangeLabels[option]}
                checked={filters.budgetRange === option}
              />
            ))}
          </MobileFilterSection>

          <MobileFilterSection title="Sharing">
            {sharingTypeOptions.map((option) => (
              <MobileFilterChip
                key={option}
                name="sharingType"
                value={option}
                label={sharingTypeLabels[option]}
                checked={filters.sharingTypes.includes(option)}
              />
            ))}
          </MobileFilterSection>

          <MobileFilterSection title="Gender">
            <MobileRadioChip name="genderAllowed" value="" label="Any" checked={!filters.genderAllowed} />
            {genderAllowedOptions.map((option) => (
              <MobileRadioChip
                key={option}
                name="genderAllowed"
                value={option}
                label={genderAllowedLabels[option]}
                checked={filters.genderAllowed === option}
              />
            ))}
          </MobileFilterSection>

          <MobileFilterSection title="Room features">
            <MobileRadioChip name="acPreference" value="" label="Any AC type" checked={!filters.acPreference} />
            {acPreferenceOptions.map((option) => (
              <MobileRadioChip
                key={option}
                name="acPreference"
                value={option}
                label={acPreferenceLabels[option]}
                checked={filters.acPreference === option}
              />
            ))}
            {mobileRoomFeatureOptions.map((option) => (
              <MobileFilterChip
                key={option}
                name="roomFeature"
                value={option}
                label={roomFeatureLabels[option]}
                checked={filters.roomFeatures.includes(option)}
              />
            ))}
          </MobileFilterSection>

          <MobileFilterSection title="Common amenities">
            {commonAmenityOptions.map((option) => (
              <MobileFilterChip
                key={option}
                name="commonAmenity"
                value={option}
                label={commonAmenityLabels[option]}
                checked={filters.commonAmenities.includes(option)}
              />
            ))}
          </MobileFilterSection>

          <MobileFilterSection title="Services">
            {serviceOptions.map((option) => (
              <MobileFilterChip
                key={option}
                name="service"
                value={option}
                label={serviceLabels[option]}
                checked={filters.services.includes(option)}
              />
            ))}
          </MobileFilterSection>

          <MobileFilterSection title="Property type">
            <MobileRadioChip name="propertyType" value="" label="Any type" checked={!filters.propertyType} />
            {propertyTypeOptions.map((option) => (
              <MobileRadioChip
                key={option}
                name="propertyType"
                value={option}
                label={propertyTypeLabels[option]}
                checked={filters.propertyType === option}
              />
            ))}
          </MobileFilterSection>

          <MobileFilterSection title="PG rules">
            {pgRuleOptions.map((option) => (
              <MobileFilterChip
                key={option}
                name="pgRule"
                value={option}
                label={pgRuleLabels[option]}
                checked={filters.pgRules.includes(option)}
              />
            ))}
          </MobileFilterSection>

          <MobileFilterSection title="Notice period">
            <MobileRadioChip name="noticePeriod" value="" label="Any" checked={!filters.noticePeriod} />
            {noticePeriodOptions.map((option) => (
              <MobileRadioChip
                key={option}
                name="noticePeriod"
                value={option}
                label={noticePeriodLabels[option]}
                checked={filters.noticePeriod === option}
              />
            ))}
          </MobileFilterSection>
        </div>

        <div className="border-t bg-background p-4">
          <button
            type="submit"
            className="h-12 w-full rounded-md bg-orange-500 text-sm font-semibold text-white shadow-sm hover:bg-orange-600"
          >
            Show Properties
          </button>
        </div>
      </form>
    </div>
  );
}

function MobileSortSheet({
  filters,
  onClose,
}: {
  filters: PgFilters;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 bg-black/55 lg:hidden" role="dialog" aria-modal="true" aria-label="Mobile sort">
      <form action="/pgs" className="absolute inset-x-0 bottom-0 grid rounded-t-2xl bg-background p-4 shadow-xl">
        <div className="mb-4 flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sort"
            className="rounded-md p-1 text-foreground hover:bg-muted"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
          <h2 className="text-base font-semibold">Sort By</h2>
        </div>

        <HiddenFilterInputs filters={filters} />
        <input type="hidden" name="minRent" value={hiddenValue(filters.minRent)} />
        <input type="hidden" name="maxRent" value={hiddenValue(filters.maxRent)} />
        <input type="hidden" name="budgetRange" value={hiddenValue(filters.budgetRange)} />
        <input type="hidden" name="genderAllowed" value={hiddenValue(filters.genderAllowed)} />
        <input type="hidden" name="propertyType" value={hiddenValue(filters.propertyType)} />
        <input type="hidden" name="acPreference" value={hiddenValue(filters.acPreference)} />
        <input type="hidden" name="noticePeriod" value={hiddenValue(filters.noticePeriod)} />
        <HiddenArrayInputs name="quickFilter" values={filters.quickFilters} />
        <HiddenArrayInputs name="sharingType" values={filters.sharingTypes} />
        <HiddenArrayInputs name="roomFeature" values={filters.roomFeatures} />
        <HiddenArrayInputs name="commonAmenity" values={filters.commonAmenities} />
        <HiddenArrayInputs name="service" values={filters.services} />
        <HiddenArrayInputs name="pgRule" values={filters.pgRules} />

        <div className="grid gap-2">
          {sortOptions.map((sort) => (
            <label
              key={sort}
              className={`flex min-h-12 items-center gap-3 rounded-md border px-3 text-sm ${
                filters.sort === sort ? "border-orange-500 bg-orange-50 text-orange-700" : "bg-background"
              }`}
            >
              <input name="sort" type="radio" value={sort} defaultChecked={filters.sort === sort} />
              {sortLabels[sort]}
            </label>
          ))}
        </div>

        <button
          type="submit"
          className="mt-5 h-12 w-full rounded-md bg-orange-500 text-sm font-semibold text-white shadow-sm hover:bg-orange-600"
        >
          Confirm
        </button>
      </form>
    </div>
  );
}
