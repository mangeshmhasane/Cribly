"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { SharingType, UserGender } from "@prisma/client";
import { getCurrentUser } from "@/server/auth/current-user";
import { db } from "@/server/db";
import { userProfileSchema } from "./validation";

function getFormValue(formData: FormData, key: string) {
  return String(formData.get(key) || "");
}

export async function updateUserProfileAction(formData: FormData) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/");
  }

  const parsed = userProfileSchema.safeParse({
    name: getFormValue(formData, "name"),
    email: getFormValue(formData, "email"),
    gender: getFormValue(formData, "gender"),
    dateOfBirth: getFormValue(formData, "dateOfBirth"),
    state: getFormValue(formData, "state"),
    city: getFormValue(formData, "city"),
    occupation: getFormValue(formData, "occupation"),
    preferredSharingType: getFormValue(formData, "preferredSharingType"),
  });

  if (!parsed.success) {
    const message = encodeURIComponent(parsed.error.issues[0]?.message || "Check profile details.");
    redirect(`/account?error=${message}`);
  }

  await db.user.update({
    where: {
      id: user.id,
    },
    data: {
      ...parsed.data,
      gender: parsed.data.gender as UserGender | null,
      preferredSharingType: parsed.data.preferredSharingType as SharingType | null,
    },
  });

  revalidatePath("/account");
  revalidatePath("/");
  redirect("/account?saved=1");
}
