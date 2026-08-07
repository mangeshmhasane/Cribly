"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { MapPinned, PhoneCall } from "lucide-react";
import { SharePropertyButton } from "@/features/public/pgs/components/share-property-button";
import { WishlistButton } from "@/features/public/pgs/components/wishlist-button";
import {
  createLoggedInCallbackRequest,
  type InquiryActionState,
} from "../../actions";

type PropertyActionButtonsProps = {
  propertyId: string;
  slug: string;
  title: string;
  mapUrl: string;
  initialSaved: boolean;
  canRequestCallback: boolean;
};

const initialState: InquiryActionState = {
  ok: false,
  message: "",
};

function CallbackButton() {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-gradient-to-r from-orange-500 to-rose-500 px-4 text-sm font-semibold text-white shadow-sm transition hover:from-orange-600 hover:to-rose-600 disabled:cursor-not-allowed disabled:opacity-60"
    >
      <PhoneCall className="h-4 w-4" aria-hidden="true" />
      {pending ? "Requesting..." : "Request Call-Back"}
    </button>
  );
}

export function PropertyActionButtons({
  propertyId,
  slug,
  title,
  mapUrl,
  initialSaved,
  canRequestCallback,
}: PropertyActionButtonsProps) {
  const [state, formAction] = useActionState(createLoggedInCallbackRequest, initialState);

  return (
    <div className="mt-4 grid gap-3">
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center [&_button]:w-full sm:[&_button]:w-auto">
        <a
          href={mapUrl}
          target="_blank"
          rel="noreferrer"
          aria-label="Open property location in Google Maps"
          title="Open map"
          className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-gradient-to-br from-sky-500 to-emerald-500 px-3 text-sm font-semibold text-white shadow-sm transition hover:from-sky-600 hover:to-emerald-600 sm:w-10 sm:px-0"
        >
          <MapPinned className="h-5 w-5" aria-hidden="true" />
          <span className="sm:sr-only">Map</span>
        </a>

        <WishlistButton
          propertyId={propertyId}
          slug={slug}
          initialSaved={initialSaved}
          variant="button"
        />

        <SharePropertyButton title={title} slug={slug} variant="button" />

        {canRequestCallback ? (
          <form action={formAction} className="col-span-2 sm:col-span-1">
            <input type="hidden" name="propertyId" value={propertyId} />
            <CallbackButton />
          </form>
        ) : null}
      </div>

      {state.message ? (
        <p className={state.ok ? "text-sm text-green-700" : "text-sm text-destructive"}>
          {state.message}
        </p>
      ) : null}
    </div>
  );
}
