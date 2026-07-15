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
  [["wifi", "wi-fi", "internet"], Wifi, "bg-sky-50 text-sky-700 border-sky-100"],
  [["wash", "laundry"], WashingMachine, "bg-cyan-50 text-cyan-700 border-cyan-100"],
  [["bed"], BedDouble, "bg-violet-50 text-violet-700 border-violet-100"],
  [["bath", "washroom"], Bath, "bg-emerald-50 text-emerald-700 border-emerald-100"],
  [["fridge", "refrigerator"], Refrigerator, "bg-blue-50 text-blue-700 border-blue-100"],
  [["tv", "television"], Monitor, "bg-indigo-50 text-indigo-700 border-indigo-100"],
  [["study", "table", "chair"], Table2, "bg-amber-50 text-amber-700 border-amber-100"],
  [["security", "cctv"], ShieldCheck, "bg-green-50 text-green-700 border-green-100"],
  [["gym"], Dumbbell, "bg-rose-50 text-rose-700 border-rose-100"],
  [["meal", "food", "cafeteria", "breakfast", "lunch", "dinner"], Utensils, "bg-orange-50 text-orange-700 border-orange-100"],
  [["housekeeping", "clean"], Sparkles, "bg-fuchsia-50 text-fuchsia-700 border-fuchsia-100"],
  [["work"], BriefcaseBusiness, "bg-slate-50 text-slate-700 border-slate-200"],
  [["game"], Gamepad2, "bg-purple-50 text-purple-700 border-purple-100"],
  [["parking"], Car, "bg-lime-50 text-lime-700 border-lime-100"],
  [["terrace", "building", "lift"], Building2, "bg-stone-50 text-stone-700 border-stone-200"],
  [["cloth", "shirt"], Shirt, "bg-teal-50 text-teal-700 border-teal-100"],
];

function getAmenityVisual(name: string, slug: string) {
  const searchable = `${name} ${slug}`.toLowerCase();
  const match = amenityIconMap.find(([keywords]) =>
    keywords.some((keyword) => searchable.includes(keyword)),
  );

  return match
    ? { Icon: match[1], tone: match[2] }
    : { Icon: Sparkles, tone: "bg-secondary text-foreground border-border" };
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
    <div className="flex flex-wrap gap-2.5">
      {amenities.map((amenity) => {
        const { Icon, tone } = getAmenityVisual(amenity.name, amenity.slug);

        return (
          <span
            key={amenity.id}
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-2 text-sm font-medium ${tone}`}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            {amenity.name}
          </span>
        );
      })}
    </div>
  );
}
