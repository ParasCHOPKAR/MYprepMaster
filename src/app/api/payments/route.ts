import crypto from "crypto";
import { NextResponse } from "next/server";
import { apiError, parseJsonBody } from "@/lib/api/response";
import { mutateDbAsync, readDbAsync } from "@/lib/db/store";
import { requireAuth } from "@/lib/auth/session";
import { generateId, verifyHmacSignature } from "@/lib/auth/crypto";
import { addDaysIso, todayIsoDate } from "@/lib/utils/format";
import type { PlanCode } from "@/types/domain";

export async function GET() {
  const db = await readDbAsync();
  const plans = db.subscriptionPlans.filter((p) => p.isActive);

  // Return public plans cleanly; include user subscription/invoices when logged in
  const auth = await requireAuth().catch(() => ({ error: true as const }));
  if ("error" in auth) {
    return NextResponse.json({ plans, subscription: null, payments: [] });
  }

  const subscription =
    db.subscriptions.find((s) => s.userId === auth.user.id && s.status === "ACTIVE") ?? null;
  const payments = db.payments
    .filter((p) => p.userId === auth.user.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return NextResponse.json({ plans, subscription, payments });
}

export async function POST(req: Request) {
  const body = await parseJsonBody<Record<string, unknown>>(req);
  if (!body) return apiError("INVALID_JSON", "Invalid JSON payload", 400);
  const action = body.action;

  // Razorpay webhook verification (server-to-server)
  if (action === "webhook") {
    const signature = req.headers.get("x-razorpay-signature") || "";
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET || "sandbox_webhook_secret";
    const valid = verifyHmacSignature(JSON.stringify(body), signature, secret);
    if (!valid && process.env.RAZORPAY_WEBHOOK_SECRET) {
      return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
    }
    return NextResponse.json({ received: true });
  }

  const auth = await requireAuth();
  if (auth.error) return auth.error;

  if (action === "create-order") {
    const planCode = body.planCode as PlanCode;
    const billingCycle = body.billingCycle === "ANNUAL" ? "ANNUAL" : "MONTHLY";
    const idempotencyKey = body.idempotencyKey ? String(body.idempotencyKey) : undefined;
    const db = await readDbAsync();

    if (idempotencyKey) {
      const existing = db.payments.find(
        (p) => p.userId === auth.user.id && p.idempotencyKey === idempotencyKey
      );
      if (existing) {
        return NextResponse.json({
          orderId: existing.orderId,
          amountInr: existing.amountInr,
          planCode: existing.planCode,
          billingCycle: existing.billingCycle,
          razorpayKeyId: process.env.RAZORPAY_KEY_ID || null,
          paymentRecordId: existing.id,
          idempotentReplay: true,
        });
      }
    }

    const plan = db.subscriptionPlans.find((p) => p.code === planCode && p.isActive);
    if (!plan) {
      return NextResponse.json({ error: "Invalid subscription plan" }, { status: 400 });
    }

    const amountInr =
      billingCycle === "ANNUAL" ? plan.annualPriceInr : plan.monthlyPriceInr;
    const orderId = `order_${generateId("rzp")}`;
    const secret = process.env.RAZORPAY_KEY_SECRET || "mpsc_sandbox_razorpay_secret";

    const payment = await mutateDbAsync((draft) => {
      const rec = {
        id: generateId("pay"),
        userId: auth.user.id,
        planCode,
        billingCycle: billingCycle as "MONTHLY" | "ANNUAL",
        amountInr,
        orderId,
        idempotencyKey,
        invoiceNumber: `INV-2026-${String(draft.payments.length + 1).padStart(4, "0")}`,
        signatureVerified: false,
        status: "CREATED" as const,
        createdAt: new Date().toISOString(),
      };
      draft.payments.unshift(rec);
      return rec;
    });

    // Generate sandbox paymentId + signature if RAZORPAY_KEY_ID is not configured
    const sandboxPaymentId = `pay_sandbox_${crypto.randomBytes(4).toString("hex")}`;
    const sandboxSignature = crypto
      .createHmac("sha256", secret)
      .update(`${orderId}|${sandboxPaymentId}`)
      .digest("hex");

    return NextResponse.json({
      orderId,
      amountInr,
      planCode,
      billingCycle,
      razorpayKeyId: process.env.RAZORPAY_KEY_ID || null,
      paymentRecordId: payment.id,
      sandboxPayload: process.env.RAZORPAY_KEY_ID
        ? undefined
        : {
            razorpay_order_id: orderId,
            razorpay_payment_id: sandboxPaymentId,
            razorpay_signature: sandboxSignature,
          },
    });
  }

  if (action === "verify") {
    const razorpay_order_id = typeof body.razorpay_order_id === "string" ? body.razorpay_order_id : "";
    const razorpay_payment_id = typeof body.razorpay_payment_id === "string" ? body.razorpay_payment_id : "";
    const razorpay_signature = typeof body.razorpay_signature === "string" ? body.razorpay_signature : "";
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return NextResponse.json({ error: "Missing payment verification fields" }, { status: 400 });
    }

    const secret = process.env.RAZORPAY_KEY_SECRET || "mpsc_sandbox_razorpay_secret";
    const isValidSig = verifyHmacSignature(
      `${razorpay_order_id}|${razorpay_payment_id}`,
      razorpay_signature,
      secret
    );
    if (!isValidSig) {
      return NextResponse.json({ error: "Payment signature verification failed" }, { status: 400 });
    }

    const outcome = await mutateDbAsync((db) => {
      const payment = db.payments.find(
        (p) => p.orderId === razorpay_order_id && p.userId === auth.user.id
      );
      if (!payment) return { error: "Order not found", status: 404 };

      // Idempotent guard
      if (payment.status === "PAID") {
        return { alreadyProcessed: true, payment };
      }

      payment.paymentId = razorpay_payment_id;
      payment.signatureVerified = true;
      payment.status = "PAID";

      for (const s of db.subscriptions) {
        if (s.userId === auth.user.id && s.status === "ACTIVE") {
          s.status = "EXPIRED";
        }
      }

      const today = todayIsoDate();
      const sub = {
        id: generateId("sub"),
        userId: auth.user.id,
        planCode: payment.planCode,
        billingCycle: payment.billingCycle,
        status: "ACTIVE" as const,
        startedAt: today,
        expiresAt: addDaysIso(today, payment.billingCycle === "ANNUAL" ? 365 : 30),
        autoRenew: true,
      };
      db.subscriptions.unshift(sub);

      const user = db.users.find((u) => u.id === auth.user.id);
      if (user) {
        user.planCode = payment.planCode;
        user.updatedAt = new Date().toISOString();
      }

      db.notifications.unshift({
        id: generateId("notif"),
        userId: auth.user.id,
        type: "SUBSCRIPTION",
        title: `${payment.planCode} Plan Activated`,
        message: `Payment verified (₹${payment.amountInr}). Your subscription is active until ${sub.expiresAt}.`,
        href: "/subscription",
        read: false,
        createdAt: new Date().toISOString(),
      });

      return { payment, subscription: sub };
    });

    if ("error" in outcome) {
      return NextResponse.json({ error: outcome.error }, { status: outcome.status });
    }
    return NextResponse.json(outcome);
  }

  if (action === "cancel") {
    await mutateDbAsync((db) => {
      const sub = db.subscriptions.find(
        (s) => s.userId === auth.user.id && s.status === "ACTIVE"
      );
      if (sub) {
        sub.autoRenew = false;
        sub.status = "CANCELLED";
      }
    });
    return NextResponse.json({ message: "Subscription auto-renewal cancelled" });
  }

  return NextResponse.json({ error: "Unknown payment action" }, { status: 400 });
}
