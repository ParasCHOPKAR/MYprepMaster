import { NextResponse } from "next/server";
import { appendAuditLog } from "@/lib/auth/audit";
import { generateId } from "@/lib/auth/crypto";
import { isProductionRealDbMode, mutateDbAsync, readDbAsync } from "@/lib/db/store";
import { requireRole } from "@/lib/auth/session";
import { normalizePlanCode } from "@/lib/permissions/entitlements";
import {
  getRazorpayMode,
  getRazorpayWebhookSecret,
  isDummyPaymentAllowed,
  isRazorpayConfigured,
} from "@/lib/payments/config";
import {
  activateVerifiedOrderInDraft,
  markOrderFailedInDraft,
  normalizePaymentMethod,
} from "@/lib/payments/service";
import { addDaysIso, todayIsoDate } from "@/lib/utils/format";
import type { PaymentRecord, PlanCode } from "@/types/domain";

export async function GET() {
  const auth = await requireRole(["super_admin"]);
  if (auth.error) return auth.error;

  const db = await readDbAsync(true);
  const realDbOnly = isProductionRealDbMode();
  const activeUsers = db.users.filter(
    (u) =>
      u.status !== "deleted" &&
      (!realDbOnly || !u.email.toLowerCase().endsWith("@mpscmaster.in"))
  );
  const userById = new Map(activeUsers.map((u) => [u.id, u]));

  const payments = [...db.payments]
    .filter((p) => !realDbOnly || (!p.id.startsWith("pay_demo_") && userById.has(p.userId)))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((p) => {
      const owner = userById.get(p.userId);
      return {
        ...p,
        userName: owner?.fullName || p.userId,
        userEmail: owner?.email || "",
      };
    });

  const subscriptions = [...db.subscriptions]
    .filter((s) => !realDbOnly || (!s.id.startsWith("sub_demo_") && userById.has(s.userId)))
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
    .map((s) => {
      const owner = userById.get(s.userId);
      return {
        ...s,
        userName: owner?.fullName || s.userId,
        userEmail: owner?.email || "",
      };
    });

  const paid = payments.filter((p) => p.status === "PAID");
  const razorpayRevenueInr = paid
    .filter((p) => p.gateway === "RAZORPAY")
    .reduce((acc, p) => acc + p.amountInr, 0);
  const adminGrantRevenueInr = paid
    .filter((p) => p.gateway === "ADMIN_GRANT")
    .reduce((acc, p) => acc + p.amountInr, 0);
  const dummyRevenueInr = paid
    .filter((p) => p.gateway !== "RAZORPAY" && p.gateway !== "ADMIN_GRANT")
    .reduce((acc, p) => acc + p.amountInr, 0);

  const students = activeUsers.map((u) => ({
    id: u.id,
    fullName: u.fullName,
    email: u.email,
    role: u.role,
    planCode: u.planCode,
  }));

  return NextResponse.json({
    subscriptionPlans: db.subscriptionPlans,
    payments,
    subscriptions,
    students,
    summary: {
      totalRevenueInr: razorpayRevenueInr + adminGrantRevenueInr + dummyRevenueInr,
      razorpayRevenueInr,
      adminGrantRevenueInr,
      dummyRevenueInr,
      paidCount: paid.length,
      createdCount: payments.filter((p) => p.status === "CREATED").length,
      failedCount: payments.filter((p) => p.status === "FAILED").length,
      refundedCount: payments.filter((p) => p.status === "REFUNDED").length,
      activePaidSubscriptions: subscriptions.filter(
        (s) => s.status === "ACTIVE" && normalizePlanCode(s.planCode) !== "FREE"
      ).length,
    },
    gateway: {
      razorpayConfigured: isRazorpayConfigured(),
      razorpayMode: getRazorpayMode(),
      razorpayWebhookConfigured: Boolean(getRazorpayWebhookSecret()),
      dummyPaymentEnabled: isDummyPaymentAllowed(),
    },
  });
}

