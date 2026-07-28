import "server-only";

import type {
  Prisma,
  SupportTicketCategory,
  SupportTicketPriority,
  SupportTicketStatus,
} from "@prisma/client";
import { getCurrentAdminUser } from "@/server/auth/current-admin";
import { getCurrentOwnerProfile } from "@/server/auth/current-owner";
import { getCurrentUser } from "@/server/auth/current-user";
import { db } from "@/server/db";
import { isClosedSupportStatus } from "./support-labels";

const ticketListSelect = {
  id: true,
  ticketNumber: true,
  subject: true,
  category: true,
  priority: true,
  status: true,
  lastMessageAt: true,
  createdAt: true,
  updatedAt: true,
  user: {
    select: {
      name: true,
      phone: true,
      email: true,
    },
  },
  owner: {
    select: {
      businessName: true,
      displayName: true,
      contactName: true,
      contactPhone: true,
      contactEmail: true,
    },
  },
  assignedAdmin: {
    select: {
      name: true,
      email: true,
    },
  },
  _count: {
    select: {
      attachments: true,
      messages: true,
    },
  },
} satisfies Prisma.SupportTicketSelect;

export type SupportTicketListItem = Prisma.SupportTicketGetPayload<{
  select: typeof ticketListSelect;
}>;

const ticketDetailSelect = {
  id: true,
  ticketNumber: true,
  subject: true,
  description: true,
  category: true,
  priority: true,
  status: true,
  relatedEntityType: true,
  relatedEntityId: true,
  lastMessageAt: true,
  closedAt: true,
  createdAt: true,
  updatedAt: true,
  user: {
    select: {
      id: true,
      name: true,
      phone: true,
      email: true,
    },
  },
  owner: {
    select: {
      id: true,
      businessName: true,
      displayName: true,
      contactName: true,
      contactPhone: true,
      contactEmail: true,
      plan: true,
    },
  },
  assignedAdmin: {
    select: {
      id: true,
      name: true,
      email: true,
    },
  },
  messages: {
    orderBy: {
      createdAt: "asc",
    },
    select: {
      id: true,
      authorType: true,
      body: true,
      isInternal: true,
      createdAt: true,
      user: {
        select: {
          name: true,
          phone: true,
          email: true,
        },
      },
      owner: {
        select: {
          businessName: true,
          displayName: true,
          contactName: true,
        },
      },
      adminUser: {
        select: {
          name: true,
          email: true,
        },
      },
      attachments: {
        orderBy: {
          createdAt: "asc",
        },
        select: {
          id: true,
          fileUrl: true,
          fileName: true,
          mimeType: true,
          sizeBytes: true,
          isInternal: true,
          uploadedByType: true,
          createdAt: true,
        },
      },
    },
  },
} satisfies Prisma.SupportTicketSelect;

export type AdminSupportFilters = {
  q?: string;
  status?: SupportTicketStatus | "ALL";
  priority?: SupportTicketPriority | "ALL";
  category?: SupportTicketCategory | "ALL";
  assigned?: "ALL" | "ME" | "UNASSIGNED";
};

function summarizeTickets(tickets: Array<{ status: SupportTicketStatus }>) {
  return {
    total: tickets.length,
    open: tickets.filter((ticket) => !isClosedSupportStatus(ticket.status)).length,
    resolved: tickets.filter((ticket) => ticket.status === "RESOLVED").length,
    closed: tickets.filter((ticket) => ticket.status === "CLOSED").length,
  };
}

