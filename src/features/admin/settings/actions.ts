"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdminPermission } from "@/server/auth/current-admin";
import { db } from "@/server/db";

const settingSchema = z.object({
  settingId: z.string().min(1),
  value: z.string().trim().min(1).max(500),
});

const citySchema = z.object({
  cityId: z.string().optional(),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().max(80).optional(),
  description: z.string().trim().max(180).optional(),
  imageUrl: z.string().trim().max(500).optional(),
  localities: z.string().trim().max(800).optional(),
  isPopular: z.enum(["true", "false"]).transform((value) => value === "true"),
  isActive: z.enum(["true", "false"]).transform((value) => value === "true"),
  sortOrder: z.coerce.number().int().min(0).max(999),
});

const amenitySchema = z.object({
  amenityId: z.string().optional(),
  name: z.string().trim().min(2).max(80),
  category: z.string().trim().min(2).max(80),
});

const deleteAmenitySchema = z.object({
  amenityId: z.string().min(1),
});

function getText(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function nullableText(value: string | undefined) {
  return value && value.length > 0 ? value : null;
}

function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function parseLocalities(value: string | undefined) {
  const localities = (value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  return localities.length > 0 ? localities : undefined;
}

function revalidateSettingsPaths() {
  revalidatePath("/");
  revalidatePath("/admin/modules/settings");
  revalidatePath("/admin/modules/master-data");
  revalidatePath("/admin/modules/content");
  revalidatePath("/admin/modules/health");
  revalidatePath("/admin/modules/reports");
  revalidatePath("/admin/history");
}

export async function updatePlatformSettingAction(formData: FormData) {
  const admin = await requireAdminPermission("admin.settings.manage");
  const parsed = settingSchema.safeParse({
    settingId: getText(formData, "settingId"),
    value: getText(formData, "value"),
  });

  if (!parsed.success) {
    return;
  }

  const setting = await db.platformSetting.update({
    where: {
      id: parsed.data.settingId,
    },
    data: {
      value: parsed.data.value,
      updatedById: admin.id,
    },
    select: {
      id: true,
      key: true,
      value: true,
    },
  });

  await db.auditLog.create({
    data: {
      actorType: "ADMIN",
      actorId: admin.id,
      adminUserId: admin.id,
      action: "PLATFORM_SETTING_UPDATED",
      entityType: "PlatformSetting",
      entityId: setting.id,
      metadata: {
        key: setting.key,
        value: setting.value,
      },
    },
  });

  revalidateSettingsPaths();
}

export async function upsertPlatformCityAction(formData: FormData) {
  const admin = await requireAdminPermission("admin.settings.manage");
  const parsed = citySchema.safeParse({
    cityId: getText(formData, "cityId"),
    city: getText(formData, "city"),
    state: getText(formData, "state"),
    description: getText(formData, "description"),
    imageUrl: getText(formData, "imageUrl"),
    localities: getText(formData, "localities"),
    isPopular: getText(formData, "isPopular") || "false",
    isActive: getText(formData, "isActive") || "true",
    sortOrder: getText(formData, "sortOrder") || "0",
  });

  if (!parsed.success) {
    return;
  }

  const data = {
    city: parsed.data.city,
    slug: slugify(parsed.data.city),
    state: nullableText(parsed.data.state),
    description: nullableText(parsed.data.description),
    imageUrl: nullableText(parsed.data.imageUrl),
    localities: parseLocalities(parsed.data.localities),
    isPopular: parsed.data.isPopular,
    isActive: parsed.data.isActive,
    sortOrder: parsed.data.sortOrder,
    updatedById: admin.id,
  };

  const city = parsed.data.cityId
    ? await db.platformCity.update({
        where: {
          id: parsed.data.cityId,
        },
        data,
        select: {
          id: true,
          city: true,
        },
      })
    : await db.platformCity.create({
        data,
        select: {
          id: true,
          city: true,
        },
      });

  await db.auditLog.create({
    data: {
      actorType: "ADMIN",
      actorId: admin.id,
      adminUserId: admin.id,
      action: parsed.data.cityId ? "PLATFORM_CITY_UPDATED" : "PLATFORM_CITY_CREATED",
      entityType: "PlatformCity",
      entityId: city.id,
      metadata: {
        city: city.city,
      },
    },
  });

  revalidateSettingsPaths();
}

export async function upsertAmenityAction(formData: FormData) {
  const admin = await requireAdminPermission("admin.settings.manage");
  const parsed = amenitySchema.safeParse({
    amenityId: getText(formData, "amenityId"),
    name: getText(formData, "name"),
    category: getText(formData, "category"),
  });

  if (!parsed.success) {
    return;
  }

  const data = {
    name: parsed.data.name,
    slug: slugify(parsed.data.name),
    category: parsed.data.category,
  };

  const amenity = parsed.data.amenityId
    ? await db.amenity.update({
        where: {
          id: parsed.data.amenityId,
        },
        data,
        select: {
          id: true,
          name: true,
          category: true,
        },
      })
    : await db.amenity.create({
        data,
        select: {
          id: true,
          name: true,
          category: true,
        },
      });

  await db.auditLog.create({
    data: {
      actorType: "ADMIN",
      actorId: admin.id,
      adminUserId: admin.id,
      action: parsed.data.amenityId ? "AMENITY_UPDATED" : "AMENITY_CREATED",
      entityType: "Amenity",
      entityId: amenity.id,
      metadata: {
        name: amenity.name,
        category: amenity.category,
      },
    },
  });

  revalidateSettingsPaths();
}

export async function deleteUnusedAmenityAction(formData: FormData) {
  const admin = await requireAdminPermission("admin.settings.manage");
  const parsed = deleteAmenitySchema.safeParse({
    amenityId: getText(formData, "amenityId"),
  });

  if (!parsed.success) {
    return;
  }

  const amenity = await db.amenity.findUnique({
    where: {
      id: parsed.data.amenityId,
    },
    select: {
      id: true,
      name: true,
      category: true,
      _count: {
        select: {
          properties: true,
        },
      },
    },
  });

  if (!amenity || amenity._count.properties > 0) {
    return;
  }

  await db.amenity.delete({
    where: {
      id: amenity.id,
    },
  });

  await db.auditLog.create({
    data: {
      actorType: "ADMIN",
      actorId: admin.id,
      adminUserId: admin.id,
      action: "AMENITY_DELETED",
      entityType: "Amenity",
      entityId: amenity.id,
      metadata: {
        name: amenity.name,
        category: amenity.category,
      },
    },
  });

  revalidateSettingsPaths();
}
