"use client";

import { useActionState, useMemo, useRef, useState } from "react";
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

type CityOption = {
  city: string;
  state: string | null;
  localities: string[];
};

type OwnerPropertyFormProps = {
  mode: "create" | "edit";
  property?: OwnerPropertyFormData;
  amenities: AmenityOption[];
  cityOptions?: CityOption[];
  imageLimit?: number;
  maxImageSizeMb?: number;
  extraFields?: ReactNode;
  action: (
    previousState: OwnerPropertyActionState,
    formData: FormData,
  ) => Promise<OwnerPropertyActionState>;
};

type ManagedImage = {
  key: string;
  url: string;
  altText: string;
};

const initialState: OwnerPropertyActionState = {
  ok: false,
  message: "",
};

const propertyFormSections = [
  { id: "basic-info", label: "Basic" },
  { id: "pricing", label: "Pricing" },
  { id: "food-menu", label: "Food" },
  { id: "amenities", label: "Amenities" },
  { id: "services", label: "Services" },
  { id: "rules", label: "Rules" },
  { id: "room-types", label: "Rooms" },
  { id: "images", label: "Photos" },
];

const maxRoomTypeRows = 5;

const fieldErrorLabels: Record<string, string> = {
  title: "Property title",
  city: "City",
  locality: "Locality",
  address: "Address",
  pincode: "Pincode",
  contactPhone: "Contact phone",
  roomTypes: "Room types",
  images: "Images",
};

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
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-32 grid gap-4 rounded-lg border bg-card p-4">
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function getFieldErrorSummary(fieldErrors?: Record<string, string | undefined>) {
  return Object.entries(fieldErrors ?? {})
    .filter((entry): entry is [string, string] => Boolean(entry[1]))
    .map(([field, message]) => ({
      field,
      label: fieldErrorLabels[field] ?? field.replaceAll(".", " "),
      message,
    }));
}

function getInitialRoomTypeCount(
  submittedRoomTypes: NonNullable<OwnerPropertyActionState["submittedValues"]>["roomTypes"] | undefined,
  savedRoomTypes: OwnerPropertyFormData["roomTypes"] | undefined,
) {
  const submittedCount =
    submittedRoomTypes?.filter((roomType) => roomType.sharingType || roomType.monthlyRent).length ??
    0;
  const savedCount =
    savedRoomTypes?.filter((roomType) => roomType.sharingType || roomType.monthlyRentNumber !== null)
      .length ?? 0;

  return Math.min(maxRoomTypeRows, Math.max(1, submittedCount, savedCount));
}

