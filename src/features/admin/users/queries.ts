import "server-only";
import { db } from "@/server/db";

export type AdminUsersData = Awaited<ReturnType<typeof getAdminUsersData>>;
export type AdminUserRow = AdminUsersData["users"][number];

function getUserDisplayName(user: {
  name: string | null;
  email: string | null;
  phone: string | null;
  ownerProfile: { businessName: string | null; displayName: string | null } | null;
}) {
  return (
    user.ownerProfile?.businessName ??
    user.ownerProfile?.displayName ??
    user.name ??
    user.email ??
    user.phone ??
    "User"
  );
}

export async function getAdminUsersData(selectedUserId?: string) {
  const [totalUsers, activeUsers, suspendedUsers, seekers, owners, users] = await Promise.all([
    db.user.count(),
    db.user.count({ where: { status: "ACTIVE" } }),
    db.user.count({ where: { status: "SUSPENDED" } }),
    db.user.count({ where: { role: "SEEKER" } }),
    db.user.count({ where: { role: "OWNER" } }),
    db.user.findMany({
      orderBy: [
        {
          role: "asc",
        },
        {
          updatedAt: "desc",
        },
      ],
      take: 50,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        status: true,
        gender: true,
        city: true,
        occupation: true,
        preferredSharingType: true,
        lastLoginAt: true,
        createdAt: true,
        updatedAt: true,
        ownerProfile: {
          select: {
            id: true,
            businessName: true,
            displayName: true,
            verificationStatus: true,
            plan: true,
            propertyLimit: true,
            whatsappLeadAccess: true,
            leadExportAccess: true,
            _count: {
              select: {
                properties: true,
                leads: true,
                documents: true,
              },
            },
          },
        },
        leads: {
          orderBy: {
            createdAt: "desc",
          },
          take: 5,
          select: {
            id: true,
            type: true,
            status: true,
            preferredLocality: true,
            createdAt: true,
            property: {
              select: {
                title: true,
                locality: true,
              },
            },
          },
        },
        savedProperties: {
          take: 5,
          orderBy: {
            createdAt: "desc",
          },
          select: {
            createdAt: true,
            property: {
              select: {
                id: true,
                title: true,
                locality: true,
                city: true,
              },
            },
          },
        },
        _count: {
          select: {
            leads: true,
            savedProperties: true,
            visitBookings: true,
            reviews: true,
          },
        },
      },
    }),
  ]);

  const mappedUsers = users.map((user) => ({
    ...user,
    displayName: getUserDisplayName(user),
  }));

  return {
    stats: {
      totalUsers,
      activeUsers,
      suspendedUsers,
      seekers,
      owners,
      requestPgUsers: users.filter((user) => user.leads.some((lead) => lead.type === "REQUEST_PG")).length,
    },
    users: mappedUsers,
    selectedUser: mappedUsers.find((user) => user.id === selectedUserId) ?? mappedUsers[0] ?? null,
  };
}
