"use server";

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { revalidatePath } from "next/cache";
import { getCurrentOwnerProfile } from "@/server/auth/current-owner";
import { db } from "@/server/db";
import { ownerDocumentTypeOptions } from "./document-labels";

export type OwnerDocumentActionState = {
  ok: boolean;
  message: string;
};

const maxDocumentSizeBytes = 5 * 1024 * 1024;
const documentMimeExtensions: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

function getText(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function isDocumentType(value: string): value is (typeof ownerDocumentTypeOptions)[number] {
  return ownerDocumentTypeOptions.includes(value as (typeof ownerDocumentTypeOptions)[number]);
}

async function saveOwnerDocument(ownerId: string, file: File, extension: string) {
  const uploadDirectory = path.join(process.cwd(), "public", "uploads", "owner-documents");
  await mkdir(uploadDirectory, { recursive: true });

  const safeBaseName = file.name
    .replace(/\.[^.]+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 60);
  const filename = `${ownerId}-${Date.now()}-${safeBaseName || "document"}.${extension}`;
  const filePath = path.join(uploadDirectory, filename);

  await writeFile(filePath, Buffer.from(await file.arrayBuffer()));

  return {
    fileUrl: `/uploads/owner-documents/${filename}`,
    fileName: file.name,
  };
}

export async function uploadOwnerDocument(
  _previousState: OwnerDocumentActionState,
  formData: FormData,
): Promise<OwnerDocumentActionState> {
  const owner = await getCurrentOwnerProfile();

  if (!owner) {
    return {
      ok: false,
      message: "No owner profile is available for this session.",
    };
  }

  const documentType = getText(formData, "documentType");
  const fileValue = formData.get("documentFile");

  if (!isDocumentType(documentType)) {
    return {
      ok: false,
      message: "Select a valid document type.",
    };
  }

  if (!(fileValue instanceof File) || fileValue.size === 0) {
    return {
      ok: false,
      message: "Upload a document file.",
    };
  }

  const extension = documentMimeExtensions[fileValue.type];

  if (!extension) {
    return {
      ok: false,
      message: "Upload PDF, JPG, PNG, or WebP documents only.",
    };
  }

  if (fileValue.size > maxDocumentSizeBytes) {
    return {
      ok: false,
      message: "Document must be 5 MB or smaller.",
    };
  }

  const savedFile = await saveOwnerDocument(owner.id, fileValue, extension);

  await db.$transaction(async (tx) => {
    await tx.ownerDocument.create({
      data: {
        ownerId: owner.id,
        documentType,
        status: "PENDING",
        ...savedFile,
      },
    });

    if (owner.verificationStatus === "PENDING" || owner.verificationStatus === "REJECTED") {
      await tx.ownerProfile.update({
        where: {
          id: owner.id,
        },
        data: {
          verificationStatus: "UNDER_REVIEW",
        },
      });
    }
  });

  revalidatePath("/owner/profile");
  revalidatePath("/admin/owners");
  revalidatePath(`/admin/owners/${owner.id}`);

  return {
    ok: true,
    message: "Document uploaded for admin review.",
  };
}
