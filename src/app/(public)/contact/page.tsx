import { Mail, MessageSquare, ShieldCheck } from "lucide-react";
import { supportEmail } from "@/features/legal/legal-content";

export default function ContactPage() {
  return (
    <div className="mx-auto grid max-w-4xl gap-6">
      <section className="rounded-lg border bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 p-6 text-white shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-normal text-white/65">
          Contact and grievance
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-normal sm:text-4xl">
          Contact CRIBLY
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-white/75">
          Reach us for PG inquiries, owner package questions, listing complaints, payment support,
          privacy requests, or safety concerns.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <article className="rounded-lg border bg-card p-5 shadow-sm">
          <Mail className="h-7 w-7 text-primary" aria-hidden="true" />
          <h2 className="mt-4 font-semibold">Email support</h2>
          <a className="mt-2 block text-sm text-muted-foreground hover:underline" href={`mailto:${supportEmail}`}>
            {supportEmail}
          </a>
        </article>
        <article className="rounded-lg border bg-card p-5 shadow-sm">
          <MessageSquare className="h-7 w-7 text-primary" aria-hidden="true" />
          <h2 className="mt-4 font-semibold">PG and owner help</h2>
          <a className="mt-2 block text-sm text-muted-foreground hover:underline" href={`mailto:${supportEmail}`}>
            Write to CRIBLY support
          </a>
        </article>
        <article className="rounded-lg border bg-card p-5 shadow-sm">
          <ShieldCheck className="h-7 w-7 text-primary" aria-hidden="true" />
          <h2 className="mt-4 font-semibold">Grievance requests</h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Use email for privacy, refund, safety, owner verification, or listing abuse requests.
          </p>
        </article>
      </section>

      <section className="rounded-lg border bg-card p-5 shadow-sm">
        <h2 className="text-xl font-semibold">What to include</h2>
        <div className="mt-3 grid gap-3 text-sm leading-7 text-muted-foreground">
          <p>
            For user issues, include your registered mobile number, PG/property name, city, and the
            issue summary.
          </p>
          <p>
            For owner/payment issues, include registered owner email, business name, payment
            reference, package name, and screenshots if available.
          </p>
          <p>
            For privacy or data requests, include registered mobile/email and clearly mention
            whether you want correction, deletion, deactivation, consent withdrawal, or a copy of
            specific information.
          </p>
        </div>
      </section>
    </div>
  );
}
