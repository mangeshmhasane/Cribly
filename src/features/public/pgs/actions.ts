"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/server/db";
import { getCurrentUser } from "@/server/auth/current-user";
import { propertyInquirySchema } from "./inquiry-validation";

export type InquiryActionState = {
  ok: boolean;
  message: string;
  fieldErrors?: Partial<
    Record<"name" | "phone" | "moveInDate" | "sharingType" | "message", string>
  >;
};

const initialErrorState: InquiryActionState = {
  ok: false,
  message: "Please check the form and try again.",
};

export async function createPropertyInquiry(
  _previousState: InquiryActionState,
  formData: FormData,
): Promise<InquiryActionState> {
  const getText = (key: string) => {
    const value = formData.get(key);
    return typeof value === "string" ? value : "";
  };

  const parsed = propertyInquirySchema.safeParse({
    propertyId: getText("propertyId"),
    intent: getText("intent") || "INQUIRY",
    name: getText("name"),
    phone: getText("phone"),
    moveInDate: getText("moveInDate"),
    sharingType: getText("sharingType"),
    message: getText("message"),
  });

  if (!parsed.success) {
    const flattened = parsed.error.flatten().fieldErrors;

    return {
      ...initialErrorState,
      fieldErrors: {
        name: flattened.name?.[0],
        phone: flattened.phone?.[0],
        moveInDate: flattened.moveInDate?.[0],
        sharingType: flattened.sharingType?.[0],
        message: flattened.message?.[0],
      },
    };
  }

  const property = await db.property.findFirst({
    where: {
      id: parsed.data.propertyId,
      status: "APPROVED",
    },
    select: {
      id: true,
      ownerId: true,
      slug: true,
      title: true,
    },
  });

  if (!property) {
    return {
      ok: false,
      message: "This property is no longer available for inquiries.",
    };
  }

  const user = await getCurrentUser();
  const intentMessages = {
    INQUIRY: {
      leadType: "PROPERTY_INQUIRY" as const,
      success:
        "Thanks. We have received your inquiry and will contact you shortly. Logged-in users can track it from Account > My Requests.",
      note: "User submitted a property inquiry.",
    },
    CALLBACK: {
      leadType: "CALLBACK_REQUEST" as const,
      success:
        "Callback request received. CRIBLY will coordinate the call without showing the owner's number publicly.",
      note: "User requested a callback through CRIBLY.",
    },
    WHATSAPP: {
      leadType: "CALLBACK_REQUEST" as const,
      success:
        "WhatsApp request received. CRIBLY will coordinate the next step without showing the owner's number publicly.",
      note: "User requested WhatsApp follow-up through CRIBLY.",
    },
  }[parsed.data.intent];

  await db.lead.create({
    data: {
      ownerId: property.ownerId,
      propertyId: property.id,
      seekerId: user?.id,
      type: intentMessages.leadType,
      status: "NEW",
      sourcePage: "PG_DETAIL",
      sourcePath: `/pgs/${property.slug}`,
      name: parsed.data.name,
      phone: parsed.data.phone,
      moveInDate: parsed.data.moveInDate,
      sharingType: parsed.data.sharingType,
      message: parsed.data.message ?? intentMessages.note,
      inquiryDetails: {
        propertyTitle: property.title,
        contactIntent: parsed.data.intent,
        contactIntentNote: intentMessages.note,
      },
    },
  });

  revalidatePath(`/pgs/${property.slug}`);
  revalidatePath("/account/requests");

  return {
    ok: true,
    message: intentMessages.success,
  };
}
