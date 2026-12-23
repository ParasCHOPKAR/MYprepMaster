import crypto from "crypto";
import { NextResponse } from "next/server";
import { apiError } from "@/lib/api/response";
import { mutateDbAsync, readDbAsync } from "@/lib/db/store";
import { requireAuth } from "@/lib/auth/session";
import { appendAuditLog } from "@/lib/auth/audit";
import { generateId, verifyHmacSignature } from "@/lib/auth/crypto";
import {
  getRazorpayKeyId,
  getRazorpayKeySecret,
  getRazorpayMode,
  isDummyPaymentAllowed,
  isRazorpayConfigured,
} from "@/lib/payments/config";
import {
  activateVerifiedOrderInDraft,
  buildRazorpayDetailsLabel,
  fetchRazorpayPaymentDetails,
  markOrderFailedInDraft,
  normalizePaymentMethod,
  processRazorpayWebhook,
} from "@/lib/payments/service";
import { addDaysIso, todayIsoDate } from "@/lib/utils/format";
import type { PaymentRecord, PlanCode } from "@/types/domain";

function getSigningSecret(gateway: "RAZORPAY" | "DUMMY"): string {
  const keySecret = getRazorpayKeySecret();
  if (gateway === "RAZORPAY" && keySecret) {
    return keySecret;
  }
  return keySecret || process.env.AUTH_SECRET?.trim() || "mpsc_sandbox_razorpay_secret";
}

