"use client";

import { createOwnerRazorpayOrder, verifyOwnerRazorpayPayment } from "../actions";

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
  image?: string;
  order_id: string;
  prefill?: {
    name?: string | null;
    email?: string | null;
    contact?: string | null;
  };
  theme?: {
    color?: string;
  };
  modal?: {
    ondismiss?: () => void;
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

export async function startOwnerRazorpayCheckout(args: {
  paymentId: string;
  onMessage: (message: string) => void;
  onSuccess: () => void;
}) {
  const loaded = await loadRazorpayScript();

  if (!loaded) {
    args.onMessage("Unable to load Razorpay checkout. Please try again.");
    return;
  }

  const formData = new FormData();
  formData.append("paymentId", args.paymentId);

  const order = await createOwnerRazorpayOrder(formData);

  if (!order.ok || !order.keyId || !order.orderId || !order.amount || !order.currency) {
    args.onMessage(order.message);
    return;
  }

  const checkout = new window.Razorpay!({
    key: order.keyId,
    amount: order.amount,
    currency: order.currency,
    name: "CRIBLY",
    description: order.description ?? "CRIBLY payment",
    image: "/icon.png",
    order_id: order.orderId,
    prefill: {
      name: order.ownerName,
      email: order.ownerEmail,
      contact: order.ownerPhone,
    },
    theme: {
      color: "#4f16ff",
    },
    modal: {
      ondismiss: () => {
        args.onMessage("Payment window closed. Your invoice is still pending.");
      },
    },
    handler: async (response) => {
      const verifyData = new FormData();
      verifyData.append("paymentId", args.paymentId);
      verifyData.append("razorpayOrderId", response.razorpay_order_id);
      verifyData.append("razorpayPaymentId", response.razorpay_payment_id);
      verifyData.append("razorpaySignature", response.razorpay_signature);

      const result = await verifyOwnerRazorpayPayment(verifyData);
      args.onMessage(result.message);
      if (result.ok) {
        args.onSuccess();
      }
    },
  });

  checkout.open();
}
