"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Building2, MapPin, MessageCircle, PhoneCall, ShieldCheck } from "lucide-react";
import { getPropertyImageObjectPosition } from "@/features/properties/property-images";
import { formatInr } from "@/lib/format";
import type { PublicPropertyCardData } from "../queries";
import {
  createLoggedInCallbackRequest,
  type InquiryActionState,
} from "../actions";
import { SharePropertyButton } from "./share-property-button";
import { WishlistButton } from "./wishlist-button";
import {
  genderAllowedLabels,
  propertyTypeLabels,
  sharingTypeLabels,
  type GenderAllowedFilter,
  type PropertyTypeFilter,
  type SharingTypeFilter,
} from "../search-params";

type PropertyCardProps = {
  property: PublicPropertyCardData;
  isAuthenticated?: boolean;
};

const initialQuickLeadState: InquiryActionState = {
  ok: false,
  message: "",
};

function getGenderLabel(value: string) {
  return genderAllowedLabels[value as GenderAllowedFilter] ?? value;
}

function getPropertyTypeLabel(value: string) {
  return propertyTypeLabels[value as PropertyTypeFilter] ?? value;
}

function getSharingLabel(value: string) {
  return sharingTypeLabels[value as SharingTypeFilter] ?? value;
}

function PropertyImage({
  src,
  alt,
  sizes,
  objectPosition,
}: {
  src: string | null;
  alt: string;
  sizes: string;
  objectPosition?: string | null;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-violet-50 via-orange-50 to-sky-50 px-4 text-center">
        <div className="grid justify-items-center gap-2 text-muted-foreground">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-background text-primary shadow-sm">
            <Building2 className="h-6 w-6" aria-hidden="true" />
          </span>
          <span className="text-sm font-medium">Photo coming soon</span>
        </div>
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      className="object-cover transition duration-300 group-hover:scale-[1.03]"
      style={{ objectPosition: getPropertyImageObjectPosition(objectPosition) }}
      onError={() => setFailed(true)}
    />
  );
}

function openLoginPopup() {
  window.dispatchEvent(new Event("cribly-open-login"));
}

