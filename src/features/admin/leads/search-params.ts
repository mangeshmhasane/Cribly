import { z } from "zod";
import { adminLeadStatusOptions, type AdminLeadStatus } from "./admin-lead-status";

export type AdminLeadFilters = {
  status?: AdminLeadStatus;
};

export type AdminLeadSearchParamsInput = Record<string, string | string[] | undefined>;

const firstValue = (value: unknown) => {
  if (Array.isArray(value)) {
    return value[0];
  }

  return value;
};

const adminLeadFiltersSchema = z.object({
  status: z
    .preprocess(firstValue, z.enum(adminLeadStatusOptions).optional())
    .catch(undefined),
});

export function parseAdminLeadFilters(
  searchParams: AdminLeadSearchParamsInput,
): AdminLeadFilters {
  return adminLeadFiltersSchema.parse(searchParams);
}
