import { Headphones, Inbox, LifeBuoy, Mail } from "lucide-react";
import { CommandHero, MetricCard } from "@/features/admin/components/command-center";
import { SupportTicketForm } from "@/features/support/components/support-ticket-form";
import { SupportTicketList } from "@/features/support/components/support-ticket-list";
import { createOwnerSupportTicket } from "@/features/support/actions";
import { getOwnerSupportTicketsData } from "@/features/support/queries";
import { supportEmail } from "@/features/support/support-labels";

export default async function OwnerSupportPage() {
  const data = await getOwnerSupportTicketsData();

  if (!data) {
    return (
      <CommandHero
        eyebrow="Owner portal"
        title="Support"
        description="No owner profile is available."
      />
    );
  }

  return (
    <div className="grid gap-6">
      <CommandHero
        eyebrow="Owner portal"
        title="Support"
        description={`Create and track tickets for listings, KYC, leads, payments, packages, and technical issues. Support email: ${supportEmail}.`}
      />

      <section className="grid gap-4 sm:grid-cols-3">
        <MetricCard label="Total tickets" value={data.stats.total} helper="Owner support history" icon={LifeBuoy} tone="blue" />
        <MetricCard label="Open" value={data.stats.open} helper="Needs follow-up" icon={Inbox} tone="amber" />
        <MetricCard label="Resolved" value={data.stats.resolved + data.stats.closed} helper="Completed" icon={Headphones} tone="emerald" />
      </section>

      <section className="grid gap-6 xl:grid-cols-[420px_1fr]">
        <SupportTicketForm action={createOwnerSupportTicket} audience="owner" />
        <div className="grid gap-3">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Mail className="h-4 w-4" aria-hidden="true" />
            {supportEmail}
          </div>
          <SupportTicketList tickets={data.tickets} baseHref="/owner/support" />
        </div>
      </section>
    </div>
  );
}
