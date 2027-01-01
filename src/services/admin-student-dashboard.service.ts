import { appendAuditLog } from "@/lib/auth/audit";
import { buildAdminUserSummary } from "@/lib/admin/service";
import { normalizeModuleAccess } from "@/lib/permissions/entitlements";
import { addDaysIso } from "@/lib/utils/format";
import { getIstDateKey } from "@/lib/utils/ist-time";
import {
  getStudentAyushiExamsState,
  getStudentAyushiSyllabus,
} from "@/services/ayushi-aim.service";
import {
  getAyushiAnalyticsReport,
  getAyushiDailyDashboard,
  getAyushiStudyHistory,
  type AyushiHistoryRangeMode,
} from "@/services/ayushi-aim-analytics.service";
import { getStudentCommandCentre } from "@/services/command-centre.service";
import type { AyushiTopicStatus, DatabaseSchema, User } from "@/types/domain";

/**
 * Builds a complete, read-only snapshot of any user's MPSC and Ayushi Aim dashboards
 * strictly from stored database records for Super Admin inspection.
 */
export function buildAdminStudentDashboardSnapshot(
  db: DatabaseSchema,
  actorUser: Pick<User, "id" | "email" | "role"> | null,
  targetUserId: string,
  options?: {
    date?: string;
    historyRangeMode?: AyushiHistoryRangeMode;
    historyStartDate?: string;
    historyEndDate?: string;
    ayushiExamId?: string | null;
    ayushiSubjectId?: string | null;
    ayushiStatus?: AyushiTopicStatus | "ALL" | null;
    recordAudit?: boolean;
    includeDemoUsers?: boolean;
  }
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
    .map((u) => {
      const ayushiRecs = (db.ayushiStudyRecords ?? []).filter((r) => r.userId === u.id);
      const ayushiSecs = (db.ayushiStudySessionLogs ?? [])
        .filter((l) => l.userId === u.id && l.status === "COMPLETED")
        .reduce((acc, l) => acc + (l.durationSeconds || 0), 0);
      const ayushiExamsCnt = (db.ayushiUserExams ?? []).filter(
        (ue) => ue.userId === u.id && ue.isActive
      ).length;
      return {
        id: u.id,
        fullName: u.fullName,
        email: u.email,
        role: u.role,
        planCode: u.planCode,
        moduleAccess: normalizeModuleAccess(u),
        ayushiRecordsCount: ayushiRecs.length,
        ayushiHoursLogged: Number((ayushiSecs / 3600).toFixed(2)),
        ayushiExamsCount: ayushiExamsCnt,
      };
    });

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

  // Complete Ayushi Aim Module: Exams, Daily Dashboard, History & Excel Filters, Syllabus Progress & Full Analytics
  const examsState = getStudentAyushiExamsState(db, target.id);
  const dailyDashboard = getAyushiDailyDashboard(db, target.id, {
    date: dateKey,
    examId: options?.ayushiExamId ?? null,
  });
  const historyRangeMode = options?.historyRangeMode || "weekly";
  const recentHistory = getAyushiStudyHistory(db, target.id, {
    rangeMode: historyRangeMode,
    date: dateKey,
    startDate: options?.historyStartDate,
    endDate: options?.historyEndDate,
    examId: options?.ayushiExamId ?? null,
    subjectId: options?.ayushiSubjectId ?? null,
    status: options?.ayushiStatus ?? null,
  });
  const analyticsStartDate =
    historyRangeMode === "custom" && options?.historyStartDate
      ? options.historyStartDate
      : historyRangeMode === "weekly"
      ? addDaysIso(dateKey, -6)
      : addDaysIso(dateKey, -29);
  const analyticsEndDate =
    historyRangeMode === "custom" && options?.historyEndDate ? options.historyEndDate : dateKey;
  const analytics = getAyushiAnalyticsReport(db, target.id, {
    startDate: analyticsStartDate,
    endDate: analyticsEndDate,
    examId: options?.ayushiExamId ?? null,
  });
  const topicProgress = (db.ayushiTopicProgress ?? []).filter(
    (tp) => tp.userId === target.id
  );

  // Full Exam -> Subject -> Chapter -> Topic progress across all exams the student selected or studied
  const examIdsToLoad = new Set<string>();
  const variantByExam = new Map<string, string | null>();
  for (const ue of examsState.selectedExams) {
    examIdsToLoad.add(ue.examId);
    variantByExam.set(ue.examId, ue.variantId ?? null);
  }
  for (const r of db.ayushiStudyRecords ?? []) {
    if (r.userId === target.id) examIdsToLoad.add(r.examId);
  }
  for (const tp of topicProgress) {
    examIdsToLoad.add(tp.examId);
  }
  const syllabusByExam = Array.from(examIdsToLoad)
    .map((examId) => getStudentAyushiSyllabus(db, target.id, examId, variantByExam.get(examId) ?? null))
    .filter((s) => Boolean(s.exam));

  // Distinct Ayushi Aim subjects studied/visible for History filters
  const ayushiSubjectsMap = new Map<string, string>();
  for (const s of syllabusByExam) {
    for (const sub of s.subjects) ayushiSubjectsMap.set(sub.id, sub.name);
  }
  for (const r of db.ayushiStudyRecords ?? []) {
    if (r.userId === target.id && r.subjectId) {
      ayushiSubjectsMap.set(r.subjectId, r.subjectName || ayushiSubjectsMap.get(r.subjectId) || "Subject");
    }
  }
  const ayushiSubjectsList = Array.from(ayushiSubjectsMap.entries()).map(([id, name]) => ({
    id,
    name,
  }));

  const totalAyushiRecordsCount = (db.ayushiStudyRecords ?? []).filter(
    (r) => r.userId === target.id
  ).length;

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
      syllabusByExam,
      selectableSubjects: ayushiSubjectsList,
      totalAyushiRecordsCount,
    },
  };
}
