"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import {
  createOwnerTenantAction,
  markTenantRentPaidAction,
  updateOwnerTenantAction,
  uploadTenantDocumentAction,
  type OwnerTenantActionState,
} from "../actions";
import type { OwnerTenantData, OwnerTenantListItem } from "../queries";

type PropertyOption = OwnerTenantData["properties"][number];
type TenantDocumentType = "ID_PROOF" | "RENT_AGREEMENT" | "TENANT_PHOTO" | "OTHER";
type TenantFormDefaults = {
  leadId?: string;
  propertyId?: string;
  name?: string;
  phone?: string;
  email?: string | null;
  occupation?: string | null;
  emergencyContactName?: string | null;
  emergencyContactPhone?: string | null;
  roomLabel?: string | null;
  rentAmount?: number;
  depositAmount?: number | null;
  rentCycleDay?: number;
  moveInDate?: string;
  sharingType?: string | null;
  gender?: string | null;
  notes?: string | null;
};

const initialState: OwnerTenantActionState = {
  ok: false,
  message: "",
};

const inputClass =
  "h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring";

function SubmitButton({ label, pendingLabel }: { label: string; pendingLabel: string }) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {pending ? pendingLabel : label}
    </button>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="grid gap-1 text-sm">
      <span className="font-medium">{label}</span>
      {children}
    </label>
  );
}

