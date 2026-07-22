import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { AdminPackageRequestTable } from "@/features/admin/package-requests/components/admin-package-request-table";
import { getAdminPackageRequests } from "@/features/admin/package-requests/queries";
import { formatInr } from "@/lib/format";

export default async function AdminPackageRequestsPage() {
  const requests = await getAdminPackageRequests();
  const pendingCount = requests.filter((request) => request.status === "PENDING").length;
  const approvedAmount = requests
    .filter((request) => request.status === "APPROVED")
    .reduce((total, request) => total + (request.finalAmount ?? 0), 0);
  const pendingAmount = requests
    .filter((request) => request.status === "PENDING")
    .reduce((total, request) => total + (request.finalAmount ?? request.baseAmount ?? 0), 0);
  const discountAmount = requests.reduce(
    (total, request) => total + (request.discountAmount ?? 0),
    0,
  );

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageHeader
          eyebrow="Plans and revenue"
          title="Plan requests"
          description="Review owner subscription, renewal, and upgrade requests with invoice and discount controls."
        />
        <Link
          href="/admin/owners"
          className="inline-flex h-10 items-center rounded-md border px-4 text-sm font-medium hover:bg-accent"
        >
          Back to owners
        </Link>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <div className="rounded-lg border bg-card p-4">
          <p className="text-sm text-muted-foreground">Total plan requests</p>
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
        <div className="rounded-lg border bg-card p-4">
          <p className="text-sm text-muted-foreground">Approved plan revenue</p>
          <p className="mt-2 text-3xl font-semibold">{formatInr(approvedAmount)}</p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <p className="text-sm text-muted-foreground">Pending invoice value</p>
          <p className="mt-2 text-3xl font-semibold">{formatInr(pendingAmount)}</p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <p className="text-sm text-muted-foreground">Discounts given</p>
          <p className="mt-2 text-3xl font-semibold">{formatInr(discountAmount)}</p>
        </div>
      </section>

      <AdminPackageRequestTable requests={requests} />
    </div>
  );
}