export async function POST(req: Request) {
  const auth = await requireRole(["super_admin"]);
  if (auth.error) return auth.error;

  const body = await req.json().catch(() => null);
  if (!body || body.action !== "manual-grant") {
    return NextResponse.json({ error: "Unsupported payment action" }, { status: 400 });
  }

  const userId = String(body.userId || "").trim();
  const planCode = normalizePlanCode(String(body.planCode || "FREE")) as PlanCode;
  const billingCycle = body.billingCycle === "ANNUAL" ? "ANNUAL" : "MONTHLY";
  const amountInr = Math.max(0, Number(body.amountInr ?? 0));
  const method = normalizePaymentMethod(body.paymentMethod || "UPI");
  const note = String(body.note || "Admin manual plan activation").trim().slice(0, 100);

  if (!userId) {
    return NextResponse.json({ error: "Student userId is required" }, { status: 400 });
  }

  const outcome = await mutateDbAsync((db) => {
    const user = db.users.find((u) => u.id === userId && u.status !== "deleted");
    if (!user) return { error: "User not found", status: 404 as const };

    const nowIso = new Date().toISOString();
    const orderId = `order_admin_${generateId("ord")}`;
    const paymentId = `pay_admin_${generateId("tx")}`;
    const invoiceNumber = `INV-2026-${String(db.payments.length + 1).padStart(4, "0")}`;

    const created: PaymentRecord = {
      id: generateId("pay"),
      userId: user.id,
      planCode,
      billingCycle,
      amountInr,
      orderId,
      paymentId,
      invoiceNumber,
      gateway: "ADMIN_GRANT",
      paymentMethod: amountInr === 0 ? "FREE" : method,
      paymentDetailsLabel: note,
      signatureVerified: true,
      status: "CREATED",
      createdAt: nowIso,
    };
    db.payments.unshift(created);

    const activated = activateVerifiedOrderInDraft(db, {
      orderId,
      userId: user.id,
      paymentId,
      paymentMethod: created.paymentMethod,
      paymentDetailsLabel: note,
      sourceLabel: `admin:${auth.user.email}`,
    });
    if ("error" in activated) return activated;

    appendAuditLog(db, {
      actorId: auth.user.id,
      actorEmail: auth.user.email,
      actorRole: auth.user.role,
      action: "UPDATE_USER_ACCOUNT",
      entityType: "User",
      entityId: user.id,
      details: `Admin granted ${planCode} (${billingCycle}) ₹${amountInr}: ${note}`,
    });

    return activated;
  });

  if ("error" in outcome) {
    return NextResponse.json({ error: outcome.error }, { status: outcome.status });
  }
  return NextResponse.json(outcome, { status: 201 });
}

