import "server-only";

import { db } from "@/server/db";
import { legalPolicyDefaults } from "./policy-defaults";

export async function ensureDefaultLegalPolicies() {
  const existingPolicies = await db.legalPolicy.findMany({
    select: {
      key: true,
    },
  });
  const existingKeys = new Set(existingPolicies.map((policy) => policy.key));
  const missingPolicies = legalPolicyDefaults.filter((policy) => !existingKeys.has(policy.key));

  if (missingPolicies.length === 0) {
    return;
  }

  await db.$transaction(async (tx) => {
    for (const policy of missingPolicies) {
      const created = await tx.legalPolicy.create({
        data: {
          key: policy.key,
          slug: policy.slug,
          routePath: policy.routePath,
          title: policy.title,
          description: policy.description,
          audience: policy.audience,
          status: policy.status,
          content: policy.content,
          sortOrder: policy.sortOrder,
          publishedAt: policy.status === "PUBLISHED" ? new Date() : null,
        },
        select: {
          id: true,
          title: true,
          description: true,
          audience: true,
          status: true,
          content: true,
          publishedAt: true,
        },
      });

      await tx.legalPolicyVersion.create({
        data: {
          policyId: created.id,
          version: 1,
          title: created.title,
          description: created.description,
          audience: created.audience,
          status: created.status,
          content: created.content,
          changeNote: "Initial CRIBLY policy default",
          publishedAt: created.publishedAt,
        },
      });
    }
  });
}

export async function getPublishedLegalPolicy(slug: string) {
  await ensureDefaultLegalPolicies();

  return db.legalPolicy.findFirst({
    where: {
      slug,
      status: "PUBLISHED",
    },
    select: {
      slug: true,
      title: true,
      description: true,
      content: true,
      publishedAt: true,
      updatedAt: true,
    },
  });
}

export async function getAdminLegalPoliciesData() {
  await ensureDefaultLegalPolicies();

  const [policies, auditLogs] = await Promise.all([
    db.legalPolicy.findMany({
      orderBy: [
        { sortOrder: "asc" },
        { title: "asc" },
      ],
      select: {
        id: true,
        key: true,
        slug: true,
        routePath: true,
        title: true,
        description: true,
        audience: true,
        status: true,
        content: true,
        sortOrder: true,
        publishedAt: true,
        updatedAt: true,
        updatedBy: {
          select: {
            name: true,
            email: true,
          },
        },
        versions: {
          orderBy: {
            version: "desc",
          },
          take: 5,
          select: {
            id: true,
            version: true,
            status: true,
            changeNote: true,
            publishedAt: true,
            createdAt: true,
            createdBy: {
              select: {
                name: true,
                email: true,
              },
            },
          },
        },
        _count: {
          select: {
            versions: true,
          },
        },
      },
    }),
    db.auditLog.findMany({
      where: {
        entityType: {
          in: ["LegalPolicy", "LegalPolicyVersion"],
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 8,
      select: {
        id: true,
        action: true,
        entityType: true,
        entityId: true,
        createdAt: true,
        adminUser: {
          select: {
            name: true,
            email: true,
          },
        },
      },
    }),
  ]);

  return {
    policies,
    auditLogs,
    stats: {
      total: policies.length,
      published: policies.filter((policy) => policy.status === "PUBLISHED").length,
      drafts: policies.filter((policy) => policy.status === "DRAFT").length,
      inactive: policies.filter((policy) => policy.status === "INACTIVE").length,
      versions: policies.reduce((total, policy) => total + policy._count.versions, 0),
    },
  };
}

export async function getPublishedLegalFooterLinks() {
  await ensureDefaultLegalPolicies();

  const policies = await db.legalPolicy.findMany({
    where: {
      status: "PUBLISHED",
    },
    orderBy: [
      { sortOrder: "asc" },
      { title: "asc" },
    ],
    select: {
      routePath: true,
      title: true,
      audience: true,
    },
  });

  return {
    userLinks: policies
      .filter((policy) => policy.audience === "USERS" || policy.audience === "BOTH")
      .map((policy) => ({
        href: policy.routePath,
        label: policy.title,
      })),
    ownerLinks: policies
      .filter((policy) => policy.audience === "OWNERS" || policy.audience === "BOTH")
      .map((policy) => ({
        href: policy.routePath,
        label: policy.title,
      })),
  };
}
