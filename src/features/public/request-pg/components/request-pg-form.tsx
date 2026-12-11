"use client";

import { useActionState, useEffect, useRef } from "react";
import Link from "next/link";
import { useFormStatus } from "react-dom";
import {
  genderAllowedLabels,
  genderAllowedOptions,
  sharingTypeLabels,
  sharingTypeOptions,
} from "@/features/public/pgs/search-params";
import {
  createRequestPgLead,
  type RequestPgActionState,
} from "../actions";
import { foodPreferenceLabels, foodPreferenceOptions } from "../validation";

const initialState: RequestPgActionState = {
  ok: false,
  message: "",
};

function FieldError({ message }: { message?: string }) {
  if (!message) {
    return null;
  }

  return <p className="text-sm text-destructive">{message}</p>;
}

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className="h-10 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {pending ? "Sending..." : "Submit request"}
    </button>
  );
}

type RequestPgFormProps = {
  defaultName?: string | null;
  defaultPhone?: string | null;
  defaultCity?: string | null;
  defaultSharingType?: string;
};

export function RequestPgForm({
  defaultName,
  defaultPhone,
  defaultCity,
  defaultSharingType,
}: RequestPgFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction] = useActionState(createRequestPgLead, initialState);

  useEffect(() => {
    if (state.ok) {
      formRef.current?.reset();
    }
  }, [state.ok]);

  return (
    <form ref={formRef} action={formAction} className="grid gap-5 rounded-lg border bg-card p-4">
      <div className="grid gap-4 md:grid-cols-2">
        <label className="grid gap-2 text-sm">
          <span className="font-medium">Name</span>
          <input
            name="name"
            defaultValue={defaultName ?? ""}
            className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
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
            className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
            placeholder="10-digit mobile number"
          />
          <FieldError message={state.fieldErrors?.phone} />
        </label>

        <label className="grid gap-2 text-sm">
          <span className="font-medium">City</span>
          <input
            name="city"
            defaultValue={defaultCity ?? ""}
            className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
            placeholder="Mumbai"
          />
          <FieldError message={state.fieldErrors?.city} />
        </label>

        <label className="grid gap-2 text-sm">
          <span className="font-medium">Target area</span>
          <input
            name="targetArea"
            className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
            placeholder="Andheri, Koramangala, Hinjewadi"
          />
          <FieldError message={state.fieldErrors?.targetArea} />
        </label>

        <label className="grid gap-2 text-sm md:col-span-2">
          <span className="font-medium">Office or college location</span>
          <input
            name="officeOrCollegeLocation"
            className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
            placeholder="Company, tech park, campus, or landmark"
          />
          <FieldError message={state.fieldErrors?.officeOrCollegeLocation} />
        </label>

        <label className="grid gap-2 text-sm">
          <span className="font-medium">Move-in date</span>
          <input
            name="moveInDate"
            type="date"
            className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
          />
          <FieldError message={state.fieldErrors?.moveInDate} />
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-2 text-sm">
            <span className="font-medium">Budget min</span>
            <input
              name="budgetMin"
              type="number"
              min="0"
              className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
              placeholder="8000"
            />
            <FieldError message={state.fieldErrors?.budgetMin} />
          </label>
          <label className="grid gap-2 text-sm">
            <span className="font-medium">Budget max</span>
            <input
              name="budgetMax"
              type="number"
              min="0"
              className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
              placeholder="18000"
            />
            <FieldError message={state.fieldErrors?.budgetMax} />
          </label>
        </div>

        <label className="grid gap-2 text-sm">
          <span className="font-medium">Gender</span>
          <select
            name="gender"
            defaultValue="UNISEX"
            className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
          >
            {genderAllowedOptions.map((option) => (
              <option key={option} value={option}>
                {genderAllowedLabels[option]}
              </option>
            ))}
          </select>
          <FieldError message={state.fieldErrors?.gender} />
        </label>

        <label className="grid gap-2 text-sm">
          <span className="font-medium">Preferred sharing</span>
          <select
            name="sharingType"
            defaultValue={defaultSharingType ?? "DOUBLE"}
            className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
          >
            {sharingTypeOptions.map((option) => (
              <option key={option} value={option}>
                {sharingTypeLabels[option]}
              </option>
            ))}
          </select>
          <FieldError message={state.fieldErrors?.sharingType} />
        </label>

        <label className="grid gap-2 text-sm">
          <span className="font-medium">Food preference</span>
          <select
            name="foodPreference"
            defaultValue="ANY"
            className="h-10 rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
          >
            {foodPreferenceOptions.map((option) => (
              <option key={option} value={option}>
                {foodPreferenceLabels[option]}
              </option>
            ))}
          </select>
        </label>

        <label className="grid gap-2 text-sm md:col-span-2">
          <span className="font-medium">Message</span>
          <textarea
            name="message"
            rows={4}
            className="rounded-md border bg-background px-3 py-2 outline-none focus:ring-2 focus:ring-ring"
            placeholder="Any timing, commute, budget, or food preferences?"
          />
          <FieldError message={state.fieldErrors?.message} />
        </label>
      </div>

      {state.message ? (
        <p className={state.ok ? "text-sm text-green-700" : "text-sm text-destructive"}>
          {state.message}
        </p>
      ) : null}

      <label className="flex items-start gap-2 text-xs leading-5 text-muted-foreground">
        <input name="acceptPolicies" type="checkbox" value="true" required className="mt-1 h-4 w-4 shrink-0" />
        <span>
          I agree that CRIBLY may use my details to process this PG request and contact me as
          described in the{" "}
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

      <SubmitButton />
    </form>
  );
}
