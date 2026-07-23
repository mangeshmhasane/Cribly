"use server";

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import type { ZodError } from "zod";
import { hasFoodMenuItems, type FoodMenu } from "@/features/properties/food-menu";
import { toSlug } from "@/lib/slug";
import { getCurrentAdminUser } from "@/server/auth/current-admin";
import { getCurrentOwnerProfile } from "@/server/auth/current-owner";
import { db } from "@/server/db";
import { createUserNotification } from "@/features/notifications/server";
import {
  buildOwnerPropertyFormValues,
  getCleanImages,
  getCleanRoomTypes,
  IMAGE_UPLOAD_LIMIT,
  parseOwnerPropertyFormData,
  type OwnerPropertyFormValues,
} from "./form-data";
import { buildRuleRows } from "./rule-mapping";
import type { OwnerPropertyInput } from "./validation";

export type OwnerPropertyActionState = {
  ok: boolean;
  message: string;
  fieldErrors?: Record<string, string | undefined>;
  submittedValues?: OwnerPropertyFormValues;
};

const errorState: OwnerPropertyActionState = {
  ok: false,
  message: "Please check the form and try again.",
};

function flattenErrors(error: ZodError) {
  const fields = error.flatten().fieldErrors;

  return Object.fromEntries(
    Object.entries(fields).map(([key, value]) => [
      key,
      Array.isArray(value) ? value[0] : undefined,
    ]),
  );
}

function getCommercialTotals(input: OwnerPropertyInput) {
  const roomTypes = getCleanRoomTypes(input);
  const rents = roomTypes
    .map((roomType) => roomType.monthlyRent)
    .filter((rent): rent is number => rent !== undefined);

  return {
    roomTypes,
    minPrice: rents.length > 0 ? Math.min(...rents) : null,
    maxPrice: rents.length > 0 ? Math.max(...rents) : null,
  };
}

function getPropertyStatus(input: OwnerPropertyInput, currentStatus?: string) {
  if (currentStatus === "APPROVED") {
    return "APPROVED" as const;
  }

  return input.intent === "review" ? ("PENDING_REVIEW" as const) : ("DRAFT" as const);
}

function getPropertyData(input: OwnerPropertyInput, status: "DRAFT" | "PENDING_REVIEW" | "APPROVED") {
  const totals = getCommercialTotals(input);
  const foodMenu = input.foodMenu as FoodMenu;

  return {
    title: input.title,
    description: input.description ?? null,
    propertyType: input.propertyType,
    genderAllowed: input.genderAllowed,
    status,
    city: input.city,
    locality: input.locality,
    address: input.address,
    landmark: input.landmark ?? null,
    nearbyLocationNote: input.nearbyLocationNote ?? null,
    pincode: input.pincode ?? null,
    minPrice: totals.minPrice,
    maxPrice: totals.maxPrice,
    depositAmount: input.depositAmount ?? null,
    maintenanceAmount: input.maintenanceAmount ?? null,
    electricityChargeType: input.electricityChargeType,
    foodChargeType: input.foodChargeType,
    foodMenu: hasFoodMenuItems(foodMenu)
      ? (foodMenu as Prisma.InputJsonValue)
      : Prisma.JsonNull,
    noticePeriodDays: input.noticePeriodDays ?? null,
    lockInPeriodDays: input.lockInPeriodDays ?? null,
    totalBeds: null,
    availableBeds: input.availableRooms ?? null,
    contactName: input.contactName ?? null,
    contactPhone: input.contactPhone ?? null,
  };
}

function getNestedRows(input: OwnerPropertyInput) {
  const roomTypes = getCleanRoomTypes(input);
  const images = getCleanImages(input);
  const ruleRows = buildRuleRows({
    curfewTime: input.curfewTime,
    unmarriedCoupleAllowed: input.unmarriedCoupleAllowed,
    visitorsAllowed: input.visitorsAllowed,
    guestsAllowed: input.guestsAllowed,
    smokingAllowed: input.smokingAllowed,
    drinkingAllowed: input.drinkingAllowed,
    petsAllowed: input.petsAllowed,
    outsidersAllowed: input.outsidersAllowed,
    additionalRules: input.additionalRules,
  });

  return { roomTypes, images, ruleRows };
}

