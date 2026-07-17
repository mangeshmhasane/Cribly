import { CalendarCheck, Clock3, UserCheck, XCircle } from "lucide-react";
import { CommandHero, MetricCard, ProgressRow, SectionCard } from "@/features/admin/components/command-center";
import { getOwnerVisitBookingsPageData } from "@/features/owner/portal/queries";
import { formatDate } from "@/lib/format";

function label(value: string) {
  return value.replaceAll("_", " ");
}

function countStatus(rows: Array<{ status: string; count: number }>, status: string) {
  return rows.find((row) => row.status === status)?.count ?? 0;
}

export default async function OwnerBookingsPage() {
  const data = await getOwnerVisitBookingsPageData();

  if (!data) {
    return <CommandHero eyebrow="Owner portal" title="Bookings / Visits" description="No owner profile is available." />;
  }

  const total = data.visits.length;

  return (
    <div className="grid gap-6">
      <CommandHero
        eyebrow="Owner portal"
        title="Bookings / Visits"
        description="Track site visits, confirmations, completions, and no-shows across your properties."
      >
        <div className="grid gap-4 rounded-lg bg-white p-4 text-slate-950 md:grid-cols-3">
          {data.statusCounts.map((row) => (
            <ProgressRow key={row.status} label={label(row.status)} value={row.count} total={Math.max(total, 1)} />
          ))}
        </div>
      </CommandHero>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Total visits" value={total} helper="All visit records" icon={CalendarCheck} tone="blue" />
        <MetricCard label="Requested" value={countStatus(data.statusCounts, "REQUESTED")} helper="Needs confirmation" icon={Clock3} tone="amber" />
        <MetricCard label="Completed" value={countStatus(data.statusCounts, "COMPLETED")} helper="Visit done" icon={UserCheck} tone="emerald" />
        <MetricCard label="No show" value={countStatus(data.statusCounts, "NO_SHOW")} helper="Missed visits" icon={XCircle} tone="rose" />
      </section>

      <SectionCard title="Visit schedule" description="Recent visit requests and booking outcomes.">
        <div className="overflow-hidden rounded-md border">
          <table className="w-full border-collapse text-sm">
            <thead className="bg-muted text-left">
              <tr>
                <th className="px-4 py-3 font-medium">Seeker</th>
                <th className="px-4 py-3 font-medium">Property</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Preferred date</th>
              </tr>
            </thead>
            <tbody>
              {data.visits.map((visit) => (
                <tr key={visit.id} className="border-t">
                  <td className="px-4 py-3">
                    <p className="font-medium">{visit.name}</p>
                    <p className="text-muted-foreground">{visit.phone}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p>{visit.property.title}</p>
                    <p className="text-muted-foreground">{visit.property.locality}, {visit.property.city}</p>
                  </td>
                  <td className="px-4 py-3">{label(visit.status)}</td>
                  <td className="px-4 py-3">{visit.preferredAt ? formatDate(visit.preferredAt) : formatDate(visit.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}
