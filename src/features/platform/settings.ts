import "server-only";

import { db } from "@/server/db";

const propertyImageDefaults = {
  maxImages: 10,
  maxImageSizeMb: 5,
};

function clampNumber(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export async function getPlatformNumberSetting(
  key: string,
  fallback: number,
  options: {
    min?: number;
    max?: number;
  } = {},
) {
  const setting = await db.platformSetting.findUnique({
    where: {
      key,
    },
    select: {
      value: true,
    },
  });
  const parsed = Number(setting?.value);

  if (!Number.isFinite(parsed)) {
    return fallback;
  }

  return clampNumber(parsed, options.min ?? 0, options.max ?? 999);
}

export async function getPropertyImageSettings() {
  const maxImages = await getPlatformNumberSetting(
    "property.upload.maxImages",
    propertyImageDefaults.maxImages,
    {
      min: 1,
      max: 30,
    },
  );

  return {
    maxImages,
    maxImageSizeMb: propertyImageDefaults.maxImageSizeMb,
  };
}
