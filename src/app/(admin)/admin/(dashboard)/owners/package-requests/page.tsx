import Link from "next/link";
import {
  BadgePercent,
  Gift,
  WalletCards,
} from "lucide-react";
import {
  CommandHero,
  MetricCard,
} from "@/features/admin/components/command-center";
import { AdminCouponManager } from "@/features/admin/coupons/components/admin-coupon-manager";
import { getOwnerCoupons } from "@/features/admin/coupons/queries";

export default async function AdminPackageRequestsPage() {
  const coupons = await getOwnerCoupons();
  const activeCoupons = coupons.filter((coupon) => coupon.isActive).length;
  const limitedCoupons = coupons.filter((coupon) => coupon.maxUses !== null).length;

  return (
    <div className="grid gap-6">
      <CommandHero
        eyebrow="Owner monetisation"
        title="Subscriptions and Coupons"
        description="Create coupon offers, control discount eligibility, and monitor owner subscription offers."
        actions={
          <>
            <Link
              href="/admin/payments"
              className="inline-flex h-10 items-center rounded-md bg-white px-4 text-sm font-semibold text-slate-950 hover:bg-white/90"
            >
              Payment desk
            </Link>
            <a
              href="#coupons"
              className="inline-flex h-10 items-center rounded-md border border-white/25 px-4 text-sm font-semibold text-white hover:bg-white/10"
            >
              Coupons
            </a>
            <Link
              href="/admin/owners"
              className="inline-flex h-10 items-center rounded-md border border-white/25 px-4 text-sm font-semibold text-white hover:bg-white/10"
            >
              Owners
            </Link>
          </>
        }
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <MetricCard
          label="Total coupons"
          value={coupons.length}
          helper="All configured offers"
          icon={BadgePercent}
          tone="blue"
        />
        <MetricCard
          label="Active coupons"
          value={activeCoupons}
          helper="Available at checkout"
          icon={Gift}
          tone="emerald"
        />
        <MetricCard
          label="Limited use"
          value={limitedCoupons}
          helper="Usage-capped coupons"
          icon={WalletCards}
          tone={limitedCoupons > 0 ? "blue" : "slate"}
        />
      </section>

      <section id="coupons" className="grid gap-4">
        <div>
          <h2 className="text-xl font-semibold">Coupon management</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Create public or limited-use coupon codes for owner plan checkout.
          </p>
        </div>
        <AdminCouponManager coupons={coupons} />
      </section>
    </div>
  );
}
