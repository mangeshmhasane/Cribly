import { PageHeader } from "@/components/layout/page-header";
import { RequestPgForm } from "@/features/public/request-pg/components/request-pg-form";
import { getCurrentUser } from "@/server/auth/current-user";

export default async function RequestPgPage() {
  const currentUser = await getCurrentUser();

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
      <div className="grid gap-6">
        <PageHeader
          eyebrow="Concierge request"
          title="Request help finding a PG"
          description="Tell us your target area, budget, and move-in timeline. We will capture the request as a lead for follow-up."
        />
        <RequestPgForm
          defaultName={currentUser?.name ?? ""}
          defaultPhone={currentUser?.phone ?? ""}
          defaultCity={currentUser?.city ?? ""}
          defaultSharingType={currentUser?.preferredSharingType ?? undefined}
        />
      </div>

      <aside className="rounded-lg border bg-card p-4 lg:sticky lg:top-6">
        <h2 className="text-lg font-semibold">Popular search inputs</h2>
        <div className="mt-4 grid gap-3 text-sm text-muted-foreground">
          <p>Preferred city or area</p>
          <p>Budget range</p>
          <p>Sharing preference</p>
          <p>Move-in timeline</p>
          <p>Food, WiFi, and AC needs</p>
        </div>
      </aside>
    </div>
  );
}
