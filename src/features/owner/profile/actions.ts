"use server";

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { getCurrentOwnerProfile } from "@/server/auth/current-owner";
import { db } from "@/server/db";
import { ownerDocumentTypeOptions, requiredOwnerDocumentTypes } from "./document-labels";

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

async function getNextVerificationStatus(
  tx: Prisma.TransactionClient,
  ownerId: string,
) {
  const documents = await tx.ownerDocument.findMany({
    where: {
      ownerId,
      documentType: {
        in: [...requiredOwnerDocumentTypes],
      },
    },
    orderBy: {
      updatedAt: "desc",
    },
    select: {
      documentType: true,
      status: true,
    },
  });
  const latestByType = new Map<string, string>();

  for (const document of documents) {
    if (!latestByType.has(document.documentType)) {
      latestByType.set(document.documentType, document.status);
    }
  }

  if (requiredOwnerDocumentTypes.every((type) => latestByType.get(type) === "APPROVED")) {
    return "VERIFIED";
  }

  if ([...latestByType.values()].some((status) => status === "REJECTED")) {
    return "REJECTED";
  }

  if (latestByType.size > 0) {
    return "UNDER_REVIEW";
  }

  return "PENDING";
}

function revalidateOwnerKycPaths(ownerId: string) {
  revalidatePath("/owner/profile");
  revalidatePath("/admin/owners");
  revalidatePath(`/admin/owners/${ownerId}`);
  revalidatePath("/admin/modules/kyc");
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
    const existingDocument = await tx.ownerDocument.findFirst({
      where: {
        ownerId: owner.id,
        documentType,
      },
      orderBy: {
        updatedAt: "desc",
      },
      select: {
        id: true,
        status: true,
        fileName: true,
      },
    });

    const document = existingDocument
      ? await tx.ownerDocument.update({
          where: {
            id: existingDocument.id,
          },
          data: {
            status: "PENDING",
            rejectionReason: null,
            ...savedFile,
          },
          select: {
            id: true,
          },
        })
      : await tx.ownerDocument.create({
          data: {
            ownerId: owner.id,
            documentType,
            status: "PENDING",
            ...savedFile,
          },
          select: {
            id: true,
          },
        });

    if (owner.verificationStatus !== "SUSPENDED") {
      await tx.ownerProfile.update({
        where: {
          id: owner.id,
        },
        data: {
          verificationStatus: "UNDER_REVIEW",
          verifiedAt: null,
        },
      });
    }

    await tx.auditLog.create({
      data: {
        actorType: "OWNER",
        actorId: owner.id,
        action: existingDocument ? "OWNER_DOCUMENT_REPLACED" : "OWNER_DOCUMENT_UPLOADED",
        entityType: "OwnerDocument",
        entityId: document.id,
        metadata: {
          ownerId: owner.id,
          documentType,
          previousStatus: existingDocument?.status ?? null,
          previousFileName: existingDocument?.fileName ?? null,
          nextFileName: savedFile.fileName,
        },
      },
    });
  });

  revalidateOwnerKycPaths(owner.id);

  return {
    ok: true,
    message: "Document submitted for admin review.",
  };
}

export async function deleteOwnerDocument(formData: FormData) {
  const owner = await getCurrentOwnerProfile();
  const documentId = getText(formData, "documentId");

  if (!owner || !documentId) {
    return;
  }

  await db.$transaction(async (tx) => {
    const document = await tx.ownerDocument.findFirst({
      where: {
        id: documentId,
        ownerId: owner.id,
      },
      select: {
        id: true,
        ownerId: true,
        documentType: true,
        status: true,
        fileName: true,
      },
    });

    if (!document || document.status === "APPROVED") {
      return;
    }

    await tx.ownerDocument.delete({
      where: {
        id: document.id,
      },
    });

    if (owner.verificationStatus !== "SUSPENDED") {
      const nextStatus = await getNextVerificationStatus(tx, owner.id);

      await tx.ownerProfile.update({
        where: {
          id: owner.id,
        },
        data: {
          verificationStatus: nextStatus,
          verifiedAt: nextStatus === "VERIFIED" ? new Date() : null,
        },
      });
    }

    await tx.auditLog.create({
      data: {
        actorType: "OWNER",
        actorId: owner.id,
        action: "OWNER_DOCUMENT_DELETED",
        entityType: "OwnerDocument",
        entityId: document.id,
        metadata: {
          ownerId: owner.id,
          documentType: document.documentType,
          previousStatus: document.status,
          previousFileName: document.fileName,
        },
      },
    });
  });

  revalidateOwnerKycPaths(owner.id);
}
