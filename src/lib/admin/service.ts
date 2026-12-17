import { appendAuditLog } from "@/lib/auth/audit";
import { generateId, hashPassword } from "@/lib/auth/crypto";
import { isUserOnboardingCompleted, sanitizeUser } from "@/lib/auth/onboarding";
import { normalizePlanCode } from "@/lib/permissions/entitlements";
import { computeAdminProductAnalytics } from "@/services/analytics.service";
import { addDaysIso, todayIsoDate } from "@/lib/utils/format";
import type {
  DatabaseSchema,
  LanguagePref,
  PlanCode,
  User,
  UserRole,
} from "@/types/domain";

const ALLOWED_ROLES: UserRole[] = [
  "student",
  "content_editor",
  "ai_reviewer",
  "super_admin",
];
const ALLOWED_PLANS: PlanCode[] = [
  "FREE",
  "STARTER",
  "AI_COACH",
  "PRO",
  "PREMIUM",
  "AI_PREMIUM",
];
const ALLOWED_LANGS: LanguagePref[] = ["EN", "HI", "MR", "BOTH"];

export function buildAdminUserSummary(db: DatabaseSchema, u: User) {
  const onboardingCompleted = isUserOnboardingCompleted(db, u);
  const goal = db.userGoals.find((g) => g.userId === u.id && g.isActive) ?? null;
  const targetPost = goal?.targetPostIds?.[0]
    ? db.posts.find((p) => p.id === goal.targetPostIds[0]) ?? null
    : null;
  const activeSubscription =
    db.subscriptions.find((s) => s.userId === u.id && s.status === "ACTIVE") ?? null;
  const userPayments = db.payments.filter((p) => p.userId === u.id);
  const paidPayments = userPayments.filter((p) => p.status === "PAID");
  const failedPayments = userPayments.filter((p) => p.status === "FAILED");
  const completedMinutes = db.studySessions
    .filter((s) => s.userId === u.id && s.status === "COMPLETED")
    .reduce((acc, s) => acc + (s.actualMinutes || s.scheduledMinutes || 0), 0);

  const userTopics = db.topicProgress.filter((tp) => tp.userId === u.id);
  const completedTopicsCount = userTopics.filter(
    (tp) => tp.status === "COMPLETED" || tp.status === "MASTERED" || tp.status === "REVISED"
  ).length;
  const submittedAttempts = db.testAttempts.filter(
    (a) => a.userId === u.id && a.status === "SUBMITTED"
  );
  const avgTestAccuracy =
    submittedAttempts.length > 0
      ? Math.round(
          submittedAttempts.reduce((acc, a) => acc + (a.accuracy || 0), 0) /
            submittedAttempts.length
        )
      : 0;

  const nowMs = Date.now();
  const activeSessionsCount = db.sessions.filter(
    (s) =>
      s.userId === u.id &&
      !s.revokedAt &&
      new Date(s.expiresAt).getTime() > nowMs
  ).length;

  const monthPrefix = new Date().toISOString().slice(0, 7);
  const aiRequestsThisMonth = db.aiUsageLogs.filter(
    (l) => l.userId === u.id && l.createdAt.startsWith(monthPrefix)
  ).length;

  const isLocked = Boolean(
    u.lockedUntil && new Date(u.lockedUntil).getTime() > nowMs
  );

  return {
    ...sanitizeUser(u, onboardingCompleted),
    createdAt: u.createdAt,
    updatedAt: u.updatedAt,
    lastLoginAt: u.lastLoginAt || null,
    failedLoginAttempts: u.failedLoginAttempts ?? 0,
    isLocked,
    lockedUntil: u.lockedUntil || null,
    isDemoAccount: u.email.toLowerCase().endsWith("@mpscmaster.in"),
    examGroup: goal?.examGroup || null,
    targetPostName: targetPost?.name || null,
    targetExamDate: goal?.targetExamDate || null,
    dailyHoursTarget: goal?.dailyHours ?? null,
    activeSubscription,
    paymentsCount: userPayments.length,
    paidTotalInr: paidPayments.reduce((acc, p) => acc + p.amountInr, 0),
    failedPaymentsCount: failedPayments.length,
    studyHoursLogged: Number((completedMinutes / 60).toFixed(1)),
    completedTopicsCount,
    totalTopicsCount: db.topics.filter((t) => t.status === "PUBLISHED").length,
    testAttemptsCount: submittedAttempts.length,
    avgTestAccuracy,
    activeSessionsCount,
    aiRequestsThisMonth,
  };
}

export function buildPendingRegistrationsList(db: DatabaseSchema) {
  const nowMs = Date.now();
  return db.otpVerifications
    .filter(
      (o) =>
        o.purpose === "verify_email" &&
        !o.consumedAt &&
        Boolean(o.pendingRegistration) &&
        new Date(o.expiresAt).getTime() > nowMs
    )
    .map((o) => ({
      id: o.id,
      email: o.email,
      fullName: o.pendingRegistration?.fullName || "Pending Student",
      intendedPlanCode: o.pendingRegistration?.planCode || "FREE",
      attempts: o.attempts,
      lastSentAt: o.lastSentAt,
      expiresAt: o.expiresAt,
    }))
    .sort((a, b) => b.lastSentAt.localeCompare(a.lastSentAt));
}

