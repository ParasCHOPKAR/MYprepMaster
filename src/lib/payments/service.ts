import { appendAuditLog } from "@/lib/auth/audit";
import { generateId, verifyHmacSignature } from "@/lib/auth/crypto";
import { mutateDbAsync } from "@/lib/db/store";
import { normalizePlanCode } from "@/lib/permissions/entitlements";
import {
  getRazorpayKeyId,
  getRazorpayKeySecret,
  getRazorpayWebhookSecret,
} from "@/lib/payments/config";
import { addDaysIso, todayIsoDate } from "@/lib/utils/format";
import type { DatabaseSchema, PaymentRecord, Subscription } from "@/types/domain";

const VALID_METHODS = ["UPI", "CARD", "NETBANKING", "WALLET", "FREE"] as const;

export function normalizePaymentMethod(raw?: string | null): PaymentRecord["paymentMethod"] {
  const upper = String(raw || "UPI").toUpperCase();
  if ((VALID_METHODS as readonly string[]).includes(upper)) {
    return upper as PaymentRecord["paymentMethod"];
  }
  return "UPI";
}

export interface VerifiedRazorpayPaymentInfo {
  id: string;
  order_id?: string;
  amount: number;
  currency: string;
  status: string;
  method?: string;
  vpa?: string;
  bank?: string;
  wallet?: string;
  card?: { last4?: string; network?: string };
}

/**
 * Fetches verified payment details from Razorpay REST API when configured so server activation
 * validates exact captured amount, currency, and payment method metadata.
 */
