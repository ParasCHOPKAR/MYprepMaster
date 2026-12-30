import { appendAuditLog } from "@/lib/auth/audit";
import { buildAdminUserSummary } from "@/lib/admin/service";
import { normalizeModuleAccess } from "@/lib/permissions/entitlements";
import { getIstDateKey } from "@/lib/utils/ist-time";
import { getStudentAyushiExamsState } from "@/services/ayushi-aim.service";
import {
  getAyushiAnalyticsReport,
  getAyushiDailyDashboard,
  getAyushiStudyHistory,
} from "@/services/ayushi-aim-analytics.service";
import { getStudentCommandCentre } from "@/services/command-centre.service";
import type { DatabaseSchema, User } from "@/types/domain";

/**
 * Builds a complete, read-only snapshot of any user's MPSC and Ayushi Aim dashboards
 * strictly from stored database records for Super Admin inspection.
 */
export function buildAdminStudentDashboardSnapshot(
  db: DatabaseSchema,
  actorUser: Pick<User, "id" | "email" | "role"> | null,
  targetUserId: string,
  options?: { date?: string; recordAudit?: boolean; includeDemoUsers?: boolean }
) {
  const dateKey =
    options?.date && /^\d{4}-\d{2}-\d{2}$/.test(options.date)
      ? options.date
      : getIstDateKey();

  const selectableUsers = db.users
    .filter(
      (u) =>
        u.status !== "deleted" &&
        (options?.includeDemoUsers || !u.email.toLowerCase().endsWith("@mpscmaster.in"))
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((u) => ({
      id: u.id,
      fullName: u.fullName,
      email: u.email,
      role: u.role,
      planCode: u.planCode,
      moduleAccess: normalizeModuleAccess(u),
    }));

  const target = db.users.find((u) => u.id === targetUserId && u.status !== "deleted");
  if (!target) {
    return { error: "Target user not found", status: 404 as const };
  }

  if (options?.recordAudit && actorUser) {
    appendAuditLog(db, {
      actorId: actorUser.id,
      actorEmail: actorUser.email,
      actorRole: actorUser.role,
      action: "ADMIN_VIEW_USER_DASHBOARD",
      entityType: "User",
      entityId: target.id,
      details: `Inspected student dashboard for ${target.email} (${dateKey})`,
    });
  }

  const summary = buildAdminUserSummary(db, target);
  const moduleAccess = normalizeModuleAccess(target);

  // MPSC Workspace Dashboard & Daily Execution Data
  const commandCentre = getStudentCommandCentre(db, target.id);
  const dailyTasksForDate = (db.dailyStudyTasks ?? []).filter(
    (t) => t.userId === target.id && t.studyDate === dateKey
  );
  const dailyTimeEntriesForDate = (db.dailyTimeEntries ?? []).filter(
    (e) => e.userId === target.id && e.date === dateKey
  );
  const recentTestAttempts = db.testAttempts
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
      submittedAt: a.submittedAt,
    }));

  // Ayushi Aim Module Dashboard, History, Progress & Analytics
  const examsState = getStudentAyushiExamsState(db, target.id);
  const dailyDashboard = getAyushiDailyDashboard(db, target.id, { date: dateKey });
  const recentHistory = getAyushiStudyHistory(db, target.id, {
    rangeMode: "weekly",
    date: dateKey,
  });
  const analytics = getAyushiAnalyticsReport(db, target.id, { endDate: dateKey });
  const topicProgress = (db.ayushiTopicProgress ?? []).filter(
    (tp) => tp.userId === target.id
  );

  return {
    date: dateKey,
    user: {
      ...summary,
      moduleAccess,
    },
    selectableUsers,
    mpsc: {
      commandCentre,
      dailyTasksForDate,
      dailyTimeEntriesForDate,
      recentTestAttempts,
      commitmentsCount: (db.studentCommitments ?? []).filter(
        (c) => c.userId === target.id
      ).length,
    },
    ayushi: {
      examsState,
      dailyDashboard,
      recentHistory,
      analytics,
      topicProgress,
    },
  };
}
