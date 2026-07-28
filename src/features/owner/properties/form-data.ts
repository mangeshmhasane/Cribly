import { foodMenuDays, foodMenuMeals } from "@/features/properties/food-menu";
import { ownerPropertySchema, type OwnerPropertyInput } from "./validation";

const ROOM_TYPE_ROWS = 5;
export const IMAGE_UPLOAD_LIMIT = 10;

function getText(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function getBoolean(formData: FormData, key: string) {
  return formData.get(key) === "true";
}

function getImageRowCount(formData: FormData) {
  const imageIndexes = Array.from(formData.keys())
    .map((key) => key.match(/^images\.(\d+)\.(url|altText)$/)?.[1])
    .filter((value): value is string => value !== undefined)
    .map((value) => Number(value))
    .filter(Number.isInteger);

  if (imageIndexes.length === 0) {
    return IMAGE_UPLOAD_LIMIT;
  }

  return Math.max(IMAGE_UPLOAD_LIMIT, Math.max(...imageIndexes) + 1);
}

export function buildOwnerPropertyFormValues(formData: FormData) {
  const roomTypes = Array.from({ length: ROOM_TYPE_ROWS }, (_, index) => ({
    sharingType: getText(formData, `roomTypes.${index}.sharingType`),
    monthlyRent: getText(formData, `roomTypes.${index}.monthlyRent`),
  }));

  const images = Array.from({ length: getImageRowCount(formData) }, (_, index) => ({
    url: getText(formData, `images.${index}.url`),
    altText: getText(formData, `images.${index}.altText`),
  }));

  const mealTimes = Object.fromEntries(
    foodMenuMeals.map((meal) => [meal.key, getText(formData, `foodMenuTimes.${meal.key}`)]),
  );

  const foodMenu = Object.fromEntries(
    foodMenuDays.map((day) => [
      day.key,
      Object.fromEntries(
        foodMenuMeals.map((meal) => [
          meal.key,
          {
            time: mealTimes[meal.key],
            items: getText(formData, `foodMenu.${day.key}.${meal.key}.items`),
          },
        ]),
      ),
    ]),
  );

  return {
    intent: getText(formData, "intent") || "draft",
    title: getText(formData, "title"),
    description: getText(formData, "description"),
    city: getText(formData, "city"),
    locality: getText(formData, "locality"),
    address: getText(formData, "address"),
    landmark: getText(formData, "landmark"),
    nearbyLocationNote: getText(formData, "nearbyLocationNote"),
    pincode: getText(formData, "pincode"),
    propertyType: getText(formData, "propertyType"),
    genderAllowed: getText(formData, "genderAllowed"),
    contactName: getText(formData, "contactName"),
    contactPhone: getText(formData, "contactPhone"),
    depositAmount: getText(formData, "depositAmount"),
    maintenanceAmount: getText(formData, "maintenanceAmount"),
    availableRooms: getText(formData, "availableRooms"),
    electricityChargeType: getText(formData, "electricityChargeType"),
    foodChargeType: getText(formData, "foodChargeType"),
    noticePeriodDays: getText(formData, "noticePeriodDays"),
    lockInPeriodDays: getText(formData, "lockInPeriodDays"),
    amenityIds: formData
      .getAll("amenityIds")
      .filter((value): value is string => typeof value === "string"),
    curfewTime: getText(formData, "curfewTime"),
    unmarriedCoupleAllowed: getBoolean(formData, "unmarriedCoupleAllowed"),
    visitorsAllowed: getBoolean(formData, "visitorsAllowed"),
    guestsAllowed: getBoolean(formData, "guestsAllowed"),
    smokingAllowed: getBoolean(formData, "smokingAllowed"),
    drinkingAllowed: getBoolean(formData, "drinkingAllowed"),
    petsAllowed: getBoolean(formData, "petsAllowed"),
    outsidersAllowed: getBoolean(formData, "outsidersAllowed"),
    additionalRules: getText(formData, "additionalRules"),
    foodMenu,
    roomTypes,
    images,
  };
}

export type OwnerPropertyFormValues = ReturnType<typeof buildOwnerPropertyFormValues>;

export function parseOwnerPropertyFormData(formData: FormData) {
  return ownerPropertySchema.safeParse(buildOwnerPropertyFormValues(formData));
}

export function getCleanRoomTypes(input: OwnerPropertyInput) {
  return input.roomTypes
    .filter((roomType) => roomType.sharingType !== "" && roomType.monthlyRent !== undefined)
    .map((roomType) => ({
      ...roomType,
      sharingType: roomType.sharingType as Exclude<typeof roomType.sharingType, "">,
      monthlyRent: roomType.monthlyRent as number,
    }));
}

export function getCleanImages(input: OwnerPropertyInput) {
  return input.images
    .filter((image) => image.url !== undefined)
    .map((image) => ({
      ...image,
      url: image.url as string,
    }));
}
