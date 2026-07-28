import "server-only";
import crypto from "node:crypto";

type RazorpayOrderResponse = {
  id: string;
  amount: number;
  currency: string;
  receipt?: string;
  status?: string;
};

type CreateRazorpayOrderArgs = {
  amountInRupees: number;
  receipt: string;
  notes?: Record<string, string>;
};

export function getRazorpayKeyId() {
  return process.env.RAZORPAY_KEY_ID ?? "";
}

export function isRazorpayConfigured() {
  return Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
}

export function isRazorpayWebhookConfigured() {
  return Boolean(process.env.RAZORPAY_WEBHOOK_SECRET);
}

export function getRazorpayReadiness() {
  const hasKeyId = Boolean(process.env.RAZORPAY_KEY_ID);
  const hasKeySecret = Boolean(process.env.RAZORPAY_KEY_SECRET);
  const hasWebhookSecret = Boolean(process.env.RAZORPAY_WEBHOOK_SECRET);

  return {
    hasKeyId,
    hasKeySecret,
    hasWebhookSecret,
    checkoutReady: hasKeyId && hasKeySecret,
    webhookReady: hasWebhookSecret,
    fullyReady: hasKeyId && hasKeySecret && hasWebhookSecret,
  };
}

export async function createRazorpayOrder({
  amountInRupees,
  receipt,
  notes,
}: CreateRazorpayOrderArgs): Promise<RazorpayOrderResponse> {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    throw new Error("Razorpay is not configured.");
  }

  const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
  const response = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: Math.max(amountInRupees, 0) * 100,
      currency: "INR",
      receipt,
      notes,
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Razorpay order creation failed: ${text}`);
  }

  return (await response.json()) as RazorpayOrderResponse;
}

export function verifyRazorpayPaymentSignature(args: {
  orderId: string;
  paymentId: string;
  signature: string;
}) {
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keySecret) {
    return false;
  }

  const expectedSignature = crypto
    .createHmac("sha256", keySecret)
    .update(`${args.orderId}|${args.paymentId}`)
    .digest("hex");
  const expectedBuffer = Buffer.from(expectedSignature);
  const actualBuffer = Buffer.from(args.signature);

  if (expectedBuffer.length !== actualBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuffer, actualBuffer);
}

export function verifyRazorpayWebhookSignature(args: {
  rawBody: string;
  signature: string | null;
}) {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

  if (!webhookSecret || !args.signature) {
    return false;
  }

  const expectedSignature = crypto
    .createHmac("sha256", webhookSecret)
    .update(args.rawBody)
    .digest("hex");
  const expectedBuffer = Buffer.from(expectedSignature);
  const actualBuffer = Buffer.from(args.signature);

  if (expectedBuffer.length !== actualBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuffer, actualBuffer);
}
