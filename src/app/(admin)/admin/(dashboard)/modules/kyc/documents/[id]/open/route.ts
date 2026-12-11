import { NextResponse } from "next/server";
import { privateFileResponse } from "@/lib/private-file-response";
import { getCurrentAdminUser } from "@/server/auth/current-admin";
import { db } from "@/server/db";

type AdminKycDocumentOpenRouteProps = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(request: Request, { params }: AdminKycDocumentOpenRouteProps) {
  const admin = await getCurrentAdminUser();

  if (!admin) {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }

  const { id } = await params;
  const document = await db.ownerDocument.findUnique({
    where: {
      id,
    },
    select: {
      id: true,
      ownerId: true,
      documentType: true,
      fileUrl: true,
      status: true,
    },
  });

  if (!document) {
    return new NextResponse("Owner document not found.", {
      status: 404,
    });
  }

  await db.auditLog.create({
    data: {
      actorType: "ADMIN",
      actorId: admin.id,
      adminUserId: admin.id,
      action: "OWNER_DOCUMENT_OPENED",
      entityType: "OwnerDocument",
      entityId: document.id,
      metadata: {
        ownerId: document.ownerId,
        documentType: document.documentType,
        status: document.status,
      },
    },
  });

  if (document.fileUrl.startsWith("supabase://") || document.fileUrl.startsWith(".private_uploads/")) {
    return privateFileResponse(document.fileUrl, "owner-document");
  }

  return NextResponse.redirect(new URL(document.fileUrl, request.url));
}
