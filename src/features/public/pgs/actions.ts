"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/server/db";
import { getCurrentUser } from "@/server/auth/current-user";
import { createOwnerNotification, createUserNotification } from "@/features/notifications/server";
import { getOwnerPublicLeadAccess } from "./owner-lead-access";
import { propertyInquirySchema } from "./inquiry-validation";

export type InquiryActionState = {
  ok: boolean;
  message: string;
  fieldErrors?: Partial<
    Record<
      "name" | "phone" | "moveInDate" | "sharingType" | "message" | "acceptPolicies",
      string
    >
  >;
};

export type WishlistActionState = {
  ok: boolean;
  saved: boolean;
  message: string;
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
    acceptPolicies: getText("acceptPolicies"),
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
        acceptPolicies: flattened.acceptPolicies?.[0],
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
          whatsappLeadAccess: true,
          notificationPreference: true,
          planPayments: {
            where: {
              status: "PENDING",
            },
            select: {
              finalAmount: true,
            },
          },
        },
      },
    },
  });

  if (!property) {
    return {
      ok: false,
      message: "This property is no longer available for inquiries.",
    };
  }

  const user = await getCurrentUser();
  const leadAccess = getOwnerPublicLeadAccess(property.owner);

  if (parsed.data.intent === "CALLBACK" && !leadAccess.canRequestCallback) {
    return {
      ok: false,
      message: "Call-back requests are not enabled for this PG right now.",
    };
  }

  if (parsed.data.intent === "WHATSAPP" && !leadAccess.canRequestWhatsApp) {
    return {
      ok: false,
      message: "WhatsApp requests are not enabled for this PG right now.",
    };
  }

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

  await db.$transaction(async (tx) => {
    await tx.lead.create({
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

    await createOwnerNotification(tx, property.owner, {
      key: "NEW_LEAD",
      extraVariables: {
        propertyName: property.title,
        leadName: parsed.data.name,
      },
      adminNote: "New public PG detail lead created.",
    });

    if (user) {
      await createUserNotification(tx, user, {
        key:
          parsed.data.intent === "CALLBACK" || parsed.data.intent === "WHATSAPP"
            ? "CALLBACK_REQUEST_UPDATE"
            : "REQUEST_PG_UPDATE",
        extraVariables: {
          propertyName: property.title,
          requestStatus: "received",
        },
        adminNote: "Seeker inquiry received by CRIBLY.",
      });
    }
  });

  revalidatePath(`/pgs/${property.slug}`);
  revalidatePath("/account/requests");
  revalidatePath("/account/notifications");
  revalidatePath("/owner/notifications");

  return {
    ok: true,
    message: intentMessages.success,
  };
}

export async function createLoggedInCallbackRequest(
  _previousState: InquiryActionState,
  formData: FormData,
): Promise<InquiryActionState> {
  const propertyId = formData.get("propertyId");
  const intentValue = formData.get("intent");
  const intent = intentValue === "WHATSAPP" ? "WHATSAPP" : "CALLBACK";

  if (typeof propertyId !== "string" || propertyId.length === 0) {
    return {
      ok: false,
      message: "Unable to create request for this property.",
    };
  }

  const user = await getCurrentUser();

  if (!user?.phone) {
    return {
      ok: false,
      message:
        intent === "WHATSAPP"
          ? "Please login with your mobile number to request WhatsApp follow-up."
          : "Please login with your mobile number to request a call-back.",
    };
  }

  const property = await db.property.findFirst({
    where: {
      id: propertyId,
      status: "APPROVED",
    },
    select: {
      id: true,
      ownerId: true,
      slug: true,
      title: true,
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
          whatsappLeadAccess: true,
          notificationPreference: true,
          planPayments: {
            where: {
              status: "PENDING",
            },
            select: {
              finalAmount: true,
            },
          },
        },
      },
    },
  });

  if (!property) {
    return {
      ok: false,
      message: "This property is no longer available for callback requests.",
    };
  }

  const leadAccess = getOwnerPublicLeadAccess(property.owner);

  if (intent === "WHATSAPP" && !leadAccess.canRequestWhatsApp) {
    return {
      ok: false,
      message: "WhatsApp requests are not enabled for this PG right now.",
    };
  }

  if (intent === "CALLBACK" && !leadAccess.canRequestCallback) {
    return {
      ok: false,
      message: "Call-back requests are not enabled for this PG right now.",
    };
  }

  const userPhone = user.phone;

  await db.$transaction(async (tx) => {
    const leadName = user.name?.trim() || `User ${userPhone.slice(-4)}`;

    await tx.lead.create({
      data: {
        ownerId: property.ownerId,
        propertyId: property.id,
        seekerId: user.id,
        type: "CALLBACK_REQUEST",
        status: "NEW",
        sourcePage: "PG_DETAIL",
        sourcePath: `/pgs/${property.slug}`,
        name: leadName,
        phone: userPhone,
        message:
          intent === "WHATSAPP"
            ? "User requested WhatsApp follow-up through CRIBLY."
            : "User requested a call-back through CRIBLY.",
        inquiryDetails: {
          propertyTitle: property.title,
          contactIntent: intent,
          contactIntentNote:
            intent === "WHATSAPP"
              ? "Logged-in user requested WhatsApp follow-up through CRIBLY."
              : "Logged-in user requested a call-back through CRIBLY.",
        },
      },
    });

    await createOwnerNotification(tx, property.owner, {
      key: "NEW_LEAD",
      extraVariables: {
        propertyName: property.title,
        leadName,
      },
      adminNote: "Logged-in callback request created.",
    });

    await createUserNotification(tx, user, {
      key: "CALLBACK_REQUEST_UPDATE",
      extraVariables: {
        propertyName: property.title,
        requestStatus: "received",
      },
      adminNote: "Callback request received by CRIBLY.",
    });
  });

  revalidatePath(`/pgs/${property.slug}`);
  revalidatePath("/account/requests");
  revalidatePath("/account/notifications");
  revalidatePath("/owner/notifications");

  return {
    ok: true,
    message:
      intent === "WHATSAPP"
        ? "WhatsApp request generated. CRIBLY will coordinate the next step."
        : "Call-back request generated. CRIBLY will coordinate the next step.",
  };
}

