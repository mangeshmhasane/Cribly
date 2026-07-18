"use client";

import { useMemo, useState } from "react";
import { Share2 } from "lucide-react";
import { cn } from "@/lib/utils";

type SharePropertyButtonProps = {
  title: string;
  slug: string;
  variant?: "icon" | "button";
};

export function SharePropertyButton({
  title,
  slug,
  variant = "icon",
}: SharePropertyButtonProps) {
  const [message, setMessage] = useState("");
  const sharePath = `/pgs/${slug}`;
  const shareUrl = useMemo(() => {
    if (typeof window === "undefined") {
      return sharePath;
    }

    return new URL(sharePath, window.location.origin).toString();
  }, [sharePath]);

  async function handleShare() {
    setMessage("");

    try {
      if (navigator.share) {
        await navigator.share({
          title,
          text: `Check this PG on CRIBLY: ${title}`,
          url: shareUrl,
        });
        setMessage("Shared");
        return;
      }

      await navigator.clipboard.writeText(shareUrl);
      setMessage("Link copied");
    } catch {
      setMessage("Unable to share");
    }
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={handleShare}
        className={cn(
          "inline-flex items-center justify-center gap-2 border shadow-sm transition",
          variant === "button"
            ? "h-10 rounded-md bg-background px-4 text-sm font-semibold hover:bg-accent"
            : "h-10 w-10 rounded-full border-white/80 bg-white/95 text-slate-700 hover:scale-105 hover:text-primary",
        )}
        aria-label="Share PG"
        title="Share"
      >
        <Share2 className="h-4 w-4" aria-hidden="true" />
        {variant === "button" ? "Share" : null}
      </button>
      {message ? (
        <p className="absolute right-0 top-11 z-30 w-max rounded-md border bg-background px-2 py-1 text-xs text-muted-foreground shadow-lg">
          {message}
        </p>
      ) : null}
    </div>
  );
}
