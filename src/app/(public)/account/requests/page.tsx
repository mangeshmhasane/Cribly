import Link from "next/link";
import { redirect } from "next/navigation";
import { RequestTracker } from "@/features/public/account/requests/components/request-tracker";
import { getUserRequests } from "@/features/public/account/requests/queries";
import { getCurrentUser } from "@/server/auth/current-user";

export const dynamic = "force-dynamic";

export default async function AccountRequestsPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/");
  }

  const requests = await getUserRequests(user.id);

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-muted-foreground">Account</p>
          <h1 className="text-3xl font-semibold">My requests</h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Track your PG inquiries and help requests in one place.
          </p>
        </div>
        <Link
          href="/account"
          className="inline-flex h-10 items-center justify-center rounded-md border px-4 text-sm font-medium hover:bg-accent"
        >
          Profile
        </Link>
      </div>

      <RequestTracker requests={requests} />
    </div>
  );
}
