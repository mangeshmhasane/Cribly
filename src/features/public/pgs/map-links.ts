type PropertyLocationInput = {
  title?: string | null;
  address?: string | null;
  landmark?: string | null;
  locality?: string | null;
  city?: string | null;
  latitude?: number | null;
  longitude?: number | null;
};

function isFiniteCoordinate(value: number | null | undefined) {
  return typeof value === "number" && Number.isFinite(value);
}

export function buildPropertyLocationQuery(property: PropertyLocationInput) {
  return [
    property.title,
    property.address,
    property.landmark,
    property.locality,
    property.city,
  ]
    .filter(Boolean)
    .join(", ");
}

export function buildGoogleMapsUrl(property: PropertyLocationInput) {
  if (isFiniteCoordinate(property.latitude) && isFiniteCoordinate(property.longitude)) {
    return `https://www.google.com/maps/search/?api=1&query=${property.latitude},${property.longitude}`;
  }

  const query = buildPropertyLocationQuery(property);

  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}
