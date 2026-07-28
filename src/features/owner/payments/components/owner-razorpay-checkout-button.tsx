"use client";

import { useState, useTransition } from "react";
import { CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  createOwnerRazorpayOrder,
  verifyOwnerRazorpayPayment,
} from "../actions";

type OwnerRazorpayCheckoutButtonProps = {
  paymentId: string;
  disabled?: boolean;
  isConfigured: boolean;
};

type RazorpayCheckoutResponse = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

type RazorpayOptions = {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill?: {
    name?: string | null;
    email?: string | null;
    contact?: string | null;
  };
  theme?: {
    color?: string;
  };
  handler: (response: RazorpayCheckoutResponse) => void;
};

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => {
      open: () => void;
    };
  }
}

function loadRazorpayScript() {
  return new Promise<boolean>((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]',
    );

    if (existingScript) {
      existingScript.addEventListener("load", () => resolve(true), { once: true });
      existingScript.addEventListener("error", () => resolve(false), { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function OwnerRazorpayCheckoutButton({
  paymentId,
  disabled,
  isConfigured,
}: OwnerRazorpayCheckoutButtonProps) {
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState("");

  function startCheckout() {
    setMessage("");

    if (!isConfigured) {
      setMessage("Razorpay setup pending. Use manual payment for now.");
      return;
    }

    startTransition(async () => {
      const loaded = await loadRazorpayScript();

      if (!loaded) {
        setMessage("Unable to load Razorpay checkout. Please try manual payment.");
        return;
      }

      const formData = new FormData();
      formData.append("paymentId", paymentId);

      const order = await createOwnerRazorpayOrder(formData);

      if (!order.ok || !order.keyId || !order.orderId || !order.amount || !order.currency) {
        setMessage(order.message);
        return;
      }

      const checkout = new window.Razorpay!({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: "CRIBLY",
        description: order.description ?? "CRIBLY payment",
        order_id: order.orderId,
        prefill: {
          name: order.ownerName,
          email: order.ownerEmail,
          contact: order.ownerPhone,
        },
        theme: {
          color: "#6d28d9",
        },
        handler: async (response) => {
          const verifyData = new FormData();
          verifyData.append("paymentId", paymentId);
          verifyData.append("razorpayOrderId", response.razorpay_order_id);
          verifyData.append("razorpayPaymentId", response.razorpay_payment_id);
          verifyData.append("razorpaySignature", response.razorpay_signature);

          const result = await verifyOwnerRazorpayPayment(verifyData);
          setMessage(result.message);
        },
      });

      checkout.open();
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
        {isPending ? "Preparing..." : isConfigured ? "Pay online" : "Razorpay setup pending"}
      </Button>
      {message ? <p className="text-xs text-muted-foreground">{message}</p> : null}
    </div>
  );
}
