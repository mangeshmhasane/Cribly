import "server-only";
import { db } from "@/server/db";

export type AdminPackageRequestItem = Awaited<
  ReturnType<typeof getAdminPackageRequests>
>[number];

export async function getAdminPackageRequests() {
  const requests = await db.ownerPackageRequest.findMany({
    orderBy: [
      {
        status: "asc",
      },
      {
        createdAt: "desc",
      },
    ],
    select: {
      id: true,
      requestedPlan: true,
      currentPlan: true,
      status: true,
      message: true,
      adminNote: true,
      reviewedAt: true,
      createdAt: true,
      owner: {
        select: {
          id: true,
          businessName: true,
          displayName: true,
          contactName: true,
          contactPhone: true,
          contactEmail: true,
          plan: true,
          propertyLimit: true,
          whatsappLeadAccess: true,
          leadExportAccess: true,
          user: {
            select: {
              name: true,
              email: true,
              phone: true,
            },
          },
          _count: {
            select: {
              properties: true,
              leads: true,
            },
          },
        },
      },
      reviewedBy: {
        select: {
          name: true,
          email: true,
        },
      },
    },
  });

  return requests.map((request) => ({
    ...request,
    ownerName:
      request.owner.businessName ??
      request.owner.displayName ??
      request.owner.contactName ??
      request.owner.user.name ??
      "Owner",
  }));
}
