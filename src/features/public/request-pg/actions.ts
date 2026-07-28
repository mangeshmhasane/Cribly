"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/server/db";
import { getCurrentUser } from "@/server/auth/current-user";
import { createUserNotification } from "@/features/notifications/server";
import { requestPgSchema } from "./validation";

export type RequestPgActionState = {
  ok: boolean;
  message: string;
  fieldErrors?: Partial<
    Record<
      | "name"
      | "phone"
      | "city"
      | "targetArea"
      | "officeOrCollegeLocation"
      | "moveInDate"
      | "budgetMin"
      | "budgetMax"
      | "gender"
      | "sharingType"
      | "foodPreference"
      | "acceptPolicies"
      | "message",
      string
    >
  >;
};

function getText(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export async function createRequestPgLead(
  _previousState: RequestPgActionState,
  formData: FormData,
): Promise<RequestPgActionState> {
  const parsed = requestPgSchema.safeParse({
    name: getText(formData, "name"),
    phone: getText(formData, "phone"),
    city: getText(formData, "city"),
    targetArea: getText(formData, "targetArea"),
    officeOrCollegeLocation: getText(formData, "officeOrCollegeLocation"),
    moveInDate: getText(formData, "moveInDate"),
    budgetMin: getText(formData, "budgetMin"),
    budgetMax: getText(formData, "budgetMax"),
    gender: getText(formData, "gender"),
    sharingType: getText(formData, "sharingType"),
    foodPreference: getText(formData, "foodPreference") || "ANY",
    message: getText(formData, "message"),
    acceptPolicies: getText(formData, "acceptPolicies"),
  });

  if (!parsed.success) {
    const errors = parsed.error.flatten().fieldErrors;

    return {
      ok: false,
      message: "Please check the form and try again.",
      fieldErrors: {
        name: errors.name?.[0],
        phone: errors.phone?.[0],
        city: errors.city?.[0],
        targetArea: errors.targetArea?.[0],
        officeOrCollegeLocation: errors.officeOrCollegeLocation?.[0],
        moveInDate: errors.moveInDate?.[0],
        budgetMin: errors.budgetMin?.[0],
        budgetMax: errors.budgetMax?.[0],
        gender: errors.gender?.[0],
        sharingType: errors.sharingType?.[0],
        foodPreference: errors.foodPreference?.[0],
        message: errors.message?.[0],
        acceptPolicies: errors.acceptPolicies?.[0],
      },
    };
  }

  const input = parsed.data;
  const user = await getCurrentUser();

  await db.$transaction(async (tx) => {
    await tx.lead.create({
      data: {
        seekerId: user?.id,
        type: "REQUEST_PG",
        status: "NEW",
        sourcePage: "REQUEST_PG",
        sourcePath: "/request-pg",
        name: input.name,
        phone: input.phone,
        preferredLocality: input.targetArea,
        budgetMin: input.budgetMin,
        budgetMax: input.budgetMax,
        gender: input.gender,
        sharingType: input.sharingType,
        moveInDate: input.moveInDate,
        message: input.message ?? null,
        inquiryDetails: {
          city: input.city,
          targetArea: input.targetArea,
          officeOrCollegeLocation: input.officeOrCollegeLocation,
          foodPreference: input.foodPreference,
        },
      },
    });

    if (user) {
      await createUserNotification(tx, user, {
        key: "REQUEST_PG_UPDATE",
        extraVariables: {
          requestStatus: "received",
          propertyName: input.targetArea,
        },
        adminNote: "Request PG lead received.",
      });
    }
  });

  revalidatePath("/admin/leads");
  revalidatePath("/account/requests");
  revalidatePath("/account/notifications");

  return {
    ok: true,
    message:
      "Thanks. We received your PG request and will contact you shortly. Logged-in users can track it from Account > My Requests.",
  };
}
