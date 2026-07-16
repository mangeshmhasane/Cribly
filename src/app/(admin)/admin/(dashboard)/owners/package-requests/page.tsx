import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { AdminPackageRequestTable } from "@/features/admin/package-requests/components/admin-package-request-table";
import { getAdminPackageRequests } from "@/features/admin/package-requests/queries";

export default async function AdminPackageRequestsPage() {
  const requests = await getAdminPackageRequests();
  const pendingCount = requests.filter((request) => request.status === "PENDING").length;

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageHeader
          eyebrow="Owner control"
          title="Package requests"
          description="Review owner upgrade requests and update package rights."
        />
        <Link
          href="/admin/owners"
          className="inline-flex h-10 items-center rounded-md border px-4 text-sm font-medium hover:bg-accent"
        >
          Back to owners
        </Link>
      </div>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border bg-card p-4">
          <p className="text-sm text-muted-foreground">Total requests</p>
          <p className="mt-2 text-3xl font-semibold">{requests.length}</p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <p className="text-sm text-muted-foreground">Pending review</p>
          <p className="mt-2 text-3xl font-semibold">{pendingCount}</p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <p className="text-sm text-muted-foreground">Reviewed</p>
          <p className="mt-2 text-3xl font-semibold">{requests.length - pendingCount}</p>
        </div>
      </section>

      <AdminPackageRequestTable requests={requests} />
    </div>
  );
}
