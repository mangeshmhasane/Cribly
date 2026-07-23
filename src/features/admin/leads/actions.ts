"use server";

import { revalidatePath } from "next/cache";
import { getCurrentAdminUser } from "@/server/auth/current-admin";
import { db } from "@/server/db";
import { createUserNotification } from "@/features/notifications/server";
import { adminLeadStatusLabels } from "./admin-lead-status";
import {
  adminLeadAssignmentSchema,
  adminLeadIdSchema,
  adminLeadNoteSchema,
  adminLeadStatusUpdateSchema,
} from "./validation";

export type AdminLeadActionState = {
  ok: boolean;
  message: string;
};

function getText(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export async function updateAdminLeadStatus(
  _previousState: AdminLeadActionState,
  formData: FormData,
): Promise<AdminLeadActionState> {
  const admin = await getCurrentAdminUser();

  if (!admin) {
    return {
      ok: false,
      message: "No active admin user is available for this session.",
    };
  }

  const parsed = adminLeadStatusUpdateSchema.safeParse({
    leadId: getText(formData, "leadId"),
    status: getText(formData, "status"),
    note: getText(formData, "note"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.flatten().formErrors[0] ?? "Please check the lead update.",
    };
  }

  const lead = await db.lead.findUnique({
    where: {
      id: parsed.data.leadId,
    },
    select: {
      id: true,
      type: true,
      name: true,
      seeker: {
        select: {
          id: true,
          name: true,
          phone: true,
          email: true,
          notificationPreference: true,
        },
      },
      property: {
        select: {
          title: true,
        },
      },
    },
  });

  if (!lead) {
    return {
      ok: false,
      message: "This lead is not available.",
    };
  }

  await db.$transaction(async (tx) => {
    await tx.lead.update({
      where: {
        id: lead.id,
      },
      data: {
        status: parsed.data.status,
        assignedAdminId: admin.id,
      },
    });

    if (parsed.data.note) {
      await tx.leadNote.create({
        data: {
          leadId: lead.id,
          adminUserId: admin.id,
          authorType: "ADMIN",
          note: parsed.data.note,
        },
      });
    }

    if (lead.seeker) {
      await createUserNotification(tx, lead.seeker, {
        key:
          parsed.data.status === "VISIT_SCHEDULED"
            ? "VISIT_SCHEDULED"
            : lead.type === "CALLBACK_REQUEST"
              ? "CALLBACK_REQUEST_UPDATE"
              : "REQUEST_PG_UPDATE",
        extraVariables: {
          leadName: lead.name,
          propertyName: lead.property?.title ?? "your request",
          requestStatus: adminLeadStatusLabels[parsed.data.status] ?? parsed.data.status,
          visitDate: "the scheduled time",
        },
        sentById: admin.id,
        adminNote: parsed.data.note ?? "Lead status updated by admin.",
      });
    }

    await tx.auditLog.create({
      data: {
        actorType: "ADMIN",
        actorId: admin.id,
        adminUserId: admin.id,
        action: "LEAD_STATUS_UPDATED",
        entityType: "Lead",
        entityId: lead.id,
        metadata: {
          status: parsed.data.status,
          noteAdded: Boolean(parsed.data.note),
        },
      },
    });
  });

  revalidatePath("/admin/leads");
  revalidatePath(`/admin/leads/${lead.id}`);
  revalidatePath("/account/notifications");

  return {
    ok: true,
    message: "Lead updated.",
  };
}

export async function assignAdminLeadToMe(
  _previousState: AdminLeadActionState,
  formData: FormData,
): Promise<AdminLeadActionState> {
  const admin = await getCurrentAdminUser();

  if (!admin) {
    return {
      ok: false,
      message: "No active admin user is available for this session.",
    };
  }

  const parsed = adminLeadIdSchema.safeParse({
    leadId: getText(formData, "leadId"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Lead is required.",
    };
  }

  const lead = await db.lead.findUnique({
    where: {
      id: parsed.data.leadId,
    },
    select: {
      id: true,
      status: true,
      assignedAdminId: true,
    },
  });

  if (!lead) {
    return {
      ok: false,
      message: "This lead is not available.",
    };
  }

  await db.$transaction(async (tx) => {
    await tx.lead.update({
      where: {
        id: lead.id,
      },
      data: {
        assignedAdminId: admin.id,
        status: lead.status === "NEW" ? "ASSIGNED" : lead.status,
      },
    });

    await tx.leadNote.create({
      data: {
        leadId: lead.id,
        adminUserId: admin.id,
        authorType: "ADMIN",
        note: "Lead assigned to admin for follow-up.",
      },
    });

    await tx.auditLog.create({
      data: {
        actorType: "ADMIN",
        actorId: admin.id,
        adminUserId: admin.id,
        action: "LEAD_ASSIGNED_TO_ADMIN",
        entityType: "Lead",
        entityId: lead.id,
        metadata: {
          previousAssignedAdminId: lead.assignedAdminId,
          nextAssignedAdminId: admin.id,
        },
      },
    });
  });

  revalidatePath("/admin/leads");
  revalidatePath(`/admin/leads/${lead.id}`);

  return {
    ok: true,
    message: "Lead assigned to you.",
  };
}

export async function assignAdminLeadToAdmin(
  _previousState: AdminLeadActionState,
  formData: FormData,
): Promise<AdminLeadActionState> {
  const admin = await getCurrentAdminUser();

  if (!admin) {
    return {
      ok: false,
      message: "No active admin user is available for this session.",
    };
  }

  const parsed = adminLeadAssignmentSchema.safeParse({
    leadId: getText(formData, "leadId"),
    assignedAdminId: getText(formData, "assignedAdminId"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.flatten().formErrors[0] ?? "Please select an admin.",
    };
  }

  const [lead, assignedAdmin] = await Promise.all([
    db.lead.findUnique({
      where: {
        id: parsed.data.leadId,
      },
      select: {
        id: true,
        status: true,
        assignedAdminId: true,
      },
    }),
    db.adminUser.findFirst({
      where: {
        id: parsed.data.assignedAdminId,
        status: "ACTIVE",
      },
      select: {
        id: true,
        name: true,
        email: true,
      },
    }),
  ]);

  if (!lead) {
    return {
      ok: false,
      message: "This lead is not available.",
    };
  }

  if (!assignedAdmin) {
    return {
      ok: false,
      message: "Selected admin is not active.",
    };
  }

  await db.$transaction(async (tx) => {
    await tx.lead.update({
      where: {
        id: lead.id,
      },
      data: {
        assignedAdminId: assignedAdmin.id,
        status: lead.status === "NEW" ? "ASSIGNED" : lead.status,
      },
    });

    await tx.leadNote.create({
      data: {
        leadId: lead.id,
        adminUserId: admin.id,
        authorType: "ADMIN",
        note: `Lead assigned to ${assignedAdmin.name ?? assignedAdmin.email}.`,
      },
    });

    await tx.auditLog.create({
      data: {
        actorType: "ADMIN",
        actorId: admin.id,
        adminUserId: admin.id,
        action: "LEAD_REASSIGNED_TO_ADMIN",
        entityType: "Lead",
        entityId: lead.id,
        metadata: {
          previousAssignedAdminId: lead.assignedAdminId,
          nextAssignedAdminId: assignedAdmin.id,
          assignedAdminEmail: assignedAdmin.email,
        },
      },
    });
  });

  revalidatePath("/admin/leads");
  revalidatePath(`/admin/leads/${lead.id}`);

  return {
    ok: true,
    message: "Lead assignment updated.",
  };
}

export async function addAdminLeadNote(
  _previousState: AdminLeadActionState,
  formData: FormData,
): Promise<AdminLeadActionState> {
  const admin = await getCurrentAdminUser();

  if (!admin) {
    return {
      ok: false,
      message: "No active admin user is available for this session.",
    };
  }

  const parsed = adminLeadNoteSchema.safeParse({
    leadId: getText(formData, "leadId"),
    note: getText(formData, "note"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.flatten().formErrors[0] ?? "Please check the note.",
    };
  }

  const lead = await db.lead.findUnique({
    where: {
      id: parsed.data.leadId,
    },
    select: {
      id: true,
    },
  });

  if (!lead) {
    return {
      ok: false,
      message: "This lead is not available.",
    };
  }

  await db.$transaction(async (tx) => {
    await tx.leadNote.create({
      data: {
        leadId: lead.id,
        adminUserId: admin.id,
        authorType: "ADMIN",
        note: parsed.data.note,
      },
    });

    await tx.auditLog.create({
      data: {
        actorType: "ADMIN",
        actorId: admin.id,
        adminUserId: admin.id,
        action: "LEAD_NOTE_ADDED",
        entityType: "Lead",
        entityId: lead.id,
        metadata: {
          noteLength: parsed.data.note.length,
        },
      },
    });
  });

  revalidatePath("/admin/leads");
  revalidatePath(`/admin/leads/${lead.id}`);

  return {
    ok: true,
    message: "Note added.",
  };
}