export function OwnerPropertyForm({
  mode,
  property,
  amenities,
  cityOptions = [],
  imageLimit = 10,
  maxImageSizeMb = 5,
  extraFields,
  action,
}: OwnerPropertyFormProps) {
  const [state, formAction] = useActionState(action, initialState);
  const imageUploadLimit = imageLimit;
  const maxImageSizeBytes = maxImageSizeMb * 1024 * 1024;
  const [imageUploadError, setImageUploadError] = useState("");
  const [selectedImageFileNames, setSelectedImageFileNames] = useState<string[]>([]);
  const formRef = useRef<HTMLFormElement>(null);
  const submittedValues = state.submittedValues;
  const fieldErrorSummary = getFieldErrorSummary(state.fieldErrors);
  const initialCity =
    (typeof submittedValues?.city === "string" && submittedValues.city.length > 0
      ? submittedValues.city
      : property?.city) ??
    cityOptions[0]?.city ??
    "Hyderabad";
  const [selectedCity, setSelectedCity] = useState(initialCity);
  const [visibleRoomTypeCount, setVisibleRoomTypeCount] = useState(() =>
    getInitialRoomTypeCount(submittedValues?.roomTypes, property?.roomTypes),
  );
  const [managedImages, setManagedImages] = useState<ManagedImage[]>(() => {
    const sourceImages = submittedValues?.images ?? property?.images ?? [];

    return sourceImages
      .map((image, index) => ({
        key: `${image.url || "image"}-${index}`,
        url: image.url ?? "",
        altText: image.altText ?? "",
      }))
      .filter((image) => image.url.trim().length > 0)
      .slice(0, imageUploadLimit);
  });
  const selectedAmenityIds = new Set(submittedValues?.amenityIds ?? property?.amenityIds ?? []);
  const ruleValues = property?.ruleValues;
  const normalAmenities = amenities.filter(
    (amenity) => !serviceAmenitySlugs.has(amenity.name.toLowerCase().replace(/\s+/g, "-")),
  );
  const serviceAmenities = amenities.filter((amenity) =>
    serviceAmenitySlugs.has(amenity.name.toLowerCase().replace(/\s+/g, "-")),
  );
  const isApproved = property?.status === "APPROVED";
  const savedImageCount = managedImages.filter((image) => image.url.trim().length > 0).length;
  const imageSlotsLeft = Math.max(0, imageUploadLimit - savedImageCount);
  const effectiveCityOptions = useMemo(() => {
    if (!initialCity || cityOptions.some((option) => option.city === initialCity)) {
      return cityOptions;
    }

    return [
      {
        city: initialCity,
        state: null,
        localities: [],
      },
      ...cityOptions,
    ];
  }, [cityOptions, initialCity]);
  const selectedCityLocalities =
    effectiveCityOptions.find((option) => option.city === selectedCity)?.localities ?? [];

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

  const getRoomTypeValue = (index: number, key: "sharingType" | "monthlyRent") => {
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

  const updateManagedImage = (
    key: string,
    field: "url" | "altText",
    value: string,
  ) => {
    setManagedImages((images) =>
      images.map((image) =>
        image.key === key
          ? {
              ...image,
              [field]: value,
            }
          : image,
      ),
    );
  };

  const removeManagedImage = (key: string) => {
    setManagedImages((images) => images.filter((image) => image.key !== key));
  };

  const moveManagedImage = (index: number, direction: -1 | 1) => {
    setManagedImages((images) => {
      const nextIndex = index + direction;

      if (nextIndex < 0 || nextIndex >= images.length) {
        return images;
      }

      const updatedImages = [...images];
      const [image] = updatedImages.splice(index, 1);

      if (!image) {
        return images;
      }

      updatedImages.splice(nextIndex, 0, image);
      return updatedImages;
    });
  };

  const makeCoverImage = (index: number) => {
    if (index === 0) {
      return;
    }

    setManagedImages((images) => {
      const updatedImages = [...images];
      const [image] = updatedImages.splice(index, 1);

      return image ? [image, ...updatedImages] : images;
    });
  };

  const addImageUrlRow = () => {
    setManagedImages((images) => {
      if (images.length >= imageUploadLimit) {
        return images;
      }

      return [
        ...images,
        {
          key: `manual-${Date.now()}-${images.length}`,
          url: "",
          altText: "",
        },
      ];
    });
  };

  const addRoomTypeRow = () => {
    setVisibleRoomTypeCount((count) => Math.min(maxRoomTypeRows, count + 1));
  };

  return (
    <form ref={formRef} action={formAction} className="grid gap-6 pb-24 md:pb-0">
      {extraFields}

      <nav className="sticky top-[4.25rem] z-20 -mx-4 flex gap-2 overflow-x-auto border-y bg-slate-50/95 px-4 py-2 backdrop-blur [scrollbar-width:none] md:hidden [&::-webkit-scrollbar]:hidden">
        {propertyFormSections.map((section) => (
          <a
            key={section.id}
            href={`#${section.id}`}
            className="inline-flex h-9 shrink-0 items-center rounded-full border bg-white px-3 text-xs font-semibold text-slate-700 shadow-sm"
          >
            {section.label}
          </a>
        ))}
      </nav>

      {fieldErrorSummary.length > 0 ? (
        <section className="grid gap-3 rounded-lg border border-rose-200 bg-rose-50 p-4 text-rose-950">
          <div>
            <h2 className="font-semibold">Please fix these details</h2>
            <p className="mt-1 text-sm text-rose-800">
              Your entered data is still here. Update the highlighted items and submit again.
            </p>
          </div>
          <ul className="grid gap-2 text-sm">
            {fieldErrorSummary.map((error) => (
              <li key={error.field} className="rounded-md bg-white/70 px-3 py-2">
                <span className="font-semibold">{error.label}:</span> {error.message}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <FormSection id="basic-info" title="Basic info">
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
            {effectiveCityOptions.length > 0 ? (
              <select
                name="city"
                value={selectedCity}
                onChange={(event) => setSelectedCity(event.currentTarget.value)}
                className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
              >
                {effectiveCityOptions.map((option) => (
                  <option key={option.city} value={option.city}>
                    {option.state ? `${option.city}, ${option.state}` : option.city}
                  </option>
                ))}
              </select>
            ) : (
              <input
                name="city"
                defaultValue={getTextValue("city", property?.city ?? "Hyderabad")}
                className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
              />
            )}
            <FieldError message={state.fieldErrors?.city} />
          </label>

          <label className="grid gap-2 text-sm">
            <span className="font-medium">Locality</span>
            <input
              name="locality"
              list={selectedCityLocalities.length > 0 ? "property-locality-options" : undefined}
              defaultValue={getTextValue("locality", property?.locality)}
              className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
            />
            {selectedCityLocalities.length > 0 ? (
              <datalist id="property-locality-options">
                {selectedCityLocalities.map((locality) => (
                  <option key={locality} value={locality} />
                ))}
              </datalist>
            ) : null}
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

      <FormSection id="pricing" title="Pricing and charges">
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
            <span className="font-medium">Available rooms / slots</span>
            <input
              name="availableRooms"
              type="number"
              min="0"
              defaultValue={getTextValue("availableRooms", property?.availableBeds)}
              placeholder="Example: 4"
              className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
            />
            <span className="text-xs text-muted-foreground">
              Update this whenever rooms become available or get booked.
            </span>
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

      <FormSection id="food-menu" title="Food menu">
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

      <FormSection id="amenities" title="Amenities">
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

      <FormSection id="services" title="Services">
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

      <FormSection id="rules" title="Rules">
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

      <FormSection id="room-types" title="Room types">
        <div className="grid gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3 rounded-lg border bg-muted/30 p-3">
            <div>
              <p className="text-sm font-semibold">Add only the room types you offer</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Example: Single, Double, Triple. Keep unused rows hidden to make the form shorter.
              </p>
            </div>
            <button
              type="button"
              onClick={addRoomTypeRow}
              disabled={visibleRoomTypeCount >= maxRoomTypeRows}
              className="h-9 rounded-md border bg-background px-3 text-sm font-medium hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
            >
              Add room type
            </button>
          </div>

          {Array.from({ length: maxRoomTypeRows }, (_, index) => {
            const isVisible = index < visibleRoomTypeCount;

            return (
              <div
                key={index}
                className={isVisible ? "grid gap-4 rounded-lg border bg-background p-4" : "hidden"}
              >
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-sm font-semibold">
                    {index === 0 ? "Primary room type" : `Room type ${index + 1}`}
                  </h3>
                  {index === 0 ? (
                    <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                      Add at least one
                    </span>
                  ) : null}
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <label className="grid min-w-0 gap-2 text-sm">
                    <span className="font-medium">Sharing</span>
                    <select
                      name={`roomTypes.${index}.sharingType`}
                      defaultValue={getRoomTypeValue(index, "sharingType")}
                      className="h-10 w-full rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
                    >
                      <option value="">Select</option>
                      {sharingTypeOptions.map((option) => (
                        <option key={option} value={option}>
                          {sharingTypeLabels[option]}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="grid min-w-0 gap-2 text-sm">
                    <span className="font-medium">Monthly rent</span>
                    <input
                      name={`roomTypes.${index}.monthlyRent`}
                      type="number"
                      min="0"
                      defaultValue={getRoomTypeValue(index, "monthlyRent")}
                      className="h-10 w-full rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
                    />
                  </label>
                </div>
              </div>
            );
          })}
          <p className="text-xs text-muted-foreground">
            Showing {visibleRoomTypeCount} of {maxRoomTypeRows} possible room type rows.
          </p>
        </div>
      </FormSection>

      <FormSection id="images" title="Images">
        {Array.from({ length: imageUploadLimit }, (_, index) => {
          const image = managedImages[index];

          return (
            <div key={`image-fields-${index}`} className="hidden">
              <input
                type="hidden"
                name={`images.${index}.url`}
                value={image?.url ?? ""}
                readOnly
              />
              <input
                type="hidden"
                name={`images.${index}.altText`}
                value={image?.altText ?? ""}
                readOnly
              />
            </div>
          );
        })}

        <div className="flex flex-wrap items-start justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            Upload or paste up to {imageUploadLimit} property photos. The first image below is used as the cover photo.
          </p>
          <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
            {savedImageCount} saved / {imageUploadLimit} total
          </span>
        </div>

        <label className="grid gap-2 rounded-md border border-dashed p-4 text-sm">
          <span className="font-medium">Upload property photos</span>
          <input
            type="file"
            name="imageFiles"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={(event) => {
              const selectedFiles = Array.from(event.currentTarget.files ?? []);
              const error = validateSelectedImages(event.currentTarget.files);
              setImageUploadError(error);

              if (error) {
                event.currentTarget.value = "";
                setSelectedImageFileNames([]);
                return;
              }

              setSelectedImageFileNames(selectedFiles.map((file) => file.name));
            }}
            className="text-sm file:mr-4 file:h-9 file:rounded-md file:border-0 file:bg-primary file:px-4 file:text-sm file:font-medium file:text-primary-foreground"
          />
          <span className="text-xs text-muted-foreground">
            {imageSlotsLeft} upload slots left. Each image should be {maxImageSizeMb} MB or smaller.
          </span>
          <FieldError message={imageUploadError} />
        </label>

        {selectedImageFileNames.length > 0 ? (
          <div className="rounded-md border bg-muted/30 p-3 text-sm">
            <p className="font-medium">Selected for upload after saving</p>
            <ul className="mt-2 grid gap-1 text-muted-foreground">
              {selectedImageFileNames.map((fileName) => (
                <li key={fileName}>{fileName}</li>
              ))}
            </ul>
          </div>
        ) : null}

        <div className="grid gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-semibold">Saved image order</h3>
            <button
              type="button"
              onClick={addImageUrlRow}
              disabled={managedImages.length >= imageUploadLimit}
              className="h-9 rounded-md border px-3 text-sm font-medium hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
            >
              Add image URL
            </button>
          </div>

          {managedImages.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2">
              {managedImages.map((image, index) => {
                const hasPreview = image.url.trim().length > 0;

                return (
                  <div key={image.key} className="grid gap-3 rounded-lg border bg-background p-3">
                    <div className="relative overflow-hidden rounded-md border bg-muted">
                      {hasPreview ? (
                        <div
                          className="h-40 bg-cover bg-center"
                          style={{ backgroundImage: `url(${image.url})` }}
                        />
                      ) : (
                        <div className="grid h-40 place-items-center text-sm text-muted-foreground">
                          Paste an image URL to preview it
                        </div>
                      )}
                      {index === 0 ? (
                        <span className="absolute left-3 top-3 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground shadow-sm">
                          Cover
                        </span>
                      ) : null}
                    </div>

                    <div className="grid gap-2">
                      <input
                        value={image.url}
                        onChange={(event) =>
                          updateManagedImage(image.key, "url", event.currentTarget.value)
                        }
                        placeholder="Image URL"
                        className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
                      />
                      <input
                        value={image.altText}
                        onChange={(event) =>
                          updateManagedImage(image.key, "altText", event.currentTarget.value)
                        }
                        placeholder="Alt text"
                        className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
                      />
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => makeCoverImage(index)}
                        disabled={index === 0}
                        className="h-9 rounded-md border px-3 text-xs font-medium hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Make cover
                      </button>
                      <button
                        type="button"
                        onClick={() => moveManagedImage(index, -1)}
                        disabled={index === 0}
                        className="h-9 rounded-md border px-3 text-xs font-medium hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Move up
                      </button>
                      <button
                        type="button"
                        onClick={() => moveManagedImage(index, 1)}
                        disabled={index === managedImages.length - 1}
                        className="h-9 rounded-md border px-3 text-xs font-medium hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Move down
                      </button>
                      <button
                        type="button"
                        onClick={() => removeManagedImage(image.key)}
                        className="h-9 rounded-md border border-destructive/30 px-3 text-xs font-medium text-destructive hover:bg-destructive/10"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-md border bg-muted/20 p-4 text-sm text-muted-foreground">
              No saved images yet. Upload photos or add image URLs.
            </div>
          )}
        </div>
      </FormSection>

      {state.message ? (
        <p className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          {state.message}
        </p>
      ) : null}

      <div className="hidden flex-wrap items-center gap-3 md:flex">
        <SubmitButton intent="draft">
          {isApproved ? "Save changes" : "Save draft"}
        </SubmitButton>
        {!isApproved ? (
          <SubmitButton intent="review">
            {mode === "create" ? "Submit for review" : "Resubmit for review"}
          </SubmitButton>
        ) : null}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-2 gap-3 border-t bg-background/95 p-3 shadow-[0_-10px_30px_rgba(15,23,42,0.12)] backdrop-blur md:hidden">
        <SubmitButton intent="draft">
          {isApproved ? "Save changes" : "Save draft"}
        </SubmitButton>
        {!isApproved ? (
          <SubmitButton intent="review">
            {mode === "create" ? "Submit review" : "Resubmit"}
          </SubmitButton>
        ) : (
          <a
            href="#basic-info"
            className="inline-flex h-10 items-center justify-center rounded-md border px-4 text-sm font-medium"
          >
            Top
          </a>
        )}
      </div>
    </form>
  );
}
