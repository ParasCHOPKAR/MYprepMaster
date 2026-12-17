import { NextResponse } from "next/server";
import { mutateDbAsync, readDbAsync } from "@/lib/db/store";
import { isMongoDbConfigured } from "@/lib/db/mongo-sync";
import { connectMongo } from "@/lib/db/mongoose";
import { requireRole } from "@/lib/auth/session";
import { getEmailProviderSummary } from "@/services/email.service";
import {
  getRazorpayMode,
  getRazorpayWebhookSecret,
  isDummyPaymentAllowed,
  isRazorpayConfigured,
} from "@/lib/payments/config";
import {
  buildAdminOverviewData,
  revokeAdminSessionInDraft,
  sendAdminNotificationInDraft,
} from "@/lib/admin/service";
import {
  AuditLogModel,
  ExamEnrollmentModel,
  NotificationModel,
  OtpModel,
  PaymentModel,
  StudyPlanModel,
  StudySessionModel,
  SubscriptionModel,
  SupportTicketModel,
  TestAttemptModel,
  UserModel,
  UserSessionModel,
} from "@/models";

export async function GET(req: Request) {
  const auth = await requireRole(["super_admin", "content_editor", "ai_reviewer"]);
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const includeDemo = searchParams.get("scope") === "all";

  const db = await readDbAsync(true);
  const overview = buildAdminOverviewData(db, { includeDemo });

  const mongoConfigured = isMongoDbConfigured();
  let mongoConnected = false;
  let mongoCollectionCounts: Record<string, number> | null = null;

  if (mongoConfigured) {
    try {
      mongoConnected = Boolean(await connectMongo());
      if (mongoConnected) {
        const [
          users,
          sessions,
          subscriptions,
          payments,
          enrollments,
          studyPlans,
          studySessions,
          testAttempts,
          supportTickets,
          notifications,
          auditLogs,
          otps,
        ] = await Promise.all([
          UserModel.countDocuments({ status: { $ne: "deleted" } }),
          UserSessionModel.countDocuments({
            revokedAt: { $exists: false },
            expiresAt: { $gt: new Date() },
          }),
          SubscriptionModel.countDocuments({}),
          PaymentModel.countDocuments({}),
          ExamEnrollmentModel.countDocuments({}),
          StudyPlanModel.countDocuments({}),
          StudySessionModel.countDocuments({}),
          TestAttemptModel.countDocuments({}),
          SupportTicketModel.countDocuments({}),
          NotificationModel.countDocuments({}),
          AuditLogModel.countDocuments({}),
          OtpModel.countDocuments({}),
        ]);
        mongoCollectionCounts = {
          users,
          activeSessions: sessions,
          subscriptions,
          payments,
          enrollments,
          studyPlans,
          studySessions,
          testAttempts,
          supportTickets,
          notifications,
          auditLogs,
          otps,
        };
      }
    } catch {
      mongoConnected = false;
    }
  }

  const emailSummary = getEmailProviderSummary();
  const razorpayConfigured = isRazorpayConfigured();
  const razorpayMode = getRazorpayMode();

  return NextResponse.json({
    ...overview,
    systemHealth: {
      mongoConfigured,
      mongoConnected,
      mongoCollectionCounts,
      emailConfigured: emailSummary.configured,
      emailProvider: emailSummary.activeProvider,
      razorpayConfigured,
      razorpayMode,
      razorpayWebhookConfigured: Boolean(getRazorpayWebhookSecret()),
      dummyPaymentEnabled: isDummyPaymentAllowed(),
      maintenanceMode: db.platformSettings.maintenanceMode,
    },
  });
}

export async function POST(req: Request) {
  const auth = await requireRole(["super_admin"]);
  if (auth.error) return auth.error;

  const body = await req.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (body.action === "broadcast-notification") {
    const targetType =
      body.targetType === "PLAN_TIER" || body.targetType === "SINGLE_USER"
        ? body.targetType
        : "ALL_STUDENTS";
    const outcome = await mutateDbAsync((db) =>
      sendAdminNotificationInDraft(db, auth.user, {
        targetType,
        targetPlan: body.targetPlan,
        targetUserId: body.targetUserId,
        type: body.type,
        title: String(body.title || ""),
        message: String(body.message || ""),
        href: body.href ? String(body.href) : undefined,
      })
    );
    if ("error" in outcome) {
      return NextResponse.json({ error: outcome.error }, { status: outcome.status });
    }
    return NextResponse.json(outcome, { status: 201 });
  }

  if (body.action === "revoke-session") {
    const sessionId = String(body.sessionId || "").trim();
    if (!sessionId) {
      return NextResponse.json({ error: "sessionId is required" }, { status: 400 });
    }
    const outcome = await mutateDbAsync((db) =>
      revokeAdminSessionInDraft(db, auth.user, sessionId)
    );
    if ("error" in outcome) {
      return NextResponse.json({ error: outcome.error }, { status: outcome.status });
    }
    return NextResponse.json(outcome);
  }

  return NextResponse.json({ error: "Unsupported overview action" }, { status: 400 });
}
