"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import type { ZodError } from "zod";
import { hasFoodMenuItems, type FoodMenu } from "@/features/properties/food-menu";
import { toSlug } from "@/lib/slug";
import { getCurrentOwnerProfile } from "@/server/auth/current-owner";
import { db } from "@/server/db";
import {
  getCleanImages,
  getCleanRoomTypes,
  parseOwnerPropertyFormData,
} from "./form-data";
import { buildRuleRows } from "./rule-mapping";
import type { OwnerPropertyInput } from "./validation";

export type OwnerPropertyActionState = {
  ok: boolean;
  message: string;
  fieldErrors?: Record<string, string | undefined>;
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
  const availableBeds = roomTypes.reduce(
    (total, roomType) => total + (roomType.availableBeds ?? 0),
    0,
  );
  const totalBeds = roomTypes.reduce((total, roomType) => total + (roomType.totalBeds ?? 0), 0);

  return {
    roomTypes,
    minPrice: rents.length > 0 ? Math.min(...rents) : null,
    maxPrice: rents.length > 0 ? Math.max(...rents) : null,
    availableBeds: availableBeds > 0 ? availableBeds : null,
    totalBeds: totalBeds > 0 ? totalBeds : null,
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
    totalBeds: totals.totalBeds,
    availableBeds: totals.availableBeds,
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

  const parsed = parseOwnerPropertyFormData(formData);

  if (!parsed.success) {
    return {
      ...errorState,
      fieldErrors: flattenErrors(parsed.error),
    };
  }

  const input = parsed.data;
  const status = getPropertyStatus(input);
  const propertyData = getPropertyData(input, status);
  const { roomTypes, images, ruleRows } = getNestedRows(input);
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

    await writePropertyRelations(tx, property.id, input, roomTypes, images, ruleRows);
  });

  revalidatePath("/owner/properties");
  redirect("/owner/properties");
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
    },
  });

  if (!existingProperty) {
    return {
      ok: false,
      message: "This listing cannot be edited right now.",
    };
  }

  const parsed = parseOwnerPropertyFormData(formData);

  if (!parsed.success) {
    return {
      ...errorState,
      fieldErrors: flattenErrors(parsed.error),
    };
  }

  const input = parsed.data;
  const status = getPropertyStatus(input, existingProperty.status);
  const propertyData = getPropertyData(input, status);
  const { roomTypes, images, ruleRows } = getNestedRows(input);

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
    await writePropertyRelations(tx, propertyId, input, roomTypes, images, ruleRows);
  });

  revalidatePath("/owner/properties");
  revalidatePath(`/owner/properties/${propertyId}/edit`);
  redirect("/owner/properties");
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
        availableBeds: roomType.availableBeds,
        totalBeds: roomType.totalBeds,
        hasAc: roomType.hasAc,
        hasAttachedBath: roomType.hasAttachedBath,
        foodIncluded: roomType.foodIncluded,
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
