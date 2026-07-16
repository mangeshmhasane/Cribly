import "server-only";
import { getCurrentOwnerProfile } from "@/server/auth/current-owner";
import { db } from "@/server/db";

export type OwnerPackagePageData = NonNullable<
  Awaited<ReturnType<typeof getOwnerPackagePageData>>
>;

export async function getOwnerPackagePageData() {
  const owner = await getCurrentOwnerProfile();

  if (!owner) {
    return null;
  }

  const packageRequests = await db.ownerPackageRequest.findMany({
    where: {
      ownerId: owner.id,
    },
    orderBy: {
      createdAt: "desc",
    },
    take: 8,
    select: {
      id: true,
      requestedPlan: true,
      currentPlan: true,
      status: true,
      message: true,
      adminNote: true,
      reviewedAt: true,
      createdAt: true,
    },
  });

  return {
    owner,
    packageRequests,
    pendingRequest: packageRequests.find((request) => request.status === "PENDING") ?? null,
  };
}
