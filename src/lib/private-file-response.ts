import "server-only";

import { notFound } from "next/navigation";
import { readPrivateUpload } from "@/lib/upload-storage";

export async function privateFileResponse(fileUrl: string, fileName: string | null | undefined) {
  const file = await readPrivateUpload(fileUrl, fileName ?? "document");

  if (!file) {
    notFound();
  }

  return new Response(Uint8Array.from(file.body), {
    headers: {
      "Content-Type": file.contentType,
      "Content-Disposition": `inline; filename="${fileName ?? file.fileName}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
