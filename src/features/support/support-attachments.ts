import "server-only";

import type { ActorType, Prisma } from "@prisma/client";
import { saveUpload } from "@/lib/upload-storage";
import { db } from "@/server/db";

type DbClient = Prisma.TransactionClient | typeof db;

type AttachmentUpload = {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  file: File;
  extension: string;
};

const allowedMimeTypes = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const maxFilesPerMessage = 5;
const maxFileSizeBytes = 5 * 1024 * 1024;
function safeFileName(fileName: string) {
  return fileName.replace(/[^a-zA-Z0-9._-]/g, "-").replace(/-+/g, "-").slice(0, 120);
}

function getFileExtension(fileName: string, mimeType: string) {
  const extension = fileName.split(".").pop()?.toLowerCase();

  if (extension && ["pdf", "jpg", "jpeg", "png", "webp"].includes(extension)) {
    return extension;
  }

  if (mimeType === "application/pdf") {
    return "pdf";
  }

  if (mimeType === "image/png") {
    return "png";
  }

  if (mimeType === "image/webp") {
    return "webp";
  }

  return "jpg";
}

async function formFileToUpload(value: FormDataEntryValue): Promise<AttachmentUpload | null> {
  if (typeof value === "string" || !("arrayBuffer" in value)) {
    return null;
  }

  const file = value as File;

  if (!file.name || file.size <= 0) {
    return null;
  }

  if (file.size > maxFileSizeBytes || !allowedMimeTypes.has(file.type)) {
    return null;
  }

  return {
    fileName: safeFileName(file.name),
    mimeType: file.type,
    sizeBytes: file.size,
    file,
    extension: getFileExtension(file.name, file.type),
  };
}

export async function getSupportAttachmentUploads(formData: FormData) {
  const values = formData.getAll("attachments").slice(0, maxFilesPerMessage);
  const uploads = await Promise.all(values.map((value) => formFileToUpload(value)));

  return uploads.filter((upload): upload is AttachmentUpload => Boolean(upload));
}

export async function saveSupportAttachments(
  client: DbClient,
  params: {
    ticketId: string;
    messageId: string;
    uploads: AttachmentUpload[];
    uploadedByType: ActorType;
    isInternal?: boolean;
  },
) {
  if (params.uploads.length === 0) {
    return [];
  }

  const records = await Promise.all(
    params.uploads.map(async (upload, index) => {
      const storedUpload = await saveUpload({
        area: "support",
        entityId: params.ticketId,
        file: upload.file,
        extension: upload.extension,
        access: "private",
        index,
      });

      return {
        ticketId: params.ticketId,
        messageId: params.messageId,
        fileUrl: storedUpload.fileUrl,
        fileName: upload.fileName,
        mimeType: upload.mimeType,
        sizeBytes: upload.sizeBytes,
        uploadedByType: params.uploadedByType,
        isInternal: params.isInternal ?? false,
      };
    }),
  );

  await client.supportTicketAttachment.createMany({
    data: records,
  });

  return records;
}

export const supportAttachmentHelpText =
  "Attach screenshots, payment proof, PDFs, or issue evidence. Max 5 files, 5 MB each.";
