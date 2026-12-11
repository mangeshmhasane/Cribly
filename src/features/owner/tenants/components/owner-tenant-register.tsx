"use client";

import { useMemo, useState } from "react";
import {
  CalendarClock,
  CheckCircle2,
  Eye,
  FileText,
  IndianRupee,
  Phone,
  Plus,
  Search,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatInr } from "@/lib/format";
import {
  deleteTenantDocumentAction,
  sendTenantRentReminderAction,
  updateTenantKycStatusAction,
  updateTenantStatusAction,
} from "../actions";
import type { OwnerTenantData, OwnerTenantListItem } from "../queries";
import {
  MarkRentPaidForm,
  OwnerTenantCreateForm,
  OwnerTenantEditForm,
  TenantDocumentUploadForm,
} from "./owner-tenant-forms";

type PropertyOption = OwnerTenantData["properties"][number];
type TenantAccess = OwnerTenantData["tenantAccess"];
type DetailTab = "overview" | "rent" | "documents" | "edit";

const toneClasses = {
  emerald: "border-emerald-200 bg-emerald-50 text-emerald-700",
  amber: "border-amber-200 bg-amber-50 text-amber-700",
  rose: "border-rose-200 bg-rose-50 text-rose-700",
  blue: "border-blue-200 bg-blue-50 text-blue-700",
  slate: "border-slate-200 bg-slate-50 text-slate-700",
};

const documentTypeLabels: Record<string, string> = {
  ID_PROOF: "ID proof",
  RENT_AGREEMENT: "Rent agreement",
  TENANT_PHOTO: "Tenant photo",
  OTHER: "Other document",
};

function formatDate(date: Date | null | undefined) {
  return date
    ? date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "Not set";
}

function statusLabel(status: string) {
  if (status === "NOTICE_PERIOD") {
    return "Notice period";
  }

  if (status === "MOVED_OUT") {
    return "Moved out";
  }

  return "Active";
}

function sharingLabel(value: string | null) {
  if (!value) {
    return "Not selected";
  }

  const labels: Record<string, string> = {
    SINGLE: "Single",
    DOUBLE: "Double",
    TRIPLE: "Triple",
    FOUR_SHARING: "4 Sharing",
    FOUR_PLUS: "4+ Sharing",
  };

  return labels[value] ?? value;
}

function kycLabel(value: string) {
  const labels: Record<string, string> = {
    PENDING: "Pending",
    APPROVED: "Verified",
    REJECTED: "Rejected",
  };

  return labels[value] ?? value;
}

function InfoBlock({ label, value }: { label: string; value: string | number | null | undefined }) {
  return (
    <div className="rounded-md border bg-background p-3">
      <p className="text-xs font-medium uppercase text-muted-foreground">{label}</p>
      <p className="mt-1 font-semibold">{value || "Not set"}</p>
    </div>
  );
}

