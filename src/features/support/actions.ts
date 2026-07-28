"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { OwnerPlan } from "@prisma/client";
import { z } from "zod";
import { createOwnerNotification, createUserNotification } from "@/features/notifications/server";
import { getCurrentAdminUser } from "@/server/auth/current-admin";
import { getCurrentOwnerProfile } from "@/server/auth/current-owner";
import { getCurrentUser } from "@/server/auth/current-user";
import { db } from "@/server/db";
import {
  getSupportAttachmentUploads,
  saveSupportAttachments,
} from "./support-attachments";
import {
  supportTicketCategories,
  supportTicketPriorities,
  supportTicketStatusLabels,
  supportTicketStatuses,
} from "./support-labels";

const createSupportTicketSchema = z.object({
  subject: z.string().trim().min(5, "Enter a clear subject.").max(140),
  description: z.string().trim().min(15, "Describe the issue in detail.").max(2000),
  category: z.enum(supportTicketCategories),
  priority: z.enum(supportTicketPriorities),
  relatedEntityType: z
    .string()
    .trim()
    .max(80)
    .optional()
    .transform((value) => (value ? value : undefined)),
  relatedEntityId: z
    .string()
    .trim()
    .max(120)
    .optional()
    .transform((value) => (value ? value : undefined)),
});

const replySchema = z.object({
  ticketId: z.string().min(1),
  body: z.string().trim().min(2, "Enter a reply.").max(2000),
});

const adminTicketUpdateSchema = z.object({
  ticketId: z.string().min(1),
  status: z.enum(supportTicketStatuses),
  priority: z.enum(supportTicketPriorities),
  assignedAdminId: z
    .string()
    .optional()
    .transform((value) => (value ? value : undefined)),
});

const adminReplySchema = replySchema.extend({
  isInternal: z.enum(["true", "false"]).transform((value) => value === "true"),
});

function getText(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function buildTicketNumber() {
  return `CRB-SUP-${Date.now().toString(36).toUpperCase()}`;
}

function revalidateSupportPaths(ticketId?: string) {
  revalidatePath("/admin/modules/support");
  revalidatePath("/owner/support");
  revalidatePath("/account/support");

  if (ticketId) {
    revalidatePath(`/admin/modules/support/${ticketId}`);
    revalidatePath(`/owner/support/${ticketId}`);
    revalidatePath(`/account/support/${ticketId}`);
  }
}

async function notifyRequester(
  client: Parameters<typeof createUserNotification>[0],
  ticket: {
    id: string;
    ticketNumber: string;
    status: keyof typeof supportTicketStatusLabels;
    user: {
      id: string;
      name: string | null;
      phone: string | null;
      email: string | null;
      notificationPreference?: {
        inAppEnabled: boolean;
        smsEnabled: boolean;
        whatsappEnabled: boolean;
        emailEnabled: boolean;
        promotionalEnabled: boolean;
        transactionalEnabled: boolean;
      } | null;
    } | null;
    owner: {
      id: string;
      businessName: string | null;
      displayName: string | null;
      contactName: string | null;
      contactPhone: string | null;
      contactEmail: string | null;
      plan: OwnerPlan;
      planExpiresAt: Date | null;
      notificationPreference?: {
        inAppEnabled: boolean;
        smsEnabled: boolean;
        whatsappEnabled: boolean;
        emailEnabled: boolean;
        promotionalEnabled: boolean;
        transactionalEnabled: boolean;
      } | null;
    } | null;
  },
  sentById?: string,
) {
  const extraVariables = {
    ticketNumber: ticket.ticketNumber,
    ticketStatus: supportTicketStatusLabels[ticket.status],
    supportTicketUrl: ticket.owner
      ? `/owner/support/${ticket.id}`
      : `/account/support/${ticket.id}`,
  };

  if (ticket.owner) {
    await createOwnerNotification(client, { ...ticket.owner, planPayments: [] }, {
      key: "SUPPORT_TICKET_UPDATE",
      extraVariables,
      sentById,
      adminNote: `Support ticket ${ticket.ticketNumber} updated.`,
    });
  }

  if (ticket.user) {
    await createUserNotification(client, ticket.user, {
      key: "SUPPORT_TICKET_UPDATE",
      extraVariables,
      sentById,
      adminNote: `Support ticket ${ticket.ticketNumber} updated.`,
    });
  }
}

export async function createOwnerSupportTicket(formData: FormData) {
  const owner = await getCurrentOwnerProfile();

  if (!owner) {
    redirect("/owner/login");
  }

  const parsed = createSupportTicketSchema.safeParse({
    subject: getText(formData, "subject"),
    description: getText(formData, "description"),
    category: getText(formData, "category") || "GENERAL",
    priority: getText(formData, "priority") || "MEDIUM",
    relatedEntityType: getText(formData, "relatedEntityType"),
    relatedEntityId: getText(formData, "relatedEntityId"),
  });

  if (!parsed.success) {
    redirect("/owner/support?error=invalid");
  }

  const uploads = await getSupportAttachmentUploads(formData);
  const ticket = await db.$transaction(async (tx) => {
    const createdTicket = await tx.supportTicket.create({
      data: {
        ticketNumber: buildTicketNumber(),
        ownerId: owner.id,
        subject: parsed.data.subject,
        description: parsed.data.description,
        category: parsed.data.category,
        priority: parsed.data.priority,
        relatedEntityType: parsed.data.relatedEntityType,
        relatedEntityId: parsed.data.relatedEntityId,
        lastMessageAt: new Date(),
      },
      select: {
        id: true,
      },
    });

    const message = await tx.supportTicketMessage.create({
      data: {
        ticketId: createdTicket.id,
        authorType: "OWNER",
        ownerId: owner.id,
        body: parsed.data.description,
      },
      select: {
        id: true,
      },
    });

    await saveSupportAttachments(tx, {
      ticketId: createdTicket.id,
      messageId: message.id,
      uploads,
      uploadedByType: "OWNER",
    });

    return createdTicket;
  });

  revalidateSupportPaths(ticket.id);
  redirect(`/owner/support/${ticket.id}`);
}

export async function createUserSupportTicket(formData: FormData) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/");
  }

  const parsed = createSupportTicketSchema.safeParse({
    subject: getText(formData, "subject"),
    description: getText(formData, "description"),
    category: getText(formData, "category") || "GENERAL",
    priority: getText(formData, "priority") || "MEDIUM",
    relatedEntityType: getText(formData, "relatedEntityType"),
    relatedEntityId: getText(formData, "relatedEntityId"),
  });

  if (!parsed.success) {
    redirect("/account/support?error=invalid");
  }

  const uploads = await getSupportAttachmentUploads(formData);
  const ticket = await db.$transaction(async (tx) => {
    const createdTicket = await tx.supportTicket.create({
      data: {
        ticketNumber: buildTicketNumber(),
        userId: user.id,
        subject: parsed.data.subject,
        description: parsed.data.description,
        category: parsed.data.category,
        priority: parsed.data.priority,
        relatedEntityType: parsed.data.relatedEntityType,
        relatedEntityId: parsed.data.relatedEntityId,
        lastMessageAt: new Date(),
      },
      select: {
        id: true,
      },
    });

    const message = await tx.supportTicketMessage.create({
      data: {
        ticketId: createdTicket.id,
        authorType: "USER",
        userId: user.id,
        body: parsed.data.description,
      },
      select: {
        id: true,
      },
    });

    await saveSupportAttachments(tx, {
      ticketId: createdTicket.id,
      messageId: message.id,
      uploads,
      uploadedByType: "USER",
    });

    return createdTicket;
  });

  revalidateSupportPaths(ticket.id);
  redirect(`/account/support/${ticket.id}`);
}

