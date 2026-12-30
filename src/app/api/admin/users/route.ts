import { NextResponse } from "next/server";
import { z } from "zod";
import { isProductionRealDbMode, mutateDbAsync, readDbAsync } from "@/lib/db/store";
import { appendAuditLog } from "@/lib/auth/audit";
import { generateId, hashPassword } from "@/lib/auth/crypto";
import { requireRole } from "@/lib/auth/session";
import { normalizePlanCode } from "@/lib/permissions/entitlements";
import { addDaysIso, todayIsoDate } from "@/lib/utils/format";
import { hardDeleteUserFromMongo } from "@/lib/db/mongo-collections-sync";
import {
  applyAdminUserMutationInDraft,
  buildAdminUserSummary,
  buildPendingRegistrationsList,
  deleteUserPermanentlyInDraft,
} from "@/lib/admin/service";
import type { User } from "@/types/domain";

const createUserSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters"),
  email: z.string().trim().email("Valid email required"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  role: z
    .enum(["student", "content_editor", "ai_reviewer", "super_admin"])
    .default("student"),
  planCode: z.enum(["FREE", "STARTER", "AI_COACH", "PRO"]).default("FREE"),
  billingCycle: z.enum(["MONTHLY", "ANNUAL"]).default("MONTHLY"),
  preferredLanguage: z.enum(["EN", "HI", "MR", "BOTH"]).default("BOTH"),
  moduleAccess: z.enum(["MPSC_ONLY", "AYUSHI_ONLY", "BOTH"]).optional(),
});

export async function GET(req: Request) {
  const auth = await requireRole(["super_admin"]);
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const userId = searchParams.get("userId")?.trim();

  const db = await readDbAsync(true);
  const realDbOnly = isProductionRealDbMode();
  const users = db.users
    .filter(
      (u) =>
        u.status !== "deleted" &&
        (!realDbOnly || !u.email.toLowerCase().endsWith("@mpscmaster.in"))
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((u) => buildAdminUserSummary(db, u));

  const pendingRegistrations = buildPendingRegistrationsList(db);

  if (userId) {
    const target = db.users.find((u) => u.id === userId && u.status !== "deleted");
    if (!target) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    const goal = db.userGoals.find((g) => g.userId === target.id && g.isActive) ?? null;
    const targetPost = goal?.targetPostIds?.[0]
      ? db.posts.find((p) => p.id === goal.targetPostIds[0]) ?? null
      : null;
    const studyPlans = db.studyPlans
      .filter((p) => p.userId === target.id)
      .sort((a, b) => b.version - a.version);
    const payments = db.payments
      .filter((p) => p.userId === target.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const subscriptions = db.subscriptions
      .filter((s) => s.userId === target.id)
      .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
    const testAttempts = db.testAttempts
      .filter((a) => a.userId === target.id)
      .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
      .slice(0, 10)
      .map((a) => ({
        id: a.id,
        testId: a.testId,
        testTitle: db.tests.find((t) => t.id === a.testId)?.title || a.testId,
        status: a.status,
        score: a.score,
        maxScore: a.maxScore,
        accuracy: a.accuracy,
        startedAt: a.startedAt,
      }));
    const supportTickets = db.supportTickets.filter((t) => t.userId === target.id);
    const activeSessions = db.sessions
      .filter((s) => s.userId === target.id && !s.revokedAt)
      .map((s) => ({
        id: s.id,
        createdAt: s.createdAt,
        expiresAt: s.expiresAt,
      }));
    const auditLogs = db.auditLogs
      .filter((l) => l.actorId === target.id || l.entityId === target.id)
      .slice(0, 20);

    return NextResponse.json({
      users,
      pendingRegistrations,
      detail: {
        summary: buildAdminUserSummary(db, target),
        goal,
        targetPost,
        studyPlansCount: studyPlans.length,
        latestPlan: studyPlans[0] ?? null,
        payments,
        subscriptions,
        testAttempts,
        supportTickets,
        activeSessions,
        auditLogs,
      },
    });
  }

  return NextResponse.json({ users, pendingRegistrations });
}

export async function POST(req: Request) {
  const auth = await requireRole(["super_admin"]);
  if (auth.error) return auth.error;

  const body = await req.json().catch(() => null);
  const parsed = createUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid user input" },
      { status: 400 }
    );
  }

  const email = parsed.data.email.toLowerCase();
  const planCode = normalizePlanCode(parsed.data.planCode);
  const cycle = parsed.data.billingCycle;

  const outcome = await mutateDbAsync((db) => {
    if (
      db.users.some(
        (u) => u.status !== "deleted" && u.email.toLowerCase() === email
      )
    ) {
      return { error: "An account with this email already exists.", status: 409 as const };
    }

    const nowIso = new Date().toISOString();
    const today = todayIsoDate();
    const userId = generateId("usr");
    const created: User = {
      id: userId,
      fullName: parsed.data.fullName,
      email,
      passwordHash: hashPassword(parsed.data.password),
      role: parsed.data.role,
      emailVerified: true,
      onboardingCompleted: parsed.data.role !== "student",
      status: "active",
      preferredLanguage: parsed.data.preferredLanguage,
      planCode,
      moduleAccess:
        parsed.data.moduleAccess ?? (parsed.data.role !== "student" ? "BOTH" : "MPSC_ONLY"),
      failedLoginAttempts: 0,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    db.users.push(created);

    db.subscriptions.unshift({
      id: generateId("sub"),
      userId,
      planCode,
      billingCycle: cycle,
      status: "ACTIVE",
      startedAt: today,
      expiresAt: addDaysIso(today, planCode === "FREE" || cycle === "ANNUAL" ? 365 : 30),
      autoRenew: true,
    });

    db.consents.push({
      id: generateId("con"),
      userId,
      essential: true,
      analytics: true,
      aiMemory: true,
      marketing: false,
      updatedAt: nowIso,
    });

    db.notificationPreferences.push({
      userId,
      inAppEnabled: true,
      emailEnabled: true,
      pushEnabled: false,
      dailyStudyReminder: true,
      revisionDueReminder: true,
      currentAffairsDigest: true,
    });

    appendAuditLog(db, {
      actorId: auth.user.id,
      actorEmail: auth.user.email,
      actorRole: auth.user.role,
      action: "UPDATE_USER_ACCOUNT",
      entityType: "User",
      entityId: userId,
      details: `Admin created ${created.role} ${email} on ${planCode} (${cycle})`,
    });

    return { user: buildAdminUserSummary(db, created) };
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
  if (!body?.userId) {
    return NextResponse.json({ error: "userId required" }, { status: 400 });
  }

  const outcome = await mutateDbAsync((db) =>
    applyAdminUserMutationInDraft(db, auth.user, body)
  );

  if ("error" in outcome) {
    return NextResponse.json({ error: outcome.error }, { status: outcome.status });
  }
  return NextResponse.json(outcome);
}

export async function DELETE(req: Request) {
  const auth = await requireRole(["super_admin"]);
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const userId = searchParams.get("userId")?.trim();
  if (!userId) {
    return NextResponse.json({ error: "userId required" }, { status: 400 });
  }

  const outcome = await mutateDbAsync((db) =>
    deleteUserPermanentlyInDraft(db, auth.user, userId)
  );

  if ("error" in outcome) {
    return NextResponse.json({ error: outcome.error }, { status: outcome.status });
  }

  await hardDeleteUserFromMongo(outcome.deletedUserId, outcome.deletedEmail);

  return NextResponse.json({
    deleted: true,
    permanent: true,
    userId: outcome.deletedUserId,
    email: outcome.deletedEmail,
  });
}
