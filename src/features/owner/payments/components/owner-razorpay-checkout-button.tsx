"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { startOwnerRazorpayCheckout } from "./owner-razorpay-client";

type OwnerRazorpayCheckoutButtonProps = {
  paymentId: string;
  disabled?: boolean;
  isConfigured: boolean;
  label?: string;
  pendingLabel?: string;
};

export function OwnerRazorpayCheckoutButton({
  paymentId,
  disabled,
  isConfigured,
  label,
  pendingLabel,
}: OwnerRazorpayCheckoutButtonProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState("");

  function startCheckout() {
    setMessage("");

    if (!isConfigured) {
      setMessage("Razorpay setup is pending. Please contact CRIBLY support.");
      return;
    }

    startTransition(async () => {
      await startOwnerRazorpayCheckout({
        paymentId,
        onMessage: setMessage,
        onSuccess: () => router.refresh(),
      });
    });
  }

  return (
    <div className="grid gap-2">
      <Button
        type="button"
        size="sm"
        onClick={startCheckout}
        disabled={disabled || isPending}
        className="rounded-full"
      >
        <CreditCard className="mr-2 h-4 w-4" aria-hidden="true" />
        {isPending
          ? pendingLabel ?? "Preparing..."
          : isConfigured
            ? label ?? "Pay online"
            : "Razorpay setup pending"}
      </Button>
      {message ? <p className="text-xs text-muted-foreground">{message}</p> : null}
    </div>
  );
}
