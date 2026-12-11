import Link from "next/link";
import { redirect } from "next/navigation";
import { Heart } from "lucide-react";
import { PropertyCard } from "@/features/public/pgs/components/property-card";
import { getSavedPropertiesForUser } from "@/features/public/account/saved/queries";
import { getCurrentUser } from "@/server/auth/current-user";

export const dynamic = "force-dynamic";

export default async function SavedPropertiesPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/");
  }

  const savedProperties = await getSavedPropertiesForUser(user.id);

  return (
    <div className="grid gap-6">
      <section className="rounded-lg border bg-card p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-2 text-sm font-semibold text-rose-600">
              <Heart className="h-4 w-4 fill-current" aria-hidden="true" />
              Wishlist
            </p>
            <h1 className="mt-2 text-3xl font-semibold">Saved PGs</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Your favorite CRIBLY PGs are saved here for quick comparison and sharing.
            </p>
          </div>
          <Link
            href="/pgs"
            className="inline-flex h-10 items-center rounded-md border px-4 text-sm font-semibold hover:bg-accent"
          >
            Browse PGs
          </Link>
        </div>
      </section>

      {savedProperties.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {savedProperties.map((property) => (
            <PropertyCard key={property.id} property={property} isAuthenticated />
          ))}
        </div>
      ) : (
        <div className="rounded-lg border bg-card p-8 text-center">
          <h2 className="text-xl font-semibold">No saved PGs yet</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Tap the heart on any PG photo to save it to your wishlist.
          </p>
          <Link
            href="/pgs"
            className="mt-5 inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Find PGs
          </Link>
        </div>
      )}
    </div>
  );
}