export function buildAdminOverviewData(db: DatabaseSchema) {
  const activeUsers = db.users.filter((u) => u.status !== "deleted");
  const students = activeUsers.filter((u) => u.role === "student");
  const staff = activeUsers.filter((u) => u.role !== "student");
  const realStudents = students.filter(
    (u) => !u.email.toLowerCase().endsWith("@mpscmaster.in")
  );
  const nowMs = Date.now();

  const paidPayments = db.payments.filter((p) => p.status === "PAID");
  const failedPayments = db.payments.filter((p) => p.status === "FAILED");
  const createdPayments = db.payments.filter((p) => p.status === "CREATED");
  const refundedPayments = db.payments.filter((p) => p.status === "REFUNDED");

  const razorpayRevenueInr = paidPayments
    .filter((p) => p.gateway === "RAZORPAY")
    .reduce((acc, p) => acc + p.amountInr, 0);
  const dummyRevenueInr = paidPayments
    .filter((p) => p.gateway !== "RAZORPAY")
    .reduce((acc, p) => acc + p.amountInr, 0);
  const totalRevenueInr = razorpayRevenueInr + dummyRevenueInr;

  const planBreakdown = {
    FREE: 0,
    STARTER: 0,
    AI_COACH: 0,
    PRO: 0,
  };
  for (const s of students) {
    const norm = normalizePlanCode(s.planCode);
    planBreakdown[norm] += 1;
  }

  const pendingRegistrations = buildPendingRegistrationsList(db);
  const productAnalytics = computeAdminProductAnalytics(db);

  const userById = new Map(db.users.map((u) => [u.id, u]));
  const recentPayments = [...db.payments]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 15)
    .map((p) => {
      const owner = userById.get(p.userId);
      return {
        ...p,
        userName: owner?.fullName || p.userId,
        userEmail: owner?.email || "",
      };
    });

  const recentRegistrations = [...activeUsers]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 12)
    .map((u) => buildAdminUserSummary(db, u));

  const studyMinutesTotal = db.studySessions
    .filter((s) => s.status === "COMPLETED")
    .reduce((acc, s) => acc + (s.actualMinutes || s.scheduledMinutes || 0), 0);

  return {
    metrics: {
      totalUsers: activeUsers.length,
      totalStudents: students.length,
      realRegisteredStudents: realStudents.length,
      staffCount: staff.length,
      activeStudents: students.filter((s) => s.status === "active").length,
      suspendedStudents: students.filter((s) => s.status === "suspended").length,
      verifiedStudentsCount: students.filter((s) => s.emailVerified).length,
      onboardedStudentsCount: students.filter((s) => isUserOnboardingCompleted(db, s)).length,
      lockedAccountsCount: activeUsers.filter(
        (u) => u.lockedUntil && new Date(u.lockedUntil).getTime() > nowMs
      ).length,
      pendingOtpSignupsCount: pendingRegistrations.length,
      activeSessionsCount: db.sessions.filter(
        (s) => !s.revokedAt && new Date(s.expiresAt).getTime() > nowMs
      ).length,
      publishedSyllabusVersions: db.syllabusVersions.filter(
        (v) => v.publicationStatus === "PUBLISHED"
      ).length,
      totalSubjects: db.subjects.length,
      totalTopics: db.topics.length,
      totalQuestions: db.questions.length,
      totalTests: db.tests.length,
      publishedResources: db.resources.filter((r) => r.publicationStatus === "PUBLISHED")
        .length,
      activeSubscriptions: db.subscriptions.filter((s) => s.status === "ACTIVE").length,
      activePaidSubscriptions: db.subscriptions.filter(
        (s) => s.status === "ACTIVE" && normalizePlanCode(s.planCode) !== "FREE"
      ).length,
      pendingAiReviews: db.aiContentReviews.filter(
        (r) => r.status === "GENERATED" || r.status === "UNDER_REVIEW"
      ).length,
      openSupportTickets: productAnalytics.operations.openSupportTickets,
      totalPaymentsCount: db.payments.length,
      paidPaymentsCount: paidPayments.length,
      failedPaymentsCount: failedPayments.length,
      createdPaymentsCount: createdPayments.length,
      refundedPaymentsCount: refundedPayments.length,
      razorpayRevenueInr,
      dummyRevenueInr,
      totalRevenueInr,
      totalStudyHoursLogged: Number((studyMinutesTotal / 60).toFixed(1)),
    },
    planBreakdown,
    recentRegistrations,
    pendingRegistrations,
    recentPayments,
    productAnalytics,
    subscriptionPlans: db.subscriptionPlans,
    featureFlags: db.featureFlags,
    platformSettings: db.platformSettings,
    recentAuditLogs: db.auditLogs.slice(0, 20),
  };
}

