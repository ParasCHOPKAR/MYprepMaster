import { appendAuditLog } from "@/lib/auth/audit";
import { generateId, hashPassword } from "@/lib/auth/crypto";
import { isUserOnboardingCompleted, sanitizeUser } from "@/lib/auth/onboarding";
import { normalizeModuleAccess, normalizePlanCode } from "@/lib/permissions/entitlements";
import { computeAdminProductAnalytics } from "@/services/analytics.service";
import { addDaysIso, todayIsoDate } from "@/lib/utils/format";
import { pruneAutoTemplateSessionsInDraft } from "@/services/progress-metrics.service";
import type {
  DatabaseSchema,
  LanguagePref,
  ModuleAccess,
  NotificationItem,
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
const ALLOWED_MODULE_ACCESS: ModuleAccess[] = ["MPSC_ONLY", "AYUSHI_ONLY", "BOTH"];

export function buildAdminUserSummary(db: DatabaseSchema, u: User) {
  const onboardingCompleted = isUserOnboardingCompleted(db, u);
  const goal = db.userGoals.find((g) => g.userId === u.id && g.isActive) ?? null;
  const targetPost = goal?.targetPostIds?.[0]
    ? db.posts.find((p) => p.id === goal.targetPostIds[0]) ?? null
    : null;
  const activeSubscription =
    db.subscriptions
      .filter((s) => s.userId === u.id && s.status === "ACTIVE")
      .sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0] ?? null;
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

  // Ayushi Aim metrics for this user
  const ayushiActiveUserExams = (db.ayushiUserExams || []).filter(
    (ue) => ue.userId === u.id && ue.isActive
  );
  const ayushiExamMap = new Map((db.ayushiExams || []).map((e) => [e.id, e.code]));
  const ayushiSelectedExams = ayushiActiveUserExams.map(
    (ue) => ayushiExamMap.get(ue.examId) || ue.examId
  );
  const ayushiRecordsCount = (db.ayushiStudyRecords || []).filter(
    (r) => r.userId === u.id
  ).length;
  const ayushiCompletedSeconds = (db.ayushiStudySessionLogs || [])
    .filter((l) => l.userId === u.id && l.status === "COMPLETED")
    .reduce((acc, l) => acc + (l.durationSeconds || 0), 0);
  const ayushiCompletedTopicsCount = (db.ayushiTopicProgress || []).filter(
    (tp) => tp.userId === u.id && tp.status === "COMPLETED"
  ).length;

  return {
    ...sanitizeUser(u, onboardingCompleted),
    moduleAccess: normalizeModuleAccess(u),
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
    ayushiSelectedExams,
    ayushiRecordsCount,
    ayushiHoursLogged: Number((ayushiCompletedSeconds / 3600).toFixed(2)),
    ayushiCompletedTopicsCount,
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

export function buildAdminOverviewData(
  db: DatabaseSchema,
  options?: { includeDemo?: boolean }
) {
  const includeDemo = options?.includeDemo === true;
  const allActiveUsers = db.users.filter((u) => u.status !== "deleted");
  const demoUsersCount = allActiveUsers.filter((u) =>
    u.email.toLowerCase().endsWith("@mpscmaster.in")
  ).length;

  const isInScopeUser = (u: User) =>
    includeDemo || !u.email.toLowerCase().endsWith("@mpscmaster.in");

  const activeUsers = allActiveUsers.filter(isInScopeUser);
  const scopedUserIds = new Set(activeUsers.map((u) => u.id));
  const students = activeUsers.filter((u) => u.role === "student");
  const staff = activeUsers.filter((u) => u.role !== "student");
  const realStudents = students.filter(
    (u) => !u.email.toLowerCase().endsWith("@mpscmaster.in")
  );
  const nowMs = Date.now();

  const scopedPayments = db.payments.filter(
    (p) => includeDemo || scopedUserIds.has(p.userId)
  );
  const paidPayments = scopedPayments.filter((p) => p.status === "PAID");
  const failedPayments = scopedPayments.filter((p) => p.status === "FAILED");
  const createdPayments = scopedPayments.filter((p) => p.status === "CREATED");
  const refundedPayments = scopedPayments.filter((p) => p.status === "REFUNDED");

  const razorpayRevenueInr = paidPayments
    .filter((p) => p.gateway === "RAZORPAY")
    .reduce((acc, p) => acc + p.amountInr, 0);
  const adminGrantRevenueInr = paidPayments
    .filter((p) => p.gateway === "ADMIN_GRANT")
    .reduce((acc, p) => acc + p.amountInr, 0);
  const dummyRevenueInr = paidPayments
    .filter((p) => p.gateway !== "RAZORPAY" && p.gateway !== "ADMIN_GRANT")
    .reduce((acc, p) => acc + p.amountInr, 0);
  const totalRevenueInr = razorpayRevenueInr + adminGrantRevenueInr + dummyRevenueInr;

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

  const examBreakdown = {
    GROUP_B: 0,
    GROUP_C: 0,
    BOTH: 0,
    NO_GOAL: 0,
  };
  for (const s of students) {
    const g = db.userGoals.find((x) => x.userId === s.id && x.isActive);
    if (!g) examBreakdown.NO_GOAL += 1;
    else if (g.examGroup === "GROUP_B") examBreakdown.GROUP_B += 1;
    else if (g.examGroup === "GROUP_C") examBreakdown.GROUP_C += 1;
    else examBreakdown.BOTH += 1;
  }

  const pendingRegistrations = buildPendingRegistrationsList(db);

  const scopedSessions = db.studySessions.filter((s) => scopedUserIds.has(s.userId));
  const scopedCompletedSessions = scopedSessions.filter((s) => s.status === "COMPLETED");
  const studyMinutesTotal = scopedCompletedSessions.reduce(
    (acc, s) => acc + (s.actualMinutes || s.scheduledMinutes || 0),
    0
  );

  const scopedAttempts = db.testAttempts.filter(
    (a) => scopedUserIds.has(a.userId) && a.status === "SUBMITTED"
  );
  const avgTestAccuracy =
    scopedAttempts.length > 0
      ? Math.round(
          scopedAttempts.reduce((acc, a) => acc + (a.accuracy || 0), 0) /
            scopedAttempts.length
        )
      : 0;

  const scopedSubscriptions = db.subscriptions.filter((s) => scopedUserIds.has(s.userId));
  const activeSubs = scopedSubscriptions.filter((s) => s.status === "ACTIVE");
  const activePaidSubs = activeSubs.filter(
    (s) => normalizePlanCode(s.planCode) !== "FREE"
  );

  const scopedAiLogs = db.aiUsageLogs.filter((l) => scopedUserIds.has(l.userId));
  const scopedAiFeedbacks = db.aiFeedbacks.filter((f) => scopedUserIds.has(f.userId));
  const scopedTickets = db.supportTickets.filter(
    (t) => includeDemo || (!t.id.includes("_demo") && scopedUserIds.has(t.userId))
  );
  const scopedAuditLogs = db.auditLogs.filter(
    (a) =>
      includeDemo ||
      (a.id !== "aud_1" &&
        a.id !== "aud_2" &&
        !String(a.actorEmail || "").toLowerCase().endsWith("@mpscmaster.in"))
  );
  const scopedAiReviews = db.aiContentReviews.filter(
    (r) => includeDemo || (r.id !== "airev_1" && r.id !== "airev_2")
  );

  const rawProductAnalytics = computeAdminProductAnalytics({
    ...db,
    users: activeUsers,
    userGoals: db.userGoals.filter((g) => scopedUserIds.has(g.userId)),
    studySessions: scopedSessions,
    revisionSchedules: db.revisionSchedules.filter((r) => scopedUserIds.has(r.userId)),
    testAttempts: scopedAttempts,
    aiFeedbacks: scopedAiFeedbacks,
    aiUsageLogs: scopedAiLogs,
    aiContentReviews: scopedAiReviews,
    subscriptions: scopedSubscriptions,
    payments: scopedPayments,
    supportTickets: scopedTickets,
    auditLogs: scopedAuditLogs,
  });
  const positiveRatings = scopedAiFeedbacks.filter((f) => f.rating === "UP").length;
  const featureCountMap = new Map<string, number>();
  for (const l of scopedAiLogs) {
    featureCountMap.set(l.feature, (featureCountMap.get(l.feature) ?? 0) + 1);
  }
  const aiStats = {
    totalRequests: scopedAiLogs.length,
    estimatedCostInr: Number(
      scopedAiLogs.reduce((acc, l) => acc + (l.estimatedCostInr ?? 0.12), 0).toFixed(2)
    ),
    totalRatings: scopedAiFeedbacks.length,
    positiveRatings,
    helpfulPct:
      scopedAiFeedbacks.length > 0
        ? Math.round((positiveRatings / scopedAiFeedbacks.length) * 100)
        : 0,
    byFeature: Array.from(featureCountMap.entries()).map(([feature, count]) => ({
      feature,
      count,
    })),
  };

  // Real 14-day time-series strictly computed from live database timestamps
  const todayStr = todayIsoDate();
  const dailyMap = new Map<
    string,
    {
      date: string;
      label: string;
      registrations: number;
      paidOrders: number;
      revenueInr: number;
      studyHours: number;
      testAttempts: number;
    }
  >();
  for (let offset = -13; offset <= 0; offset += 1) {
    const d = addDaysIso(todayStr, offset);
    dailyMap.set(d, {
      date: d,
      label: d.slice(5),
      registrations: 0,
      paidOrders: 0,
      revenueInr: 0,
      studyHours: 0,
      testAttempts: 0,
    });
  }

  for (const u of activeUsers) {
    const d = u.createdAt.slice(0, 10);
    const bucket = dailyMap.get(d);
    if (bucket) bucket.registrations += 1;
  }
  for (const p of paidPayments) {
    const d = (p.paidAt || p.createdAt).slice(0, 10);
    const bucket = dailyMap.get(d);
    if (bucket) {
      bucket.paidOrders += 1;
      bucket.revenueInr += p.amountInr;
    }
  }
  for (const s of scopedCompletedSessions) {
    const d = (s.completedAt || s.date || "").slice(0, 10);
    const bucket = dailyMap.get(d);
    if (bucket) {
      bucket.studyHours = Number(
        (bucket.studyHours + (s.actualMinutes || s.scheduledMinutes || 0) / 60).toFixed(1)
      );
    }
  }
  for (const a of scopedAttempts) {
    const d = (a.submittedAt || a.startedAt).slice(0, 10);
    const bucket = dailyMap.get(d);
    if (bucket) bucket.testAttempts += 1;
  }
  const dailySeries = Array.from(dailyMap.values());

  const userById = new Map(db.users.map((u) => [u.id, u]));
  const recentPayments = [...scopedPayments]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 20)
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
    .slice(0, 15)
    .map((u) => buildAdminUserSummary(db, u));

  const liveSessions = db.sessions
    .filter(
      (s) =>
        !s.revokedAt &&
        new Date(s.expiresAt).getTime() > nowMs &&
        (includeDemo || scopedUserIds.has(s.userId))
    )
    .sort((a, b) =>
      (b.lastActiveAt || b.createdAt).localeCompare(a.lastActiveAt || a.createdAt)
    )
    .slice(0, 20)
    .map((s) => {
      const owner = userById.get(s.userId);
      return {
        id: s.id,
        userId: s.userId,
        userName: owner?.fullName || s.userId,
        userEmail: owner?.email || "",
        role: owner?.role || "student",
        planCode: normalizePlanCode(owner?.planCode),
        ipAddress: s.ipAddress || "—",
        userAgent: s.userAgent || "Browser",
        lastActiveAt: s.lastActiveAt || s.createdAt,
        expiresAt: s.expiresAt,
      };
    });

  const activeStudiers = students.filter(
    (s) =>
      scopedCompletedSessions.some((ss) => ss.userId === s.id) ||
      scopedAttempts.some((a) => a.userId === s.id)
  ).length;
  const paidStudentsCount = students.filter(
    (s) => normalizePlanCode(s.planCode) !== "FREE"
  ).length;

  const verifiedStudentsCount = students.filter((s) => s.emailVerified).length;
  const onboardedStudentsCount = students.filter((s) =>
    isUserOnboardingCompleted(db, s)
  ).length;
  const paidConversionPct =
    students.length > 0 ? Math.round((paidStudentsCount / students.length) * 100) : 0;

  const recentAuditLogs = scopedAuditLogs.slice(0, 25);

  const ayushiUserRecordSet = new Set(
    (db.ayushiStudyRecords || [])
      .filter((r) => scopedUserIds.has(r.userId))
      .map((r) => r.userId)
  );
  const ayushiUserExamSet = new Set(
    (db.ayushiUserExams || [])
      .filter((ue) => ue.isActive && scopedUserIds.has(ue.userId))
      .map((ue) => ue.userId)
  );
  const ayushiUsers = activeUsers
    .filter(
      (u) =>
        normalizeModuleAccess(u) !== "MPSC_ONLY" ||
        ayushiUserRecordSet.has(u.id) ||
        ayushiUserExamSet.has(u.id)
    )
    .map((u) => buildAdminUserSummary(db, u))
    .sort(
      (a, b) =>
        b.ayushiHoursLogged - a.ayushiHoursLogged ||
        b.ayushiRecordsCount - a.ayushiRecordsCount ||
        b.createdAt.localeCompare(a.createdAt)
    );
  const scopedAyushiRecords = (db.ayushiStudyRecords || []).filter((r) =>
    scopedUserIds.has(r.userId)
  );
  const scopedAyushiCompletedLogs = (db.ayushiStudySessionLogs || []).filter(
    (l) => scopedUserIds.has(l.userId) && l.status === "COMPLETED"
  );
  const scopedAyushiRunningLogs = (db.ayushiStudySessionLogs || []).filter(
    (l) => scopedUserIds.has(l.userId) && l.status === "RUNNING"
  );
  const ayushiTotalSeconds = scopedAyushiCompletedLogs.reduce(
    (acc, l) => acc + (l.durationSeconds || 0),
    0
  );

  return {
    scope: includeDemo ? ("all" as const) : ("live" as const),
    demoUsersCount,
    ayushiSummary: {
      enabledUsersCount: activeUsers.filter((u) => normalizeModuleAccess(u) !== "MPSC_ONLY").length,
      activeRecordsCount: scopedAyushiRecords.length,
      completedSessionsCount: scopedAyushiCompletedLogs.length,
      liveRunningTimersCount: scopedAyushiRunningLogs.length,
      totalStudyHours: Number((ayushiTotalSeconds / 3600).toFixed(2)),
      users: ayushiUsers,
    },
    metrics: {
      totalUsers: activeUsers.length,
      totalStudents: students.length,
      realRegisteredStudents: realStudents.length,
      staffCount: staff.length,
      activeStudents: students.filter((s) => s.status === "active").length,
      suspendedStudents: students.filter((s) => s.status === "suspended").length,
      verifiedStudentsCount,
      onboardedStudentsCount,
      lockedAccountsCount: activeUsers.filter(
        (u) => u.lockedUntil && new Date(u.lockedUntil).getTime() > nowMs
      ).length,
      pendingOtpSignupsCount: pendingRegistrations.length,
      activeSessionsCount: liveSessions.length,
      publishedSyllabusVersions: db.syllabusVersions.filter(
        (v) => v.publicationStatus === "PUBLISHED"
      ).length,
      totalSubjects: db.subjects.length,
      totalTopics: db.topics.length,
      totalQuestions: db.questions.length,
      totalTests: db.tests.length,
      publishedResources: db.resources.filter((r) => r.publicationStatus === "PUBLISHED")
        .length,
      activeSubscriptions: activeSubs.length,
      activePaidSubscriptions: activePaidSubs.length,
      paidConversionPct,
      pendingAiReviews: scopedAiReviews.filter(
        (r) => r.status === "GENERATED" || r.status === "UNDER_REVIEW"
      ).length,
      openSupportTickets: rawProductAnalytics.operations.openSupportTickets,
      totalPaymentsCount: scopedPayments.length,
      paidPaymentsCount: paidPayments.length,
      failedPaymentsCount: failedPayments.length,
      createdPaymentsCount: createdPayments.length,
      refundedPaymentsCount: refundedPayments.length,
      razorpayRevenueInr,
      adminGrantRevenueInr,
      dummyRevenueInr,
      totalRevenueInr,
      totalStudyHoursLogged: Number((studyMinutesTotal / 60).toFixed(1)),
      testAttemptsCount: scopedAttempts.length,
      avgTestAccuracy,
      activeStudyPlansCount: db.studyPlans.filter(
        (p) => p.status === "ACTIVE" && scopedUserIds.has(p.userId)
      ).length,
    },
    planBreakdown,
    examBreakdown,
    conversionFunnel: {
      registered: students.length,
      emailVerified: verifiedStudentsCount,
      onboarded: onboardedStudentsCount,
      activeStudy: activeStudiers,
      paidTier: paidStudentsCount,
    },
    dailySeries,
    aiStats,
    activeSessions: liveSessions,
    recentRegistrations,
    pendingRegistrations,
    recentPayments,
    productAnalytics: {
      ...rawProductAnalytics,
      product: {
        totalStudents: students.length,
        onboardedStudents: onboardedStudentsCount,
        onboardingCompletionPct:
          students.length > 0
            ? Math.round((onboardedStudentsCount / students.length) * 100)
            : 0,
        avgWmpd: rawProductAnalytics.product.avgWmpd,
      },
      ai: {
        totalRequests: aiStats.totalRequests,
        estimatedCostInr: aiStats.estimatedCostInr,
        totalFeedbacks: aiStats.totalRatings,
        aiHelpfulPct: aiStats.helpfulPct,
      },
      business: {
        activePaidSubscriptions: activePaidSubs.length,
        paidConversionPct,
        totalRevenueInr,
      },
    },
    subscriptionPlans: db.subscriptionPlans,
    featureFlags: db.featureFlags,
    platformSettings: db.platformSettings,
    recentAuditLogs,
    openTicketsList: scopedTickets.slice(0, 10),
  };
}

/**
 * Purges legacy demo accounts, seeded placeholder artifacts, expired OTP tokens,
 * and (optionally) dummy sandbox payments while keeping real accounts and Razorpay orders intact.
 */
export function purgeDemoAndDummyArtifactsInDraft(
  db: DatabaseSchema,
  actorUser: Pick<User, "id" | "email" | "role">,
  options?: { removeDummyPayments?: boolean }
) {
  const removeDummyPayments = options?.removeDummyPayments !== false;
  const demoUserIds = new Set(
    db.users
      .filter((u) => u.email.toLowerCase().endsWith("@mpscmaster.in"))
      .map((u) => u.id)
  );

  const usersRemoved = demoUserIds.size;
  if (usersRemoved > 0) {
    db.users = db.users.filter((u) => !demoUserIds.has(u.id));
    db.sessions = db.sessions.filter((s) => !demoUserIds.has(s.userId));
    db.userGoals = db.userGoals.filter((g) => !demoUserIds.has(g.userId));
    db.studyPlans = db.studyPlans.filter((p) => !demoUserIds.has(p.userId));
    db.studySessions = db.studySessions.filter((s) => !demoUserIds.has(s.userId));
    db.subscriptions = db.subscriptions.filter((s) => !demoUserIds.has(s.userId));
    db.topicProgress = db.topicProgress.filter((t) => !demoUserIds.has(t.userId));
    db.revisionSchedules = db.revisionSchedules.filter((r) => !demoUserIds.has(r.userId));
    db.testAttempts = db.testAttempts.filter((a) => !demoUserIds.has(a.userId));
    db.supportTickets = db.supportTickets.filter((t) => !demoUserIds.has(t.userId));
    db.notifications = db.notifications.filter((n) => !demoUserIds.has(n.userId));
    db.consents = db.consents.filter((c) => !demoUserIds.has(c.userId));
    db.aiMemory = db.aiMemory.filter((m) => !demoUserIds.has(m.userId));
    db.aiFeedbacks = db.aiFeedbacks.filter((f) => !demoUserIds.has(f.userId));
    db.planProposals = db.planProposals.filter((p) => !demoUserIds.has(p.userId));
    db.dailyStudyTasks = (db.dailyStudyTasks || []).filter((t) => !demoUserIds.has(t.userId));
    db.dailyTimeEntries = (db.dailyTimeEntries || []).filter((e) => !demoUserIds.has(e.userId));
    db.customSubjects = (db.customSubjects || []).filter((cs) => !demoUserIds.has(cs.userId));
    db.customChapters = (db.customChapters || []).filter((cc) => !demoUserIds.has(cc.userId));
    db.studentAvailabilities = (db.studentAvailabilities || []).filter((a) => !demoUserIds.has(a.userId));
    db.studentCommitments = (db.studentCommitments || []).filter((c) => !demoUserIds.has(c.userId));
    db.eveningCheckins = db.eveningCheckins.filter((ec) => !demoUserIds.has(ec.userId));
    db.preparationAssessments = (db.preparationAssessments || []).filter((p) => !demoUserIds.has(p.userId));
    db.planAdjustmentLogs = (db.planAdjustmentLogs || []).filter((l) => !demoUserIds.has(l.userId));
    db.mistakeLogs = (db.mistakeLogs || []).filter((m) => !demoUserIds.has(m.userId));
    db.studentNotes = db.studentNotes.filter((n) => !demoUserIds.has(n.userId));
    db.bookmarks = db.bookmarks.filter((b) => !demoUserIds.has(b.userId));
    db.flashcards = db.flashcards.filter((f) => !demoUserIds.has(f.userId));
    db.mainsSubmissions = db.mainsSubmissions.filter((ms) => !demoUserIds.has(ms.userId));
    db.ayushiUserExams = (db.ayushiUserExams || []).filter((e) => !demoUserIds.has(e.userId));
    db.ayushiStudyRecords = (db.ayushiStudyRecords || []).filter((r) => !demoUserIds.has(r.userId));
    db.ayushiStudySessionLogs = (db.ayushiStudySessionLogs || []).filter((l) => !demoUserIds.has(l.userId));
    db.ayushiTopicProgress = (db.ayushiTopicProgress || []).filter((p) => !demoUserIds.has(p.userId));
  }

  // Prune leftover untouched auto-generated template blocks for any CUSTOM_SELF users
  let templateSessionsRemoved = 0;
  for (const g of db.userGoals) {
    if (g.isActive && g.dailyPlanningMode === "CUSTOM_SELF") {
      templateSessionsRemoved += pruneAutoTemplateSessionsInDraft(db, g.userId);
    }
  }

  const beforePayments = db.payments.length;
  db.payments = db.payments.filter((p) => {
    if (demoUserIds.has(p.userId) || p.id.startsWith("pay_demo_")) return false;
    if (removeDummyPayments && p.gateway === "DUMMY") return false;
    return true;
  });
  const paymentsRemoved = beforePayments - db.payments.length;

  const nowMs = Date.now();
  const beforeOtps = db.otpVerifications.length;
  db.otpVerifications = db.otpVerifications.filter((o) => {
    const exp = new Date(o.expiresAt).getTime();
    return !Number.isNaN(exp) && exp > nowMs && !o.consumedAt;
  });
  const expiredOtpsRemoved = beforeOtps - db.otpVerifications.length;

  const beforeAud = db.auditLogs.length;
  db.auditLogs = db.auditLogs.filter(
    (a) =>
      a.id !== "aud_1" &&
      a.id !== "aud_2" &&
      !String(a.actorEmail || "").toLowerCase().endsWith("@mpscmaster.in")
  );
  const demoAuditsRemoved = beforeAud - db.auditLogs.length;

  appendAuditLog(db, {
    actorId: actorUser.id,
    actorEmail: actorUser.email,
    actorRole: actorUser.role,
    action: "ADMIN_PURGE_DUMMY_DATA",
    entityType: "Database",
    entityId: "cleanup",
    details: `Purged ${usersRemoved} demo user(s), ${paymentsRemoved} dummy payment(s), ${expiredOtpsRemoved} expired/consumed OTP(s), ${demoAuditsRemoved} demo audit(s), ${templateSessionsRemoved} stale auto-template block(s)`,
  });

  return {
    usersRemoved,
    paymentsRemoved,
    expiredOtpsRemoved,
    demoAuditsRemoved,
    templateSessionsRemoved,
  };
}

export function sendAdminNotificationInDraft(
  db: DatabaseSchema,
  actorUser: Pick<User, "id" | "email" | "role">,
  params: {
    targetType: "ALL_STUDENTS" | "PLAN_TIER" | "SINGLE_USER";
    targetPlan?: PlanCode;
    targetUserId?: string;
    type?: NotificationItem["type"];
    title: string;
    message: string;
    href?: string;
  }
): { error: string; status: number } | { sentCount: number } {
  const title = params.title.trim().slice(0, 120);
  const message = params.message.trim().slice(0, 500);
  if (!title || !message) {
    return { error: "Notification title and message are required.", status: 400 };
  }

  let recipients = db.users.filter(
    (u) =>
      u.status === "active" &&
      u.role === "student" &&
      !u.email.toLowerCase().endsWith("@mpscmaster.in")
  );
  if (recipients.length === 0 && params.targetType !== "SINGLE_USER") {
    recipients = db.users.filter((u) => u.status === "active" && u.role === "student");
  }

  if (params.targetType === "PLAN_TIER" && params.targetPlan) {
    const wantPlan = normalizePlanCode(params.targetPlan);
    recipients = recipients.filter((u) => normalizePlanCode(u.planCode) === wantPlan);
  } else if (params.targetType === "SINGLE_USER") {
    recipients = db.users.filter(
      (u) => u.id === params.targetUserId && u.status !== "deleted"
    );
  }

  if (recipients.length === 0) {
    return { error: "No matching active users found for this notification.", status: 404 };
  }

  const nowIso = new Date().toISOString();
  const notifType: NotificationItem["type"] = params.type || "CONTENT_UPDATE";
  const href = params.href?.trim() || "/dashboard";

  for (const r of recipients) {
    db.notifications.unshift({
      id: generateId("notif"),
      userId: r.id,
      type: notifType,
      title,
      message,
      href,
      read: false,
      createdAt: nowIso,
    });
  }

  appendAuditLog(db, {
    actorId: actorUser.id,
    actorEmail: actorUser.email,
    actorRole: actorUser.role,
    action: "ADMIN_BROADCAST_NOTIFICATION",
    entityType: "Notification",
    entityId: params.targetType,
    details: `Sent "${title}" to ${recipients.length} user(s) (${params.targetType}${params.targetPlan ? `:${params.targetPlan}` : ""})`,
  });

  return { sentCount: recipients.length };
}

export function revokeAdminSessionInDraft(
  db: DatabaseSchema,
  actorUser: Pick<User, "id" | "email" | "role">,
  sessionId: string
): { error: string; status: number } | { revoked: true } {
  const sess = db.sessions.find((s) => s.id === sessionId);
  if (!sess) return { error: "Session not found", status: 404 };

  if (!sess.revokedAt) {
    sess.revokedAt = new Date().toISOString();
    appendAuditLog(db, {
      actorId: actorUser.id,
      actorEmail: actorUser.email,
      actorRole: actorUser.role,
      action: "ADMIN_REVOKE_SESSION",
      entityType: "Session",
      entityId: sess.id,
      details: `Revoked session for user ${sess.userId} (IP ${sess.ipAddress || "unknown"})`,
    });
  }
  return { revoked: true };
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
    moduleAccess?: string;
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

  if (
    body.moduleAccess &&
    ALLOWED_MODULE_ACCESS.includes(body.moduleAccess as ModuleAccess)
  ) {
    const nextModule = body.moduleAccess as ModuleAccess;
    if (target.moduleAccess !== nextModule) {
      target.moduleAccess = nextModule;
      const accessLabel =
        nextModule === "BOTH"
          ? "Both MPSC & Ayushi Aim"
          : nextModule === "AYUSHI_ONLY"
          ? "Ayushi Aim Only"
          : "MPSC Only";
      db.notifications.unshift({
        id: generateId("notif"),
        userId: target.id,
        type: "CONTENT_UPDATE",
        title: `Module Access Updated: ${accessLabel}`,
        message: `An administrator updated your permitted study modules to ${accessLabel}.`,
        href: nextModule === "AYUSHI_ONLY" ? "/ayushi-aim" : "/dashboard",
        read: false,
        createdAt: nowIso,
      });
      changes.push(`moduleAccess=${nextModule}`);
    }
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

/**
 * Permanently removes a user account and all of its operational/learning/session records
 * from the platform store (and frees their email cleanly for fresh future signup).
 */
export function deleteUserPermanentlyInDraft(
  db: DatabaseSchema,
  actorUser: Pick<User, "id" | "email" | "role">,
  userId: string
):
  | { error: string; status: number }
  | { deleted: true; deletedUserId: string; deletedEmail: string } {
  const target = db.users.find((u) => u.id === userId);
  if (!target) {
    return { error: "User not found", status: 404 };
  }
  if (target.id === actorUser.id) {
    return {
      error: "You cannot delete your own active admin account.",
      status: 400,
    };
  }

  const targetEmailLower = target.email.toLowerCase().trim();
  const targetId = target.id;

  db.users = db.users.filter((u) => u.id !== targetId);
  db.sessions = db.sessions.filter((s) => s.userId !== targetId);
  db.otpVerifications = db.otpVerifications.filter(
    (o) => o.email.toLowerCase().trim() !== targetEmailLower
  );
  db.consents = db.consents.filter((c) => c.userId !== targetId);
  db.notificationPreferences = db.notificationPreferences.filter((n) => n.userId !== targetId);
  db.notifications = db.notifications.filter((n) => n.userId !== targetId);
  db.subscriptions = db.subscriptions.filter((s) => s.userId !== targetId);
  db.payments = db.payments.filter((p) => p.userId !== targetId);
  db.userGoals = db.userGoals.filter((g) => g.userId !== targetId);
  db.studyPlans = db.studyPlans.filter((p) => p.userId !== targetId);
  db.studySessions = db.studySessions.filter((s) => s.userId !== targetId);
  db.planProposals = (db.planProposals ?? []).filter((p) => p.userId !== targetId);
  db.eveningCheckins = (db.eveningCheckins ?? []).filter((e) => e.userId !== targetId);
  db.preparationAssessments = (db.preparationAssessments ?? []).filter(
    (a) => a.userId !== targetId
  );
  db.planAdjustmentLogs = (db.planAdjustmentLogs ?? []).filter(
    (l) => l.userId !== targetId
  );
  db.studentAvailabilities = (db.studentAvailabilities ?? []).filter(
    (a) => a.userId !== targetId
  );
  db.studentCommitments = (db.studentCommitments ?? []).filter(
    (c) => c.userId !== targetId
  );
  db.mistakeLogs = (db.mistakeLogs ?? []).filter((m) => m.userId !== targetId);
  db.topicProgress = db.topicProgress.filter((t) => t.userId !== targetId);
  db.revisionSchedules = db.revisionSchedules.filter((r) => r.userId !== targetId);
  db.testAttempts = db.testAttempts.filter((a) => a.userId !== targetId);
  db.mainsSubmissions = db.mainsSubmissions.filter((m) => m.userId !== targetId);
  db.bookmarks = db.bookmarks.filter((b) => b.userId !== targetId);
  db.studentNotes = db.studentNotes.filter((n) => n.userId !== targetId);
  db.aiUsageLogs = db.aiUsageLogs.filter((l) => l.userId !== targetId);
  db.aiMemory = db.aiMemory.filter((m) => m.userId !== targetId);
  db.aiFeedbacks = db.aiFeedbacks.filter((f) => f.userId !== targetId);
  db.supportTickets = db.supportTickets.filter((t) => t.userId !== targetId);
  db.ayushiUserExams = (db.ayushiUserExams ?? []).filter((e) => e.userId !== targetId);
  db.ayushiStudyRecords = (db.ayushiStudyRecords ?? []).filter((r) => r.userId !== targetId);
  db.ayushiStudySessionLogs = (db.ayushiStudySessionLogs ?? []).filter((l) => l.userId !== targetId);
  db.ayushiTopicProgress = (db.ayushiTopicProgress ?? []).filter((p) => p.userId !== targetId);
  db.ayushiSubjects = (db.ayushiSubjects ?? []).filter((s) => s.userId !== targetId);
  db.ayushiChapters = (db.ayushiChapters ?? []).filter((c) => c.userId !== targetId);
  db.ayushiTopics = (db.ayushiTopics ?? []).filter((t) => t.userId !== targetId);

  appendAuditLog(db, {
    actorId: actorUser.id,
    actorEmail: actorUser.email,
    actorRole: actorUser.role,
    action: "ADMIN_DELETE_USER",
    entityType: "User",
    entityId: targetId,
    details: `Permanently deleted user ${targetEmailLower} (${target.role}) and removed all database records`,
  });

  return {
    deleted: true,
    deletedUserId: targetId,
    deletedEmail: targetEmailLower,
  };
}
