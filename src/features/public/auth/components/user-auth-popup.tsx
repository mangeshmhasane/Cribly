"use client";

import { X } from "lucide-react";
import { CriblyLogo } from "@/components/brand/cribly-logo";

export function UserAuthPopup({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/45 px-4">
      <div role="dialog" aria-modal="true" aria-labelledby="customer-login-title" className="relative w-full max-w-md rounded-lg border bg-background p-6 shadow-xl">
        <button type="button" onClick={onClose} className="absolute right-3 top-3 rounded-md p-2 text-muted-foreground hover:text-foreground" aria-label="Close login popup">
          <X className="h-4 w-4" />
        </button>
        <CriblyLogo showTagline />
        <h2 id="customer-login-title" className="mt-5 text-xl font-semibold">Customer login</h2>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          Customer login and registration are temporarily unavailable while we upgrade our authentication system. You can continue to explore available properties.
        </p>
      </div>
    </div>
  );
}
