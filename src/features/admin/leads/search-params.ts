import { z } from "zod";
import { adminLeadStatusOptions, type AdminLeadStatus } from "./admin-lead-status";

export const adminLeadTypeOptions = [
  "PROPERTY_INQUIRY",
  "CALLBACK_REQUEST",
  "REQUEST_PG",
  "VISIT_REQUEST",
] as const;

export type AdminLeadTypeFilter = (typeof adminLeadTypeOptions)[number];

export type AdminLeadFilters = {
  q?: string;
  status?: AdminLeadStatus;
  type?: AdminLeadTypeFilter;
};

export type AdminLeadSearchParamsInput = Record<string, string | string[] | undefined>;

const firstValue = (value: unknown) => {
  if (Array.isArray(value)) {
    return value[0];
  }

  return value;
};

const optionalText = z
  .preprocess((value) => {
    const first = firstValue(value);

    if (typeof first !== "string") {
      return undefined;
    }

    const trimmed = first.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  }, z.string().max(100).optional())
  .catch(undefined);

const adminLeadFiltersSchema = z.object({
  q: optionalText,
  status: z
    .preprocess(firstValue, z.enum(adminLeadStatusOptions).optional())
    .catch(undefined),
  type: z
    .preprocess(firstValue, z.enum(adminLeadTypeOptions).optional())
    .catch(undefined),
});

export function parseAdminLeadFilters(
  searchParams: AdminLeadSearchParamsInput,
): AdminLeadFilters {
  return adminLeadFiltersSchema.parse(searchParams);
}
