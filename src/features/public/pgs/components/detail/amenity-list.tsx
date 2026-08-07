import {
  Bath,
  BedDouble,
  BriefcaseBusiness,
  Building2,
  Car,
  Dumbbell,
  Gamepad2,
  Monitor,
  Refrigerator,
  Shirt,
  ShieldCheck,
  Sparkles,
  Table2,
  Utensils,
  WashingMachine,
  Wifi,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { PropertyDetailData } from "../../detail-queries";

type AmenityListProps = {
  amenities: PropertyDetailData["amenities"];
  emptyMessage?: string;
};

const amenityIconMap: Array<[string[], LucideIcon, string]> = [
  [["wifi", "wi-fi", "internet"], Wifi, "text-sky-600"],
  [["wash", "laundry"], WashingMachine, "text-cyan-600"],
  [["bed"], BedDouble, "text-violet-600"],
  [["bath", "washroom"], Bath, "text-emerald-600"],
  [["fridge", "refrigerator"], Refrigerator, "text-blue-600"],
  [["tv", "television"], Monitor, "text-indigo-600"],
  [["study", "table", "chair"], Table2, "text-amber-600"],
  [["security", "cctv"], ShieldCheck, "text-green-600"],
  [["gym"], Dumbbell, "text-rose-600"],
  [["meal", "food", "cafeteria", "breakfast", "lunch", "dinner"], Utensils, "text-orange-600"],
  [["housekeeping", "clean"], Sparkles, "text-fuchsia-600"],
  [["work"], BriefcaseBusiness, "text-slate-600"],
  [["game"], Gamepad2, "text-purple-600"],
  [["parking"], Car, "text-lime-600"],
  [["terrace", "building", "lift"], Building2, "text-stone-600"],
  [["cloth", "shirt"], Shirt, "text-teal-600"],
];

function getAmenityVisual(name: string, slug: string) {
  const searchable = `${name} ${slug}`.toLowerCase();
  const match = amenityIconMap.find(([keywords]) =>
    keywords.some((keyword) => searchable.includes(keyword)),
  );

  return match
    ? { Icon: match[1], tone: match[2] }
    : { Icon: Sparkles, tone: "text-primary" };
}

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
    <div className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-2 sm:gap-x-8 sm:gap-y-5 lg:grid-cols-4">
      {amenities.map((amenity) => {
        const { Icon, tone } = getAmenityVisual(amenity.name, amenity.slug);

        return (
          <div
            key={amenity.id}
            className="flex min-w-0 items-center gap-2 text-sm font-semibold text-foreground sm:gap-3"
          >
            <Icon className={`h-5 w-5 shrink-0 ${tone}`} aria-hidden="true" />
            <span className="truncate">{amenity.name}</span>
          </div>
        );
      })}
    </div>
  );
}
