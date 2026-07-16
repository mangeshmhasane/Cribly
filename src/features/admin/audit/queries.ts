import { Prisma } from "@prisma/client";
import { db } from "@/server/db";
import type { AdminAuditFilters } from "./search-params";

export type AdminAuditLogItem = Awaited<ReturnType<typeof getAdminAuditHistory>>["logs"][number];

function buildAuditWhere(filters: AdminAuditFilters): Prisma.AuditLogWhereInput {
  const conditions: Prisma.AuditLogWhereInput[] = [];

  if (filters.q) {
    conditions.push({
      OR: [
        {
          action: {
            contains: filters.q,
            mode: "insensitive",
          },
        },
        {
          entityId: {
            contains: filters.q,
            mode: "insensitive",
          },
        },
        {
          adminUser: {
            email: {
              contains: filters.q,
              mode: "insensitive",
            },
          },
        },
        {
          adminUser: {
            name: {
              contains: filters.q,
              mode: "insensitive",
            },
          },
        },
      ],
    });
  }

  if (filters.action) {
    conditions.push({
      action: filters.action,
    });
  }

  if (filters.entityType) {
    conditions.push({
      entityType: filters.entityType,
    });
  }

  if (filters.actorType) {
    conditions.push({
      actorType: filters.actorType,
    });
  }

  return conditions.length > 0 ? { AND: conditions } : {};
}

export async function getAdminAuditHistory(filters: AdminAuditFilters) {
  const where = buildAuditWhere(filters);

  const [logs, totalCount, entityCounts, actionCounts, actorCounts, actionOptions] =
    await db.$transaction([
      db.auditLog.findMany({
        where,
        orderBy: {
          createdAt: "desc",
        },
        take: 100,
        select: {
          id: true,
          actorType: true,
          actorId: true,
          action: true,
          entityType: true,
          entityId: true,
          metadata: true,
          createdAt: true,
          adminUser: {
            select: {
              id: true,
              name: true,
              email: true,
              role: true,
            },
          },
        },
      }),
      db.auditLog.count({
        where,
      }),
      db.auditLog.groupBy({
        by: ["entityType"],
        where,
        _count: {
          _all: true,
        },
        orderBy: {
          _count: {
            entityType: "desc",
          },
        },
      }),
      db.auditLog.groupBy({
        by: ["action"],
        where,
        _count: {
          _all: true,
        },
        orderBy: {
          _count: {
            action: "desc",
          },
        },
        take: 8,
      }),
      db.auditLog.groupBy({
        by: ["actorType"],
        where,
        _count: {
          _all: true,
        },
      }),
      db.auditLog.findMany({
        distinct: ["action"],
        orderBy: {
          action: "asc",
        },
        select: {
          action: true,
        },
      }),
    ]);

  return {
    logs,
    totalCount,
    entityCounts: entityCounts.map((row) => ({
      entityType: row.entityType,
      count: row._count._all,
    })),
    actionCounts: actionCounts.map((row) => ({
      action: row.action,
      count: row._count._all,
    })),
    actorCounts: actorCounts.map((row) => ({
      actorType: row.actorType,
      count: row._count._all,
    })),
    actionOptions: actionOptions.map((row) => row.action),
  };
}
