"use server";

import { revalidatePath } from "next/cache";
import { getCurrentOwnerProfile } from "@/server/auth/current-owner";
import { db } from "@/server/db";
import { createUserNotification } from "@/features/notifications/server";
import { ownerLeadStatusLabels } from "./lead-status";
import { ownerLeadNoteSchema, ownerLeadStatusUpdateSchema } from "./validation";

export type OwnerLeadActionState = {
  ok: boolean;
  message: string;
};

function getText(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export async function updateOwnerLeadStatus(
  _previousState: OwnerLeadActionState,
  formData: FormData,
): Promise<OwnerLeadActionState> {
  const owner = await getCurrentOwnerProfile();

  if (!owner) {
    return {
      ok: false,
      message: "No owner profile is available for this session.",
    };
  }

  const parsed = ownerLeadStatusUpdateSchema.safeParse({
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

  const lead = await db.lead.findFirst({
    where: {
      id: parsed.data.leadId,
      ownerId: owner.id,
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
      message: "This lead is not available for this owner.",
    };
  }

  await db.$transaction(async (tx) => {
    await tx.lead.update({
      where: {
        id: lead.id,
      },
      data: {
        status: parsed.data.status,
      },
    });

    if (parsed.data.note) {
      await tx.leadNote.create({
        data: {
          leadId: lead.id,
          ownerId: owner.id,
          authorType: "OWNER",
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
          requestStatus: ownerLeadStatusLabels[parsed.data.status] ?? parsed.data.status,
          visitDate: "the scheduled time",
        },
        adminNote: parsed.data.note ?? "Lead status updated by owner.",
      });
    }
  });

  revalidatePath("/owner/leads");
  revalidatePath(`/owner/leads/${lead.id}`);
  revalidatePath("/account/notifications");

  return {
    ok: true,
    message: "Lead updated.",
  };
}

export async function addOwnerLeadNote(
  _previousState: OwnerLeadActionState,
  formData: FormData,
): Promise<OwnerLeadActionState> {
  const owner = await getCurrentOwnerProfile();

  if (!owner) {
    return {
      ok: false,
      message: "No owner profile is available for this session.",
    };
  }

  const parsed = ownerLeadNoteSchema.safeParse({
    leadId: getText(formData, "leadId"),
    note: getText(formData, "note"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.flatten().formErrors[0] ?? "Please check the note.",
    };
  }

  const lead = await db.lead.findFirst({
    where: {
      id: parsed.data.leadId,
      ownerId: owner.id,
    },
    select: {
      id: true,
    },
  });

  if (!lead) {
    return {
      ok: false,
      message: "This lead is not available for this owner.",
    };
  }

  await db.leadNote.create({
    data: {
      leadId: lead.id,
      ownerId: owner.id,
      authorType: "OWNER",
      note: parsed.data.note,
    },
  });

  revalidatePath("/owner/leads");
  revalidatePath(`/owner/leads/${lead.id}`);

  return {
    ok: true,
    message: "Note added.",
  };
}
