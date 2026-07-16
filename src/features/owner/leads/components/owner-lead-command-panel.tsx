"use client";

import Link from "next/link";
import { useActionState, useRef } from "react";
import { useFormStatus } from "react-dom";
import { Mail, MessageCircle, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { addOwnerLeadNote, type OwnerLeadActionState } from "../actions";

type OwnerLeadCommandPanelProps = {
  lead: {
    id: string;
    phone: string;
    email: string | null;
    property: {
      slug: string;
    } | null;
  };
  whatsappLeadAccess: boolean;
  leadExportAccess: boolean;
};

const initialState: OwnerLeadActionState = {
  ok: false,
  message: "",
};

function getWhatsAppNumber(phone: string) {
  const digits = phone.replace(/\D/g, "");

  if (digits.length === 10) {
    return `91${digits}`;
  }

  return digits;
}

function NoteButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending}>
      {pending ? "Saving..." : "Add note"}
    </Button>
  );
}

export function OwnerLeadCommandPanel({
  lead,
  whatsappLeadAccess,
  leadExportAccess,
}: OwnerLeadCommandPanelProps) {
  const noteRef = useRef<HTMLTextAreaElement>(null);
  const [noteState, noteAction] = useActionState(
    async (previousState: OwnerLeadActionState, formData: FormData) => {
      const result = await addOwnerLeadNote(previousState, formData);

      if (result.ok && noteRef.current) {
        noteRef.current.value = "";
      }

      return result;
    },
    initialState,
  );

  return (
    <aside className="grid gap-4">
      <section className="grid gap-3 rounded-lg border bg-card p-4">
        <div>
          <h2 className="text-lg font-semibold">Owner command</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Contact the seeker and keep follow-up notes.
          </p>
        </div>

        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
          <a
            href={`tel:${lead.phone}`}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            <Phone className="h-4 w-4" aria-hidden="true" />
            Call seeker
          </a>

          {whatsappLeadAccess ? (
            <a
              href={`https://wa.me/${getWhatsAppNumber(lead.phone)}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md border px-4 text-sm font-medium hover:bg-accent"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              WhatsApp seeker
            </a>
          ) : (
            <div className="rounded-md border bg-muted p-3 text-sm text-muted-foreground">
              WhatsApp lead access is disabled for your current package.
            </div>
          )}

          {lead.email ? (
            <a
              href={`mailto:${lead.email}`}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md border px-4 text-sm font-medium hover:bg-accent"
            >
              <Mail className="h-4 w-4" aria-hidden="true" />
              Email seeker
            </a>
          ) : null}

          {lead.property ? (
            <Link
              href={`/pgs/${lead.property.slug}`}
              className="inline-flex h-10 items-center justify-center rounded-md border px-4 text-sm font-medium hover:bg-accent"
            >
              Open public listing
            </Link>
          ) : null}
        </div>

        <div className="rounded-md bg-muted p-3 text-xs text-muted-foreground">
          Lead export: {leadExportAccess ? "Enabled" : "Disabled for current package"}
        </div>
      </section>

      <form action={noteAction} className="grid gap-3 rounded-lg border bg-card p-4">
        <input type="hidden" name="leadId" value={lead.id} />
        <div>
          <h2 className="text-lg font-semibold">Add internal note</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Save a follow-up note without changing the lead status.
          </p>
        </div>
        <textarea
          ref={noteRef}
          name="note"
          rows={4}
          placeholder="Example: Seeker asked for a double sharing room from next Monday."
          className="rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
        />
        {noteState.message ? (
          <p className={noteState.ok ? "text-sm text-green-700" : "text-sm text-destructive"}>
            {noteState.message}
          </p>
        ) : null}
        <NoteButton />
      </form>
    </aside>
  );
}
