import "server-only";
import { redirect } from "next/navigation";
import { readSession } from "@/server/auth/session";
import { db } from "@/server/db";

export async function getCurrentAdminUser() {
  const session = await readSession();

  if (session?.role === "admin") {
    return db.adminUser.findUnique({
      where: {
        id: session.subjectId,
      },
    });
  }

  return null;
}

export async function requireCurrentAdminUser() {
  const admin = await getCurrentAdminUser();

  if (!admin) {
    redirect("/admin/login");
  }

  return admin;
}
