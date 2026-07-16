import type { ActorType } from "@prisma/client";

const entityTypes = [
  "Property",
  "Lead",
  "OwnerProfile",
  "OwnerDocument",
  "OwnerPackageRequest",
] as const;

const actorTypes = ["ADMIN", "OWNER", "USER", "SYSTEM"] as const;

export type AdminAuditSearchParamsInput = Record<
  string,
  string | string[] | undefined
>;

export type AdminAuditFilters = {
  q?: string;
  action?: string;
  entityType?: string;
  actorType?: ActorType;
};

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function cleanText(value: string | undefined) {
  const trimmed = value?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : undefined;
}

export function parseAdminAuditFilters(
  input: AdminAuditSearchParamsInput,
): AdminAuditFilters {
  const entityType = cleanText(firstValue(input.entityType));
  const actorType = cleanText(firstValue(input.actorType));

  return {
    q: cleanText(firstValue(input.q)),
    action: cleanText(firstValue(input.action)),
    entityType:
      entityType && entityTypes.includes(entityType as (typeof entityTypes)[number])
        ? entityType
        : undefined,
    actorType:
      actorType && actorTypes.includes(actorType as (typeof actorTypes)[number])
        ? (actorType as ActorType)
        : undefined,
  };
}

export const adminAuditEntityTypeOptions = entityTypes;
export const adminAuditActorTypeOptions = actorTypes;
