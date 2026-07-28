import { formatDate } from "@/lib/format";
import type { AdminPropertyTimelineItem } from "../queries";

type AdminPropertyTimelineProps = {
  timeline: AdminPropertyTimelineItem[];
};

function formatAction(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function getAdminName(item: AdminPropertyTimelineItem) {
  return item.adminUser?.name ?? item.adminUser?.email ?? "System";
}

function getMetadataNote(metadata: unknown) {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) {
    return null;
  }

  const source = metadata as Record<string, unknown>;
  const note = source.note ?? source.suggestedCorrectionNote;

  return typeof note === "string" && note.length > 0 ? note : null;
}

export function AdminPropertyTimeline({ timeline }: AdminPropertyTimelineProps) {
  return (
    <section className="grid gap-4 rounded-lg border bg-card p-4">
      <div>
        <h2 className="text-lg font-semibold">Approval timeline</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Moderation decisions and important status changes for this property.
        </p>
      </div>

      {timeline.length > 0 ? (
        <div className="grid gap-4">
          {timeline.map((item) => {
            const note = getMetadataNote(item.metadata);

            return (
              <div key={item.id} className="relative grid gap-1 border-l-2 border-primary/30 pl-4">
                <span className="absolute -left-[7px] top-1 h-3 w-3 rounded-full bg-primary" />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-medium">{formatAction(item.action)}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatDate(item.createdAt)}{" "}
                    {new Intl.DateTimeFormat("en-IN", {
                      hour: "2-digit",
                      minute: "2-digit",
                    }).format(item.createdAt)}
                  </p>
                </div>
                <p className="text-sm text-muted-foreground">By {getAdminName(item)}</p>
                {note ? (
                  <p className="rounded-md bg-muted p-2 text-sm text-muted-foreground">
                    {note}
                  </p>
                ) : null}
              </div>
            );
          })}
        </div>
      ) : (
        <p className="rounded-md border bg-background p-4 text-sm text-muted-foreground">
          No moderation activity has been recorded yet.
        </p>
      )}
    </section>
  );
}
