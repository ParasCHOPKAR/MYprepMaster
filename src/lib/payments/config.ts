export type RazorpayMode = "test" | "live" | "unconfigured";

export function getRazorpayKeyId(): string | null {
  const val =
    process.env.RAZORPAY_KEY_ID?.trim() ||
    process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID?.trim();
  return val || null;
}

export function getRazorpayKeySecret(): string | null {
  const val = process.env.RAZORPAY_KEY_SECRET?.trim();
  return val || null;
}

export function getRazorpayWebhookSecret(): string | null {
  const val = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
  return val || null;
}

export function isRazorpayConfigured(): boolean {
  return Boolean(getRazorpayKeyId() && getRazorpayKeySecret());
}

export function getRazorpayMode(): RazorpayMode {
  const keyId = getRazorpayKeyId();
  const keySecret = getRazorpayKeySecret();
  if (!keyId || !keySecret) return "unconfigured";
  if (keyId.startsWith("rzp_live_")) return "live";
  return "test";
}

export function isDummyPaymentAllowed(): boolean {
  return process.env.NEXT_PUBLIC_DISABLE_DUMMY_PAYMENT !== "true";
}
