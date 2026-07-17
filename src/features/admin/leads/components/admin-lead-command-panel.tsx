"use client";

import Link from "next/link";
import { useActionState, useRef } from "react";
import { useFormStatus } from "react-dom";
import { Mail, MessageCircle, Phone, UserCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  addAdminLeadNote,
  assignAdminLeadToAdmin,
  assignAdminLeadToMe,
  type AdminLeadActionState,
} from "../actions";
import type { AdminLeadAssignableAdmin } from "../queries";

type AdminLeadCommandPanelProps = {
  lead: {
    id: string;
    phone: string;
    email: string | null;
    assignedAdmin: {
      name: string | null;
      email: string;
    } | null;
    owner: {
      id: string;
      contactPhone: string | null;
      user: {
        email: string | null;
        phone: string | null;
      };
    } | null;
    property: {
      id: string;
      slug: string;
    } | null;
  };
  admins: AdminLeadAssignableAdmin[];
};

const initialState: AdminLeadActionState = {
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

function AssignButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending} className="w-full">
      <UserCheck className="h-4 w-4" aria-hidden="true" />
      {pending ? "Assigning..." : "Assign to me"}
    </Button>
  );
}

function NoteButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending}>
      {pending ? "Saving..." : "Add note"}
    </Button>
  );
}

function ReassignButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending} className="w-full" variant="outline">
      <UserCheck className="h-4 w-4" aria-hidden="true" />
      {pending ? "Updating..." : "Assign selected admin"}
    </Button>
  );
}

export function AdminLeadCommandPanel({ lead, admins }: AdminLeadCommandPanelProps) {
  const noteRef = useRef<HTMLTextAreaElement>(null);
  const [assignState, assignAction] = useActionState(assignAdminLeadToMe, initialState);
  const [reassignState, reassignAction] = useActionState(
    assignAdminLeadToAdmin,
    initialState,
  );
  const [noteState, noteAction] = useActionState(
    async (previousState: AdminLeadActionState, formData: FormData) => {
      const result = await addAdminLeadNote(previousState, formData);

      if (result.ok) {
        if (noteRef.current) {
          noteRef.current.value = "";
        }
      }

      return result;
    },
    initialState,
  );
  const ownerPhone = lead.owner?.contactPhone ?? lead.owner?.user.phone;

  return (
    <aside className="grid gap-4">
      <section className="grid gap-3 rounded-lg border bg-card p-4">
        <div>
          <h2 className="text-lg font-semibold">Admin command</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Assign ownership and take quick follow-up actions.
          </p>
        </div>

        <div className="rounded-md bg-muted p-3 text-sm">
          <p className="text-muted-foreground">Assigned admin</p>
          <p className="mt-1 font-medium">
            {lead.assignedAdmin?.name ?? lead.assignedAdmin?.email ?? "Unassigned"}
          </p>
        </div>

        <form action={assignAction} className="grid gap-2">
          <input type="hidden" name="leadId" value={lead.id} />
          <AssignButton />
          {assignState.message ? (
            <p className={assignState.ok ? "text-sm text-green-700" : "text-sm text-destructive"}>
              {assignState.message}
            </p>
          ) : null}
        </form>

        <form action={reassignAction} className="grid gap-2">
          <input type="hidden" name="leadId" value={lead.id} />
          <label className="grid gap-2 text-sm">
            <span className="font-medium">Assign to another admin</span>
            <select
              name="assignedAdminId"
              defaultValue=""
              className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="">Select admin</option>
              {admins.map((admin) => (
                <option key={admin.id} value={admin.id}>
                  {admin.name ?? admin.email} ({admin.role.toLowerCase()})
                </option>
              ))}
            </select>
          </label>
          <ReassignButton />
          {reassignState.message ? (
            <p className={reassignState.ok ? "text-sm text-green-700" : "text-sm text-destructive"}>
              {reassignState.message}
            </p>
          ) : null}
        </form>
      </section>

      <section className="grid gap-3 rounded-lg border bg-card p-4">
        <h2 className="text-lg font-semibold">Quick contact</h2>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
          <a
            href={`tel:${lead.phone}`}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            <Phone className="h-4 w-4" aria-hidden="true" />
            Call seeker
          </a>
          <a
            href={`https://wa.me/${getWhatsAppNumber(lead.phone)}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-md border px-4 text-sm font-medium hover:bg-accent"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            WhatsApp seeker
          </a>
          {lead.email ? (
            <a
              href={`mailto:${lead.email}`}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md border px-4 text-sm font-medium hover:bg-accent"
            >
              <Mail className="h-4 w-4" aria-hidden="true" />
              Email seeker
            </a>
          ) : null}
          {ownerPhone ? (
            <a
              href={`tel:${ownerPhone}`}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md border px-4 text-sm font-medium hover:bg-accent"
            >
              <Phone className="h-4 w-4" aria-hidden="true" />
              Call owner
            </a>
          ) : null}
        </div>
      </section>

      <section className="grid gap-3 rounded-lg border bg-card p-4">
        <h2 className="text-lg font-semibold">Related records</h2>
        <div className="grid gap-2">
          {lead.owner ? (
            <Link
              href={`/admin/owners/${lead.owner.id}`}
              className="inline-flex h-10 items-center rounded-md border px-4 text-sm font-medium hover:bg-accent"
            >
              Open owner
            </Link>
          ) : null}
          {lead.property ? (
            <>
              <Link
                href={`/admin/properties/${lead.property.id}`}
                className="inline-flex h-10 items-center rounded-md border px-4 text-sm font-medium hover:bg-accent"
              >
                Open admin property
              </Link>
              <Link
                href={`/pgs/${lead.property.slug}`}
                className="inline-flex h-10 items-center rounded-md border px-4 text-sm font-medium hover:bg-accent"
              >
                Open public listing
              </Link>
            </>
          ) : null}
        </div>
      </section>

      <form action={noteAction} className="grid gap-3 rounded-lg border bg-card p-4">
        <input type="hidden" name="leadId" value={lead.id} />
        <div>
          <h2 className="text-lg font-semibold">Add internal note</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Save a note without changing the lead status.
          </p>
        </div>
        <textarea
          ref={noteRef}
          name="note"
          rows={4}
          placeholder="Example: Seeker wants a single room near the metro."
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
