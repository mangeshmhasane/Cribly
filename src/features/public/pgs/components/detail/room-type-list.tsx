import { BedDouble } from "lucide-react";
import { formatInr } from "@/lib/format";
import type { PropertyDetailData } from "../../detail-queries";
import { sharingTypeLabels, type SharingTypeFilter } from "../../search-params";

type RoomTypeListProps = {
  roomTypes: PropertyDetailData["roomTypes"];
};

function getSharingLabel(value: string) {
  return sharingTypeLabels[value as SharingTypeFilter] ?? value;
}

export function RoomTypeList({ roomTypes }: RoomTypeListProps) {
  if (roomTypes.length === 0) {
    return (
      <div className="rounded-lg border bg-card p-4 text-sm text-muted-foreground">
        Room type pricing is not listed yet.
      </div>
    );
  }

  return (
    <div className="grid gap-3">
      {roomTypes.map((roomType) => (
        <div
          key={roomType.id}
          className="overflow-hidden rounded-lg border bg-card shadow-sm transition hover:border-primary/40"
        >
          <div className="grid gap-3 p-3 sm:p-4 md:grid-cols-[minmax(0,1fr)_220px] md:items-center">
            <div>
              <div className="flex items-center gap-3">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary sm:h-10 sm:w-10">
                  <BedDouble className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-base font-semibold sm:text-lg">
                    {roomType.displayName ?? getSharingLabel(roomType.sharingType)}
                  </h3>
                  <p className="mt-1 text-sm text-muted-foreground">Room type pricing</p>
                </div>
              </div>
            </div>

            <div className="rounded-lg bg-gradient-to-br from-orange-50 to-rose-50 p-3 sm:p-4 md:text-right">
              <p className="text-xs font-medium uppercase tracking-normal text-muted-foreground">
                Monthly rent
              </p>
              <p className="mt-1 text-xl font-semibold sm:text-2xl">
                {roomType.monthlyRentNumber !== null
                  ? formatInr(roomType.monthlyRentNumber)
                  : "On request"}
              </p>
              <p className="mt-2 text-xs text-muted-foreground">
                Deposit:{" "}
                {roomType.depositAmountNumber !== null
                  ? formatInr(roomType.depositAmountNumber)
                  : "Not listed"}
              </p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
