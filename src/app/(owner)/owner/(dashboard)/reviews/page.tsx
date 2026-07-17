import { Star, StarHalf, Timer, Trophy } from "lucide-react";
import { CommandHero, MetricCard, SectionCard } from "@/features/admin/components/command-center";
import { getOwnerReviewsPageData } from "@/features/owner/portal/queries";
import { formatDate } from "@/lib/format";

export default async function OwnerReviewsPage() {
  const data = await getOwnerReviewsPageData();

  if (!data) {
    return <CommandHero eyebrow="Owner portal" title="Reviews" description="No owner profile is available." />;
  }

  return (
    <div className="grid gap-6">
      <CommandHero
        eyebrow="Owner portal"
        title="Reviews"
        description="Monitor guest feedback, average rating, and review moderation status."
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Total reviews" value={data.reviews.length} helper="All property reviews" icon={Star} tone="blue" />
        <MetricCard label="Average rating" value={data.averageRating.toFixed(1)} helper="Across reviewed PGs" icon={StarHalf} tone="amber" />
        <MetricCard label="Approved" value={data.approvedReviews} helper="Visible feedback" icon={Trophy} tone="emerald" />
        <MetricCard label="Pending" value={data.pendingReviews} helper="Awaiting moderation" icon={Timer} tone="purple" />
      </section>

      <SectionCard title="Recent reviews" description="Latest feedback across your properties.">
        <div className="grid gap-3">
          {data.reviews.map((review) => (
            <div key={review.id} className="rounded-lg border p-4 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold">{review.title ?? "Review"}</p>
                <span className="rounded-full bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-700">
                  {review.rating}/5
                </span>
              </div>
              <p className="mt-1 text-muted-foreground">{review.property.title}, {review.property.locality}</p>
              {review.comment ? <p className="mt-2">{review.comment}</p> : null}
              <p className="mt-2 text-xs text-muted-foreground">
                {review.status} | {formatDate(review.createdAt)}
              </p>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