function QuickLeadButton({
  intent,
  isAuthenticated,
}: {
  intent: "CALLBACK" | "WHATSAPP";
  isAuthenticated: boolean;
}) {
  const { pending } = useFormStatus();
  const isWhatsApp = intent === "WHATSAPP";

  return (
    <button
      type={isAuthenticated ? "submit" : "button"}
      name="intent"
      value={intent}
      disabled={pending}
      onClick={isAuthenticated ? undefined : openLoginPopup}
      aria-label={isWhatsApp ? "Request WhatsApp follow-up" : "Request call-back"}
      title={isWhatsApp ? "Request WhatsApp follow-up" : "Request call-back"}
      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-white shadow-sm transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60 ${
        isWhatsApp
          ? "bg-gradient-to-br from-emerald-500 to-green-600 hover:from-emerald-600 hover:to-green-700"
          : "bg-gradient-to-br from-orange-500 to-rose-500 hover:from-orange-600 hover:to-rose-600"
      }`}
    >
      {isWhatsApp ? (
        <MessageCircle className="h-4 w-4" aria-hidden="true" />
      ) : (
        <PhoneCall className="h-4 w-4" aria-hidden="true" />
      )}
    </button>
  );
}

function QuickLeadActions({
  propertyId,
  isAuthenticated = false,
  canRequestCallback,
  canRequestWhatsApp,
}: {
  propertyId: string;
  isAuthenticated?: boolean;
  canRequestCallback: boolean;
  canRequestWhatsApp: boolean;
}) {
  const [state, formAction] = useActionState(
    createLoggedInCallbackRequest,
    initialQuickLeadState,
  );

  if (!canRequestCallback && !canRequestWhatsApp) {
    return null;
  }

  return (
    <form action={formAction} className="grid gap-1">
      <input type="hidden" name="propertyId" value={propertyId} />
      <div className="flex items-center gap-2">
        {canRequestCallback ? (
          <QuickLeadButton intent="CALLBACK" isAuthenticated={isAuthenticated} />
        ) : null}
        {canRequestWhatsApp ? (
          <QuickLeadButton intent="WHATSAPP" isAuthenticated={isAuthenticated} />
        ) : null}
      </div>
      {state.message ? (
        <p className={state.ok ? "text-xs text-green-700" : "text-xs text-destructive"}>
          {state.message}
        </p>
      ) : null}
    </form>
  );
}

export function PropertyCard({ property, isAuthenticated = false }: PropertyCardProps) {
  return (
    <article className="overflow-hidden rounded-lg border bg-card shadow-sm transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md">
      <div className="group relative aspect-[4/3] bg-muted">
        <Link
          href={`/pgs/${property.slug}`}
          className="absolute inset-0"
          aria-label={`View ${property.title}`}
        >
          <PropertyImage
            src={property.coverImageUrl}
            alt={property.coverImageAlt ?? property.title}
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            objectPosition={property.coverImagePosition}
          />
        </Link>
        {property.isVerified ? (
          <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-background/95 px-2.5 py-1 text-xs font-semibold text-emerald-700 shadow-sm">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Verified
          </span>
        ) : null}
        <div className="absolute right-3 top-3 flex items-center gap-2">
          <WishlistButton
            propertyId={property.id}
            slug={property.slug}
            initialSaved={Boolean(property.isSaved)}
          />
          <SharePropertyButton title={property.title} slug={property.slug} />
        </div>
      </div>

      <div className="grid gap-4 p-4">
        <div className="grid gap-1">
          <p className="text-xs font-medium uppercase tracking-normal text-muted-foreground">
            {getPropertyTypeLabel(property.propertyType)}
          </p>
          <h2 className="line-clamp-2 text-lg font-semibold">{property.title}</h2>
          <p className="inline-flex items-center gap-1 text-sm text-muted-foreground">
            <MapPin className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            {property.locality}, {property.city}
          </p>
        </div>

        <div className="grid gap-3 text-sm">
          <div>
            <p className="text-xs text-muted-foreground">Starting rent</p>
            <p className="text-base font-semibold">
              {property.startingPrice !== null
                ? `${formatInr(property.startingPrice)} / month`
                : "Price on request"}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <span className="rounded-md bg-secondary px-2 py-1 text-xs">
              {getGenderLabel(property.genderAllowed)}
            </span>
            <span className="rounded-md bg-secondary px-2 py-1 text-xs">
              {property.hasFood ? "Food available" : "Food not listed"}
            </span>
            <span className="rounded-md bg-secondary px-2 py-1 text-xs">
              {property.hasWifi ? "WiFi" : "WiFi not listed"}
            </span>
            {property.hasAcRoom ? (
              <span className="rounded-md bg-secondary px-2 py-1 text-xs">AC rooms</span>
            ) : null}
          </div>
        </div>

        <div className="flex items-start gap-2">
          <Link
            href={`/pgs/${property.slug}`}
            className="inline-flex h-10 flex-1 items-center justify-center rounded-md border px-4 text-sm font-semibold transition hover:border-primary hover:text-primary"
          >
            View details
          </Link>
          <QuickLeadActions
            propertyId={property.id}
            isAuthenticated={isAuthenticated}
            canRequestCallback={property.canRequestCallback}
            canRequestWhatsApp={property.canRequestWhatsApp}
          />
        </div>
      </div>
    </article>
  );
}

export function PropertyListCard({ property, isAuthenticated = false }: PropertyCardProps) {
  const sharingSummary =
    property.sharingTypes.length > 0
      ? property.sharingTypes.map(getSharingLabel).join(", ")
      : "Sharing options on request";
  const bedSummary =
    property.availableBeds !== null
      ? `${property.availableBeds} rooms / slots available`
      : "Availability on request";
  const availabilityTone =
    property.availableBeds === null
      ? "border-amber-200 bg-amber-50 text-amber-700"
      : property.availableBeds > 0
        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
        : "border-rose-200 bg-rose-50 text-rose-700";

  return (
    <article className="grid overflow-hidden rounded-xl border bg-card shadow-sm transition hover:border-primary/50 md:grid-cols-[220px_minmax(0,1fr)_190px] md:rounded-lg">
      <div className="group relative min-h-48 bg-muted sm:min-h-56 md:min-h-full">
        <Link
          href={`/pgs/${property.slug}`}
          className="absolute inset-0"
          aria-label={`View ${property.title}`}
        >
          <PropertyImage
            src={property.coverImageUrl}
            alt={property.coverImageAlt ?? property.title}
            sizes="(min-width: 1024px) 220px, 100vw"
            objectPosition={property.coverImagePosition}
          />
        </Link>
        {property.isVerified ? (
          <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-background/95 px-2.5 py-1 text-xs font-semibold text-emerald-700 shadow-sm">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Verified
          </span>
        ) : null}
        <div className="absolute right-3 top-3 flex items-center gap-2">
          <WishlistButton
            propertyId={property.id}
            slug={property.slug}
            initialSaved={Boolean(property.isSaved)}
          />
          <SharePropertyButton title={property.title} slug={property.slug} />
        </div>
      </div>

      <div className="grid gap-3 p-3 sm:p-4 md:gap-4">
        <div className="grid gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md border px-2 py-1 text-[11px] font-medium md:text-xs">
              {getPropertyTypeLabel(property.propertyType)}
            </span>
            <span className="rounded-md bg-secondary px-2 py-1 text-[11px] md:text-xs">
              {getGenderLabel(property.genderAllowed)}
            </span>
          </div>
          <Link
            href={`/pgs/${property.slug}`}
            className="line-clamp-2 text-lg font-semibold leading-snug hover:underline md:text-xl"
          >
            {property.title}
          </Link>
          <p className="inline-flex items-center gap-1 text-sm font-medium text-primary md:hidden">
            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="line-clamp-1">
              {property.locality}, {property.city}
            </span>
          </p>
          <p className="hidden text-sm font-medium text-primary md:block">
            {property.locality}, {property.city}
          </p>
        </div>

        <div className="grid gap-2 text-sm text-muted-foreground">
          <div className="grid gap-0.5">
            <p className="line-clamp-1">{sharingSummary}</p>
            <p
              className={`line-clamp-1 w-fit rounded-full border px-2.5 py-1 text-xs font-semibold ${availabilityTone}`}
            >
              {bedSummary}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <span className="rounded-md bg-secondary px-2 py-1 text-[11px] md:text-xs">
              {property.hasFood ? "Food available" : "Food not listed"}
            </span>
            <span className="rounded-md bg-secondary px-2 py-1 text-[11px] md:text-xs">
              {property.hasWifi ? "WiFi" : "WiFi not listed"}
            </span>
            <span className="rounded-md bg-secondary px-2 py-1 text-[11px] md:text-xs">
              {property.hasAcRoom ? "AC rooms" : "Non-AC rooms"}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-[1fr_auto] items-center gap-3 border-t p-3 sm:p-4 md:grid-cols-1 md:items-start md:gap-4 md:border-l md:border-t-0 md:text-right">
        <div>
          <p className="text-xs text-muted-foreground">Starting rent</p>
          <p className="mt-0.5 text-xl font-semibold md:mt-1 md:text-2xl">
            {property.startingPrice !== null ? formatInr(property.startingPrice) : "On request"}
          </p>
          <p className="text-xs text-muted-foreground">per month</p>
        </div>
        <div className="grid justify-items-end gap-2 md:justify-self-end">
          <Link
            href={`/pgs/${property.slug}`}
            className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            View details
          </Link>
          <QuickLeadActions
            propertyId={property.id}
            isAuthenticated={isAuthenticated}
            canRequestCallback={property.canRequestCallback}
            canRequestWhatsApp={property.canRequestWhatsApp}
          />
        </div>
      </div>
    </article>
  );
}
