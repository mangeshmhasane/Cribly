import "server-only";
import { redirect } from "next/navigation";
import { readSession } from "@/server/auth/session";
import { db } from "@/server/db";

export async function getCurrentOwnerProfile() {
  const session = await readSession("owner");

  if (session?.role === "owner") {
    return db.ownerProfile.findFirst({
      where: {
        id: session.subjectId,
        user: { role: "OWNER", status: "ACTIVE" },
      },
    });
  }

  return null;
}

export async function requireCurrentOwnerProfile() {
  const owner = await getCurrentOwnerProfile();

  if (!owner) {
    redirect("/owner/login");
  }

  return owner;
}
