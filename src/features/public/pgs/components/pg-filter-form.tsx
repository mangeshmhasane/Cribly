"use client";

import type { ChangeEvent } from "react";
import Link from "next/link";
import {
  acPreferenceLabels,
  acPreferenceOptions,
  budgetRangeLabels,
  budgetRangeOptions,
  genderAllowedLabels,
  genderAllowedOptions,
  propertyTypeLabels,
  propertyTypeOptions,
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
};

function hiddenValue(value: unknown) {
  return value === undefined || value === null || value === false ? "" : String(value);
}

function getSearchText(filters: PgFilters) {
  return filters.locality ?? filters.city ?? "";
}

function buildSortHref(filters: PgFilters, sort: PgSortOption) {
  const params = new URLSearchParams();
  const entries = {
    city: filters.city,
    locality: filters.locality,
    minRent: filters.minRent,
    maxRent: filters.maxRent,
    budgetRange: filters.budgetRange,
    genderAllowed: filters.genderAllowed,
    propertyType: filters.propertyType,
    sharingType: filters.sharingType,
    foodAvailable: filters.foodAvailable ? "true" : undefined,
    wifiAvailable: filters.wifiAvailable ? "true" : undefined,
    acPreference: filters.acPreference,
    sort,
  };

  for (const [key, value] of Object.entries(entries)) {
    if (value !== undefined && value !== null && value !== "") {
      params.set(key, String(value));
    }
  }

  return `/pgs?${params.toString()}`;
}

function submitFilterChange(event: ChangeEvent<HTMLInputElement>) {
  event.currentTarget.form?.requestSubmit();
}

export function PgTopSearchForm({ filters }: PgFilterFormProps) {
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
      <input type="hidden" name="sort" value={filters.sort} />

      <label className="grid gap-1 text-xs font-semibold uppercase tracking-normal">
        Area, landmark or property name
        <WhereAutocomplete
          key={getSearchText(filters)}
          name="locality"
          defaultValue={getSearchText(filters)}
          className="h-11 rounded-md border-0 bg-white px-3 text-sm font-medium text-foreground outline-none focus:ring-2 focus:ring-white/60"
          placeholder="Area, landmark, college, office or PG name"
        />
      </label>

      <label className="grid gap-1 text-xs font-semibold uppercase tracking-normal">
        Sharing
        <select
          name="sharingType"
          defaultValue={filters.sharingType ?? ""}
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

export function PgSidebarFilters({ filters }: PgFilterFormProps) {
  return (
    <form action="/pgs" className="rounded-lg border bg-card">
      <div className="flex items-center justify-between border-b p-4">
        <h2 className="text-sm font-semibold uppercase tracking-normal">Filters</h2>
        <Link href="/pgs" className="text-xs font-medium text-muted-foreground hover:text-foreground">
          Clear
        </Link>
      </div>

      <input type="hidden" name="city" value={hiddenValue(filters.city)} />
      <input type="hidden" name="locality" value={hiddenValue(filters.locality ?? filters.city)} />
      <input type="hidden" name="sort" value={filters.sort} />

      <div className="grid gap-5 p-4">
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
          <label className="flex items-center gap-2 text-sm">
            <input
              name="sharingType"
              type="radio"
              value=""
              defaultChecked={!filters.sharingType}
              onChange={submitFilterChange}
            />
            Any sharing
          </label>
          {sharingTypeOptions.map((option) => (
            <label key={option} className="flex items-center gap-2 text-sm">
              <input
                name="sharingType"
                type="radio"
                value={option}
                defaultChecked={filters.sharingType === option}
                onChange={submitFilterChange}
              />
              {sharingTypeLabels[option]}
            </label>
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
          <label className="flex items-center gap-2 text-sm">
            <input
              name="acPreference"
              type="radio"
              value=""
              defaultChecked={!filters.acPreference}
              onChange={submitFilterChange}
            />
            Any AC preference
          </label>
          {acPreferenceOptions.map((option) => (
            <label key={option} className="flex items-center gap-2 text-sm">
              <input
                name="acPreference"
                type="radio"
                value={option}
                defaultChecked={filters.acPreference === option}
                onChange={submitFilterChange}
              />
              {acPreferenceLabels[option]}
            </label>
          ))}
          <label className="flex items-center gap-2 text-sm">
            <input
              name="foodAvailable"
              value="true"
              type="checkbox"
              defaultChecked={filters.foodAvailable}
              onChange={submitFilterChange}
            />
            Food available
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              name="wifiAvailable"
              value="true"
              type="checkbox"
              defaultChecked={filters.wifiAvailable}
              onChange={submitFilterChange}
            />
            WiFi
          </label>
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
        <p className="text-xs leading-5 text-muted-foreground">
          Results update automatically when you select a filter.
        </p>
      </div>
    </form>
  );
}
