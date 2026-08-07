import "server-only";

import { db } from "@/server/db";

export async function getOwnerCoupons() {
  return db.ownerCoupon.findMany({
    orderBy: {
      createdAt: "desc",
    },
    take: 20,
    select: {
      id: true,
      code: true,
      title: true,
      description: true,
      discountType: true,
      discountValue: true,
      maxUses: true,
      perOwnerLimit: true,
      applicablePlans: true,
      applicableBillingCycles: true,
      startsAt: true,
      expiresAt: true,
      isActive: true,
      createdAt: true,
      _count: {
        select: {
          payments: true,
        },
      },
    },
  });
}
