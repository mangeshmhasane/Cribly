export const propertyImageCategories = [
  "BUILDING",
  "ROOM",
  "WASHROOM",
  "FOOD",
  "COMMON_AREA",
  "EXTERIOR",
  "OTHER",
] as const;

export const propertyImageFocusPositions = [
  "CENTER",
  "TOP",
  "BOTTOM",
  "LEFT",
  "RIGHT",
] as const;

export type PropertyImageCategory = (typeof propertyImageCategories)[number];
export type PropertyImageFocusPosition = (typeof propertyImageFocusPositions)[number];

export const propertyImageCategoryLabels: Record<PropertyImageCategory, string> = {
  BUILDING: "Building",
  ROOM: "Room",
  WASHROOM: "Washroom",
  FOOD: "Food",
  COMMON_AREA: "Common area",
  EXTERIOR: "Exterior",
  OTHER: "Other",
};

export const propertyImageFocusLabels: Record<PropertyImageFocusPosition, string> = {
  CENTER: "Center",
  TOP: "Top",
  BOTTOM: "Bottom",
  LEFT: "Left",
  RIGHT: "Right",
};

export const propertyImageObjectPosition: Record<PropertyImageFocusPosition, string> = {
  CENTER: "center center",
  TOP: "center top",
  BOTTOM: "center bottom",
  LEFT: "left center",
  RIGHT: "right center",
};

export function normalizePropertyImageCategory(value: FormDataEntryValue | string | null | undefined) {
  return typeof value === "string" && propertyImageCategories.includes(value as PropertyImageCategory)
    ? (value as PropertyImageCategory)
    : null;
}

export function normalizePropertyImageFocus(value: FormDataEntryValue | string | null | undefined) {
  return typeof value === "string" && propertyImageFocusPositions.includes(value as PropertyImageFocusPosition)
    ? (value as PropertyImageFocusPosition)
    : "CENTER";
}

export function getPropertyImageObjectPosition(value: string | null | undefined) {
  const focus = normalizePropertyImageFocus(value);

  return propertyImageObjectPosition[focus];
}
