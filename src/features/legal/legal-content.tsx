import type { ReactNode } from "react";
import Link from "next/link";

type LegalSection = {
  title: string;
  body: ReactNode;
};

export const legalLastUpdated = "27 July 2026";
export const supportEmail = "contact@cribly.in";

export function LegalPage({
  eyebrow = "Legal",
  title,
  description,
  sections,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  sections: LegalSection[];
}) {
  return (
    <article className="mx-auto grid max-w-4xl gap-8">
      <header className="rounded-lg border bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 p-6 text-white shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-normal text-white/65">
          {eyebrow}
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-normal sm:text-4xl">
          {title}
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-white/75">
          {description}
        </p>
        <p className="mt-4 text-xs text-white/60">Last updated: {legalLastUpdated}</p>
      </header>

      <div className="grid gap-4">
        {sections.map((section) => (
          <section key={section.title} className="rounded-lg border bg-card p-5 shadow-sm">
            <h2 className="text-xl font-semibold tracking-normal">{section.title}</h2>
            <div className="mt-3 text-sm leading-7 text-muted-foreground">
              {section.body}
            </div>
          </section>
        ))}
      </div>

      <section className="rounded-lg border bg-muted/40 p-5 text-sm leading-7 text-muted-foreground">
        For questions, corrections, grievances, or account/data requests, contact{" "}
        <a className="font-medium text-foreground hover:underline" href={`mailto:${supportEmail}`}>
          {supportEmail}
        </a>
        . Owners can also use the CRIBLY support portal where available.
      </section>
    </article>
  );
}

export function LegalList({ items }: { items: ReactNode[] }) {
  return (
    <ul className="grid gap-2">
      {items.map((item, index) => (
        <li key={index} className="flex gap-2">
          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export function LegalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="font-medium text-foreground hover:underline">
      {children}
    </Link>
  );
}