export function applyAdminUserMutationInDraft(
  db: DatabaseSchema,
  actorUser: Pick<User, "id" | "email" | "role">,
  body: {
    userId: string;
    fullName?: string;
    status?: string;
    role?: string;
    planCode?: string;
    billingCycle?: string;
    preferredLanguage?: string;
    emailVerified?: boolean;
    onboardingCompleted?: boolean;
    unlockAccount?: boolean;
    revokeSessions?: boolean;
    resetPassword?: string;
  }
): { error: string; status: number } | { user: ReturnType<typeof buildAdminUserSummary> } {
  const target = db.users.find((u) => u.id === body.userId && u.status !== "deleted");
  if (!target) {
    return { error: "User not found", status: 404 };
  }

  if (
    target.id === actorUser.id &&
    (body.status === "suspended" || body.status === "deleted")
  ) {
    return { error: "You cannot suspend or delete your own active admin account.", status: 400 };
  }

  const nowIso = new Date().toISOString();
  const changes: string[] = [];

  if (typeof body.fullName === "string" && body.fullName.trim().length >= 2) {
    target.fullName = body.fullName.trim().slice(0, 100);
    changes.push(`name="${target.fullName}"`);
  }

  if (body.status && ["active", "suspended", "deleted"].includes(body.status)) {
    target.status = body.status as User["status"];
    changes.push(`status=${target.status}`);
    if (body.status === "suspended" || body.status === "deleted") {
      for (const s of db.sessions) {
        if (s.userId === target.id && !s.revokedAt) s.revokedAt = nowIso;
      }
    }
  }

  if (body.role && ALLOWED_ROLES.includes(body.role as UserRole)) {
    target.role = body.role as UserRole;
    changes.push(`role=${target.role}`);
  }

  if (body.preferredLanguage && ALLOWED_LANGS.includes(body.preferredLanguage as LanguagePref)) {
    target.preferredLanguage = body.preferredLanguage as LanguagePref;
    changes.push(`lang=${target.preferredLanguage}`);
  }

  if (typeof body.emailVerified === "boolean") {
    target.emailVerified = body.emailVerified;
    changes.push(`emailVerified=${body.emailVerified}`);
  }

  if (typeof body.onboardingCompleted === "boolean") {
    target.onboardingCompleted = body.onboardingCompleted;
    changes.push(`onboardingCompleted=${body.onboardingCompleted}`);
  }

  if (body.unlockAccount) {
    target.failedLoginAttempts = 0;
    target.lockedUntil = undefined;
    changes.push("unlocked");
  }

  if (body.revokeSessions) {
    for (const s of db.sessions) {
      if (s.userId === target.id && !s.revokedAt) s.revokedAt = nowIso;
    }
    changes.push("sessionsRevoked");
  }

  if (typeof body.resetPassword === "string" && body.resetPassword.length > 0) {
    if (body.resetPassword.length < 8) {
      return { error: "New password must be at least 8 characters.", status: 400 };
    }
    target.passwordHash = hashPassword(body.resetPassword);
    for (const s of db.sessions) {
      if (s.userId === target.id && !s.revokedAt) s.revokedAt = nowIso;
    }
    changes.push("passwordReset");
  }

  if (body.planCode && ALLOWED_PLANS.includes(body.planCode as PlanCode)) {
    const nextPlan = normalizePlanCode(body.planCode);
    const cycle = body.billingCycle === "ANNUAL" ? "ANNUAL" : "MONTHLY";
    target.planCode = nextPlan;
    for (const s of db.subscriptions) {
      if (s.userId === target.id && s.status === "ACTIVE") {
        s.status = "EXPIRED";
      }
    }
    const today = todayIsoDate();
    db.subscriptions.unshift({
      id: generateId("sub"),
      userId: target.id,
      planCode: nextPlan,
      billingCycle: cycle,
      status: "ACTIVE",
      startedAt: today,
      expiresAt: addDaysIso(today, nextPlan === "FREE" || cycle === "ANNUAL" ? 365 : 30),
      autoRenew: true,
    });
    db.notifications.unshift({
      id: generateId("notif"),
      userId: target.id,
      type: "SUBSCRIPTION",
      title: `Plan Updated to ${nextPlan.replace("_", " ")}`,
      message: `An administrator updated your MyPrepMaster plan to ${nextPlan.replace("_", " ")}.`,
      href: "/subscription",
      read: false,
      createdAt: nowIso,
    });
    changes.push(`plan=${nextPlan}(${cycle})`);
  }

  target.updatedAt = nowIso;

  appendAuditLog(db, {
    actorId: actorUser.id,
    actorEmail: actorUser.email,
    actorRole: actorUser.role,
    action: "UPDATE_USER_ACCOUNT",
    entityType: "User",
    entityId: target.id,
    details: `Updated ${target.email}: ${changes.join(", ") || "profile sync"}`,
  });

  return { user: buildAdminUserSummary(db, target) };
}