function buildAdminSupportWhere(
  filters: AdminSupportFilters,
  adminId: string,
): Prisma.SupportTicketWhereInput {
  const conditions: Prisma.SupportTicketWhereInput[] = [];
  const search = filters.q?.trim();

  if (search) {
    conditions.push({
      OR: [
        { ticketNumber: { contains: search, mode: "insensitive" } },
        { subject: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
        { user: { name: { contains: search, mode: "insensitive" } } },
        { user: { phone: { contains: search, mode: "insensitive" } } },
        { user: { email: { contains: search, mode: "insensitive" } } },
        { owner: { businessName: { contains: search, mode: "insensitive" } } },
        { owner: { displayName: { contains: search, mode: "insensitive" } } },
        { owner: { contactName: { contains: search, mode: "insensitive" } } },
        { owner: { contactPhone: { contains: search, mode: "insensitive" } } },
        { owner: { contactEmail: { contains: search, mode: "insensitive" } } },
      ],
    });
  }

  if (filters.status && filters.status !== "ALL") {
    conditions.push({ status: filters.status });
  }

  if (filters.priority && filters.priority !== "ALL") {
    conditions.push({ priority: filters.priority });
  }

  if (filters.category && filters.category !== "ALL") {
    conditions.push({ category: filters.category });
  }

  if (filters.assigned === "ME") {
    conditions.push({ assignedAdminId: adminId });
  } else if (filters.assigned === "UNASSIGNED") {
    conditions.push({ assignedAdminId: null });
  }

  return conditions.length > 0 ? { AND: conditions } : {};
}

export async function getOwnerSupportTicketsData() {
  const owner = await getCurrentOwnerProfile();

  if (!owner) {
    return null;
  }

  const tickets = await db.supportTicket.findMany({
    where: {
      ownerId: owner.id,
    },
    orderBy: {
      updatedAt: "desc",
    },
    take: 80,
    select: ticketListSelect,
  });

  return {
    owner,
    tickets,
    stats: summarizeTickets(tickets),
  };
}

export async function getUserSupportTicketsData() {
  const user = await getCurrentUser();

  if (!user) {
    return null;
  }

  const tickets = await db.supportTicket.findMany({
    where: {
      userId: user.id,
    },
    orderBy: {
      updatedAt: "desc",
    },
    take: 80,
    select: ticketListSelect,
  });

  return {
    user,
    tickets,
    stats: summarizeTickets(tickets),
  };
}

export async function getAdminSupportTicketsData(filters: AdminSupportFilters = {}) {
  const admin = await getCurrentAdminUser();

  if (!admin) {
    return null;
  }

  const [tickets, openCount, urgentCount, waitingCount, admins] = await Promise.all([
    db.supportTicket.findMany({
      where: buildAdminSupportWhere(filters, admin.id),
      orderBy: {
        updatedAt: "desc",
      },
      take: 120,
      select: ticketListSelect,
    }),
    db.supportTicket.count({
      where: {
        status: {
          in: ["OPEN", "IN_PROGRESS"],
        },
      },
    }),
    db.supportTicket.count({
      where: {
        priority: "URGENT",
        status: {
          notIn: ["RESOLVED", "CLOSED"],
        },
      },
    }),
    db.supportTicket.count({
      where: {
        status: {
          in: ["WAITING_ON_USER", "WAITING_ON_OWNER"],
        },
      },
    }),
    db.adminUser.findMany({
      where: {
        status: "ACTIVE",
      },
      orderBy: {
        email: "asc",
      },
      select: {
        id: true,
        name: true,
        email: true,
      },
    }),
  ]);

  return {
    admin,
    tickets,
    admins,
    filters,
    stats: {
      total: tickets.length,
      open: openCount,
      urgent: urgentCount,
      waiting: waitingCount,
      resolved: tickets.filter((ticket) => ticket.status === "RESOLVED").length,
    },
  };
}

export async function getOwnerSupportTicketDetail(ticketId: string) {
  const owner = await getCurrentOwnerProfile();

  if (!owner) {
    return null;
  }

  const ticket = await db.supportTicket.findFirst({
    where: {
      id: ticketId,
      ownerId: owner.id,
    },
    select: ticketDetailSelect,
  });

  return ticket ? { owner, ticket } : null;
}

export async function getUserSupportTicketDetail(ticketId: string) {
  const user = await getCurrentUser();

  if (!user) {
    return null;
  }

  const ticket = await db.supportTicket.findFirst({
    where: {
      id: ticketId,
      userId: user.id,
    },
    select: ticketDetailSelect,
  });

  return ticket ? { user, ticket } : null;
}

export async function getAdminSupportTicketDetail(ticketId: string) {
  const admin = await getCurrentAdminUser();

  if (!admin) {
    return null;
  }

  const [ticket, admins] = await Promise.all([
    db.supportTicket.findUnique({
      where: {
        id: ticketId,
      },
      select: ticketDetailSelect,
    }),
    db.adminUser.findMany({
      where: {
        status: "ACTIVE",
      },
      orderBy: {
        email: "asc",
      },
      select: {
        id: true,
        name: true,
        email: true,
      },
    }),
  ]);

  return ticket ? { admin, ticket, admins } : null;
}
