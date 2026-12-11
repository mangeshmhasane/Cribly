"use client";

import type { ReactNode } from "react";
import { useActionState, useEffect, useRef } from "react";
import Link from "next/link";
import { useFormStatus } from "react-dom";
import { Send } from "lucide-react";
import {
  createPropertyInquiry,
  type InquiryActionState,
} from "../../actions";
import { sharingTypeLabels, sharingTypeOptions } from "../../search-params";

type InquiryFormProps = {
  propertyId: string;
  defaultName?: string | null;
  defaultPhone?: string | null;
};

const initialState: InquiryActionState = {
  ok: false,
  message: "",
};

type ContactIntent = "INQUIRY" | "CALLBACK" | "WHATSAPP";

function SubmitButton({
  intent,
  children,
  variant = "primary",
}: {
  intent: ContactIntent;
  children: ReactNode;
  variant?: "primary" | "secondary";
}) {
  const { pending } = useFormStatus();
  const buttonClass =
    variant === "primary"
      ? "bg-primary text-primary-foreground hover:bg-primary/90"
      : "border bg-background hover:border-primary hover:text-primary";

  return (
    <button
      type="submit"
      name="intent"
      value={intent}
      disabled={pending}
      className={`inline-flex h-10 items-center justify-center gap-2 rounded-md px-4 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-60 ${buttonClass}`}
    >
      {pending ? "Sending..." : children}
    </button>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) {
    return null;
  }

  return <p className="text-sm text-destructive">{message}</p>;
}

export function InquiryForm({ propertyId, defaultName, defaultPhone }: InquiryFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction] = useActionState(createPropertyInquiry, initialState);

  useEffect(() => {
    if (state.ok) {
      formRef.current?.reset();
    }
  }, [state.ok]);

  return (
    <form ref={formRef} action={formAction} className="grid gap-4 rounded-lg border bg-card p-4">
      <input type="hidden" name="propertyId" value={propertyId} />

      <div className="grid gap-1">
        <h2 className="text-xl font-semibold">Send inquiry</h2>
        <p className="text-sm text-muted-foreground">
          Share your contact details and the owner team will follow up.
        </p>
      </div>

      <label className="grid gap-2 text-sm">
        <span className="font-medium">Name</span>
        <input
          name="name"
          defaultValue={defaultName ?? ""}
          className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          placeholder="Your name"
        />
        <FieldError message={state.fieldErrors?.name} />
      </label>

      <label className="grid gap-2 text-sm">
        <span className="font-medium">Phone</span>
        <input
          name="phone"
          type="tel"
          inputMode="numeric"
          maxLength={10}
          pattern="[6-9][0-9]{9}"
          title="Enter a valid 10-digit Indian mobile number"
          defaultValue={defaultPhone ?? ""}
          className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          placeholder="10-digit mobile number"
        />
        <FieldError message={state.fieldErrors?.phone} />
      </label>

      <label className="grid gap-2 text-sm">
        <span className="font-medium">Move-in date</span>
        <input
          name="moveInDate"
          type="date"
          className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
        />
        <FieldError message={state.fieldErrors?.moveInDate} />
      </label>

      <label className="grid gap-2 text-sm">
        <span className="font-medium">Preferred sharing</span>
        <select
          name="sharingType"
          className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          defaultValue=""
        >
          <option value="">Not sure yet</option>
          {sharingTypeOptions.map((option) => (
            <option key={option} value={option}>
              {sharingTypeLabels[option]}
            </option>
          ))}
        </select>
        <FieldError message={state.fieldErrors?.sharingType} />
      </label>

      <label className="grid gap-2 text-sm">
        <span className="font-medium">Message</span>
        <textarea
          name="message"
          rows={4}
          className="rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          placeholder="Any timing, budget, or room preference?"
        />
        <FieldError message={state.fieldErrors?.message} />
      </label>

      {state.message ? (
        <p className={state.ok ? "text-sm text-green-700" : "text-sm text-destructive"}>
          {state.message}
        </p>
      ) : null}

      <label className="flex items-start gap-2 text-xs leading-5 text-muted-foreground">
        <input name="acceptPolicies" type="checkbox" value="true" required className="mt-1 h-4 w-4 shrink-0" />
        <span>
          I agree that CRIBLY may use my details for this inquiry, callback coordination, and
          support as described in the{" "}
          <Link
            href="/privacy-policy"
            target="_blank"
            rel="noreferrer"
            className="font-medium text-foreground hover:underline"
          >
            Privacy Policy
          </Link>
          .
        </span>
      </label>
      <FieldError message={state.fieldErrors?.acceptPolicies} />

      <div className="grid gap-2">
        <SubmitButton intent="INQUIRY">
          <Send className="h-4 w-4" aria-hidden="true" />
          Submit inquiry
        </SubmitButton>
      </div>
    </form>
  );
}
