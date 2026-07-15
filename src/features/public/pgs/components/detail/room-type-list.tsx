import { Bath, BedDouble, Snowflake } from "lucide-react";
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
          <div className="grid gap-4 p-4 md:grid-cols-[minmax(0,1fr)_220px] md:items-center">
            <div>
              <div className="flex items-center gap-3">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <BedDouble className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-lg font-semibold">
                    {roomType.displayName ?? getSharingLabel(roomType.sharingType)}
                  </h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {roomType.availableBeds !== null
                      ? `${roomType.availableBeds} beds available`
                      : "Availability not listed"}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2 text-xs">
                {roomType.hasAc ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-3 py-1 font-medium text-sky-700">
                    <Snowflake className="h-3.5 w-3.5" aria-hidden="true" />
                    AC
                  </span>
                ) : null}
                {roomType.hasAttachedBath ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 font-medium text-emerald-700">
                    <Bath className="h-3.5 w-3.5" aria-hidden="true" />
                    Attached bath
                  </span>
                ) : null}
                {roomType.totalBeds !== null ? (
                  <span className="rounded-full bg-secondary px-3 py-1 font-medium">
                    {roomType.totalBeds} total beds
                  </span>
                ) : null}
              </div>
            </div>

            <div className="rounded-lg bg-gradient-to-br from-orange-50 to-rose-50 p-4 md:text-right">
              <p className="text-xs font-medium uppercase tracking-normal text-muted-foreground">
                Monthly rent
              </p>
              <p className="mt-1 text-2xl font-semibold">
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
