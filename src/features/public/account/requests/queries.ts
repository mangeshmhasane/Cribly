import "server-only";
import type { LeadStatus, LeadType, SharingType } from "@prisma/client";
import { db } from "@/server/db";

export type UserRequestItem = {
  id: string;
  type: LeadType;
  status: LeadStatus;
  sourcePath: string | null;
  name: string;
  phone: string;
  preferredLocality: string | null;
  budgetMin: number | null;
  budgetMax: number | null;
  sharingType: SharingType | null;
  moveInDate: Date | null;
  message: string | null;
  createdAt: Date;
  updatedAt: Date;
  property: {
    title: string;
    slug: string;
    city: string;
    locality: string;
  } | null;
};

export async function getUserRequests(userId: string): Promise<UserRequestItem[]> {
  const leads = await db.lead.findMany({
    where: {
      seekerId: userId,
    },
    orderBy: {
      createdAt: "desc",
    },
    select: {
      id: true,
      type: true,
      status: true,
      sourcePath: true,
      name: true,
      phone: true,
      preferredLocality: true,
      budgetMin: true,
      budgetMax: true,
      sharingType: true,
      moveInDate: true,
      message: true,
      createdAt: true,
      updatedAt: true,
      property: {
        select: {
          title: true,
          slug: true,
          city: true,
          locality: true,
        },
      },
    },
  });

  return leads.map((lead) => ({
    ...lead,
    budgetMin: lead.budgetMin === null ? null : Number(lead.budgetMin),
    budgetMax: lead.budgetMax === null ? null : Number(lead.budgetMax),
  }));
}