export async function addOwnerSupportReply(formData: FormData) {
  const owner = await getCurrentOwnerProfile();
  const parsed = replySchema.safeParse({
    ticketId: getText(formData, "ticketId"),
    body: getText(formData, "body"),
  });

  if (!owner || !parsed.success) {
    return;
  }

  const ticket = await db.supportTicket.findFirst({
    where: {
      id: parsed.data.ticketId,
      ownerId: owner.id,
    },
    select: {
      id: true,
      status: true,
    },
  });

  if (!ticket) {
    return;
  }

  const uploads = await getSupportAttachmentUploads(formData);
  await db.$transaction(async (tx) => {
    const message = await tx.supportTicketMessage.create({
      data: {
        ticketId: ticket.id,
        authorType: "OWNER",
        ownerId: owner.id,
        body: parsed.data.body,
      },
      select: {
        id: true,
      },
    });

    await saveSupportAttachments(tx, {
      ticketId: ticket.id,
      messageId: message.id,
      uploads,
      uploadedByType: "OWNER",
    });

    await tx.supportTicket.update({
      where: {
        id: ticket.id,
      },
      data: {
        status: ticket.status === "CLOSED" ? "OPEN" : "IN_PROGRESS",
        lastMessageAt: new Date(),
        closedAt: null,
      },
    });
  });

  revalidateSupportPaths(ticket.id);
}

export async function addUserSupportReply(formData: FormData) {
  const user = await getCurrentUser();
  const parsed = replySchema.safeParse({
    ticketId: getText(formData, "ticketId"),
    body: getText(formData, "body"),
  });

  if (!user || !parsed.success) {
    return;
  }

  const ticket = await db.supportTicket.findFirst({
    where: {
      id: parsed.data.ticketId,
      userId: user.id,
    },
    select: {
      id: true,
      status: true,
    },
  });

  if (!ticket) {
    return;
  }

  const uploads = await getSupportAttachmentUploads(formData);
  await db.$transaction(async (tx) => {
    const message = await tx.supportTicketMessage.create({
      data: {
        ticketId: ticket.id,
        authorType: "USER",
        userId: user.id,
        body: parsed.data.body,
      },
      select: {
        id: true,
      },
    });

    await saveSupportAttachments(tx, {
      ticketId: ticket.id,
      messageId: message.id,
      uploads,
      uploadedByType: "USER",
    });

    await tx.supportTicket.update({
      where: {
        id: ticket.id,
      },
      data: {
        status: ticket.status === "CLOSED" ? "OPEN" : "IN_PROGRESS",
        lastMessageAt: new Date(),
        closedAt: null,
      },
    });
  });

  revalidateSupportPaths(ticket.id);
}

