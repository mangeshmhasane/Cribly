import { NextResponse, type NextRequest } from "next/server";
import { privateFileResponse } from "@/lib/private-file-response";
import { getCurrentUser } from "@/server/auth/current-user";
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
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  const { id } = await context.params;
  const attachment = await db.supportTicketAttachment.findFirst({
    where: {
      id,
      ticket: {
        userId: user.id,
      },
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