function getFormText(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

type UploadedImageFile = {
  file: File;
  extension: string;
};

const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
const imageMimeExtensions: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

function getUploadedImageFiles(formData: FormData): UploadedImageFile[] {
  return formData
    .getAll("imageFiles")
    .filter((value): value is File => value instanceof File && value.size > 0)
    .map((file) => ({
      file,
      extension: imageMimeExtensions[file.type] ?? "",
    }));
}

function validateImageUploads(
  files: UploadedImageFile[],
  existingImageCount: number,
): string | null {
  if (existingImageCount + files.length > IMAGE_UPLOAD_LIMIT) {
    return `You can add up to ${IMAGE_UPLOAD_LIMIT} property images.`;
  }

  for (const upload of files) {
    if (!upload.extension) {
      return "Upload JPG, PNG, or WebP images only.";
    }

    if (upload.file.size > MAX_IMAGE_SIZE_BYTES) {
      return "Each image must be 5 MB or smaller.";
    }
  }

  return null;
}

async function saveUploadedImages(propertyId: string, files: UploadedImageFile[]) {
  if (files.length === 0) {
    return [];
  }

  const uploadDirectory = path.join(process.cwd(), "public", "uploads", "properties");
  await mkdir(uploadDirectory, { recursive: true });

  return Promise.all(
    files.map(async ({ file, extension }, index) => {
      const safeBaseName = file.name
        .replace(/\.[^.]+$/, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "")
        .slice(0, 60);
      const filename = `${propertyId}-${Date.now()}-${index}-${safeBaseName || "photo"}.${extension}`;
      const filePath = path.join(uploadDirectory, filename);

      await writeFile(filePath, Buffer.from(await file.arrayBuffer()));

      return {
        url: `/uploads/properties/${filename}`,
        altText: safeBaseName ? safeBaseName.replace(/-/g, " ") : "Property photo",
      };
    }),
  );
}

export async function createOwnerProperty(
  _previousState: OwnerPropertyActionState,
  formData: FormData,
): Promise<OwnerPropertyActionState> {
  const owner = await getCurrentOwnerProfile();

  if (!owner) {
    return {
      ok: false,
      message: "No owner profile is available for this session.",
    };
  }

  const existingPropertyCount = await db.property.count({
    where: {
      ownerId: owner.id,
      status: {
        notIn: ["ARCHIVED"],
      },
    },
  });

  const propertyLimit = owner.propertyLimit ?? 1;

  if (existingPropertyCount >= propertyLimit) {
    return {
      ok: false,
      message: `Your current plan allows ${propertyLimit} property listing${
        propertyLimit === 1 ? "" : "s"
      }. Please upgrade your package to add more properties.`,
    };
  }

  const parsed = parseOwnerPropertyFormData(formData);
  const submittedValues = buildOwnerPropertyFormValues(formData);

  if (!parsed.success) {
    return {
      ...errorState,
      fieldErrors: flattenErrors(parsed.error),
      submittedValues,
    };
  }

  const input = parsed.data;
  const status = getPropertyStatus(input);
  const propertyData = getPropertyData(input, status);
  const { roomTypes, images, ruleRows } = getNestedRows(input);
  const uploadedImageFiles = getUploadedImageFiles(formData);
  const imageUploadError = validateImageUploads(uploadedImageFiles, images.length);

  if (imageUploadError) {
    return {
      ok: false,
      message: imageUploadError,
      submittedValues,
    };
  }
  const baseSlug = toSlug(`${input.title}-${input.locality}`) || "property";
  const slug = `${baseSlug}-${Date.now().toString(36)}`;

  await db.$transaction(async (tx) => {
    const property = await tx.property.create({
      data: {
        ...propertyData,
        ownerId: owner.id,
        slug,
      },
      select: {
        id: true,
      },
    });

    const uploadedImages = await saveUploadedImages(property.id, uploadedImageFiles);
    await writePropertyRelations(
      tx,
      property.id,
      input,
      roomTypes,
      [...images, ...uploadedImages],
      ruleRows,
    );
  });

  revalidatePath("/owner/properties");
  redirect("/owner/properties");
}

export async function createAdminProperty(
  _previousState: OwnerPropertyActionState,
  formData: FormData,
): Promise<OwnerPropertyActionState> {
  const admin = await getCurrentAdminUser();

  if (!admin) {
    return {
      ok: false,
      message: "No active admin user is available for this session.",
    };
  }

  const ownerId = String(formData.get("ownerId") || "");

  if (!ownerId) {
    return {
      ok: false,
      message: "Select an owner for this property.",
    };
  }

  const owner = await db.ownerProfile.findUnique({
    where: {
      id: ownerId,
    },
    select: {
      id: true,
      businessName: true,
      displayName: true,
      contactName: true,
    },
  });

  if (!owner) {
    return {
      ok: false,
      message: "Owner not found.",
    };
  }

  const parsed = parseOwnerPropertyFormData(formData);
  const submittedValues = buildOwnerPropertyFormValues(formData);

  if (!parsed.success) {
    return {
      ...errorState,
      fieldErrors: flattenErrors(parsed.error),
      submittedValues,
    };
  }

  const input = parsed.data;
  const status = getPropertyStatus(input);
  const propertyData = getPropertyData(input, status);
  const { roomTypes, images, ruleRows } = getNestedRows(input);
  const uploadedImageFiles = getUploadedImageFiles(formData);
  const imageUploadError = validateImageUploads(uploadedImageFiles, images.length);

  if (imageUploadError) {
    return {
      ok: false,
      message: imageUploadError,
      submittedValues,
    };
  }

  const baseSlug = toSlug(`${input.title}-${input.locality}`) || "property";
  const slug = `${baseSlug}-${Date.now().toString(36)}`;

  await db.$transaction(async (tx) => {
    const property = await tx.property.create({
      data: {
        ...propertyData,
        ownerId: owner.id,
        slug,
      },
      select: {
        id: true,
      },
    });

    const uploadedImages = await saveUploadedImages(property.id, uploadedImageFiles);
    await writePropertyRelations(
      tx,
      property.id,
      input,
      roomTypes,
      [...images, ...uploadedImages],
      ruleRows,
    );

    await tx.auditLog.create({
      data: {
        actorType: "ADMIN",
        actorId: admin.id,
        adminUserId: admin.id,
        action: "PROPERTY_CREATED_BY_ADMIN",
        entityType: "Property",
        entityId: property.id,
        metadata: {
          ownerId: owner.id,
          ownerName: owner.businessName ?? owner.displayName ?? owner.contactName,
          status,
        },
      },
    });
  });

  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/properties");
  revalidatePath("/owner/properties");
  redirect("/admin/properties");
}

export async function updateOwnerProperty(
  propertyId: string,
  _previousState: OwnerPropertyActionState,
  formData: FormData,
): Promise<OwnerPropertyActionState> {
  const owner = await getCurrentOwnerProfile();

  if (!owner) {
    return {
      ok: false,
      message: "No owner profile is available for this session.",
    };
  }

  const existingProperty = await db.property.findFirst({
    where: {
      id: propertyId,
      ownerId: owner.id,
      status: {
        in: ["DRAFT", "REJECTED", "APPROVED"],
      },
    },
    select: {
      id: true,
      status: true,
      title: true,
      savedByUsers: {
        select: {
          user: {
            select: {
              id: true,
              name: true,
              phone: true,
              email: true,
              notificationPreference: true,
            },
          },
        },
      },
    },
  });

  if (!existingProperty) {
    return {
      ok: false,
      message: "This listing cannot be edited right now.",
    };
  }

  const parsed = parseOwnerPropertyFormData(formData);
  const submittedValues = buildOwnerPropertyFormValues(formData);

  if (!parsed.success) {
    return {
      ...errorState,
      fieldErrors: flattenErrors(parsed.error),
      submittedValues,
    };
  }

  const input = parsed.data;
  const status = getPropertyStatus(input, existingProperty.status);
  const propertyData = getPropertyData(input, status);
  const { roomTypes, images, ruleRows } = getNestedRows(input);
  const uploadedImageFiles = getUploadedImageFiles(formData);
  const imageUploadError = validateImageUploads(uploadedImageFiles, images.length);

  if (imageUploadError) {
    return {
      ok: false,
      message: imageUploadError,
      submittedValues,
    };
  }

  await db.$transaction(async (tx) => {
    await tx.property.update({
      where: {
        id: propertyId,
      },
      data: propertyData,
    });

    await tx.propertyAmenity.deleteMany({ where: { propertyId } });
    await tx.propertyRule.deleteMany({ where: { propertyId } });
    await tx.propertyRoomType.deleteMany({ where: { propertyId } });
    await tx.propertyImage.deleteMany({ where: { propertyId } });
    const uploadedImages = await saveUploadedImages(propertyId, uploadedImageFiles);
    await writePropertyRelations(
      tx,
      propertyId,
      input,
      roomTypes,
      [...images, ...uploadedImages],
      ruleRows,
    );

    if (status === "APPROVED" && existingProperty.savedByUsers.length > 0) {
      for (const saved of existingProperty.savedByUsers) {
        await createUserNotification(tx, saved.user, {
          key: "SAVED_PG_UPDATE",
          extraVariables: {
            propertyName: input.title || existingProperty.title,
            requestStatus: "updated",
          },
          isPromotional: false,
          adminNote: "Saved PG listing was updated by owner.",
        });
      }
    }
  });

  revalidatePath("/owner/properties");
  revalidatePath(`/owner/properties/${propertyId}/edit`);
  revalidatePath("/account/notifications");
  redirect("/owner/properties");
}

export async function deleteOwnerProperty(
  _previousState: OwnerPropertyActionState,
  formData: FormData,
): Promise<OwnerPropertyActionState> {
  const owner = await getCurrentOwnerProfile();

  if (!owner) {
    return {
      ok: false,
      message: "No owner profile is available for this session.",
    };
  }

  const propertyId = getFormText(formData, "propertyId");
  const confirmation = getFormText(formData, "confirmation");

  if (!propertyId || confirmation !== "DELETE") {
    return {
      ok: false,
      message: "Confirm deletion before deleting this property.",
    };
  }

  const property = await db.property.findFirst({
    where: {
      id: propertyId,
      ownerId: owner.id,
      status: {
        not: "ARCHIVED",
      },
    },
    select: {
      id: true,
      title: true,
      status: true,
    },
  });

  if (!property) {
    return {
      ok: false,
      message: "This property is not available for deletion.",
    };
  }

  await db.property.update({
    where: {
      id: property.id,
    },
    data: {
      status: "ARCHIVED",
      isFeatured: false,
    },
  });

  revalidatePath("/owner/dashboard");
  revalidatePath("/owner/properties");
  revalidatePath(`/owner/properties/${property.id}/edit`);
  revalidatePath("/pgs");

  return {
    ok: true,
    message: `${property.title} deleted from active listings.`,
  };
}

async function writePropertyRelations(
  tx: Prisma.TransactionClient,
  propertyId: string,
  input: OwnerPropertyInput,
  roomTypes: ReturnType<typeof getCleanRoomTypes>,
  images: ReturnType<typeof getCleanImages>,
  ruleRows: Array<{ title: string; description: string }>,
) {
  if (input.amenityIds.length > 0) {
    await tx.propertyAmenity.createMany({
      data: input.amenityIds.map((amenityId) => ({
        propertyId,
        amenityId,
      })),
      skipDuplicates: true,
    });
  }

  if (ruleRows.length > 0) {
    await tx.propertyRule.createMany({
      data: ruleRows.map((rule) => ({
        propertyId,
        ...rule,
      })),
    });
  }

  if (roomTypes.length > 0) {
    await tx.propertyRoomType.createMany({
      data: roomTypes.map((roomType) => ({
        propertyId,
        sharingType: roomType.sharingType,
        monthlyRent: roomType.monthlyRent,
        availableBeds: null,
        totalBeds: null,
        hasAc: false,
        hasAttachedBath: false,
        foodIncluded: false,
      })),
    });
  }

  if (images.length > 0) {
    await tx.propertyImage.createMany({
      data: images.map((image, index) => ({
        propertyId,
        url: image.url,
        altText: image.altText,
        sortOrder: index,
        isPrimary: index === 0,
      })),
    });
  }
}
