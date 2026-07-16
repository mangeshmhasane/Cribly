import { PageHeader } from "@/components/layout/page-header";
import { AdminCreateOwnerForm } from "@/features/admin/owners/components/admin-create-owner-form";
import { AdminOwnerTable } from "@/features/admin/owners/components/admin-owner-table";
import { getAdminOwners } from "@/features/admin/owners/queries";

export default async function AdminOwnersPage() {
  const owners = await getAdminOwners();
  const pendingOwners = owners.filter((owner) =>
    ["PENDING", "UNDER_REVIEW"].includes(owner.verificationStatus),
  ).length;
  const verifiedOwners = owners.filter((owner) => owner.verificationStatus === "VERIFIED").length;

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Admin command center"
        title="Owners"
        description="Control owner verification, packages, property limits, and lead access rights."
      />

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border bg-card p-4">
          <p className="text-sm text-muted-foreground">Total owners</p>
          <p className="mt-2 text-3xl font-semibold">{owners.length}</p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <p className="text-sm text-muted-foreground">Pending verification</p>
          <p className="mt-2 text-3xl font-semibold">{pendingOwners}</p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <p className="text-sm text-muted-foreground">Verified owners</p>
          <p className="mt-2 text-3xl font-semibold">{verifiedOwners}</p>
        </div>
      </section>

      <AdminCreateOwnerForm />

      <AdminOwnerTable owners={owners} />
    </div>
  );
}
