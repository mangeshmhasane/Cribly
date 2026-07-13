import Link from "next/link";

export function EmptyProperties() {
  return (
    <div className="rounded-lg border bg-card p-8 text-center">
      <h2 className="text-xl font-semibold">No PGs found</h2>
      <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-muted-foreground">
        Try changing the locality, rent range, or amenities. You can also request help
        finding a PG that matches your needs.
      </p>
      <div className="mt-5 flex justify-center gap-3">
        <Link
          href="/pgs"
          className="inline-flex h-10 items-center rounded-md border px-4 text-sm font-medium hover:bg-accent hover:text-accent-foreground"
        >
          Clear filters
        </Link>
        <Link
          href="/request-pg"
          className="inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          Request a PG
        </Link>
      </div>
    </div>
  );
}
