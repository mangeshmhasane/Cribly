import { notFound } from "next/navigation";
import { privateFileResponse } from "@/lib/private-file-response";
import { requireCurrentOwnerProfile } from "@/server/auth/current-owner";
import { db } from "@/server/db";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const owner = await requireCurrentOwnerProfile();
  const { id } = await params;

  const document = await db.tenantDocument.findFirst({
    where: {
      id,
      ownerId: owner.id,
    },
    select: {
      fileUrl: true,
      fileName: true,
    },
  });

  if (!document) {
    notFound();
  }

  return privateFileResponse(document.fileUrl, document.fileName);
}
