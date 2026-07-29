import type { ReactNode } from "react";
import { PublicAuthShell } from "@/features/public/auth/components/public-auth-shell";
import { getPublishedLegalFooterLinks } from "@/features/legal/queries";
import { readSession } from "@/server/auth/session";
import { db } from "@/server/db";

export default async function PublicLayout({ children }: Readonly<{ children: ReactNode }>) {
  const session = await readSession("user");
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
  const legalFooterLinks = await getPublishedLegalFooterLinks();

  return (
    <PublicAuthShell
      isAuthenticated={isAuthenticated}
      accountLabel={accountLabel}
      legalFooterLinks={legalFooterLinks}
    >
      {children}
    </PublicAuthShell>
  );
}