export async function addAdminSupportReply(formData: FormData) {
  const admin = await getCurrentAdminUser();
  const parsed = adminReplySchema.safeParse({
    ticketId: getText(formData, "ticketId"),
    body: getText(formData, "body"),
    isInternal: getText(formData, "isInternal") || "false",
  });

  if (!admin || !parsed.success) {
    return;
  }

  const ticket = await db.supportTicket.findUnique({
    where: {
      id: parsed.data.ticketId,
    },
    select: {
      id: true,
      ticketNumber: true,
      status: true,
      userId: true,
      ownerId: true,
      user: {
        select: {
          id: true,
          name: true,
          phone: true,
          email: true,
          notificationPreference: true,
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
          planExpiresAt: true,
          notificationPreference: true,
        },
      },
    },
  });

  if (!ticket) {
    return;
  }

  const nextStatus = parsed.data.isInternal
    ? undefined
    : ticket.ownerId
      ? "WAITING_ON_OWNER"
      : "WAITING_ON_USER";

  const uploads = await getSupportAttachmentUploads(formData);
  await db.$transaction(async (tx) => {
    const message = await tx.supportTicketMessage.create({
      data: {
        ticketId: ticket.id,
        authorType: "ADMIN",
        adminUserId: admin.id,
        body: parsed.data.body,
        isInternal: parsed.data.isInternal,
      },
      select: {
        id: true,
      },
    });

    await saveSupportAttachments(tx, {
      ticketId: ticket.id,
      messageId: message.id,
      uploads,
      uploadedByType: "ADMIN",
      isInternal: parsed.data.isInternal,
    });

    await tx.supportTicket.update({
      where: {
        id: ticket.id,
      },
      data: {
        assignedAdminId: admin.id,
        status: nextStatus,
        lastMessageAt: new Date(),
      },
    });

    if (!parsed.data.isInternal) {
      await notifyRequester(tx, {
        ...ticket,
        status: nextStatus ?? ticket.status,
      }, admin.id);
    }

    await tx.auditLog.create({
      data: {
        actorType: "ADMIN",
        actorId: admin.id,
        adminUserId: admin.id,
        action: parsed.data.isInternal ? "SUPPORT_INTERNAL_NOTE_ADDED" : "SUPPORT_REPLY_SENT",
        entityType: "SupportTicket",
        entityId: ticket.id,
        metadata: {
          isInternal: parsed.data.isInternal,
        },
      },
    });
  });

  revalidateSupportPaths(ticket.id);
}

export async function updateAdminSupportTicket(formData: FormData) {
  const admin = await getCurrentAdminUser();
  const parsed = adminTicketUpdateSchema.safeParse({
    ticketId: getText(formData, "ticketId"),
    status: getText(formData, "status"),
    priority: getText(formData, "priority"),
    assignedAdminId: getText(formData, "assignedAdminId"),
  });

  if (!admin || !parsed.success) {
    return;
  }

  const existing = await db.supportTicket.findUnique({
    where: {
      id: parsed.data.ticketId,
    },
    select: {
      id: true,
      ticketNumber: true,
      status: true,
      priority: true,
      assignedAdminId: true,
      user: {
        select: {
          id: true,
          name: true,
          phone: true,
          email: true,
          notificationPreference: true,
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
          planExpiresAt: true,
          notificationPreference: true,
        },
      },
    },
  });

  if (!existing) {
    return;
  }

  await db.$transaction(async (tx) => {
    await tx.supportTicket.update({
      where: {
        id: existing.id,
      },
      data: {
        status: parsed.data.status,
        priority: parsed.data.priority,
        assignedAdminId: parsed.data.assignedAdminId ?? null,
        closedAt: ["RESOLVED", "CLOSED"].includes(parsed.data.status) ? new Date() : null,
      },
    });

    await notifyRequester(tx, {
      id: existing.id,
      ticketNumber: existing.ticketNumber,
      status: parsed.data.status,
      user: existing.user,
      owner: existing.owner,
    }, admin.id);

    await tx.auditLog.create({
      data: {
        actorType: "ADMIN",
        actorId: admin.id,
        adminUserId: admin.id,
        action: "SUPPORT_TICKET_UPDATED",
        entityType: "SupportTicket",
        entityId: existing.id,
        metadata: {
          previous: existing,
          next: parsed.data,
        },
      },
    });
  });

  revalidateSupportPaths(existing.id);
}