function AddTenantDialog({
  properties,
  tenantAccess,
  activeTenantCount,
}: {
  properties: PropertyOption[];
  tenantAccess: TenantAccess;
  activeTenantCount: number;
}) {
  const [open, setOpen] = useState(false);
  const limitReached = activeTenantCount >= tenantAccess.tenantLimit;

  return (
    <>
      <Button
        type="button"
        onClick={() => setOpen(true)}
        disabled={limitReached}
        className="h-10"
        title={
          limitReached
            ? `${tenantAccess.planLabel} allows ${tenantAccess.tenantLimit} active tenants`
            : "Add tenant"
        }
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
        Add Tenant
      </Button>

      {open ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/55 p-4">
          <div className="max-h-[90vh] w-full max-w-4xl overflow-hidden rounded-lg border bg-card shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b p-4">
              <div>
                <h2 className="text-lg font-semibold">Add tenant</h2>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">
                  Add tenant details, rent cycle, room assignment, and emergency contact.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border hover:bg-accent"
                aria-label="Close add tenant form"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="max-h-[calc(90vh-96px)] overflow-y-auto p-4">
              <OwnerTenantCreateForm properties={properties} presentation="plain" />
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

function TenantDetailDialog({
  tenant,
  properties,
  tenantAccess,
  open,
  onClose,
}: {
  tenant: OwnerTenantListItem;
  properties: PropertyOption[];
  tenantAccess: TenantAccess;
  open: boolean;
  onClose: () => void;
}) {
  const [activeTab, setActiveTab] = useState<DetailTab>("overview");

  if (!open) {
    return null;
  }

  const tabButtonClass = (tab: DetailTab) =>
    `rounded-md px-3 py-2 text-sm font-semibold ${
      activeTab === tab ? "bg-primary text-primary-foreground" : "border hover:bg-accent"
    }`;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/55 p-4">
      <div className="max-h-[90vh] w-full max-w-5xl overflow-hidden rounded-lg border bg-card shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b p-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-semibold">{tenant.name}</h2>
              <span
                className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${toneClasses[tenant.rentStatus.tone]}`}
              >
                {tenant.rentStatus.label}
              </span>
              <span className="rounded-full border px-2.5 py-1 text-xs font-semibold">
                {statusLabel(tenant.status)}
              </span>
              <span className="rounded-full border px-2.5 py-1 text-xs font-semibold">
                KYC: {kycLabel(tenant.kycStatus)}
              </span>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              {tenant.property.title} - {tenant.property.locality}, {tenant.property.city}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border hover:bg-accent"
            aria-label="Close tenant details"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-wrap gap-2 border-b p-4">
          <button type="button" onClick={() => setActiveTab("overview")} className={tabButtonClass("overview")}>
            Overview
          </button>
          <button type="button" onClick={() => setActiveTab("rent")} className={tabButtonClass("rent")}>
            Rent
          </button>
          <button type="button" onClick={() => setActiveTab("documents")} className={tabButtonClass("documents")}>
            Documents
          </button>
          <button type="button" onClick={() => setActiveTab("edit")} className={tabButtonClass("edit")}>
            Edit
          </button>
        </div>

        <div className="max-h-[calc(90vh-154px)] overflow-y-auto p-4">
          {activeTab === "overview" ? (
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
              <section className="grid gap-3 rounded-lg border p-4">
                <h3 className="font-semibold">Tenant details</h3>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <InfoBlock label="Phone" value={tenant.phone} />
                  <InfoBlock label="Email" value={tenant.email} />
                  <InfoBlock label="Occupation" value={tenant.occupation} />
                  <InfoBlock label="Gender" value={tenant.gender ? kycLabel(tenant.gender) : null} />
                  <InfoBlock label="Room / bed" value={tenant.roomLabel} />
                  <InfoBlock label="Sharing" value={sharingLabel(tenant.sharingType)} />
                  <InfoBlock label="KYC status" value={kycLabel(tenant.kycStatus)} />
                  <InfoBlock label="Move-in date" value={formatDate(tenant.moveInDate)} />
                  <InfoBlock label="Move-out date" value={formatDate(tenant.moveOutDate)} />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <InfoBlock label="Emergency contact" value={tenant.emergencyContactName} />
                  <InfoBlock label="Emergency phone" value={tenant.emergencyContactPhone} />
                </div>
                {tenant.notes ? (
                  <div className="rounded-md bg-muted p-3 text-sm text-muted-foreground">
                    {tenant.notes}
                  </div>
                ) : null}
              </section>

              <aside className="grid content-start gap-4">
                <section className="grid gap-3 rounded-lg border p-4">
                  <h3 className="font-semibold">Rent summary</h3>
                  <InfoBlock label="Monthly rent" value={formatInr(tenant.rentAmountNumber)} />
                  <InfoBlock
                    label="Deposit"
                    value={tenant.depositAmountNumber ? formatInr(tenant.depositAmountNumber) : "Not set"}
                  />
                  <InfoBlock
                    label="Next due date"
                    value={formatDate(tenant.currentPayment?.dueDate ?? tenant.currentPeriod.dueDate)}
                  />
                  <InfoBlock label="Rent cycle day" value={tenant.rentCycleDay} />
                </section>

                <form action={updateTenantStatusAction} className="grid gap-2 rounded-lg border p-4">
                  <input type="hidden" name="tenantId" value={tenant.id} />
                  <h3 className="font-semibold">Update stay status</h3>
                  <select
                    name="status"
                    defaultValue={tenant.status}
                    className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
                  >
                    <option value="ACTIVE">Active</option>
                    <option value="NOTICE_PERIOD">Notice period</option>
                    <option value="MOVED_OUT">Moved out</option>
                  </select>
                  <button className="inline-flex h-10 items-center justify-center gap-2 rounded-md border px-4 text-sm font-semibold hover:bg-accent">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    Update status
                  </button>
                </form>

                <form action={updateTenantKycStatusAction} className="grid gap-2 rounded-lg border p-4">
                  <input type="hidden" name="tenantId" value={tenant.id} />
                  <h3 className="font-semibold">Update KYC status</h3>
                  <select
                    name="kycStatus"
                    defaultValue={tenant.kycStatus}
                    className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
                  >
                    <option value="PENDING">Pending</option>
                    <option value="APPROVED">Verified</option>
                    <option value="REJECTED">Rejected</option>
                  </select>
                  <button className="inline-flex h-10 items-center justify-center gap-2 rounded-md border px-4 text-sm font-semibold hover:bg-accent">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    Save KYC
                  </button>
                </form>
              </aside>
            </div>
          ) : null}

          {activeTab === "rent" ? (
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
              <section className="grid gap-3 rounded-lg border p-4">
                <h3 className="font-semibold">Rent history</h3>
                <div className="overflow-x-auto rounded-md border">
                  <table className="w-full min-w-[680px] text-sm">
                    <thead className="bg-muted text-left text-xs uppercase text-muted-foreground">
                      <tr>
                        <th className="px-3 py-2">Period</th>
                        <th className="px-3 py-2">Due date</th>
                        <th className="px-3 py-2">Rent</th>
                        <th className="px-3 py-2">Paid</th>
                        <th className="px-3 py-2">Status</th>
                        <th className="px-3 py-2">Reference</th>
                        <th className="px-3 py-2">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {tenant.rentPayments.length > 0 ? (
                        tenant.rentPayments.map((payment) => {
                          const canRemind = ["DUE", "PARTIAL", "OVERDUE"].includes(payment.status);

                          return (
                            <tr key={payment.id} className="border-t">
                              <td className="px-3 py-2">{formatDate(payment.periodStart)}</td>
                              <td className="px-3 py-2">{formatDate(payment.dueDate)}</td>
                              <td className="px-3 py-2">{formatInr(payment.rentAmountNumber)}</td>
                              <td className="px-3 py-2">
                                {payment.paidAmountNumber ? formatInr(payment.paidAmountNumber) : "-"}
                              </td>
                              <td className="px-3 py-2">{payment.status}</td>
                              <td className="px-3 py-2">{payment.paymentReference ?? "-"}</td>
                              <td className="px-3 py-2">
                                {canRemind ? (
                                  <form action={sendTenantRentReminderAction}>
                                    <input type="hidden" name="paymentId" value={payment.id} />
                                    <button className="inline-flex h-8 items-center rounded-md border border-amber-200 bg-amber-50 px-3 text-xs font-semibold text-amber-800 hover:bg-amber-100">
                                      Remind
                                    </button>
                                  </form>
                                ) : (
                                  <span className="text-xs text-muted-foreground">Done</span>
                                )}
                              </td>
                            </tr>
                          );
                        })
                      ) : (
                        <tr>
                          <td className="px-3 py-4 text-muted-foreground" colSpan={7}>
                            No rent records yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
              <aside className="grid content-start gap-4">
                {tenant.rentStatus.tone !== "emerald" ? (
                  <MarkRentPaidForm tenant={tenant} />
                ) : (
                  <div className="rounded-lg border bg-emerald-50 p-4 text-sm text-emerald-700">
                    Current cycle is already marked paid.
                  </div>
                )}
              </aside>
            </div>
          ) : null}

          {activeTab === "documents" ? (
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
              <section className="grid gap-3 rounded-lg border p-4">
                <h3 className="font-semibold">Tenant document</h3>
                {tenant.documents.length > 0 ? (
                  <div className="grid gap-3">
                    {tenant.documents.map((document) => (
                      <div key={document.id} className="flex flex-wrap items-center justify-between gap-3 rounded-md border p-3">
                        <div className="flex items-start gap-3">
                          <span className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-blue-50 text-blue-700">
                            <FileText className="h-5 w-5" aria-hidden="true" />
                          </span>
                          <div>
                            <p className="font-semibold">
                              {documentTypeLabels[document.documentType] ?? document.documentType}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {document.fileName ?? "Uploaded document"} - {kycLabel(document.status)}
                            </p>
                            {document.rejectionReason ? (
                              <p className="text-xs text-rose-700">{document.rejectionReason}</p>
                            ) : null}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <a
                            href={`/owner/tenants/documents/${document.id}/open`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex h-9 items-center rounded-md border px-3 text-sm font-semibold hover:bg-accent"
                          >
                            Open
                          </a>
                          {document.status !== "APPROVED" ? (
                            <form action={deleteTenantDocumentAction}>
                              <input type="hidden" name="documentId" value={document.id} />
                              <button
                                className="inline-flex h-9 w-9 items-center justify-center rounded-md border text-rose-700 hover:bg-rose-50"
                                aria-label="Delete tenant document"
                              >
                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                              </button>
                            </form>
                          ) : null}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="rounded-md border border-dashed p-4 text-sm text-muted-foreground">
                    No tenant document uploaded yet.
                  </p>
                )}
              </section>
              <aside className="grid content-start gap-3">
                {tenantAccess.documentsEnabled ? (
                  <TenantDocumentUploadForm tenantId={tenant.id} />
                ) : (
                  <div className="rounded-lg border bg-amber-50 p-4 text-sm text-amber-800">
                    Tenant document upload is available from Growth plan. Starter can still manage tenants and rent.
                  </div>
                )}
              </aside>
            </div>
          ) : null}

          {activeTab === "edit" ? (
            <section className="rounded-lg border p-4">
              <h3 className="mb-4 font-semibold">Edit tenant</h3>
              <OwnerTenantEditForm tenant={tenant} properties={properties} />
            </section>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function OwnerTenantRegister({
  tenants,
  properties,
  tenantAccess,
}: {
  tenants: OwnerTenantListItem[];
  properties: PropertyOption[];
  tenantAccess: TenantAccess;
}) {
  const [selectedTenantId, setSelectedTenantId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [propertyId, setPropertyId] = useState("ALL");
  const [status, setStatus] = useState("ALL");
  const [rentStatus, setRentStatus] = useState("ALL");
  const [kycStatus, setKycStatus] = useState("ALL");
  const activeTenantCount = tenants.filter((tenant) =>
    ["ACTIVE", "NOTICE_PERIOD"].includes(tenant.status),
  ).length;

  const filteredTenants = useMemo(() => {
    const query = search.trim().toLowerCase();

    return tenants.filter((tenant) => {
      const matchesSearch =
        query.length === 0 ||
        [tenant.name, tenant.phone, tenant.email, tenant.roomLabel, tenant.property.title, tenant.property.locality]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(query));
      const matchesProperty = propertyId === "ALL" || tenant.property.id === propertyId;
      const matchesStatus = status === "ALL" || tenant.status === status;
      const matchesRent = rentStatus === "ALL" || tenant.rentStatus.tone === rentStatus;
      const matchesKyc = kycStatus === "ALL" || tenant.kycStatus === kycStatus;

      return matchesSearch && matchesProperty && matchesStatus && matchesRent && matchesKyc;
    });
  }, [kycStatus, propertyId, rentStatus, search, status, tenants]);

  const selectedTenant = tenants.find((tenant) => tenant.id === selectedTenantId) ?? null;

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Tenant register</h2>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">
            Search tenants, check rent/KYC status, open full profiles, and update records quickly.
          </p>
          <p className="mt-2 w-fit rounded-full border bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground">
            {tenantAccess.planLabel} plan: {activeTenantCount} / {tenantAccess.tenantLimit} active tenants used
          </p>
        </div>
        <AddTenantDialog
          properties={properties}
          tenantAccess={tenantAccess}
          activeTenantCount={activeTenantCount}
        />
      </div>

      <div className="grid gap-3 rounded-lg border bg-card p-3 shadow-sm md:grid-cols-[minmax(220px,1fr)_repeat(4,160px)]">
        <label className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search tenant, phone, room, property"
            className="h-10 w-full rounded-md border bg-background pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        </label>
        <select value={propertyId} onChange={(event) => setPropertyId(event.target.value)} className="h-10 rounded-md border bg-background px-3 text-sm">
          <option value="ALL">All properties</option>
          {properties.map((property) => (
            <option key={property.id} value={property.id}>
              {property.title}
            </option>
          ))}
        </select>
        <select value={status} onChange={(event) => setStatus(event.target.value)} className="h-10 rounded-md border bg-background px-3 text-sm">
          <option value="ALL">All statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="NOTICE_PERIOD">Notice period</option>
          <option value="MOVED_OUT">Moved out</option>
        </select>
        <select value={rentStatus} onChange={(event) => setRentStatus(event.target.value)} className="h-10 rounded-md border bg-background px-3 text-sm">
          <option value="ALL">All rent</option>
          <option value="rose">Overdue</option>
          <option value="amber">Due soon</option>
          <option value="emerald">Paid</option>
          <option value="blue">Upcoming</option>
        </select>
        <select value={kycStatus} onChange={(event) => setKycStatus(event.target.value)} className="h-10 rounded-md border bg-background px-3 text-sm">
          <option value="ALL">All KYC</option>
          <option value="PENDING">Pending</option>
          <option value="APPROVED">Verified</option>
          <option value="REJECTED">Rejected</option>
        </select>
      </div>

      {filteredTenants.length === 0 ? (
        <div className="rounded-lg border bg-card p-6 text-center">
          <h3 className="text-lg font-semibold">No tenants found</h3>
          <p className="mt-2 text-sm text-muted-foreground">
            Adjust filters or add a new tenant.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border bg-card shadow-sm">
          <table className="w-full min-w-[980px] text-sm">
            <thead className="bg-muted text-left text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Tenant</th>
                <th className="px-4 py-3">Property / room</th>
                <th className="px-4 py-3">Rent</th>
                <th className="px-4 py-3">Due status</th>
                <th className="px-4 py-3">KYC</th>
                <th className="px-4 py-3">Stay status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredTenants.map((tenant) => (
                <tr key={tenant.id} id={`tenant-${tenant.id}`} className="border-t">
                  <td className="px-4 py-3">
                    <div className="flex items-start gap-3">
                      <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                        <UserRound className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="font-semibold">{tenant.name}</p>
                        <p className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground">
                          <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                          {tenant.phone}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium">{tenant.property.title}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {tenant.roomLabel ?? "Room not assigned"} - {sharingLabel(tenant.sharingType)}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="inline-flex items-center gap-1 font-semibold">
                      <IndianRupee className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                      {formatInr(tenant.rentAmountNumber)}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">Cycle day {tenant.rentCycleDay}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${toneClasses[tenant.rentStatus.tone]}`}
                    >
                      {tenant.rentStatus.label}
                    </span>
                    <p className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground">
                      <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                      {formatDate(tenant.currentPayment?.dueDate ?? tenant.currentPeriod.dueDate)}
                    </p>
                  </td>
                  <td className="px-4 py-3">{kycLabel(tenant.kycStatus)}</td>
                  <td className="px-4 py-3">{statusLabel(tenant.status)}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => setSelectedTenantId(tenant.id)}
                      className="inline-flex h-9 items-center justify-center gap-2 rounded-md border px-3 text-sm font-medium hover:bg-accent"
                    >
                      <Eye className="h-4 w-4" aria-hidden="true" />
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selectedTenant ? (
        <TenantDetailDialog
          tenant={selectedTenant}
          properties={properties}
          tenantAccess={tenantAccess}
          open={Boolean(selectedTenant)}
          onClose={() => setSelectedTenantId(null)}
        />
      ) : null}
    </div>
  );
}
