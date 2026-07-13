import "server-only";
import type { Prisma } from "@prisma/client";
import { getCurrentOwnerProfile } from "@/server/auth/current-owner";
import { db } from "@/server/db";
import type { OwnerLeadFilters } from "./search-params";

export type OwnerLeadListItem = Awaited<ReturnType<typeof getOwnerLeads>>[number];

function buildOwnerLeadWhere(ownerId: string, filters: OwnerLeadFilters): Prisma.LeadWhereInput {
  return {
    ownerId,
    ...(filters.status
      ? {
          status: filters.status,
        }
      : {}),
  };
}

export async function getOwnerLeads(filters: OwnerLeadFilters) {
  const owner = await getCurrentOwnerProfile();

  if (!owner) {
    return [];
  }

  return db.lead.findMany({
    where: buildOwnerLeadWhere(owner.id, filters),
    orderBy: {
      createdAt: "desc",
    },
    select: {
      id: true,
      name: true,
      phone: true,
      moveInDate: true,
      sharingType: true,
      type: true,
      status: true,
      createdAt: true,
      message: true,
      property: {
        select: {
          title: true,
          locality: true,
        },
      },
      notes: {
        orderBy: {
          createdAt: "desc",
        },
        take: 1,
        select: {
          note: true,
          createdAt: true,
        },
      },
    },
  });
}