function TenantFormFields({
  properties,
  defaults,
}: {
  properties: PropertyOption[];
  defaults?: TenantFormDefaults;
}) {
  return (
    <>
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="Property">
          <select
            name="propertyId"
            required
            defaultValue={defaults?.propertyId ?? properties[0]?.id ?? ""}
            className={inputClass}
          >
            <option value="">Select property</option>
            {properties.map((property) => (
              <option key={property.id} value={property.id}>
                {property.title} - {property.locality}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Tenant name">
          <input name="name" required defaultValue={defaults?.name ?? ""} className={inputClass} />
        </Field>
        <Field label="Mobile number">
          <input
            name="phone"
            required
            maxLength={10}
            inputMode="numeric"
            pattern="[6-9][0-9]{9}"
            defaultValue={defaults?.phone ?? ""}
            className={inputClass}
          />
        </Field>
        <Field label="Email">
          <input name="email" type="email" defaultValue={defaults?.email ?? ""} className={inputClass} />
        </Field>
        <Field label="Room / bed number">
          <input
            name="roomLabel"
            placeholder="Example: A-203 / Bed 4"
            defaultValue={defaults?.roomLabel ?? ""}
            className={inputClass}
          />
        </Field>
        <Field label="Sharing">
          <select name="sharingType" defaultValue={defaults?.sharingType ?? ""} className={inputClass}>
            <option value="">Select sharing</option>
            <option value="SINGLE">Single</option>
            <option value="DOUBLE">Double</option>
            <option value="TRIPLE">Triple</option>
            <option value="FOUR_SHARING">4 Sharing</option>
            <option value="FOUR_PLUS">4+ Sharing</option>
          </select>
        </Field>
        <Field label="Monthly rent">
          <input
            name="rentAmount"
            required
            type="number"
            min={1}
            defaultValue={defaults?.rentAmount ?? ""}
            className={inputClass}
          />
        </Field>
        <Field label="Deposit">
          <input
            name="depositAmount"
            type="number"
            min={0}
            defaultValue={defaults?.depositAmount ?? ""}
            className={inputClass}
          />
        </Field>
        <Field label="Rent cycle day">
          <input
            name="rentCycleDay"
            required
            type="number"
            min={1}
            max={28}
            defaultValue={defaults?.rentCycleDay ?? 1}
            className={inputClass}
          />
        </Field>
        <Field label="Move-in date">
          <input
            name="moveInDate"
            required
            type="date"
            defaultValue={defaults?.moveInDate ?? new Date().toISOString().slice(0, 10)}
            className={inputClass}
          />
        </Field>
        <Field label="Occupation">
          <input name="occupation" defaultValue={defaults?.occupation ?? ""} className={inputClass} />
        </Field>
        <Field label="Gender">
          <select name="gender" defaultValue={defaults?.gender ?? ""} className={inputClass}>
            <option value="">Not specified</option>
            <option value="MALE">Male</option>
            <option value="FEMALE">Female</option>
            <option value="OTHER">Other</option>
            <option value="PREFER_NOT_TO_SAY">Prefer not to say</option>
          </select>
        </Field>
        <Field label="Emergency contact name">
          <input
            name="emergencyContactName"
            defaultValue={defaults?.emergencyContactName ?? ""}
            className={inputClass}
          />
        </Field>
        <Field label="Emergency contact phone">
          <input
            name="emergencyContactPhone"
            maxLength={10}
            inputMode="numeric"
            defaultValue={defaults?.emergencyContactPhone ?? ""}
            className={inputClass}
          />
        </Field>
      </div>

      <label className="grid gap-1 text-sm">
        <span className="font-medium">Owner notes</span>
        <textarea
          name="notes"
          rows={3}
          defaultValue={defaults?.notes ?? ""}
          className="rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          placeholder="Example: Shift timing, rent agreement note, food preference."
        />
      </label>
    </>
  );
}

export function OwnerTenantCreateForm({
  properties,
  defaults,
  presentation = "card",
}: {
  properties: PropertyOption[];
  defaults?: TenantFormDefaults;
  presentation?: "card" | "plain";
}) {
  const [state, formAction] = useActionState(createOwnerTenantAction, initialState);
  const formClass =
    presentation === "card" ? "grid gap-4 rounded-lg border bg-card p-4 shadow-sm" : "grid gap-4";

  return (
    <form action={formAction} className={formClass}>
      <input type="hidden" name="leadId" value={defaults?.leadId ?? ""} />
      <div>
        <h2 className="text-lg font-semibold">Add tenant</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Add tenant details, rent cycle, and room assignment in one place.
        </p>
      </div>
      <TenantFormFields properties={properties} defaults={defaults} />
      {state.message ? (
        <p className={state.ok ? "text-sm text-emerald-700" : "text-sm text-destructive"}>
          {state.message}
        </p>
      ) : null}
      <SubmitButton label="Add tenant" pendingLabel="Adding..." />
    </form>
  );
}

export function OwnerTenantEditForm({
  tenant,
  properties,
}: {
  tenant: OwnerTenantListItem;
  properties: PropertyOption[];
}) {
  const [state, formAction] = useActionState(updateOwnerTenantAction, initialState);

  return (
    <form action={formAction} className="grid gap-4">
      <input type="hidden" name="tenantId" value={tenant.id} />
      <TenantFormFields
        properties={properties}
        defaults={{
          propertyId: tenant.property.id,
          name: tenant.name,
          phone: tenant.phone,
          email: tenant.email,
          occupation: tenant.occupation,
          emergencyContactName: tenant.emergencyContactName,
          emergencyContactPhone: tenant.emergencyContactPhone,
          roomLabel: tenant.roomLabel,
          sharingType: tenant.sharingType,
          rentAmount: tenant.rentAmountNumber,
          depositAmount: tenant.depositAmountNumber,
          rentCycleDay: tenant.rentCycleDay,
          moveInDate: tenant.moveInDate.toISOString().slice(0, 10),
          gender: tenant.gender,
          notes: tenant.notes,
        }}
      />
      {state.message ? (
        <p className={state.ok ? "text-sm text-emerald-700" : "text-sm text-destructive"}>
          {state.message}
        </p>
      ) : null}
      <SubmitButton label="Save tenant" pendingLabel="Saving..." />
    </form>
  );
}

export function MarkRentPaidForm({ tenant }: { tenant: OwnerTenantListItem }) {
  const [state, formAction] = useActionState(markTenantRentPaidAction, initialState);

  return (
    <form action={formAction} className="grid gap-2 rounded-md bg-muted/60 p-3">
      <input type="hidden" name="tenantId" value={tenant.id} />
      <div className="grid gap-2 sm:grid-cols-3">
        <input
          name="paidAmount"
          required
          type="number"
          min={1}
          defaultValue={tenant.currentPayment?.rentAmountNumber || tenant.rentAmountNumber}
          className={inputClass}
          aria-label="Paid amount"
        />
        <input name="paymentMode" placeholder="Mode" className={inputClass} aria-label="Payment mode" />
        <input
          name="paymentReference"
          placeholder="Reference"
          className={inputClass}
          aria-label="Payment reference"
        />
      </div>
      <input name="notes" placeholder="Payment note" className={inputClass} aria-label="Payment note" />
      {state.message ? (
        <p className={state.ok ? "text-xs text-emerald-700" : "text-xs text-destructive"}>
          {state.message}
        </p>
      ) : null}
      <SubmitButton label="Mark rent paid" pendingLabel="Saving..." />
    </form>
  );
}

export function TenantDocumentUploadForm({
  tenantId,
}: {
  tenantId: string;
}) {
  const [state, formAction] = useActionState(uploadTenantDocumentAction, initialState);
  const documentTypes: Array<[TenantDocumentType, string]> = [
    ["ID_PROOF", "ID proof"],
    ["RENT_AGREEMENT", "Rent agreement"],
    ["TENANT_PHOTO", "Tenant photo"],
    ["OTHER", "Other document"],
  ];

  return (
    <form action={formAction} className="grid gap-3 rounded-md bg-muted/60 p-3">
      <input type="hidden" name="tenantId" value={tenantId} />
      <div className="grid gap-2 sm:grid-cols-[180px_1fr]">
        <select name="documentType" className={inputClass} defaultValue="ID_PROOF">
          {documentTypes.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <input
          name="documentFile"
          type="file"
          accept=".pdf,image/jpeg,image/png,image/webp"
          className="rounded-md border bg-background px-3 py-2 text-sm"
        />
      </div>
      <p className="text-xs text-muted-foreground">
        PDF, JPG, PNG, or WebP only. Max 5 MB. Uploading again replaces the current tenant document.
      </p>
      {state.message ? (
        <p className={state.ok ? "text-xs text-emerald-700" : "text-xs text-destructive"}>
          {state.message}
        </p>
      ) : null}
      <SubmitButton label="Save document" pendingLabel="Saving..." />
    </form>
  );
}
