"use server";

import { revalidatePath } from "next/cache";
import { markOwnerPlanPaymentPaid } from "@/features/admin/owners/actions";

const emptyState = {
  ok: false,
  message: "",
};

export async function markOwnerPlanPaymentPaidFromOperations(formData: FormData) {
  await markOwnerPlanPaymentPaid(emptyState, formData);

  revalidatePath("/admin/payments");
}
