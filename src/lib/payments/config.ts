export function isRazorpayConfigured(): boolean {
  return Boolean(process.env.RAZORPAY_KEY_ID?.trim() && process.env.RAZORPAY_KEY_SECRET?.trim());
}

export function isDummyPaymentAllowed(): boolean {
  return process.env.NEXT_PUBLIC_DISABLE_DUMMY_PAYMENT !== "true";
}
