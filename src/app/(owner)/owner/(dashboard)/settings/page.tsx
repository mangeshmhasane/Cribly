import Link from "next/link";
import { Bell, LockKeyhole, Settings, ShieldCheck } from "lucide-react";
import { CommandHero, MetricCard, SectionCard } from "@/features/admin/components/command-center";
import { requireCurrentOwnerProfile } from "@/server/auth/current-owner";

export default async function OwnerSettingsPage() {
  const owner = await requireCurrentOwnerProfile();

  return (
    <div className="grid gap-6">
      <CommandHero
        eyebrow="Owner portal"
        title="Settings"
        description="Configure owner account preferences, support defaults, and package-controlled access."
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Account status" value={owner.verificationStatus.replaceAll("_", " ")} helper="Controlled by admin" icon={ShieldCheck} tone="emerald" />
        <MetricCard label="WhatsApp leads" value={owner.whatsappLeadAccess ? "On" : "Off"} helper="Package-controlled" icon={Bell} tone={owner.whatsappLeadAccess ? "emerald" : "slate"} />
        <MetricCard label="Lead export" value={owner.leadExportAccess ? "On" : "Off"} helper="Package-controlled" icon={LockKeyhole} tone={owner.leadExportAccess ? "emerald" : "slate"} />
        <MetricCard label="Property limit" value={owner.propertyLimit} helper="Admin-controlled" icon={Settings} tone="blue" />
      </section>

      <SectionCard title="Account controls" description="For MVP, sensitive settings are controlled by CRIBLY admin.">
        <div className="grid gap-3 md:grid-cols-3">
          <Link href="/owner/profile" className="rounded-lg border p-4 hover:border-primary/60">
            <p className="font-semibold">Profile & KYC</p>
            <p className="mt-1 text-sm text-muted-foreground">Update business documents and contact details.</p>
          </Link>
          <Link href="/owner/packages" className="rounded-lg border p-4 hover:border-primary/60">
            <p className="font-semibold">Plans & Revenue</p>
            <p className="mt-1 text-sm text-muted-foreground">Review plan ROI, request upgrades, and manage paid lead access.</p>
          </Link>
          <Link href="/owner/support" className="rounded-lg border p-4 hover:border-primary/60">
            <p className="font-semibold">Support</p>
            <p className="mt-1 text-sm text-muted-foreground">Get help from CRIBLY operations.</p>
          </Link>
        </div>
      </SectionCard>
    </div>
  );
}
