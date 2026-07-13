import "server-only";
import type { Prisma } from "@prisma/client";
import { db } from "@/server/db";
import type { AdminLeadFilters } from "./search-params";

export type AdminLeadListItem = Awaited<ReturnType<typeof getAdminLeads>>[number];

function buildAdminLeadWhere(filters: AdminLeadFilters): Prisma.LeadWhereInput {
  return filters.status
    ? {
        status: filters.status,
      }
    : {};
}

export async function getAdminLeads(filters: AdminLeadFilters) {
  const leads = await db.lead.findMany({
    where: buildAdminLeadWhere(filters),
    orderBy: {
      createdAt: "desc",
    },
    select: {
      id: true,
      name: true,
      phone: true,
      status: true,
      type: true,
      createdAt: true,
      property: {
        select: {
          title: true,
          locality: true,
        },
      },
      owner: {
        select: {
          displayName: true,
          businessName: true,
          contactName: true,
          user: {
            select: {
              name: true,
            },
          },
        },
      },
    },
  });

  return leads.map((lead) => ({
    ...lead,
    ownerName: lead.owner
      ? lead.owner.businessName ??
        lead.owner.displayName ??
        lead.owner.contactName ??
        lead.owner.user.name ??
        "Owner"
      : "Not assigned",
  }));
}
