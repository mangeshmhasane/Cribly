"use server";

import { revalidatePath } from "next/cache";
import { getCurrentAdminUser } from "@/server/auth/current-admin";
import { db } from "@/server/db";
import { adminLeadStatusUpdateSchema } from "./validation";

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
  });

  revalidatePath("/admin/leads");
  revalidatePath(`/admin/leads/${lead.id}`);

  return {
    ok: true,
    message: "Lead updated.",
  };
}
