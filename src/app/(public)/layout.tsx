import type { ReactNode } from "react";
import { PublicAuthShell } from "@/features/public/auth/components/public-auth-shell";
import { getUserUnreadNotificationCount } from "@/features/notifications/queries";
import { readSession } from "@/server/auth/session";
import { db } from "@/server/db";

export default async function PublicLayout({ children }: Readonly<{ children: ReactNode }>) {
  const session = await readSession();
  const user =
    session?.role === "user"
      ? await db.user.findUnique({
          where: {
            id: session.subjectId,
          },
          select: {
            name: true,
            phone: true,
            email: true,
            gender: true,
            dateOfBirth: true,
            state: true,
            city: true,
            occupation: true,
            preferredSharingType: true,
          },
        })
      : null;
  const isAuthenticated = session?.role === "user" && Boolean(user);
  const accountLabel = user?.name || user?.phone || "Account";
  const unreadNotificationCount =
    session?.role === "user" && user
      ? await getUserUnreadNotificationCount(session.subjectId)
      : 0;

  return (
    <PublicAuthShell
      isAuthenticated={isAuthenticated}
      accountLabel={accountLabel}
      unreadNotificationCount={unreadNotificationCount}
    >
      {children}
    </PublicAuthShell>
  );
}
