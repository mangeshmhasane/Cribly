"use client";

import { useActionState } from "react";
import { Tag, TicketPercent } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  createOwnerCouponAction,
  toggleOwnerCouponStatusAction,
  type AdminCouponActionState,
} from "@/features/admin/coupons/actions";
import {
  billingCycleLabels,
  billingCycles,
  ownerPackagePlanLabels,
  ownerPackagePlans,
} from "@/features/owner/packages/package-plans";
import { formatDate, formatInr } from "@/lib/format";

type Coupon = {
  id: string;
  code: string;
  title: string;
  description: string | null;
  discountType: "PERCENT" | "FIXED" | "NONE";
  discountValue: number;
  maxUses: number | null;
  perOwnerLimit: number;
  applicablePlans: string;
  applicableBillingCycles: string;
  startsAt: Date | null;
  expiresAt: Date | null;
  isActive: boolean;
  createdAt: Date;
  _count: {
    payments: number;
  };
};

type AdminCouponManagerProps = {
  coupons: Coupon[];
};

const initialState: AdminCouponActionState = {
  ok: false,
  message: "",
};

function formatCouponDiscount(coupon: Pick<Coupon, "discountType" | "discountValue">) {
  if (coupon.discountType === "PERCENT") {
    return `${coupon.discountValue}% off`;
  }

  if (coupon.discountType === "FIXED") {
    return `${formatInr(coupon.discountValue)} off`;
  }

  return "No discount";
}

function formatCsv(value: string) {
  return value === "ALL" ? "All" : value.replaceAll(",", ", ");
}

export function AdminCouponManager({ coupons }: AdminCouponManagerProps) {
  const [state, formAction, pending] = useActionState(createOwnerCouponAction, initialState);

  return (
    <section className="grid gap-4 xl:grid-cols-[0.9fr_1.1fr]">
      <form action={formAction} className="grid gap-4 rounded-lg border bg-card p-5">
        <div className="flex items-start gap-3">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
            <TicketPercent className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-lg font-semibold">Create coupon</h2>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">
              Owner enters this code during plan checkout. CRIBLY creates the discounted Razorpay invoice automatically.
            </p>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <label className="grid gap-1 text-sm">
            <span className="font-medium">Coupon code</span>
            <input name="code" required placeholder="CRIBLY20" className="h-10 rounded-md border bg-background px-3 uppercase outline-none focus:ring-2 focus:ring-ring" />
          </label>
          <label className="grid gap-1 text-sm">
            <span className="font-medium">Title</span>
            <input name="title" required placeholder="Launch offer" className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring" />
          </label>
        </div>

        <textarea
          name="description"
          rows={2}
          placeholder="Optional description for admin reference."
          className="rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
        />

        <div className="grid gap-3 md:grid-cols-4">
          <label className="grid gap-1 text-sm">
            <span className="font-medium">Discount</span>
            <select name="discountType" defaultValue="PERCENT" className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring">
              <option value="PERCENT">Percent</option>
              <option value="FIXED">Fixed amount</option>
            </select>
          </label>
          <label className="grid gap-1 text-sm">
            <span className="font-medium">Value</span>
            <input name="discountValue" required type="number" min={1} placeholder="20" className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring" />
          </label>
          <label className="grid gap-1 text-sm">
            <span className="font-medium">Max uses</span>
            <input name="maxUses" type="number" min={1} placeholder="Unlimited" className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring" />
          </label>
          <label className="grid gap-1 text-sm">
            <span className="font-medium">Per owner</span>
            <input name="perOwnerLimit" required type="number" min={1} max={10} defaultValue={1} className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring" />
          </label>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <fieldset className="rounded-md border p-3">
            <legend className="px-1 text-sm font-medium">Plans</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {ownerPackagePlans.filter((plan) => plan !== "FREE").map((plan) => (
                <label key={plan} className="inline-flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-xs">
                  <input type="checkbox" name="applicablePlans" value={plan} />
                  {ownerPackagePlanLabels[plan]}
                </label>
              ))}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">Leave empty for all paid plans.</p>
          </fieldset>

          <fieldset className="rounded-md border p-3">
            <legend className="px-1 text-sm font-medium">Billing cycles</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {billingCycles.map((cycle) => (
                <label key={cycle} className="inline-flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-xs">
                  <input type="checkbox" name="applicableBillingCycles" value={cycle} />
                  {billingCycleLabels[cycle]}
                </label>
              ))}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">Leave empty for all billing cycles.</p>
          </fieldset>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <label className="grid gap-1 text-sm">
            <span className="font-medium">Start date</span>
            <input name="startsAt" type="date" className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring" />
          </label>
          <label className="grid gap-1 text-sm">
            <span className="font-medium">Expiry date</span>
            <input name="expiresAt" type="date" className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring" />
          </label>
        </div>

        {state.message ? (
          <p className={state.ok ? "text-sm font-medium text-emerald-700" : "text-sm font-medium text-rose-700"}>
            {state.message}
          </p>
        ) : null}

        <Button type="submit" disabled={pending} className="w-fit">
          <Tag className="h-4 w-4" aria-hidden="true" />
          {pending ? "Creating..." : "Create coupon"}
        </Button>
      </form>

      <div className="grid gap-3">
        <div>
          <h2 className="text-lg font-semibold">Active and recent coupons</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Disable a coupon anytime. Existing paid invoices keep their recorded discount.
          </p>
        </div>
        <div className="grid max-h-[760px] gap-3 overflow-y-auto pr-1">
          {coupons.map((coupon) => (
            <article key={coupon.id} className="rounded-lg border bg-card p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{coupon.code}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{coupon.title}</p>
                </div>
                <span className={coupon.isActive ? "rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700" : "rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600"}>
                  {coupon.isActive ? "Active" : "Disabled"}
                </span>
              </div>
              <div className="mt-3 grid gap-2 text-sm md:grid-cols-3">
                <span>{formatCouponDiscount(coupon)}</span>
                <span>{coupon._count.payments}{coupon.maxUses ? ` / ${coupon.maxUses}` : ""} uses</span>
                <span>Per owner: {coupon.perOwnerLimit}</span>
              </div>
              <div className="mt-3 grid gap-2 text-xs text-muted-foreground md:grid-cols-2">
                <span>Plans: {formatCsv(coupon.applicablePlans)}</span>
                <span>Billing: {formatCsv(coupon.applicableBillingCycles)}</span>
                <span>Starts: {coupon.startsAt ? formatDate(coupon.startsAt) : "Anytime"}</span>
                <span>Expires: {coupon.expiresAt ? formatDate(coupon.expiresAt) : "No expiry"}</span>
              </div>
              {coupon.description ? (
                <p className="mt-3 rounded-md bg-muted p-2 text-sm text-muted-foreground">
                  {coupon.description}
                </p>
              ) : null}
              <form action={toggleOwnerCouponStatusAction} className="mt-3">
                <input type="hidden" name="couponId" value={coupon.id} />
                <input type="hidden" name="isActive" value={String(!coupon.isActive)} />
                <Button type="submit" size="sm" variant="outline">
                  {coupon.isActive ? "Disable coupon" : "Enable coupon"}
                </Button>
              </form>
            </article>
          ))}
          {coupons.length === 0 ? (
            <div className="rounded-lg border bg-card p-6 text-sm text-muted-foreground">
              No coupons created yet.
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