export async function fetchRazorpayPaymentDetails(
  paymentId: string
): Promise<VerifiedRazorpayPaymentInfo | null> {
  const keyId = getRazorpayKeyId();
  const keySecret = getRazorpayKeySecret();
  if (!keyId || !keySecret) return null;

  try {
    const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
    const res = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`, {
      method: "GET",
      headers: { Authorization: `Basic ${authHeader}` },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    return (await res.json()) as VerifiedRazorpayPaymentInfo;
  } catch {
    return null;
  }
}

export function buildRazorpayDetailsLabel(
  info: VerifiedRazorpayPaymentInfo | null,
  fallbackLabel?: string
): string | undefined {
  if (!info) return fallbackLabel;
  const method = (info.method || "").toLowerCase();
  if (method === "upi" && info.vpa) return `Razorpay UPI • ${info.vpa}`;
  if (method === "card" && info.card?.last4) {
    return `Razorpay ${info.card.network || "Card"} •••• ${info.card.last4}`;
  }
  if (method === "netbanking" && info.bank) return `Razorpay NetBanking • ${info.bank}`;
  if (method === "wallet" && info.wallet) return `Razorpay Wallet • ${info.wallet}`;
  if (info.method) return `Razorpay ${info.method.toUpperCase()}`;
  return fallbackLabel || "Razorpay Verified Checkout";
}

export function activateVerifiedOrderInDraft(
  db: DatabaseSchema,
  params: {
    orderId: string;
    userId?: string;
    paymentId: string;
    paymentMethod?: PaymentRecord["paymentMethod"];
    paymentDetailsLabel?: string;
    sourceLabel: string;
    webhookEventId?: string;
  }
):
  | { error: string; status: number }
  | { alreadyProcessed: true; payment: PaymentRecord; subscription: Subscription | null }
  | { payment: PaymentRecord; subscription: Subscription } {
  const payment = db.payments.find(
    (p) => p.orderId === params.orderId && (!params.userId || p.userId === params.userId)
  );
  if (!payment) return { error: "Order not found", status: 404 };

  if (params.webhookEventId) {
    const existingEvents = payment.processedWebhookEvents ?? [];
    if (!existingEvents.includes(params.webhookEventId)) {
      payment.processedWebhookEvents = [...existingEvents, params.webhookEventId].slice(-20);
    }
  }

  if (payment.status === "PAID") {
    const currentSub =
      db.subscriptions.find((s) => s.userId === payment.userId && s.status === "ACTIVE") ?? null;
    return { alreadyProcessed: true, payment, subscription: currentSub };
  }

  const nowIso = new Date().toISOString();
  const method = params.paymentMethod || "UPI";
  const gateway =
    payment.gateway === "RAZORPAY"
      ? "RAZORPAY"
      : payment.gateway === "ADMIN_GRANT"
      ? "ADMIN_GRANT"
      : "DUMMY";

  payment.paymentId = params.paymentId;
  payment.signatureVerified = true;
  payment.paymentMethod = method;
  payment.paymentDetailsLabel =
    params.paymentDetailsLabel ||
    `${gateway === "DUMMY" ? "Test " : gateway === "ADMIN_GRANT" ? "Admin " : ""}${method}`;
  payment.failureReason = undefined;
  payment.paidAt = nowIso;
  payment.status = "PAID";

  for (const s of db.subscriptions) {
    if (s.userId === payment.userId && s.status === "ACTIVE") {
      s.status = "EXPIRED";
    }
  }

  const today = todayIsoDate();
  const sub: Subscription = {
    id: generateId("sub"),
    userId: payment.userId,
    planCode: payment.planCode,
    billingCycle: payment.billingCycle,
    status: "ACTIVE",
    startedAt: today,
    expiresAt: addDaysIso(today, payment.billingCycle === "ANNUAL" ? 365 : 30),
    autoRenew: true,
  };
  db.subscriptions.unshift(sub);

  const user = db.users.find((u) => u.id === payment.userId);
  if (user) {
    user.planCode = payment.planCode;
    user.updatedAt = nowIso;
  }

  db.notifications.unshift({
    id: generateId("notif"),
    userId: payment.userId,
    type: "SUBSCRIPTION",
    title: `${payment.planCode} Plan Activated`,
    message: `Payment verified (₹${payment.amountInr} via ${payment.paymentDetailsLabel}). Active until ${sub.expiresAt}.`,
    href: "/subscription",
    read: false,
    createdAt: nowIso,
  });

  appendAuditLog(db, {
    actorId: payment.userId,
    actorEmail: user?.email || payment.userId,
    actorRole: user?.role || "student",
    action: "PAYMENT_VERIFIED",
    entityType: "Payment",
    entityId: payment.id,
    details: `${payment.planCode} (${payment.billingCycle}) ₹${payment.amountInr} via ${gateway} (${payment.paymentMethod}) [${params.sourceLabel}]`,
  });

  return { payment, subscription: sub };
}

export function markOrderFailedInDraft(
  db: DatabaseSchema,
  params: {
    orderId: string;
    userId?: string;
    reason: string;
    webhookEventId?: string;
  }
): PaymentRecord | null {
  const payment = db.payments.find(
    (p) => p.orderId === params.orderId && (!params.userId || p.userId === params.userId)
  );
  if (!payment) return null;
  if (params.webhookEventId) {
    const existingEvents = payment.processedWebhookEvents ?? [];
    if (!existingEvents.includes(params.webhookEventId)) {
      payment.processedWebhookEvents = [...existingEvents, params.webhookEventId].slice(-20);
    }
  }
  if (payment.status !== "PAID") {
    payment.status = "FAILED";
    payment.failureReason = params.reason;
    const user = db.users.find((u) => u.id === payment.userId);
    appendAuditLog(db, {
      actorId: payment.userId,
      actorEmail: user?.email || payment.userId,
      actorRole: user?.role || "student",
      action: "PAYMENT_FAILED",
      entityType: "Payment",
      entityId: payment.id,
      details: `Order ${payment.orderId} marked FAILED: ${params.reason}`,
    });
  }
  return payment;
}

/**
 * Ensures non-demo students do not retain paid tiers (STARTER, AI_COACH, PRO)
 * without either a verified PAID payment record or an explicit Admin grant audit entry.
 */
export function reconcileUnpaidPlanInDraft(db: DatabaseSchema, userId?: string): boolean {
  let changed = false;

  for (const user of db.users) {
    if (userId && user.id !== userId) continue;
    if (user.role !== "student") continue;
    if (user.email.toLowerCase().endsWith("@mpscmaster.in")) continue;

    const normUserPlan = normalizePlanCode(user.planCode);
    const unpaidPaidSubs = db.subscriptions.filter(
      (s) =>
        s.userId === user.id &&
        s.status === "ACTIVE" &&
        normalizePlanCode(s.planCode) !== "FREE"
    );

    if (normUserPlan === "FREE" && unpaidPaidSubs.length === 0) continue;

    const hasVerifiedPayment = db.payments.some(
      (p) => p.userId === user.id && p.status === "PAID"
    );
    const hasAdminGrant = db.auditLogs.some(
      (a) =>
        a.entityType === "User" &&
        a.entityId === user.id &&
        a.action === "UPDATE_USER_ACCOUNT"
    );

    if (hasVerifiedPayment || hasAdminGrant) continue;

    user.planCode = "FREE";
    user.updatedAt = new Date().toISOString();
    for (const sub of unpaidPaidSubs) {
      sub.planCode = "FREE";
    }
    appendAuditLog(db, {
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: "UNPAID_PLAN_REVERTED",
      entityType: "User",
      entityId: user.id,
      details: `Reverted unpaid ${normUserPlan} plan to FREE; checkout payment required`,
    });
    changed = true;
  }

  return changed;
}

/**
 * Verifies exact raw-body Razorpay HMAC-SHA256 webhook signature and reconciles
 * `payment.captured`, `order.paid`, and `payment.failed` events idempotently.
 */
export async function processRazorpayWebhook(params: {
  rawBody: string;
  signature: string;
  eventId?: string;
  overrideWebhookSecret?: string;
}): Promise<{ ok: boolean; status: number; body: Record<string, unknown> }> {
  const configuredSecret =
    params.overrideWebhookSecret?.trim() || getRazorpayWebhookSecret();

  if (process.env.NODE_ENV === "production" && !configuredSecret) {
    return {
      ok: false,
      status: 503,
      body: { error: "RAZORPAY_WEBHOOK_SECRET is not configured on the server" },
    };
  }

  const secretToUse = configuredSecret || "sandbox_webhook_secret";
  if (!params.signature || !verifyHmacSignature(params.rawBody, params.signature, secretToUse)) {
    return { ok: false, status: 401, body: { error: "Invalid Razorpay webhook signature" } };
  }

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(params.rawBody) as Record<string, unknown>;
  } catch {
    return { ok: false, status: 400, body: { error: "Invalid webhook JSON body" } };
  }

  const event = typeof parsed.event === "string" ? parsed.event : "";
  const payload = (parsed.payload as Record<string, unknown> | undefined) || {};
  const paymentWrapper = (payload.payment as Record<string, unknown> | undefined) || {};
  const entity = (paymentWrapper.entity as Record<string, unknown> | undefined) || {};
  const orderWrapper = (payload.order as Record<string, unknown> | undefined) || {};
  const orderEntity = (orderWrapper.entity as Record<string, unknown> | undefined) || {};

  const orderId = String(entity.order_id || orderEntity.id || "").trim();
  const paymentId = String(entity.id || "").trim();
  const eventId = params.eventId?.trim() || undefined;

  if ((event === "payment.captured" || event === "order.paid") && orderId && paymentId) {
    const amountPaise = Number(entity.amount || orderEntity.amount || 0);
    const currency = String(entity.currency || orderEntity.currency || "INR").toUpperCase();
    if (currency !== "INR") {
      return { ok: false, status: 400, body: { error: "Unsupported webhook payment currency" } };
    }

    const info: VerifiedRazorpayPaymentInfo = {
      id: paymentId,
      order_id: orderId,
      amount: amountPaise,
      currency,
      status: String(entity.status || "captured"),
      method: entity.method ? String(entity.method) : undefined,
      vpa: entity.vpa ? String(entity.vpa) : undefined,
      bank: entity.bank ? String(entity.bank) : undefined,
      wallet: entity.wallet ? String(entity.wallet) : undefined,
      card: entity.card as { last4?: string; network?: string } | undefined,
    };

    const result = await mutateDbAsync((db) => {
      if (eventId && db.payments.some((p) => p.processedWebhookEvents?.includes(eventId))) {
        return { duplicateEvent: true as const };
      }

      const target = db.payments.find((p) => p.orderId === orderId);
      if (!target) return { ignored: "Order not found in store" as const };
      if (amountPaise > 0 && amountPaise !== Math.round(target.amountInr * 100)) {
        return { error: "Webhook amount mismatch", status: 400 };
      }
      return activateVerifiedOrderInDraft(db, {
        orderId,
        paymentId,
        paymentMethod: normalizePaymentMethod(info.method),
        paymentDetailsLabel: buildRazorpayDetailsLabel(info),
        sourceLabel: `webhook:${event}`,
        webhookEventId: eventId,
      });
    });

    if ("error" in result) {
      return {
        ok: false,
        status: (result.status as number) || 400,
        body: { error: result.error },
      };
    }

    if ("duplicateEvent" in result || "alreadyProcessed" in result) {
      return {
        ok: true,
        status: 200,
        body: {
          received: true,
          event,
          eventId,
          alreadyProcessed: true,
          duplicateIgnored: true,
        },
      };
    }

    return { ok: true, status: 200, body: { received: true, event, eventId, reconciled: true } };
  }

  if (event === "payment.failed" && orderId) {
    const reason = String(
      entity.error_description || entity.error_reason || "Payment failed on Razorpay"
    );
    const failOutcome = await mutateDbAsync((db) => {
      if (eventId && db.payments.some((p) => p.processedWebhookEvents?.includes(eventId))) {
        return { duplicateEvent: true as const };
      }
      const updated = markOrderFailedInDraft(db, { orderId, reason, webhookEventId: eventId });
      return { updated };
    });

    if ("duplicateEvent" in failOutcome) {
      return {
        ok: true,
        status: 200,
        body: { received: true, event, eventId, duplicateIgnored: true },
      };
    }
    return {
      ok: true,
      status: 200,
      body: { received: true, event, eventId, recordedFailure: Boolean(failOutcome.updated) },
    };
  }

  return { ok: true, status: 200, body: { received: true, event: event || "ignored", eventId } };
}
