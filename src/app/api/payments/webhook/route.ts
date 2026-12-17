import { NextResponse } from "next/server";
import { processRazorpayWebhook } from "@/lib/payments/service";

export async function POST(req: Request) {
  const rawBody = await req.text().catch(() => "");
  if (!rawBody) {
    return NextResponse.json({ error: "Empty webhook payload" }, { status: 400 });
  }
  const signature = req.headers.get("x-razorpay-signature") || "";
  const eventId = req.headers.get("x-razorpay-event-id") || undefined;
  const outcome = await processRazorpayWebhook({ rawBody, signature, eventId });
  return NextResponse.json(outcome.body, { status: outcome.status });
}
