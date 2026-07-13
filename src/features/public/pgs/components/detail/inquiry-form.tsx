"use client";

import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import {
  createPropertyInquiry,
  type InquiryActionState,
} from "../../actions";
import { sharingTypeLabels, sharingTypeOptions } from "../../search-params";

type InquiryFormProps = {
  propertyId: string;
};

const initialState: InquiryActionState = {
  ok: false,
  message: "",
};

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className="h-10 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {pending ? "Sending..." : "Submit inquiry"}
    </button>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) {
    return null;
  }

  return <p className="text-sm text-destructive">{message}</p>;
}

export function InquiryForm({ propertyId }: InquiryFormProps) {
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
          className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          placeholder="Your name"
        />
        <FieldError message={state.fieldErrors?.name} />
      </label>

      <label className="grid gap-2 text-sm">
        <span className="font-medium">Phone</span>
        <input
          name="phone"
          inputMode="tel"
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

      <SubmitButton />
    </form>
  );
}
