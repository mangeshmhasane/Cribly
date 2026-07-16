"use client";

import { useActionState, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";
import {
  foodMenuDays,
  foodMenuMeals,
  type FoodMenuDayKey,
  type FoodMenuMealKey,
} from "@/features/properties/food-menu";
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
  extraFields?: ReactNode;
  action: (
    previousState: OwnerPropertyActionState,
    formData: FormData,
  ) => Promise<OwnerPropertyActionState>;
};

const initialState: OwnerPropertyActionState = {
  ok: false,
  message: "",
};

const imageUploadLimit = 10;
const maxImageSizeMb = 5;
const maxImageSizeBytes = maxImageSizeMb * 1024 * 1024;

const serviceAmenitySlugs = new Set([
  "housekeeping",
  "laundry",
  "wifi",
  "wi-fi",
  "internet",
  "meals",
  "breakfast",
  "lunch",
  "dinner",
  "security",
  "cctv",
  "gym",
  "workspace",
  "work-space",
  "study-table-chair",
  "terrace",
  "terrace-access",
  "games",
  "cafeteria",
]);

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
  extraFields,
  action,
}: OwnerPropertyFormProps) {
  const [state, formAction] = useActionState(action, initialState);
  const [imageUploadError, setImageUploadError] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const submittedValues = state.submittedValues;
  const selectedAmenityIds = new Set(submittedValues?.amenityIds ?? property?.amenityIds ?? []);
  const ruleValues = property?.ruleValues;
  const normalAmenities = amenities.filter(
    (amenity) => !serviceAmenitySlugs.has(amenity.name.toLowerCase().replace(/\s+/g, "-")),
  );
  const serviceAmenities = amenities.filter((amenity) =>
    serviceAmenitySlugs.has(amenity.name.toLowerCase().replace(/\s+/g, "-")),
  );
  const isApproved = property?.status === "APPROVED";
  const savedImageCount = property?.images.length ?? 0;

  const getTextValue = (
    key: keyof NonNullable<typeof submittedValues>,
    fallback: string | number | null | undefined = "",
  ) => {
    const value = submittedValues?.[key];

    if (typeof value === "string") {
      return value;
    }

    return fallback ?? "";
  };

  const getRuleChecked = (
    key:
      | "unmarriedCoupleAllowed"
      | "visitorsAllowed"
      | "guestsAllowed"
      | "smokingAllowed"
      | "drinkingAllowed"
      | "petsAllowed"
      | "outsidersAllowed",
    fallback: boolean | undefined,
  ) => submittedValues?.[key] ?? Boolean(fallback);

  const getRoomTypeValue = (index: number, key: "sharingType" | "monthlyRent" | "availableBeds" | "totalBeds") => {
    const submittedRoomType = submittedValues?.roomTypes[index];
    const savedRoomType = property?.roomTypes[index];

    if (submittedRoomType) {
      return submittedRoomType[key] ?? "";
    }

    if (key === "monthlyRent") {
      return savedRoomType?.monthlyRentNumber ?? "";
    }

    return savedRoomType?.[key] ?? "";
  };

  const getRoomTypeChecked = (
    index: number,
    key: "hasAc" | "hasAttachedBath" | "foodIncluded",
  ) => submittedValues?.roomTypes[index]?.[key] ?? property?.roomTypes[index]?.[key] ?? false;

  const getFoodMenuItems = (dayKey: FoodMenuDayKey, mealKey: FoodMenuMealKey) => {
    const submittedItems = submittedValues?.foodMenu[dayKey]?.[mealKey]?.items;

    if (typeof submittedItems === "string") {
      return submittedItems;
    }

    const savedItems = property?.foodMenu?.[dayKey]?.[mealKey]?.items;
    return savedItems?.join("\n") ?? "";
  };

  const getMealTime = (mealKey: FoodMenuMealKey, fallback: string) => {
    if (submittedValues) {
      const submittedTime = foodMenuDays
        .map((day) => submittedValues.foodMenu[day.key]?.[mealKey]?.time)
        .find((time) => time && time.length > 0);

      return submittedTime ?? "";
    }

    const savedTime = foodMenuDays
      .map((day) => property?.foodMenu?.[day.key]?.[mealKey]?.time)
      .find((time) => time && time.length > 0);

    return savedTime ?? fallback;
  };

  const setCheckboxGroup = (names: string[], checked: boolean) => {
    for (const name of names) {
      formRef.current
        ?.querySelectorAll<HTMLInputElement>(`input[type="checkbox"][name="${name}"]`)
        .forEach((input) => {
          input.checked = checked;
        });
    }
  };

  const validateSelectedImages = (files: FileList | null) => {
    const selectedFiles = Array.from(files ?? []);

    if (savedImageCount + selectedFiles.length > imageUploadLimit) {
      return `You can keep up to ${imageUploadLimit} images total. Remove URL rows or select fewer files.`;
    }

    const invalidType = selectedFiles.find(
      (file) => !["image/jpeg", "image/png", "image/webp"].includes(file.type),
    );

    if (invalidType) {
      return "Upload JPG, PNG, or WebP images only.";
    }

    const oversizedFile = selectedFiles.find((file) => file.size > maxImageSizeBytes);

    if (oversizedFile) {
      return `Each image must be ${maxImageSizeMb} MB or smaller.`;
    }

    return "";
  };

  return (
    <form ref={formRef} action={formAction} className="grid gap-6">
      {extraFields}

      <FormSection title="Basic info">
        <div className="grid gap-4 md:grid-cols-2">
          <label className="grid gap-2 text-sm md:col-span-2">
            <span className="font-medium">Property title</span>
            <input
              name="title"
              defaultValue={getTextValue("title", property?.title)}
              className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
            />
            <FieldError message={state.fieldErrors?.title} />
          </label>

          <label className="grid gap-2 text-sm md:col-span-2">
            <span className="font-medium">Description</span>
            <textarea
              name="description"
              rows={4}
              defaultValue={getTextValue("description", property?.description)}
              className="rounded-md border bg-background px-3 py-2 outline-none focus:ring-2 focus:ring-ring"
            />
          </label>

          <label className="grid gap-2 text-sm">
            <span className="font-medium">City</span>
            <input
              name="city"
              defaultValue={getTextValue("city", property?.city ?? "Hyderabad")}
              className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
            />
            <FieldError message={state.fieldErrors?.city} />
          </label>

          <label className="grid gap-2 text-sm">
            <span className="font-medium">Locality</span>
            <input
              name="locality"
              defaultValue={getTextValue("locality", property?.locality)}
              className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
            />
            <FieldError message={state.fieldErrors?.locality} />
          </label>

          <label className="grid gap-2 text-sm md:col-span-2">
            <span className="font-medium">Address</span>
            <input
              name="address"
              defaultValue={getTextValue("address", property?.address)}
              className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
            />
            <FieldError message={state.fieldErrors?.address} />
          </label>

          <label className="grid gap-2 text-sm">
            <span className="font-medium">Landmark</span>
            <input
              name="landmark"
              defaultValue={getTextValue("landmark", property?.landmark)}
              className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
            />
          </label>

          <label className="grid gap-2 text-sm">
            <span className="font-medium">Nearby famous location</span>
            <input
              name="nearbyLocationNote"
              defaultValue={getTextValue("nearbyLocationNote", property?.nearbyLocationNote)}
              placeholder="Example: 1.1 km drive to Mindspace IT Park"
              className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
            />
          </label>

          <label className="grid gap-2 text-sm">
            <span className="font-medium">Pincode</span>
            <input
              name="pincode"
              defaultValue={getTextValue("pincode", property?.pincode)}
              className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
            />
            <FieldError message={state.fieldErrors?.pincode} />
          </label>

          <label className="grid gap-2 text-sm">
            <span className="font-medium">Property type</span>
            <select
              name="propertyType"
              defaultValue={getTextValue("propertyType", property?.propertyType ?? "PG")}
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
              defaultValue={getTextValue("genderAllowed", property?.genderAllowed ?? "UNISEX")}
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
              defaultValue={getTextValue("contactName", property?.contactName)}
              className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
            />
          </label>

          <label className="grid gap-2 text-sm">
            <span className="font-medium">Contact phone</span>
            <input
              name="contactPhone"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              pattern="[6-9][0-9]{9}"
              title="Enter a valid 10-digit Indian mobile number"
              placeholder="10-digit mobile number"
              defaultValue={getTextValue("contactPhone", property?.contactPhone)}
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
              defaultValue={getTextValue("depositAmount", property?.depositAmountNumber)}
              className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
            />
          </label>
          <label className="grid gap-2 text-sm">
            <span className="font-medium">Maintenance charge</span>
            <input
              name="maintenanceAmount"
              type="number"
              min="0"
              defaultValue={getTextValue("maintenanceAmount", property?.maintenanceAmountNumber)}
              className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
            />
          </label>
          <label className="grid gap-2 text-sm">
            <span className="font-medium">Electricity charge</span>
            <select
              name="electricityChargeType"
              defaultValue={getTextValue(
                "electricityChargeType",
                property?.electricityChargeType ?? "EXTRA_ACTUAL",
              )}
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
              defaultValue={getTextValue("foodChargeType", property?.foodChargeType ?? "INCLUDED")}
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
            <span className="font-medium">Notice period before leaving</span>
            <input
              name="noticePeriodDays"
              type="number"
              min="0"
              defaultValue={getTextValue("noticePeriodDays", property?.noticePeriodDays)}
              className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
            />
            <span className="text-xs text-muted-foreground">
              Days of notice a tenant should give before moving out.
            </span>
          </label>
          <label className="grid gap-2 text-sm">
            <span className="font-medium">Minimum stay days</span>
            <input
              name="lockInPeriodDays"
              type="number"
              min="0"
              defaultValue={getTextValue("lockInPeriodDays", property?.lockInPeriodDays)}
              className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
            />
            <span className="text-xs text-muted-foreground">
              Leave blank if there is no minimum stay requirement.
            </span>
          </label>
        </div>
      </FormSection>

      <FormSection title="Food menu">
        <p className="text-sm text-muted-foreground">
          Set meal timings once, then add each day&apos;s menu items one per line. Empty meals will not be shown on the public page.
        </p>
        <div className="grid gap-3 md:grid-cols-3">
          {foodMenuMeals.map((meal) => (
            <label key={meal.key} className="grid gap-2 text-sm">
              <span className="font-medium">{meal.label} time</span>
              <input
                name={`foodMenuTimes.${meal.key}`}
                defaultValue={getMealTime(meal.key, meal.defaultTime)}
                placeholder={meal.defaultTime}
                className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
              />
            </label>
          ))}
        </div>
        <div className="grid gap-4">
          {foodMenuDays.map((day) => (
            <div key={day.key} className="grid gap-3 rounded-md border p-3">
              <h3 className="text-sm font-semibold">{day.label}</h3>
              <div className="grid gap-3 lg:grid-cols-3">
                {foodMenuMeals.map((meal) => (
                  <label key={meal.key} className="grid gap-2 rounded-md bg-muted/40 p-3 text-sm">
                    <span className="font-medium">{meal.label} items</span>
                    <textarea
                      name={`foodMenu.${day.key}.${meal.key}.items`}
                      rows={4}
                      defaultValue={getFoodMenuItems(day.key, meal.key)}
                      placeholder={"Poha\nTea\nFruit"}
                      className="rounded-md border bg-background px-3 py-2 outline-none focus:ring-2 focus:ring-ring"
                    />
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
      </FormSection>

      <FormSection title="Amenities">
        {normalAmenities.length > 0 ? (
          <>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  formRef.current
                    ?.querySelectorAll<HTMLInputElement>('input[type="checkbox"][name="amenityIds"][data-group="amenities"]')
                    .forEach((input) => {
                      input.checked = true;
                    });
                }}
                className="h-9 rounded-md border px-3 text-sm font-medium hover:bg-accent"
              >
                Select all
              </button>
              <button
                type="button"
                onClick={() => {
                  formRef.current
                    ?.querySelectorAll<HTMLInputElement>('input[type="checkbox"][name="amenityIds"][data-group="amenities"]')
                    .forEach((input) => {
                      input.checked = false;
                    });
                }}
                className="h-9 rounded-md border px-3 text-sm font-medium hover:bg-accent"
              >
                Clear all
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {normalAmenities.map((amenity) => (
                <label key={amenity.id} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    name="amenityIds"
                    value={amenity.id}
                    data-group="amenities"
                    defaultChecked={selectedAmenityIds.has(amenity.id)}
                    className="h-4 w-4"
                  />
                  <span>{amenity.name}</span>
                </label>
              ))}
            </div>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            No amenities have been configured yet.
          </p>
        )}
      </FormSection>

      <FormSection title="Services">
        {serviceAmenities.length > 0 ? (
          <>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  formRef.current
                    ?.querySelectorAll<HTMLInputElement>('input[type="checkbox"][name="amenityIds"][data-group="services"]')
                    .forEach((input) => {
                      input.checked = true;
                    });
                }}
                className="h-9 rounded-md border px-3 text-sm font-medium hover:bg-accent"
              >
                Select all services
              </button>
              <button
                type="button"
                onClick={() => {
                  formRef.current
                    ?.querySelectorAll<HTMLInputElement>('input[type="checkbox"][name="amenityIds"][data-group="services"]')
                    .forEach((input) => {
                      input.checked = false;
                    });
                }}
                className="h-9 rounded-md border px-3 text-sm font-medium hover:bg-accent"
              >
                Clear services
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {serviceAmenities.map((amenity) => (
                <label key={amenity.id} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    name="amenityIds"
                    value={amenity.id}
                    data-group="services"
                    defaultChecked={selectedAmenityIds.has(amenity.id)}
                    className="h-4 w-4"
                  />
                  <span>{amenity.name}</span>
                </label>
              ))}
            </div>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            Services are not configured yet.
          </p>
        )}
      </FormSection>

      <FormSection title="Rules">
        <div className="grid gap-4 md:grid-cols-2">
          <label className="grid gap-2 text-sm">
            <span className="font-medium">Curfew time</span>
            <input
              name="curfewTime"
              defaultValue={getTextValue("curfewTime", ruleValues?.curfewTime)}
              placeholder="Example: 11:00 PM"
              className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
            />
          </label>
          <div className="grid gap-3 text-sm md:col-span-2">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  setCheckboxGroup(
                    [
                      "unmarriedCoupleAllowed",
                      "visitorsAllowed",
                      "guestsAllowed",
                      "smokingAllowed",
                      "drinkingAllowed",
                      "petsAllowed",
                      "outsidersAllowed",
                    ],
                    true,
                  )
                }
                className="h-9 rounded-md border px-3 text-sm font-medium hover:bg-accent"
              >
                Select all rules
              </button>
              <button
                type="button"
                onClick={() =>
                  setCheckboxGroup(
                    [
                      "unmarriedCoupleAllowed",
                      "visitorsAllowed",
                      "guestsAllowed",
                      "smokingAllowed",
                      "drinkingAllowed",
                      "petsAllowed",
                      "outsidersAllowed",
                    ],
                    false,
                  )
                }
                className="h-9 rounded-md border px-3 text-sm font-medium hover:bg-accent"
              >
                Clear rules
              </button>
            </div>
            {[
              [
                "unmarriedCoupleAllowed",
                "Unmarried couple allowed",
                getRuleChecked("unmarriedCoupleAllowed", ruleValues?.unmarriedCoupleAllowed),
              ],
              ["visitorsAllowed", "Visitors allowed", getRuleChecked("visitorsAllowed", ruleValues?.visitorsAllowed)],
              ["guestsAllowed", "Guests allowed", getRuleChecked("guestsAllowed", ruleValues?.guestsAllowed)],
              ["smokingAllowed", "Smoking allowed", getRuleChecked("smokingAllowed", ruleValues?.smokingAllowed)],
              ["drinkingAllowed", "Alcohol allowed", getRuleChecked("drinkingAllowed", ruleValues?.drinkingAllowed)],
              ["petsAllowed", "Pets allowed", getRuleChecked("petsAllowed", ruleValues?.petsAllowed)],
              ["outsidersAllowed", "Outsiders allowed", getRuleChecked("outsidersAllowed", ruleValues?.outsidersAllowed)],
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
              defaultValue={getTextValue("additionalRules", ruleValues?.additionalRules)}
              className="rounded-md border bg-background px-3 py-2 outline-none focus:ring-2 focus:ring-ring"
            />
          </label>
        </div>
      </FormSection>

      <FormSection title="Room types">
        <div className="grid gap-4">
          {Array.from({ length: 5 }, (_, index) => {
            return (
              <div key={index} className="grid gap-3 rounded-md border p-3 lg:grid-cols-6">
                <label className="grid gap-2 text-sm">
                  <span className="font-medium">Sharing</span>
                  <select
                    name={`roomTypes.${index}.sharingType`}
                    defaultValue={getRoomTypeValue(index, "sharingType")}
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
                    defaultValue={getRoomTypeValue(index, "monthlyRent")}
                    className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
                  />
                </label>
                <label className="grid gap-2 text-sm">
                  <span className="font-medium">Available beds</span>
                  <input
                    name={`roomTypes.${index}.availableBeds`}
                    type="number"
                    min="0"
                    max={Number(getRoomTypeValue(index, "totalBeds")) || undefined}
                    defaultValue={getRoomTypeValue(index, "availableBeds")}
                    className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
                  />
                </label>
                <label className="grid gap-2 text-sm">
                  <span className="font-medium">Total beds in this room type</span>
                  <input
                    name={`roomTypes.${index}.totalBeds`}
                    type="number"
                    min="0"
                    defaultValue={getRoomTypeValue(index, "totalBeds")}
                    className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
                  />
                  <span className="text-xs text-muted-foreground">
                    Example: if five double-sharing rooms exist, total beds are 10.
                  </span>
                </label>
                <div className="grid gap-2 text-sm lg:col-span-2">
                  <span className="font-medium">Room options</span>
                  <div className="flex flex-wrap gap-3">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        name={`roomTypes.${index}.hasAc`}
                        value="true"
                        defaultChecked={getRoomTypeChecked(index, "hasAc")}
                      />
                      <span>AC</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        name={`roomTypes.${index}.hasAttachedBath`}
                        value="true"
                        defaultChecked={getRoomTypeChecked(index, "hasAttachedBath")}
                      />
                      <span>Attached bath</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        name={`roomTypes.${index}.foodIncluded`}
                        value="true"
                        defaultChecked={getRoomTypeChecked(index, "foodIncluded")}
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
          Upload up to 10 JPG, PNG, or WebP images. The first saved image becomes the cover photo.
        </p>
        <label className="grid gap-2 rounded-md border border-dashed p-4 text-sm">
          <span className="font-medium">Upload property photos</span>
          <input
            type="file"
            name="imageFiles"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={(event) => {
              const error = validateSelectedImages(event.currentTarget.files);
              setImageUploadError(error);

              if (error) {
                event.currentTarget.value = "";
              }
            }}
            className="text-sm file:mr-4 file:h-9 file:rounded-md file:border-0 file:bg-primary file:px-4 file:text-sm file:font-medium file:text-primary-foreground"
          />
          <span className="text-xs text-muted-foreground">
            Maximum 10 images total. Each image should be 5 MB or smaller.
          </span>
          <FieldError message={imageUploadError} />
        </label>
        <details className="rounded-md border p-4">
          <summary className="cursor-pointer text-sm font-medium">
            Existing image URLs / advanced option
          </summary>
          <p className="mt-3 text-sm text-muted-foreground">
            Uploaded images will appear here after saving. You can also paste image URLs if needed.
          </p>
        <div className="grid gap-3">
          {Array.from({ length: 6 }, (_, index) => {
            const image = submittedValues?.images[index] ?? property?.images[index];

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
        </details>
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
