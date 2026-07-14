import type { PropertyDetailData } from "../../detail-queries";

type AmenityListProps = {
  amenities: PropertyDetailData["amenities"];
  emptyMessage?: string;
};

export function AmenityList({
  amenities,
  emptyMessage = "Amenities are not listed yet.",
}: AmenityListProps) {
  if (amenities.length === 0) {
    return (
      <div className="rounded-lg border bg-card p-4 text-sm text-muted-foreground">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      {amenities.map((amenity) => (
        <span key={amenity.id} className="rounded-md border bg-card px-3 py-2 text-sm">
          {amenity.name}
        </span>
      ))}
    </div>
  );
}
