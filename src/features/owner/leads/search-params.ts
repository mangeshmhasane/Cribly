import { z } from "zod";
import { ownerLeadStatusOptions, type OwnerLeadStatus } from "./lead-status";

export type OwnerLeadFilters = {
  status?: OwnerLeadStatus;
};

export type OwnerLeadSearchParamsInput = Record<string, string | string[] | undefined>;

const firstValue = (value: unknown) => {
  if (Array.isArray(value)) {
    return value[0];
  }

  return value;
};

const ownerLeadFiltersSchema = z.object({
  status: z
    .preprocess(firstValue, z.enum(ownerLeadStatusOptions).optional())
    .catch(undefined),
});

export function parseOwnerLeadFilters(
  searchParams: OwnerLeadSearchParamsInput,
): OwnerLeadFilters {
  return ownerLeadFiltersSchema.parse(searchParams);
}
