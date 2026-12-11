import { NextResponse } from "next/server";
import {
  runNotificationAutomation,
  runNotificationRetryQueue,
} from "@/features/admin/notifications/notification-automation-runner";
import { syncTenantRentNotifications } from "@/features/owner/tenants/rent-notifications";
import { db } from "@/server/db";

function isAuthorized(request: Request) {
  const secret = process.env.CRON_SECRET;

  if (!secret) {
    return false;
  }

  return request.headers.get("authorization") === `Bearer ${secret}`;
}

export async function POST(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = await db.adminUser.findFirst({
    where: {
      status: "ACTIVE",
    },
    orderBy: {
      createdAt: "asc",
    },
    select: {
      id: true,
    },
  });

  if (!admin) {
    return NextResponse.json({ error: "No active admin available" }, { status: 409 });
  }

  const [automation, retries, tenantRent] = await Promise.all([
    runNotificationAutomation(admin),
    runNotificationRetryQueue(admin),
    syncTenantRentNotifications(),
  ]);

  return NextResponse.json({
    ok: true,
    automation,
    retries,
    tenantRent,
  });
}
