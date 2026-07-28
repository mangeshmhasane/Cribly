import { AlertCircle, CheckCircle2, Clock3, Inbox, LifeBuoy, Mail } from "lucide-react";
import { CommandHero, MetricCard, SectionCard } from "@/features/admin/components/command-center";
import { SupportTicketList } from "@/features/support/components/support-ticket-list";
import { getAdminSupportTicketsData, type AdminSupportFilters } from "@/features/support/queries";
import { getSupportSlaState } from "@/features/support/support-sla";
import {
  supportEmail,
  supportTicketCategories,
  supportTicketCategoryLabels,
  supportTicketPriorities,
  supportTicketPriorityLabels,
  supportTicketStatuses,
  supportTicketStatusLabels,
} from "@/features/support/support-labels";

type AdminSupportPageProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

async function getFilters(searchParams?: AdminSupportPageProps["searchParams"]): Promise<AdminSupportFilters> {
  const params = searchParams ? await searchParams : {};
  const status = firstParam(params.status);
  const priority = firstParam(params.priority);
  const category = firstParam(params.category);
  const assigned = firstParam(params.assigned);

  return {
    q: firstParam(params.q),
    status: supportTicketStatuses.includes(status as never) ? status as AdminSupportFilters["status"] : "ALL",
    priority: supportTicketPriorities.includes(priority as never) ? priority as AdminSupportFilters["priority"] : "ALL",
    category: supportTicketCategories.includes(category as never) ? category as AdminSupportFilters["category"] : "ALL",
    assigned: assigned === "ME" || assigned === "UNASSIGNED" ? assigned : "ALL",
  };
}

export default async function AdminSupportPage({ searchParams }: AdminSupportPageProps) {
  const filters = await getFilters(searchParams);
  const data = await getAdminSupportTicketsData(filters);

  if (!data) {
    return (
      <CommandHero
        eyebrow="Admin"
        title="Support"
        description="No active admin session found."
      />
    );
  }

  const overdueTickets = data.tickets.filter((ticket) => (
    getSupportSlaState(ticket.priority, ticket.status, ticket.updatedAt).label === "Overdue"
  )).length;
  const dueSoonTickets = data.tickets.filter((ticket) => (
    getSupportSlaState(ticket.priority, ticket.status, ticket.updatedAt).label === "Due soon"
  )).length;

  return (
    <div className="grid gap-6">
      <CommandHero
        eyebrow="Resolution desk"
        title="Support Tickets"
        description={`Manage user and owner issues across listings, KYC, leads, packages, payments, safety, and technical support. Public support email: ${supportEmail}.`}
      >
        <div className="grid gap-3 rounded-lg bg-white p-4 text-slate-950 sm:grid-cols-3">
          <div className="flex items-center gap-3 rounded-md border p-3">
            <Mail className="h-5 w-5 text-blue-600" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold">Support mailbox</p>
              <p className="text-xs text-muted-foreground">{supportEmail}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-md border p-3">
            <Clock3 className="h-5 w-5 text-amber-600" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold">SLA watch</p>
              <p className="text-xs text-muted-foreground">{overdueTickets} overdue, {dueSoonTickets} due soon</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-md border p-3">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold">Workflow</p>
              <p className="text-xs text-muted-foreground">Assign, reply, note, resolve</p>
            </div>
          </div>
        </div>
      </CommandHero>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Total tickets" value={data.stats.total} helper="Latest loaded queue" icon={LifeBuoy} tone="blue" />
        <MetricCard label="Open work" value={data.stats.open} helper="Open or in progress" icon={Inbox} tone="amber" />
        <MetricCard label="Urgent" value={data.stats.urgent} helper="High-risk queue" icon={AlertCircle} tone={data.stats.urgent > 0 ? "rose" : "slate"} />
        <MetricCard label="Overdue" value={overdueTickets} helper="Needs admin attention" icon={Clock3} tone={overdueTickets > 0 ? "rose" : "slate"} />
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <SectionCard title="Triage" description="Assign every new ticket to an admin and set priority based on customer impact.">
          <p className="text-sm text-muted-foreground">Owner KYC, payment, safety, and callback issues should not stay unassigned.</p>
        </SectionCard>
        <SectionCard title="SLA Targets" description="Urgent 2h, High 8h, Medium 24h, Low 48h.">
          <p className="text-sm text-muted-foreground">SLA pauses when CRIBLY is waiting on the user or owner.</p>
        </SectionCard>
        <SectionCard title="Resolution" description="Use public replies for customers and internal notes for admin-only context.">
          <p className="text-sm text-muted-foreground">Close only after the issue is solved or the requester confirms completion.</p>
        </SectionCard>
      </section>

      <SectionCard
        title="Support queue"
        description="Open each ticket to assign an admin, change priority/status, send replies, or add internal notes."
      >
        <form className="mb-4 grid gap-3 rounded-lg border bg-background p-3 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1fr_auto]">
          <input
            name="q"
            defaultValue={filters.q ?? ""}
            placeholder="Search ticket, owner, user, phone..."
            className="h-10 rounded-md border bg-card px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
          <select name="status" defaultValue={filters.status ?? "ALL"} className="h-10 rounded-md border bg-card px-3 text-sm">
            <option value="ALL">All statuses</option>
            {supportTicketStatuses.map((status) => (
              <option key={status} value={status}>{supportTicketStatusLabels[status]}</option>
            ))}
          </select>
          <select name="priority" defaultValue={filters.priority ?? "ALL"} className="h-10 rounded-md border bg-card px-3 text-sm">
            <option value="ALL">All priorities</option>
            {supportTicketPriorities.map((priority) => (
              <option key={priority} value={priority}>{supportTicketPriorityLabels[priority]}</option>
            ))}
          </select>
          <select name="category" defaultValue={filters.category ?? "ALL"} className="h-10 rounded-md border bg-card px-3 text-sm">
            <option value="ALL">All categories</option>
            {supportTicketCategories.map((category) => (
              <option key={category} value={category}>{supportTicketCategoryLabels[category]}</option>
            ))}
          </select>
          <select name="assigned" defaultValue={filters.assigned ?? "ALL"} className="h-10 rounded-md border bg-card px-3 text-sm">
            <option value="ALL">All assignees</option>
            <option value="ME">Assigned to me</option>
            <option value="UNASSIGNED">Unassigned</option>
          </select>
          <button type="submit" className="h-10 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90">
            Filter
          </button>
        </form>
        <SupportTicketList tickets={data.tickets} baseHref="/admin/modules/support" />
      </SectionCard>
    </div>
  );
}
