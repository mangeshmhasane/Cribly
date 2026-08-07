"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  billingCycles,
  ownerPackagePlans,
} from "@/features/owner/packages/package-plans";
import { requireAdminPermission } from "@/server/auth/current-admin";
import { db } from "@/server/db";

const couponSchema = z.object({
  code: z
    .string()
    .trim()
    .min(3, "Coupon code should be at least 3 characters.")
    .max(40, "Coupon code should be 40 characters or less.")
    .regex(/^[A-Z0-9_-]+$/i, "Use only letters, numbers, dash, or underscore.")
    .transform((value) => value.toUpperCase()),
  title: z.string().trim().min(3, "Add a coupon title.").max(80),
  description: z
    .string()
    .trim()
    .max(200, "Description should be 200 characters or less.")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
  discountType: z.enum(["PERCENT", "FIXED"]),
  discountValue: z.coerce.number().int().min(1).max(1000000),
  maxUses: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value ? Number(value) : null))
    .pipe(z.number().int().min(1).nullable()),
  perOwnerLimit: z.coerce.number().int().min(1).max(10),
  applicablePlans: z.array(z.enum(ownerPackagePlans)).default([]),
  applicableBillingCycles: z.array(z.enum(billingCycles)).default([]),
  startsAt: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value ? new Date(`${value}T00:00:00`) : null)),
  expiresAt: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value ? new Date(`${value}T23:59:59`) : null)),
});

export type AdminCouponActionState = {
  ok: boolean;
  message: string;
};

function getText(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function getTextArray(formData: FormData, key: string) {
  return formData.getAll(key).filter((value): value is string => typeof value === "string");
}

function revalidateCouponPaths() {
  revalidatePath("/admin/owners/package-requests");
  revalidatePath("/admin/modules/revenue");
  revalidatePath("/admin/payments");
  revalidatePath("/owner/subscription");
}

export async function createOwnerCouponAction(
  _previousState: AdminCouponActionState,
  formData: FormData,
): Promise<AdminCouponActionState> {
  const admin = await requireAdminPermission("admin.revenue.view");
  const parsed = couponSchema.safeParse({
    code: getText(formData, "code"),
    title: getText(formData, "title"),
    description: getText(formData, "description"),
    discountType: getText(formData, "discountType"),
    discountValue: getText(formData, "discountValue"),
    maxUses: getText(formData, "maxUses"),
    perOwnerLimit: getText(formData, "perOwnerLimit") || "1",
    applicablePlans: getTextArray(formData, "applicablePlans"),
    applicableBillingCycles: getTextArray(formData, "applicableBillingCycles"),
    startsAt: getText(formData, "startsAt"),
    expiresAt: getText(formData, "expiresAt"),
  });

  if (!parsed.success) {
    const flattened = parsed.error.flatten();
    const message = Object.values(flattened.fieldErrors).flat()[0] ?? flattened.formErrors[0];

    return {
      ok: false,
      message: message ?? "Please check coupon details.",
    };
  }

  if (parsed.data.discountType === "PERCENT" && parsed.data.discountValue > 90) {
    return {
      ok: false,
      message: "Percentage coupons are limited to 90%.",
    };
  }

  if (
    parsed.data.startsAt &&
    parsed.data.expiresAt &&
    parsed.data.startsAt > parsed.data.expiresAt
  ) {
    return {
      ok: false,
      message: "Coupon start date cannot be after expiry date.",
    };
  }

  try {
    await db.ownerCoupon.create({
      data: {
        code: parsed.data.code,
        title: parsed.data.title,
        description: parsed.data.description,
        discountType: parsed.data.discountType,
        discountValue: parsed.data.discountValue,
        maxUses: parsed.data.maxUses,
        perOwnerLimit: parsed.data.perOwnerLimit,
        applicablePlans:
          parsed.data.applicablePlans.length > 0 ? parsed.data.applicablePlans.join(",") : "ALL",
        applicableBillingCycles:
          parsed.data.applicableBillingCycles.length > 0
            ? parsed.data.applicableBillingCycles.join(",")
            : "ALL",
        startsAt: parsed.data.startsAt,
        expiresAt: parsed.data.expiresAt,
        createdById: admin.id,
      },
    });
  } catch {
    return {
      ok: false,
      message: "Coupon code already exists or could not be created.",
    };
  }

  revalidateCouponPaths();

  return {
    ok: true,
    message: "Coupon created successfully.",
  };
}

export async function toggleOwnerCouponStatusAction(formData: FormData) {
  await requireAdminPermission("admin.revenue.view");
  const couponId = getText(formData, "couponId");
  const nextStatus = getText(formData, "isActive") === "true";

  if (!couponId) {
    return;
  }

  await db.ownerCoupon.update({
    where: {
      id: couponId,
    },
    data: {
      isActive: nextStatus,
    },
  });

  revalidateCouponPaths();
}
