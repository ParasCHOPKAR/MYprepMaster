import { NextResponse } from "next/server";
import { isDemoModeEnabled, isProductionRealDbMode, mutateDbAsync, readDbAsync } from "@/lib/db/store";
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
  purgeDemoAndDummyArtifactsInDraft,
  revokeAdminSessionInDraft,
  sendAdminNotificationInDraft,
} from "@/lib/admin/service";
import {
  AiMemoryModel,
  AuditLogModel,
  ExamEnrollmentModel,
  NotificationModel,
  OtpModel,
  PaymentModel,
  PlatformStoreRecordModel,
  QuestionModel,
  RoutineActivityModel,
  RoutineTemplateModel,
  StudentRoutineModel,
  StudyPlanModel,
  StudySessionModel,
  SubscriptionModel,
  SupportTicketModel,
  TestAttemptModel,
  TopicModel,
  UserModel,
  UserSessionModel,
} from "@/models";

export async function GET(req: Request) {
  const auth = await requireRole(["super_admin", "content_editor", "ai_reviewer"]);
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const allowDemoScope = !isProductionRealDbMode();
  const includeDemo = allowDemoScope && searchParams.get("scope") === "all";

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
          activeSessions,
          subscriptions,
          payments,
          enrollments,
          studyPlans,
          studySessions,
          studentRoutines,
          routineActivities,
          routineTemplates,
          testAttempts,
          supportTickets,
          notifications,
          auditLogs,
          otps,
          aiMemories,
          topics,
          questions,
          storeRecords,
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
          StudentRoutineModel.countDocuments({}),
          RoutineActivityModel.countDocuments({}),
          RoutineTemplateModel.countDocuments({}),
          TestAttemptModel.countDocuments({}),
          SupportTicketModel.countDocuments({}),
          NotificationModel.countDocuments({}),
          AuditLogModel.countDocuments({}),
          OtpModel.countDocuments({}),
          AiMemoryModel.countDocuments({}),
          TopicModel.countDocuments({}),
          QuestionModel.countDocuments({}),
          PlatformStoreRecordModel.countDocuments({}),
        ]);
        mongoCollectionCounts = {
          users,
          activeSessions,
          subscriptions,
          payments,
          enrollments,
          studyPlans,
          studySessions,
          studentRoutines,
          routineActivities,
          routineTemplates,
          testAttempts,
          supportTickets,
          notifications,
          auditLogs,
          otps,
          aiMemories,
          topics,
          questions,
          storeRecords,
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
    syncedAt: new Date().toISOString(),
    demoModeEnabled: isDemoModeEnabled(),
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

  if (body.action === "purge-dummy-data") {
    const removeDummyPayments = body.removeDummyPayments !== false;
    const summary = await mutateDbAsync((db) =>
      purgeDemoAndDummyArtifactsInDraft(db, auth.user, { removeDummyPayments })
    );

    if (isMongoDbConfigured()) {
      try {
        const conn = await connectMongo();
        if (conn) {
          const demoUsers = await UserModel.find({ email: /@mpscmaster\.in$/i })
            .select("userId")
            .lean();
          const demoIds = demoUsers.map((u) => u.userId).filter(Boolean);
          await Promise.all([
            UserModel.deleteMany({ email: /@mpscmaster\.in$/i }),
            demoIds.length > 0
              ? StudySessionModel.deleteMany({ userId: { $in: demoIds } })
              : Promise.resolve(),
            demoIds.length > 0
              ? UserSessionModel.deleteMany({ userId: { $in: demoIds } })
              : Promise.resolve(),
            removeDummyPayments
              ? PaymentModel.deleteMany({ gateway: "DUMMY" })
              : Promise.resolve(),
            OtpModel.deleteMany({ expiresAt: { $lt: new Date() } }),
          ]);
        }
      } catch {
        // Non-fatal; mutateDbAsync already removed matching keys from PlatformStoreRecordModel
      }
    }

    return NextResponse.json({ ok: true, ...summary });
  }

  return NextResponse.json({ error: "Unsupported overview action" }, { status: 400 });
}
