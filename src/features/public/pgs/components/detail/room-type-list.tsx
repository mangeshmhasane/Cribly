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
        <div key={roomType.id} className="rounded-lg border bg-card p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="font-semibold">
                {roomType.displayName ?? getSharingLabel(roomType.sharingType)}
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {roomType.availableBeds !== null
                  ? `${roomType.availableBeds} beds available`
                  : "Availability not listed"}
              </p>
            </div>
            <div className="text-right">
              <p className="font-semibold">
                {roomType.monthlyRentNumber !== null
                  ? `${formatInr(roomType.monthlyRentNumber)} / month`
                  : "Price on request"}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Deposit:{" "}
                {roomType.depositAmountNumber !== null
                  ? formatInr(roomType.depositAmountNumber)
                  : "Not listed"}
              </p>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2 text-xs">
            {roomType.hasAc ? (
              <span className="rounded-md bg-secondary px-2 py-1">AC</span>
            ) : null}
            {roomType.hasAttachedBath ? (
              <span className="rounded-md bg-secondary px-2 py-1">Attached bath</span>
            ) : null}
            {roomType.totalBeds !== null ? (
              <span className="rounded-md bg-secondary px-2 py-1">
                {roomType.totalBeds} total beds
              </span>
            ) : null}
          </div>
        </div>
      ))}
    </div>
  );
}
