import "server-only";
import { readSession } from "@/server/auth/session";
import { db } from "@/server/db";

export async function getCurrentUser() {
  const session = await readSession("user");

  if (session?.role !== "user") {
    return null;
  }

  return db.user.findUnique({
    where: {
      id: session.subjectId,
    },
  });
}
