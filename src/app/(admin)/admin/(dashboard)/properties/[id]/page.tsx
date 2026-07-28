import { notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { AdminPropertyDetailView } from "@/features/admin/properties/components/admin-property-detail";
import { AdminPropertyReviewChecklist } from "@/features/admin/properties/components/admin-property-review-checklist";
import { AdminPropertyReviewActions } from "@/features/admin/properties/components/admin-property-review-actions";
import { AdminPropertyTimeline } from "@/features/admin/properties/components/admin-property-timeline";
import {
  getAdminPropertyDetail,
  getAdminPropertyTimeline,
} from "@/features/admin/properties/queries";
import {
  buildPropertyCorrectionNote,
  getPropertyReviewChecklist,
  getPropertyReviewSummary,
} from "@/features/properties/review-checklist";
import { getCurrentAdminUser } from "@/server/auth/current-admin";

type AdminPropertyReviewPageProps = {
  params: Promise<{
    id: string;
  }>;
};

export default async function AdminPropertyReviewPage({
  params,
}: AdminPropertyReviewPageProps) {
  const { id } = await params;
  const admin = await getCurrentAdminUser();

  if (!admin) {
    return (
      <div className="grid gap-6">
        <PageHeader
          eyebrow="Admin dashboard"
          title="Review property"
          description="Admin access is required to moderate listings."
        />
        <div className="rounded-lg border bg-card p-6">
          <h2 className="text-lg font-semibold">Admin user required</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            No active admin user is available for this session.
          </p>
        </div>
      </div>
    );
  }

  const [property, timeline] = await Promise.all([
    getAdminPropertyDetail(id),
    getAdminPropertyTimeline(id),
  ]);

  if (!property) {
    notFound();
  }

  const reviewChecklist = getPropertyReviewChecklist(property);
  const reviewSummary = getPropertyReviewSummary(reviewChecklist);
  const suggestedCorrectionNote = buildPropertyCorrectionNote(reviewChecklist);

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Admin dashboard"
        title="Review property"
        description="Inspect listing details and record a moderation decision."
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <div className="grid gap-6">
          <AdminPropertyReviewChecklist property={property} />
          <AdminPropertyDetailView property={property} />
          <AdminPropertyTimeline timeline={timeline} />
        </div>
        <aside className="lg:sticky lg:top-6">
          <AdminPropertyReviewActions
            propertyId={property.id}
            isVerified={property.isVerified}
            isFeatured={property.isFeatured}
            status={property.status}
            canApprove={reviewSummary.canApprove}
            suggestedCorrectionNote={suggestedCorrectionNote}
          />
        </aside>
      </div>
    </div>
  );
}
