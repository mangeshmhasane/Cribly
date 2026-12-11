import { NextResponse, type NextRequest } from "next/server";
import { privateFileResponse } from "@/lib/private-file-response";
import { getCurrentAdminUser } from "@/server/auth/current-admin";
import { db } from "@/server/db";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

function isPrivateUpload(fileUrl: string) {
  return fileUrl.startsWith("supabase://") || fileUrl.startsWith(".private_uploads/");
}

export async function GET(request: NextRequest, context: RouteContext) {
  const admin = await getCurrentAdminUser();

  if (!admin) {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }

  const { id } = await context.params;
  const attachment = await db.supportTicketAttachment.findUnique({
    where: {
      id,
    },
    select: {
      fileUrl: true,
      fileName: true,
    },
  });

  if (!attachment) {
    return NextResponse.json({ message: "Attachment not found." }, { status: 404 });
  }

  if (!isPrivateUpload(attachment.fileUrl)) {
    return NextResponse.redirect(new URL(attachment.fileUrl, request.url));
  }

  return privateFileResponse(attachment.fileUrl, attachment.fileName);
}