export async function PATCH(req: Request) {
  const auth = await requireRole(["super_admin"]);
  if (auth.error) return auth.error;

  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });

  if (body.action === "update-payment-status") {
    const paymentRecordId = String(body.paymentRecordId || "").trim();
    const targetStatus = String(body.status || "").toUpperCase();
    const reason = String(body.reason || "Updated by Super Admin").trim().slice(0, 120);

    if (!paymentRecordId || !["PAID", "FAILED", "REFUNDED"].includes(targetStatus)) {
      return NextResponse.json(
        { error: "paymentRecordId and valid status (PAID, FAILED, REFUNDED) required" },
        { status: 400 }
      );
    }

    const outcome = await mutateDbAsync((db) => {
      const payment = db.payments.find((p) => p.id === paymentRecordId);
      if (!payment) return { error: "Payment order not found", status: 404 as const };

      if (targetStatus === "PAID") {
        return activateVerifiedOrderInDraft(db, {
          orderId: payment.orderId,
          userId: payment.userId,
          paymentId: payment.paymentId || `pay_admin_${generateId("tx")}`,
          paymentMethod: payment.paymentMethod || "UPI",
          paymentDetailsLabel: payment.paymentDetailsLabel || `Verified by ${auth.user.email}`,
          sourceLabel: `admin_reconcile:${auth.user.email}`,
        });
      }

      if (targetStatus === "FAILED") {
        const updated = markOrderFailedInDraft(db, {
          orderId: payment.orderId,
          userId: payment.userId,
          reason,
        });
        return { payment: updated };
      }

      // REFUNDED -> mark order refunded and revert user if they have no other PAID non-refunded orders
      const nowIso = new Date().toISOString();
      payment.status = "REFUNDED";
      payment.failureReason = reason;

      const user = db.users.find((u) => u.id === payment.userId);
      const otherPaid = db.payments.some(
        (p) =>
          p.id !== payment.id &&
          p.userId === payment.userId &&
          p.status === "PAID" &&
          normalizePlanCode(p.planCode) !== "FREE"
      );

      if (!otherPaid && user) {
        user.planCode = "FREE";
        user.updatedAt = nowIso;
        for (const sub of db.subscriptions) {
          if (sub.userId === user.id && sub.status === "ACTIVE") {
            sub.status = "CANCELLED";
          }
        }
        const today = todayIsoDate();
        db.subscriptions.unshift({
          id: generateId("sub"),
          userId: user.id,
          planCode: "FREE",
          billingCycle: "MONTHLY",
          status: "ACTIVE",
          startedAt: today,
          expiresAt: addDaysIso(today, 365),
          autoRenew: true,
        });
      }

      db.notifications.unshift({
        id: generateId("notif"),
        userId: payment.userId,
        type: "SUBSCRIPTION",
        title: `Refund Processed (${payment.invoiceNumber || payment.orderId})`,
        message: `₹${payment.amountInr} payment was marked REFUNDED (${reason}).`,
        href: "/subscription",
        read: false,
        createdAt: nowIso,
      });

      appendAuditLog(db, {
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        actorRole: auth.user.role,
        action: "ADMIN_PAYMENT_REFUNDED",
        entityType: "Payment",
        entityId: payment.id,
        details: `Marked ${payment.orderId} ₹${payment.amountInr} REFUNDED: ${reason}`,
      });

      return { payment };
    });

    if ("error" in outcome) {
      return NextResponse.json({ error: outcome.error }, { status: outcome.status });
    }
    return NextResponse.json(outcome);
  }

  if (body.action === "cancel-subscription") {
    const subscriptionId = String(body.subscriptionId || "").trim();
    const mode = body.mode === "expire_now" ? "expire_now" : "cancel_autorenew";
    if (!subscriptionId) {
      return NextResponse.json({ error: "subscriptionId required" }, { status: 400 });
    }

    const outcome = await mutateDbAsync((db) => {
      const sub = db.subscriptions.find((s) => s.id === subscriptionId);
      if (!sub) return { error: "Subscription not found", status: 404 as const };

      if (mode === "cancel_autorenew") {
        sub.autoRenew = false;
      } else {
        sub.status = "EXPIRED";
        sub.autoRenew = false;
        const user = db.users.find((u) => u.id === sub.userId);
        if (user) {
          user.planCode = "FREE";
          user.updatedAt = new Date().toISOString();
        }
        const today = todayIsoDate();
        db.subscriptions.unshift({
          id: generateId("sub"),
          userId: sub.userId,
          planCode: "FREE",
          billingCycle: "MONTHLY",
          status: "ACTIVE",
          startedAt: today,
          expiresAt: addDaysIso(today, 365),
          autoRenew: true,
        });
      }

      appendAuditLog(db, {
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        actorRole: auth.user.role,
        action: "ADMIN_SUBSCRIPTION_UPDATED",
        entityType: "Subscription",
        entityId: sub.id,
        details: `${mode} applied on ${sub.planCode} (${sub.userId})`,
      });

      return { subscription: sub };
    });

    if ("error" in outcome) {
      return NextResponse.json({ error: outcome.error }, { status: outcome.status });
    }
    return NextResponse.json(outcome);
  }

  if (body.action === "update-plan") {
    const id = String(body.id || "").trim();
    const outcome = await mutateDbAsync((db) => {
      const p = db.subscriptionPlans.find((x) => x.id === id);
      if (!p) return null;
      if (typeof body.name === "string" && body.name.trim()) p.name = body.name.trim();
      if (typeof body.tagline === "string" && body.tagline.trim()) p.tagline = body.tagline.trim();
      if (typeof body.monthlyPriceInr === "number" && body.monthlyPriceInr >= 0) {
        p.monthlyPriceInr = body.monthlyPriceInr;
      }
      if (typeof body.annualPriceInr === "number" && body.annualPriceInr >= 0) {
        p.annualPriceInr = body.annualPriceInr;
      }
      if (typeof body.dailyQuestionLimit === "number" && body.dailyQuestionLimit >= 0) {
        p.dailyQuestionLimit = body.dailyQuestionLimit;
      }
      if (typeof body.aiMonthlyQuota === "number" && body.aiMonthlyQuota >= 0) {
        p.aiMonthlyQuota = body.aiMonthlyQuota;
      }
      if (Array.isArray(body.features)) {
        p.features = body.features.map((f: unknown) => String(f).trim()).filter(Boolean);
      }
      if (typeof body.isActive === "boolean") {
        p.isActive = body.isActive;
      }
      appendAuditLog(db, {
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        actorRole: auth.user.role,
        action: "UPDATE_SUBSCRIPTION_PLAN",
        entityType: "SubscriptionPlan",
        entityId: p.id,
        details: `${p.code} updated: ₹${p.monthlyPriceInr}/mo, ₹${p.annualPriceInr}/yr, AI=${p.aiMonthlyQuota}/mo, Q=${p.dailyQuestionLimit}/day`,
      });
      return p;
    });
    if (!outcome) return NextResponse.json({ error: "Plan not found" }, { status: 404 });
    return NextResponse.json({ plan: outcome });
  }

  return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
}
