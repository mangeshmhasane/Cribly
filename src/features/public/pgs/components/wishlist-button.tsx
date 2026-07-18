"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Heart } from "lucide-react";
import {
  toggleSavedProperty,
  type WishlistActionState,
} from "@/features/public/pgs/actions";
import { cn } from "@/lib/utils";

type WishlistButtonProps = {
  propertyId: string;
  slug: string;
  initialSaved: boolean;
  variant?: "icon" | "button";
};

function SubmitButton({
  saved,
  variant,
}: {
  saved: boolean;
  variant: "icon" | "button";
}) {
  const { pending } = useFormStatus();

  if (variant === "button") {
    return (
      <button
        type="submit"
        disabled={pending}
        className={cn(
          "inline-flex h-10 items-center justify-center gap-2 rounded-md border px-4 text-sm font-semibold shadow-sm transition disabled:cursor-not-allowed disabled:opacity-60",
          saved
            ? "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
            : "bg-background hover:bg-accent",
        )}
      >
        <Heart className={cn("h-4 w-4", saved ? "fill-current" : "")} aria-hidden="true" />
        {pending ? "Saving..." : saved ? "Saved" : "Save"}
      </button>
    );
  }

  return (
    <button
      type="submit"
      disabled={pending}
      aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
      title={saved ? "Saved" : "Save"}
      className={cn(
        "inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/80 bg-white/95 shadow-sm transition hover:scale-105 disabled:cursor-not-allowed disabled:opacity-60",
        saved ? "text-rose-600" : "text-slate-700 hover:text-rose-600",
      )}
    >
      <Heart className={cn("h-5 w-5", saved ? "fill-current" : "")} aria-hidden="true" />
    </button>
  );
}

export function WishlistButton({
  propertyId,
  slug,
  initialSaved,
  variant = "icon",
}: WishlistButtonProps) {
  const initialState: WishlistActionState = {
    ok: true,
    saved: initialSaved,
    message: "",
  };
  const [state, formAction] = useActionState(toggleSavedProperty, initialState);
  const saved = state.ok ? state.saved : initialSaved;

  return (
    <form action={formAction} className="relative">
      <input type="hidden" name="propertyId" value={propertyId} />
      <input type="hidden" name="slug" value={slug} />
      <SubmitButton saved={saved} variant={variant} />
      {state.message && !state.ok ? (
        <p className="absolute right-0 top-11 z-30 w-56 rounded-md border bg-background p-2 text-xs text-destructive shadow-lg">
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