export async function toggleSavedProperty(
  _previousState: WishlistActionState,
  formData: FormData,
): Promise<WishlistActionState> {
  const propertyId = formData.get("propertyId");
  const slug = formData.get("slug");
  const user = await getCurrentUser();

  if (!user) {
    return {
      ok: false,
      saved: false,
      message: "Please login to save PGs to your wishlist.",
    };
  }

  if (typeof propertyId !== "string" || propertyId.length === 0) {
    return {
      ok: false,
      saved: false,
      message: "Unable to save this PG right now.",
    };
  }

  const property = await db.property.findFirst({
    where: {
      id: propertyId,
      status: "APPROVED",
    },
    select: {
      id: true,
      slug: true,
    },
  });

  if (!property) {
    return {
      ok: false,
      saved: false,
      message: "This PG is no longer available.",
    };
  }

  const existing = await db.savedProperty.findUnique({
    where: {
      userId_propertyId: {
        userId: user.id,
        propertyId: property.id,
      },
    },
  });

  if (existing) {
    await db.savedProperty.delete({
      where: {
        userId_propertyId: {
          userId: user.id,
          propertyId: property.id,
        },
      },
    });

    revalidatePath("/pgs");
    revalidatePath(`/pgs/${property.slug}`);
    revalidatePath("/account/saved");

    return {
      ok: true,
      saved: false,
      message: "Removed from wishlist.",
    };
  }

  await db.savedProperty.create({
    data: {
      userId: user.id,
      propertyId: property.id,
    },
  });

  revalidatePath("/pgs");
  revalidatePath(`/pgs/${property.slug}`);
  revalidatePath("/account/saved");
  if (typeof slug === "string" && slug.length > 0 && slug !== property.slug) {
    revalidatePath(`/pgs/${slug}`);
  }

  return {
    ok: true,
    saved: true,
    message: "Saved to wishlist.",
  };
}