async function createLiveRazorpayOrder(params: {
  amountInr: number;
  receipt: string;
  planCode: PlanCode;
  userId: string;
}): Promise<{ id: string } | null> {
  const keyId = getRazorpayKeyId();
  const keySecret = getRazorpayKeySecret();
  if (!keyId || !keySecret) return null;

  const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Basic ${authHeader}`,
    },
    body: JSON.stringify({
      amount: Math.round(params.amountInr * 100),
      currency: "INR",
      receipt: params.receipt,
      notes: {
        planCode: params.planCode,
        userId: params.userId,
      },
    }),
    signal: AbortSignal.timeout(8000),
  });

  if (!res.ok) {
    const rawErr = await res.text().catch(() => "");
    let description = rawErr;
    try {
      const parsedErr = JSON.parse(rawErr) as { error?: { description?: string } };
      if (parsedErr?.error?.description) {
        description = `Razorpay error: ${parsedErr.error.description}. Check RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET.`;
      }
    } catch {
      // Preserve raw error text if non-JSON
    }
    throw new Error(description || `Razorpay order creation failed (${res.status})`);
  }

  return (await res.json()) as { id: string };
}

export async function GET() {
  const db = await readDbAsync(true);
  const plans = db.subscriptionPlans.filter((p) => p.isActive);
  const razorpayConfigured = isRazorpayConfigured();
  const razorpayMode = getRazorpayMode();
  const dummyPaymentEnabled = isDummyPaymentAllowed();

  // Return public plans cleanly; include user subscription/invoices when logged in
  const auth = await requireAuth().catch(() => ({ error: true as const }));
  if ("error" in auth) {
    return NextResponse.json({
      plans,
      subscription: null,
      payments: [],
      razorpayConfigured,
      razorpayMode,
      dummyPaymentEnabled,
    });
  }

  const subscription =
    db.subscriptions
      .filter((s) => s.userId === auth.user.id && s.status === "ACTIVE")
      .sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0] ?? null;
  const payments = db.payments
    .filter((p) => p.userId === auth.user.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return NextResponse.json({
    plans,
    subscription,
    payments,
    razorpayConfigured,
    razorpayMode,
    dummyPaymentEnabled,
  });
}

export async function POST(req: Request) {
  const rawBody = await req.text().catch(() => "");
  if (!rawBody) {
    return apiError("INVALID_JSON", "Empty request body", 400);
  }

  // Real Razorpay server-to-server webhook carries `x-razorpay-signature` over rawBody
  const webhookSig = req.headers.get("x-razorpay-signature");
  const eventId = req.headers.get("x-razorpay-event-id") || undefined;
  if (webhookSig) {
    const outcome = await processRazorpayWebhook({ rawBody, signature: webhookSig, eventId });
    return NextResponse.json(outcome.body, { status: outcome.status });
  }

  let body: Record<string, unknown>;
  try {
    body = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    return apiError("INVALID_JSON", "Invalid JSON payload", 400);
  }

  const action = body.action;
  if (action === "webhook") {
    const outcome = await processRazorpayWebhook({ rawBody, signature: "" });
    return NextResponse.json(outcome.body, { status: outcome.status });
  }

  const auth = await requireAuth();
  if (auth.error) return auth.error;

  if (action === "activate-free") {
    const nowIso = new Date().toISOString();
    const today = todayIsoDate();

    const outcome = await mutateDbAsync((db) => {
      for (const s of db.subscriptions) {
        if (s.userId === auth.user.id && s.status === "ACTIVE") {
          s.status = "EXPIRED";
        }
      }
      const sub = {
        id: generateId("sub"),
        userId: auth.user.id,
        planCode: "FREE" as const,
        billingCycle: "MONTHLY" as const,
        status: "ACTIVE" as const,
        startedAt: today,
        expiresAt: addDaysIso(today, 365),
        autoRenew: true,
      };
      db.subscriptions.unshift(sub);

      const user = db.users.find((u) => u.id === auth.user.id);
      if (user) {
        user.planCode = "FREE";
        user.updatedAt = nowIso;
      }

      appendAuditLog(db, {
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        actorRole: auth.user.role,
        action: "SUBSCRIPTION_SWITCHED_FREE",
        entityType: "Subscription",
        entityId: sub.id,
        details: "Switched account to FREE plan",
      });

      return { subscription: sub };
    });

    return NextResponse.json({
      message: "Switched to Free plan cleanly.",
      ...outcome,
    });
  }

  if (action === "create-order") {
    const planCode = body.planCode as PlanCode;
    const billingCycle = body.billingCycle === "ANNUAL" ? "ANNUAL" : "MONTHLY";
    const idempotencyKey = body.idempotencyKey ? String(body.idempotencyKey) : undefined;
    const requestedMode = body.checkoutMode === "RAZORPAY" ? "RAZORPAY" : "DUMMY";
    const razorpayReady = isRazorpayConfigured();
    const razorpayMode = getRazorpayMode();
    const dummyAllowed = isDummyPaymentAllowed();

    if (requestedMode === "RAZORPAY" && !razorpayReady) {
      return NextResponse.json(
        {
          error:
            "Razorpay Test/Live API keys (RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET) are not configured on the server yet.",
        },
        { status: 503 }
      );
    }

    const useRazorpay =
      requestedMode === "RAZORPAY" ? razorpayReady : razorpayReady && body.checkoutMode !== "DUMMY";

    if (!useRazorpay && !dummyAllowed) {
      return NextResponse.json(
        { error: "Dummy payments are disabled and Razorpay keys are not configured." },
        { status: 503 }
      );
    }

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
          gateway: existing.gateway || "DUMMY",
          razorpayMode,
          razorpayKeyId: existing.gateway === "RAZORPAY" ? getRazorpayKeyId() : null,
          paymentRecordId: existing.id,
          invoiceNumber: existing.invoiceNumber,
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
    if (amountInr <= 0) {
      return NextResponse.json(
        { error: "Free plans do not require payment checkout. Use Free activation." },
        { status: 400 }
      );
    }

    const gateway: "RAZORPAY" | "DUMMY" = useRazorpay ? "RAZORPAY" : "DUMMY";
    const invoiceNumber = `INV-2026-${String(db.payments.length + 1).padStart(4, "0")}`;

    let orderId = `order_dummy_${generateId("pay")}`;
    if (gateway === "RAZORPAY") {
      try {
        const liveOrder = await createLiveRazorpayOrder({
          amountInr,
          receipt: invoiceNumber,
          planCode,
          userId: auth.user.id,
        });
        if (liveOrder?.id) {
          orderId = liveOrder.id;
        }
      } catch (err) {
        return NextResponse.json(
          {
            error:
              err instanceof Error
                ? err.message
                : "Razorpay order creation failed. Check RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET.",
          },
          { status: 502 }
        );
      }
    }

    const payment = await mutateDbAsync((draft) => {
      const rec: PaymentRecord = {
        id: generateId("pay"),
        userId: auth.user.id,
        planCode,
        billingCycle: billingCycle as "MONTHLY" | "ANNUAL",
        amountInr,
        orderId,
        idempotencyKey,
        invoiceNumber,
        gateway,
        signatureVerified: false,
        status: "CREATED",
        createdAt: new Date().toISOString(),
      };
      draft.payments.unshift(rec);
      return rec;
    });

    const dummySecret = getSigningSecret("DUMMY");
    const dummyPaymentId = `pay_dummy_${crypto.randomBytes(4).toString("hex")}`;
    const dummySignature = crypto
      .createHmac("sha256", dummySecret)
      .update(`${orderId}|${dummyPaymentId}`)
      .digest("hex");

    return NextResponse.json({
      orderId,
      amountInr,
      planCode,
      planName: plan.name,
      billingCycle,
      gateway,
      razorpayMode,
      invoiceNumber: payment.invoiceNumber,
      razorpayKeyId: gateway === "RAZORPAY" ? getRazorpayKeyId() : null,
      paymentRecordId: payment.id,
      sandboxPayload:
        gateway === "DUMMY"
          ? {
              razorpay_order_id: orderId,
              razorpay_payment_id: dummyPaymentId,
              razorpay_signature: dummySignature,
            }
          : undefined,
    });
  }

  if (action === "verify") {
    const razorpay_order_id =
      typeof body.razorpay_order_id === "string" ? body.razorpay_order_id : "";
    const razorpay_payment_id =
      typeof body.razorpay_payment_id === "string" ? body.razorpay_payment_id : "";
    const razorpay_signature =
      typeof body.razorpay_signature === "string" ? body.razorpay_signature : "";
    let paymentMethod = normalizePaymentMethod(
      typeof body.paymentMethod === "string" ? body.paymentMethod : "UPI"
    );
    let paymentDetailsLabel =
      typeof body.paymentDetailsLabel === "string" && body.paymentDetailsLabel.trim()
        ? body.paymentDetailsLabel.trim().slice(0, 80)
        : undefined;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return NextResponse.json({ error: "Missing payment verification fields" }, { status: 400 });
    }

    const dbRead = await readDbAsync();
    const targetOrder = dbRead.payments.find(
      (p) => p.orderId === razorpay_order_id && p.userId === auth.user.id
    );
    if (!targetOrder) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const gateway = targetOrder.gateway === "RAZORPAY" ? "RAZORPAY" : "DUMMY";
    if (gateway === "DUMMY" && !isDummyPaymentAllowed()) {
      return NextResponse.json({ error: "Dummy payments are disabled" }, { status: 403 });
    }

    const secret = getSigningSecret(gateway);
    const isValidSig = verifyHmacSignature(
      `${razorpay_order_id}|${razorpay_payment_id}`,
      razorpay_signature,
      secret
    );
    if (!isValidSig) {
      return NextResponse.json({ error: "Payment signature verification failed" }, { status: 400 });
    }

    if (targetOrder.status === "PAID" && targetOrder.paymentId && targetOrder.paymentId !== razorpay_payment_id) {
      return NextResponse.json(
        { error: "Order has already been fulfilled with another payment transaction." },
        { status: 409 }
      );
    }

    if (gateway === "RAZORPAY") {
      const fetched = await fetchRazorpayPaymentDetails(razorpay_payment_id);
      if (fetched) {
        if (fetched.order_id && fetched.order_id !== razorpay_order_id) {
          return NextResponse.json({ error: "Razorpay payment order ID mismatch" }, { status: 400 });
        }
        if (fetched.currency && fetched.currency.toUpperCase() !== "INR") {
          return NextResponse.json({ error: "Unexpected Razorpay payment currency" }, { status: 400 });
        }
        const statusLower = String(fetched.status || "").toLowerCase();
        if (statusLower !== "captured" && statusLower !== "authorized") {
          return NextResponse.json(
            { error: "Payment was not authorized or captured by Razorpay" },
            { status: 400 }
          );
        }
        if (fetched.amount !== Math.round(targetOrder.amountInr * 100)) {
          return NextResponse.json({ error: "Captured Razorpay amount mismatch" }, { status: 400 });
        }
        if (fetched.method) {
          paymentMethod = normalizePaymentMethod(fetched.method);
        }
        paymentDetailsLabel = buildRazorpayDetailsLabel(fetched, paymentDetailsLabel);
      }
    }

    const outcome = await mutateDbAsync((db) =>
      activateVerifiedOrderInDraft(db, {
        orderId: razorpay_order_id,
        userId: auth.user.id,
        paymentId: razorpay_payment_id,
        paymentMethod,
        paymentDetailsLabel,
        sourceLabel: gateway === "RAZORPAY" ? `razorpay_${getRazorpayMode()}` : "dummy_checkout",
      })
    );

    if ("error" in outcome) {
      return NextResponse.json({ error: outcome.error }, { status: outcome.status });
    }
    return NextResponse.json(outcome);
  }

  if (action === "mark-failed") {
    const orderId = typeof body.orderId === "string" ? body.orderId : "";
    const reason =
      typeof body.reason === "string" && body.reason.trim()
        ? body.reason.trim().slice(0, 120)
        : "Payment declined in checkout";

    if (!orderId) {
      return NextResponse.json({ error: "orderId is required" }, { status: 400 });
    }

    const updated = await mutateDbAsync((db) =>
      markOrderFailedInDraft(db, { orderId, userId: auth.user.id, reason })
    );

    if (!updated) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    return NextResponse.json({ payment: updated, message: reason });
  }

  if (action === "cancel") {
    await mutateDbAsync((db) => {
      const sub = db.subscriptions.find(
        (s) => s.userId === auth.user.id && s.status === "ACTIVE"
      );
      if (sub) {
        sub.autoRenew = false;
        appendAuditLog(db, {
          actorId: auth.user.id,
          actorEmail: auth.user.email,
          actorRole: auth.user.role,
          action: "SUBSCRIPTION_AUTORENEW_CANCELLED",
          entityType: "Subscription",
          entityId: sub.id,
          details: `Cancelled auto-renewal on ${sub.planCode} (${sub.billingCycle}); active until ${sub.expiresAt}`,
        });
      }
    });
    return NextResponse.json({
      message: "Subscription auto-renewal turned off. Your current plan remains active until expiry.",
    });
  }

  return NextResponse.json({ error: "Unknown payment action" }, { status: 400 });
}
