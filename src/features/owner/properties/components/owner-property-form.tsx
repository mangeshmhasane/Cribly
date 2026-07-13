"use client";

import { useActionState } from "react";
import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";
import type { OwnerPropertyActionState } from "../actions";
import type { OwnerPropertyFormData } from "../queries";
import {
  chargeTypeLabels,
  chargeTypeOptions,
  genderAllowedLabels,
  genderAllowedOptions,
  propertyTypeLabels,
  propertyTypeOptions,
  sharingTypeLabels,
  sharingTypeOptions,
} from "../validation";

type AmenityOption = {
  id: string;
  name: string;
  category: string | null;
};

type OwnerPropertyFormProps = {
  mode: "create" | "edit";
  property?: OwnerPropertyFormData;
  amenities: AmenityOption[];
  action: (
    previousState: OwnerPropertyActionState,
    formData: FormData,
  ) => Promise<OwnerPropertyActionState>;
};

const initialState: OwnerPropertyActionState = {
  ok: false,
  message: "",
};

function SubmitButton({
  intent,
  children,
}: {
  intent: "draft" | "review";
  children: string;
}) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      name="intent"
      value={intent}
      disabled={pending}
      className={
        intent === "review"
          ? "h-10 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
          : "h-10 rounded-md border px-4 text-sm font-medium hover:bg-accent hover:text-accent-foreground disabled:opacity-60"
      }
    >
      {pending ? "Saving..." : children}
    </button>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) {
    return null;
  }

  return <p className="text-sm text-destructive">{message}</p>;
}

function FormSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="grid gap-4 rounded-lg border bg-card p-4">
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export function OwnerPropertyForm({
  mode,
  property,
  amenities,
  action,
}: OwnerPropertyFormProps) {
  const [state, formAction] = useActionState(action, initialState);
  const selectedAmenityIds = new Set(property?.amenityIds ?? []);
  const ruleValues = property?.ruleValues;
  const isApproved = property?.status === "APPROVED";

  return (
    <form action={formAction} className="grid gap-6">
      <FormSection title="Basic info">
        <div className="grid gap-4 md:grid-cols-2">
          <label className="grid gap-2 text-sm md:col-span-2">
            <span className="font-medium">Property title</span>
            <input
              name="title"
              defaultValue={property?.title ?? ""}
              className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
            />
            <FieldError message={state.fieldErrors?.title} />
          </label>

          <label className="grid gap-2 text-sm md:col-span-2">
            <span className="font-medium">Description</span>
            <textarea
              name="description"
              rows={4}
              defaultValue={property?.description ?? ""}
              className="rounded-md border bg-background px-3 py-2 outline-none focus:ring-2 focus:ring-ring"
            />
          </label>

          <label className="grid gap-2 text-sm">
            <span className="font-medium">City</span>
            <input
              name="city"
              defaultValue={property?.city ?? "Hyderabad"}
              className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
            />
            <FieldError message={state.fieldErrors?.city} />
          </label>

          <label className="grid gap-2 text-sm">
            <span className="font-medium">Locality</span>
            <input
              name="locality"
              defaultValue={property?.locality ?? ""}
              className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
            />
            <FieldError message={state.fieldErrors?.locality} />
          </label>

          <label className="grid gap-2 text-sm md:col-span-2">
            <span className="font-medium">Address</span>
            <input
              name="address"
              defaultValue={property?.address ?? ""}
              className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
            />
            <FieldError message={state.fieldErrors?.address} />
          </label>

          <label className="grid gap-2 text-sm">
            <span className="font-medium">Landmark</span>
            <input
              name="landmark"
              defaultValue={property?.landmark ?? ""}
              className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
            />
          </label>

          <label className="grid gap-2 text-sm">
            <span className="font-medium">Pincode</span>
            <input
              name="pincode"
              defaultValue={property?.pincode ?? ""}
              className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
            />
            <FieldError message={state.fieldErrors?.pincode} />
          </label>

          <label className="grid gap-2 text-sm">
            <span className="font-medium">Property type</span>
            <select
              name="propertyType"
              defaultValue={property?.propertyType ?? "PG"}
              className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
            >
              {propertyTypeOptions.map((option) => (
                <option key={option} value={option}>
                  {propertyTypeLabels[option]}
                </option>
              ))}
            </select>
          </label>

          <label className="grid gap-2 text-sm">
            <span className="font-medium">Gender allowed</span>
            <select
              name="genderAllowed"
              defaultValue={property?.genderAllowed ?? "UNISEX"}
              className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
            >
              {genderAllowedOptions.map((option) => (
                <option key={option} value={option}>
                  {genderAllowedLabels[option]}
                </option>
              ))}
            </select>
          </label>

          <label className="grid gap-2 text-sm">
            <span className="font-medium">Contact name</span>
            <input
              name="contactName"
              defaultValue={property?.contactName ?? ""}
              className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
            />
          </label>

          <label className="grid gap-2 text-sm">
            <span className="font-medium">Contact phone</span>
            <input
              name="contactPhone"
              defaultValue={property?.contactPhone ?? ""}
              className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
            />
            <FieldError message={state.fieldErrors?.contactPhone} />
          </label>
        </div>
      </FormSection>

      <FormSection title="Pricing and charges">
        <div className="grid gap-4 md:grid-cols-2">
          <label className="grid gap-2 text-sm">
            <span className="font-medium">Deposit</span>
            <input
              name="depositAmount"
              type="number"
              min="0"
              defaultValue={property?.depositAmountNumber ?? ""}
              className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
            />
          </label>
          <label className="grid gap-2 text-sm">
            <span className="font-medium">Maintenance charge</span>
            <input
              name="maintenanceAmount"
              type="number"
              min="0"
              defaultValue={property?.maintenanceAmountNumber ?? ""}
              className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
            />
          </label>
          <label className="grid gap-2 text-sm">
            <span className="font-medium">Electricity charge</span>
            <select
              name="electricityChargeType"
              defaultValue={property?.electricityChargeType ?? "EXTRA_ACTUAL"}
              className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
            >
              {chargeTypeOptions.map((option) => (
                <option key={option} value={option}>
                  {chargeTypeLabels[option]}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-2 text-sm">
            <span className="font-medium">Food charge</span>
            <select
              name="foodChargeType"
              defaultValue={property?.foodChargeType ?? "INCLUDED"}
              className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
            >
              {chargeTypeOptions.map((option) => (
                <option key={option} value={option}>
                  {chargeTypeLabels[option]}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-2 text-sm">
            <span className="font-medium">Notice period days</span>
            <input
              name="noticePeriodDays"
              type="number"
              min="0"
              defaultValue={property?.noticePeriodDays ?? ""}
              className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
            />
          </label>
          <label className="grid gap-2 text-sm">
            <span className="font-medium">Lock-in period days</span>
            <input
              name="lockInPeriodDays"
              type="number"
              min="0"
              defaultValue={property?.lockInPeriodDays ?? ""}
              className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
            />
          </label>
        </div>
      </FormSection>

      <FormSection title="Amenities">
        {amenities.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {amenities.map((amenity) => (
              <label key={amenity.id} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  name="amenityIds"
                  value={amenity.id}
                  defaultChecked={selectedAmenityIds.has(amenity.id)}
                  className="h-4 w-4"
                />
                <span>{amenity.name}</span>
              </label>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            No amenities have been configured yet.
          </p>
        )}
      </FormSection>

      <FormSection title="Rules">
        <div className="grid gap-4 md:grid-cols-2">
          <label className="grid gap-2 text-sm">
            <span className="font-medium">Curfew time</span>
            <input
              name="curfewTime"
              defaultValue={ruleValues?.curfewTime ?? ""}
              placeholder="Example: 11:00 PM"
              className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
            />
          </label>
          <div className="grid gap-3 text-sm md:col-span-2">
            {[
              ["visitorsAllowed", "Visitors allowed", ruleValues?.visitorsAllowed],
              ["guestsAllowed", "Guests allowed", ruleValues?.guestsAllowed],
              ["smokingAllowed", "Smoking allowed", ruleValues?.smokingAllowed],
              ["drinkingAllowed", "Drinking allowed", ruleValues?.drinkingAllowed],
            ].map(([name, label, checked]) => (
              <label key={String(name)} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  name={String(name)}
                  value="true"
                  defaultChecked={Boolean(checked)}
                  className="h-4 w-4"
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
          <label className="grid gap-2 text-sm md:col-span-2">
            <span className="font-medium">Additional rules</span>
            <textarea
              name="additionalRules"
              rows={3}
              defaultValue={ruleValues?.additionalRules ?? ""}
              className="rounded-md border bg-background px-3 py-2 outline-none focus:ring-2 focus:ring-ring"
            />
          </label>
        </div>
      </FormSection>

      <FormSection title="Room types">
        <div className="grid gap-4">
          {Array.from({ length: 5 }, (_, index) => {
            const roomType = property?.roomTypes[index];

            return (
              <div key={index} className="grid gap-3 rounded-md border p-3 lg:grid-cols-6">
                <label className="grid gap-2 text-sm">
                  <span className="font-medium">Sharing</span>
                  <select
                    name={`roomTypes.${index}.sharingType`}
                    defaultValue={roomType?.sharingType ?? ""}
                    className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
                  >
                    <option value="">Select</option>
                    {sharingTypeOptions.map((option) => (
                      <option key={option} value={option}>
                        {sharingTypeLabels[option]}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="grid gap-2 text-sm">
                  <span className="font-medium">Monthly rent</span>
                  <input
                    name={`roomTypes.${index}.monthlyRent`}
                    type="number"
                    min="0"
                    defaultValue={roomType?.monthlyRentNumber ?? ""}
                    className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
                  />
                </label>
                <label className="grid gap-2 text-sm">
                  <span className="font-medium">Available beds</span>
                  <input
                    name={`roomTypes.${index}.availableBeds`}
                    type="number"
                    min="0"
                    defaultValue={roomType?.availableBeds ?? ""}
                    className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
                  />
                </label>
                <label className="grid gap-2 text-sm">
                  <span className="font-medium">Total beds</span>
                  <input
                    name={`roomTypes.${index}.totalBeds`}
                    type="number"
                    min="0"
                    defaultValue={roomType?.totalBeds ?? ""}
                    className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
                  />
                </label>
                <div className="grid gap-2 text-sm lg:col-span-2">
                  <span className="font-medium">Room options</span>
                  <div className="flex flex-wrap gap-3">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        name={`roomTypes.${index}.hasAc`}
                        value="true"
                        defaultChecked={roomType?.hasAc ?? false}
                      />
                      <span>AC</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        name={`roomTypes.${index}.hasAttachedBath`}
                        value="true"
                        defaultChecked={roomType?.hasAttachedBath ?? false}
                      />
                      <span>Attached bath</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        name={`roomTypes.${index}.foodIncluded`}
                        value="true"
                        defaultChecked={roomType?.foodIncluded ?? false}
                      />
                      <span>Food included</span>
                    </label>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </FormSection>

      <FormSection title="Images">
        <p className="text-sm text-muted-foreground">
          Storage upload wiring will come later. For now, add image URLs from your storage
          provider; the first URL becomes the cover image.
        </p>
        <div className="grid gap-3">
          {Array.from({ length: 6 }, (_, index) => {
            const image = property?.images[index];

            return (
              <div key={index} className="grid gap-3 md:grid-cols-[1fr_220px]">
                <input
                  name={`images.${index}.url`}
                  defaultValue={image?.url ?? ""}
                  placeholder="Image URL"
                  className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
                />
                <input
                  name={`images.${index}.altText`}
                  defaultValue={image?.altText ?? ""}
                  placeholder="Alt text"
                  className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
            );
          })}
        </div>
      </FormSection>

      {state.message ? (
        <p className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          {state.message}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton intent="draft">
          {isApproved ? "Save changes" : "Save draft"}
        </SubmitButton>
        {!isApproved ? (
          <SubmitButton intent="review">
            {mode === "create" ? "Submit for review" : "Resubmit for review"}
          </SubmitButton>
        ) : null}
      </div>
    </form>
  );
}
