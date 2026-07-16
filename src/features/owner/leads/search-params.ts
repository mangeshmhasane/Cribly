import { z } from "zod";
import { ownerLeadStatusOptions, type OwnerLeadStatus } from "./lead-status";

export const ownerLeadTypeOptions = [
  "PROPERTY_INQUIRY",
  "CALLBACK_REQUEST",
  "REQUEST_PG",
  "VISIT_REQUEST",
] as const;

export type OwnerLeadTypeFilter = (typeof ownerLeadTypeOptions)[number];

export type OwnerLeadFilters = {
  q?: string;
  status?: OwnerLeadStatus;
  type?: OwnerLeadTypeFilter;
};

export type OwnerLeadSearchParamsInput = Record<string, string | string[] | undefined>;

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

const ownerLeadFiltersSchema = z.object({
  q: optionalText,
  status: z
    .preprocess(firstValue, z.enum(ownerLeadStatusOptions).optional())
    .catch(undefined),
  type: z
    .preprocess(firstValue, z.enum(ownerLeadTypeOptions).optional())
    .catch(undefined),
});

export function parseOwnerLeadFilters(
  searchParams: OwnerLeadSearchParamsInput,
): OwnerLeadFilters {
  return ownerLeadFiltersSchema.parse(searchParams);
}
