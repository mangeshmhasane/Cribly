import "server-only";

import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

type UploadAccess = "public" | "private";

type SaveUploadParams = {
  area: "properties" | "owner-documents" | "tenant-documents" | "support";
  ownerId?: string;
  entityId: string;
  file: File;
  extension: string;
  access: UploadAccess;
  index?: number;
};

type StoredUpload = {
  fileUrl: string;
  fileName: string;
};

type StoredFile = {
  body: Buffer;
  contentType: string;
  fileName: string;
};

function isLocalPublicUpload(fileUrl: string) {
  return fileUrl.startsWith("/uploads/");
}

function isLocalPrivateUpload(fileUrl: string) {
  return fileUrl.startsWith(".private_uploads/");
}

const mimeTypesByExtension: Record<string, string> = {
  pdf: "application/pdf",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

function getSupabaseStorageConfig() {
  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const publicBucket = process.env.SUPABASE_PUBLIC_UPLOAD_BUCKET ?? "cribly-public";
  const privateBucket = process.env.SUPABASE_PRIVATE_UPLOAD_BUCKET ?? "cribly-private";

  if (!url || !serviceRoleKey) {
    return null;
  }

  return {
    client: createClient(url, serviceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    }),
    publicBucket,
    privateBucket,
  };
}

function safeBaseName(fileName: string, fallback: string) {
  return (
    fileName
      .replace(/\.[^.]+$/, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 60) || fallback
  );
}

function buildObjectPath(params: SaveUploadParams) {
  const baseName = safeBaseName(params.file.name, params.area === "properties" ? "photo" : "document");
  const ownerPrefix = params.ownerId ? `${params.ownerId}/` : "";
  const indexPart = params.index === undefined ? "" : `${params.index}-`;

  return `${params.area}/${ownerPrefix}${params.entityId}/${Date.now()}-${indexPart}${baseName}.${params.extension}`;
}

function isSupabaseReference(fileUrl: string) {
  return fileUrl.startsWith("supabase://");
}

function parseSupabaseReference(fileUrl: string) {
  const withoutProtocol = fileUrl.replace("supabase://", "");
  const separatorIndex = withoutProtocol.indexOf("/");

  if (separatorIndex <= 0) {
    return null;
  }

  return {
    bucket: withoutProtocol.slice(0, separatorIndex),
    objectPath: withoutProtocol.slice(separatorIndex + 1),
  };
}

function getLocalStorageRoot(access: UploadAccess) {
  return access === "public"
    ? path.join(process.cwd(), "public", "uploads")
    : path.join(process.cwd(), ".private_uploads");
}

export function getPublicUploadUrl(fileUrl: string) {
  const storage = getSupabaseStorageConfig();
  const reference = parseSupabaseReference(fileUrl);

  if (!storage || !reference || reference.bucket !== storage.publicBucket) {
    return fileUrl;
  }

  return storage.client.storage.from(reference.bucket).getPublicUrl(reference.objectPath).data.publicUrl;
}

export async function saveUpload(params: SaveUploadParams): Promise<StoredUpload> {
  const objectPath = buildObjectPath(params);
  const storage = getSupabaseStorageConfig();

  if (storage) {
    const bucket = params.access === "public" ? storage.publicBucket : storage.privateBucket;
    const { error } = await storage.client.storage.from(bucket).upload(objectPath, params.file, {
      contentType: params.file.type,
      upsert: true,
    });

    if (error) {
      throw new Error(`Supabase upload failed: ${error.message}`);
    }

    return {
      fileUrl: params.access === "public"
        ? storage.client.storage.from(bucket).getPublicUrl(objectPath).data.publicUrl
        : `supabase://${bucket}/${objectPath}`,
      fileName: params.file.name,
    };
  }

  const uploadRoot = getLocalStorageRoot(params.access);
  const uploadDirectory = path.join(uploadRoot, params.area);
  await mkdir(uploadDirectory, { recursive: true });

  const fileName = path.basename(objectPath);
  const filePath = path.join(uploadDirectory, fileName);
  await writeFile(filePath, Buffer.from(await params.file.arrayBuffer()));

  return {
    fileUrl: params.access === "public"
      ? `/uploads/${params.area}/${fileName}`
      : `.private_uploads/${params.area}/${fileName}`,
    fileName: params.file.name,
  };
}

export async function deleteUpload(fileUrl: string) {
  if (!fileUrl) {
    return;
  }

  if (isSupabaseReference(fileUrl)) {
    const storage = getSupabaseStorageConfig();
    const reference = parseSupabaseReference(fileUrl);

    if (!storage || !reference) {
      return;
    }

    if (![storage.publicBucket, storage.privateBucket].includes(reference.bucket)) {
      return;
    }

    await storage.client.storage.from(reference.bucket).remove([reference.objectPath]);
    return;
  }

  if (isLocalPublicUpload(fileUrl)) {
    const [, uploadRoot, area, fileName] = fileUrl.split("/");

    if (uploadRoot !== "uploads" || !area || !fileName) {
      return;
    }

    const filePath = path.join(getLocalStorageRoot("public"), area, path.basename(fileName));

    await rm(filePath, { force: true });
    return;
  }

  if (isLocalPrivateUpload(fileUrl)) {
    const area = fileUrl.split("/")[1];

    if (!area) {
      return;
    }

    const filePath = path.join(getLocalStorageRoot("private"), area, path.basename(fileUrl));

    await rm(filePath, { force: true });
  }
}

export async function readPrivateUpload(fileUrl: string, fallbackFileName: string): Promise<StoredFile | null> {
  if (isSupabaseReference(fileUrl)) {
    const storage = getSupabaseStorageConfig();
    const reference = parseSupabaseReference(fileUrl);

    if (!storage || !reference || reference.bucket !== storage.privateBucket) {
      return null;
    }

    const { data, error } = await storage.client.storage
      .from(reference.bucket)
      .download(reference.objectPath);

    if (error || !data) {
      return null;
    }

    const extension = path.extname(reference.objectPath).replace(".", "").toLowerCase();

    return {
      body: Buffer.from(await data.arrayBuffer()),
      contentType: mimeTypesByExtension[extension] ?? "application/octet-stream",
      fileName: path.basename(reference.objectPath) || fallbackFileName,
    };
  }

  if (!isLocalPrivateUpload(fileUrl)) {
    return null;
  }

  const area = fileUrl.split("/")[1];
  const filePath = path.join(getLocalStorageRoot("private"), area, path.basename(fileUrl));
  const extension = path.extname(filePath).replace(".", "").toLowerCase();

  try {
    return {
      body: await readFile(filePath),
      contentType: mimeTypesByExtension[extension] ?? "application/octet-stream",
      fileName: path.basename(filePath) || fallbackFileName,
    };
  } catch {
    return null;
  }
}
