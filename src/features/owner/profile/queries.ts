import "server-only";
import { getCurrentOwnerProfile } from "@/server/auth/current-owner";
import { db } from "@/server/db";

export type OwnerDocumentItem = Awaited<ReturnType<typeof getOwnerDocuments>>[number];

export async function getOwnerDocuments() {
  const owner = await getCurrentOwnerProfile();

  if (!owner) {
    return [];
  }

  return db.ownerDocument.findMany({
    where: {
      ownerId: owner.id,
    },
    orderBy: {
      createdAt: "desc",
    },
    select: {
      id: true,
      documentType: true,
      status: true,
      fileUrl: true,
      fileName: true,
      rejectionReason: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}
