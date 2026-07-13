import type { PropertyDetailData } from "../../detail-queries";

type AmenityListProps = {
  amenities: PropertyDetailData["amenities"];
};

export function AmenityList({ amenities }: AmenityListProps) {
  if (amenities.length === 0) {
    return (
      <div className="rounded-lg border bg-card p-4 text-sm text-muted-foreground">
        Amenities are not listed yet.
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
