import { generateId } from "@/lib/auth/crypto";
import { addDaysIso, todayIsoDate } from "@/lib/utils/format";
import { getIstDateKey } from "@/lib/utils/ist-time";
import {
  getSessionActualStudiedMinutes,
  summarizeDailyStudyTaskBuckets,
} from "@/services/progress-metrics.service";
import {
  adaptPlanOnEarlyCompletion,
  getMappedTopicsForGoal,
  rescheduleMissedSessions,
} from "@/services/planner.service";
import type {
  DailyStudyTask,
  DailyTimeEntry,
  DatabaseSchema,
  StudySession,
} from "@/types/domain";

export interface DailyStudyHistoryItem {
  id: string;
  title: string;
  subjectName: string;
  kind: "DAILY_TASK" | "STUDY_PLAN" | "TIMESHEET" | "CALENDAR";
  minutes: number;
  plannedMinutes: number;
  status: string;
  mcqsAttempted: number;
  notes?: string;
  completedAt?: string;
}

export interface DailyStudyHistoryDay {
  date: string;
  isToday: boolean;
  totalMinutesStudied: number;
  plannedMinutes: number;
  goalCompletionPct: number;
  tasksCompletedCount: number;
  tasksTotalCount: number;
  mcqsAttempted: number;
  mcqsCorrect: number;
  subjects: string[];
  items: DailyStudyHistoryItem[];
}

export interface SubjectHoursBreakdown {
  subjectId: string;
  subjectName: string;
  totalMinutes: number;
  totalHours: number;
  sessionsCount: number;
  tasksCompletedCount: number;
}

export interface UnifiedStudySummary {
  asOfDate: string;
  planStartDate: string;
  totalStudyMinutesTillDate: number;
  totalStudyHoursTillDate: number;
  todayStudyMinutes: number;
  weekStudyMinutes: number;
  monthStudyMinutes: number;
  activeStudyDaysCount: number;
  avgMinutesPerActiveDay: number;
  totalMcqsAttemptedTillDate: number;
  totalMcqsCorrectTillDate: number;
  overallAccuracyPct: number;
  dailyTasksTillDate: {
    total: number;
    completed: number;
    inProgress: number;
    pending: number;
    completionPct: number;
    todayTotal: number;
    todayCompleted: number;
  };
  planStats: {
    planId: string | null;
    planTitle: string;
    planVersion: number;
    planStatus: string;
    dailyTargetMinutes: number;
    plannedMinutesTillDate: number;
    completedScheduledSessions: number;
    totalScheduledSessions: number;
    upcomingScheduledSessions: number;
    missedBacklogSessions: number;
    estimatedRequiredHours: number;
    remainingHoursTillTarget: number;
    planAdherencePct: number;
  };
  subjectHoursTillDate: SubjectHoursBreakdown[];
  dailyHistory: DailyStudyHistoryDay[];
}

/**
 * Ensures a StudySession or DailyStudyTask transitions to IN_PROGRESS cleanly
 * when its stopwatch timer starts from Today's Study, Calendar, or Daily Timesheet.
 */
export function markLinkedTaskInProgress(
  db: DatabaseSchema,
  userId: string,
  refId?: string
): void {
  if (!refId) return;
  const nowIso = new Date().toISOString();

  if (refId.startsWith("dtk_")) {
    const task = (db.dailyStudyTasks || []).find(
      (t) => t.id === refId && t.userId === userId
    );
    if (task && task.status === "PENDING") {
      task.status = "IN_PROGRESS";
      task.updatedAt = nowIso;
    }
    return;
  }

  const ses = db.studySessions.find((s) => s.id === refId && s.userId === userId);
  if (ses && (!ses.taskStatus || ses.taskStatus === "NOT_STARTED")) {
    ses.taskStatus = "IN_PROGRESS";
  }
}

/**
 * Syncs a completed STUDY_LEARNING DailyTimeEntry to its linked DailyStudyTask
 * and inserts a single deduplicated COMPLETED StudySession history record.
 */
export function syncCompletedTimeEntryToTaskAndHistory(
  db: DatabaseSchema,
  userId: string,
  entry: DailyTimeEntry,
  options?: {
    markTaskCompleted?: boolean;
    skipHistoryInsert?: boolean;
  }
): StudySession | null {
  if (entry.status !== "COMPLETED") return null;

  const nowIso = new Date().toISOString();
  const addMins = Math.max(1, Math.round((entry.durationSeconds || 0) / 60));
  let linkedTask: DailyStudyTask | undefined;

  if (entry.sourceRefId?.startsWith("dtk_")) {
    linkedTask = (db.dailyStudyTasks || []).find(
      (t) => t.id === entry.sourceRefId && t.userId === userId
    );
    if (linkedTask) {
      linkedTask.actualMinutes = (linkedTask.actualMinutes || 0) + addMins;
      if (options?.markTaskCompleted) {
        linkedTask.status = "COMPLETED";
        linkedTask.completedAt = linkedTask.completedAt || nowIso;
      } else if (linkedTask.status === "PENDING") {
        linkedTask.status = "IN_PROGRESS";
      }
      linkedTask.updatedAt = nowIso;
    }
  }

  if (entry.category !== "STUDY_LEARNING" || options?.skipHistoryInsert) {
    return null;
  }

  // If this timesheet entry tracked a scheduled StudySession (`ses_...`), update that row directly
  if (entry.sourceRefId && !entry.sourceRefId.startsWith("dtk_")) {
    const linkedSession = db.studySessions.find(
      (s) => s.id === entry.sourceRefId && s.userId === userId
    );
    if (linkedSession) {
      return linkedSession;
    }
  }

  const historyToken = `dte_${entry.id}`;
  const existingHistory = db.studySessions.find(
    (s) => s.userId === userId && s.clientSessionToken === historyToken
  );
  if (existingHistory) {
    if (options?.markTaskCompleted) {
      existingHistory.completionOutcome = "YES";
    }
    return existingHistory;
  }

  const activePlan = db.studyPlans.find(
    (p) => p.userId === userId && p.status === "ACTIVE"
  );
  const created: StudySession = {
    id: generateId("ses"),
    planId: activePlan?.id || "manual",
    userId,
    date: entry.date,
    dailyTaskId: linkedTask?.id,
    topicId: linkedTask?.topicId,
    subjectId: linkedTask?.subjectId,
    chapterLabel: linkedTask?.chapterName,
    title: linkedTask
      ? `${linkedTask.subjectName}: ${linkedTask.topicName}`
      : entry.taskTitle,
    sessionType: "STUDY",
    scheduledMinutes:
      linkedTask?.durationMinutes || entry.plannedMinutes || addMins,
    actualMinutes: addMins,
    completionOutcome:
      linkedTask?.status === "COMPLETED" || options?.markTaskCompleted
        ? "YES"
        : "PARTIAL",
    isManual: false,
    status: "COMPLETED",
    notes: entry.notes || "",
    clientSessionToken: historyToken,
    completedAt: entry.endedAtIso || nowIso,
  };
  db.studySessions.push(created);
  reconcileActivePlanMetrics(db, userId);
  return created;
}

/**
 * Stops any RUNNING DailyTimeEntry linked to a specific DailyStudyTask / StudySession
 * (or matching entryId), syncing elapsed time and recording history without duplication.
 */
export function stopRunningTimeEntriesForTask(
  db: DatabaseSchema,
  userId: string,
  params: {
    dailyTaskId?: string;
    sessionId?: string;
    timesheetEntryId?: string;
    overrideDurationMinutes?: number;
    markTaskCompleted?: boolean;
    skipHistoryInsert?: boolean;
    notes?: string;
  }
): DailyTimeEntry[] {
  const entries = db.dailyTimeEntries || [];
  const matches = entries.filter((e) => {
    if (e.userId !== userId || (e.status !== "RUNNING" && e.status !== "PAUSED")) return false;
    if (params.timesheetEntryId && e.id === params.timesheetEntryId) return true;
    if (params.dailyTaskId && e.sourceRefId === params.dailyTaskId) return true;
    if (params.sessionId && e.sourceRefId === params.sessionId) return true;
    return false;
  });

  if (matches.length === 0) return [];
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  for (const entry of matches) {
    const startMs = Date.parse(entry.startedAtIso);
    const activeDelta =
      entry.status === "RUNNING" && !Number.isNaN(startMs)
        ? Math.max(0, Math.round((nowMs - startMs) / 1000))
        : 0;
    const computedSec = Math.max(1, (entry.accumulatedSeconds || 0) + activeDelta || entry.durationSeconds || 60);
    const overrideSec =
      typeof params.overrideDurationMinutes === "number" &&
      params.overrideDurationMinutes > 0
        ? Math.round(params.overrideDurationMinutes * 60)
        : 0;
    const finalSec = Math.max(computedSec, overrideSec);
    entry.accumulatedSeconds = finalSec;
    entry.durationSeconds = finalSec;
    entry.pausedAtIso = undefined;
    entry.endedAtIso = nowIso;
    entry.status = "COMPLETED";
    if (params.notes?.trim()) {
      entry.notes = params.notes.trim();
    }
    entry.updatedAt = nowIso;

    syncCompletedTimeEntryToTaskAndHistory(db, userId, entry, {
      markTaskCompleted: params.markTaskCompleted,
      skipHistoryInsert: params.skipHistoryInsert,
    });
  }

  return matches;
}

/**
 * Called when the user explicitly toggles DailyStudyTask completion in /today or /dashboard:
 * stops any running IST timesheet timer for that task and ensures Study History + Overview reflect it.
 */
export function syncDailyTaskCompletionToHistory(
  db: DatabaseSchema,
  userId: string,
  task: DailyStudyTask,
  previousStatus: DailyStudyTask["status"]
): void {
  const nowIso = new Date().toISOString();

  // If marked COMPLETED: close any live running timer for this task first
  if (task.status === "COMPLETED") {
    stopRunningTimeEntriesForTask(db, userId, {
      dailyTaskId: task.id,
      markTaskCompleted: true,
    });

    const existingSessions = db.studySessions.filter(
      (s) => s.userId === userId && s.dailyTaskId === task.id && s.status === "COMPLETED"
    );

    if (existingSessions.length > 0) {
      for (const s of existingSessions) {
        s.completionOutcome = "YES";
      }
      return;
    }

    // No timed session recorded yet -> record 1 completed history entry for this explicit completion
    const fallbackMinutes =
      task.actualMinutes && task.actualMinutes > 0
        ? task.actualMinutes
        : task.durationMinutes;
    const completionToken = `dtk_done_${task.id}_${task.studyDate}`;
    const alreadyExists = db.studySessions.some(
      (s) => s.userId === userId && s.clientSessionToken === completionToken
    );
    if (!alreadyExists) {
      const activePlan = db.studyPlans.find(
        (p) => p.userId === userId && p.status === "ACTIVE"
      );
      db.studySessions.push({
        id: generateId("ses"),
        planId: activePlan?.id || "manual",
        userId,
        date: task.studyDate || todayIsoDate(),
        dailyTaskId: task.id,
        topicId: task.topicId,
        subjectId: task.subjectId,
        chapterLabel: task.chapterName,
        title: `${task.subjectName}: ${task.topicName}`,
        sessionType: "STUDY",
        scheduledMinutes: task.durationMinutes,
        actualMinutes: fallbackMinutes,
        completionOutcome: "YES",
        isManual: false,
        status: "COMPLETED",
        notes: task.notes || "",
        clientSessionToken: completionToken,
        completedAt: task.completedAt || nowIso,
      });
    }
    reconcileActivePlanMetrics(db, userId);
    return;
  }

  // If reopened from COMPLETED -> PENDING/IN_PROGRESS: preserve real timed stopwatch entries,
  // but remove any synthetic zero-timer `dtk_done_` marker so Overview totals stay honest.
  if (previousStatus === "COMPLETED") {
    const completionPrefix = `dtk_done_${task.id}_`;
    db.studySessions = db.studySessions.filter(
      (s) =>
        !(
          s.userId === userId &&
          s.clientSessionToken &&
          s.clientSessionToken.startsWith(completionPrefix)
        )
    );
    reconcileActivePlanMetrics(db, userId);
  }
}

function getEffectiveAsOfDate(): string {
  const utcToday = todayIsoDate();
  const istToday = getIstDateKey();
  return istToday > utcToday ? istToday : utcToday;
}

function buildSubjectNameMap(db: DatabaseSchema, userId: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const s of db.subjects) map.set(s.id, s.nameEn);
  for (const cs of db.customSubjects || []) {
    if (cs.userId === userId) map.set(cs.id, cs.nameEn);
  }
  return map;
}

function isSyntheticHistoryToken(token?: string): boolean {
  return Boolean(
    token && (token.startsWith("dte_") || token.startsWith("dtk_done_"))
  );
}

/**
 * Computes live cumulative study hours till current date, per-subject breakdown,
 * active plan progress metrics, and day-by-day Daily Study History from shared records.
 */
export function buildUnifiedStudyHistoryAndPlanProgress(
  db: DatabaseSchema,
  userId: string
): UnifiedStudySummary {
  const asOfDate = getEffectiveAsOfDate();
  const weekStart = addDaysIso(asOfDate, -6);
  const monthStart = addDaysIso(asOfDate, -29);
  const subjectNames = buildSubjectNameMap(db, userId);
  const topicSubjectMap = new Map<string, string>();
  for (const t of db.topics) topicSubjectMap.set(t.id, t.subjectId);

  const userPlans = db.studyPlans
    .filter((p) => p.userId === userId)
    .sort((a, b) => b.version - a.version);
  const activePlan =
    userPlans.find((p) => p.status === "ACTIVE") ??
    userPlans.find((p) => p.status === "PAUSED") ??
    null;
  const activeGoal =
    db.userGoals.find((g) => g.userId === userId && g.isActive) ?? null;

  const userSessionsAll = db.studySessions.filter((s) => s.userId === userId);
  const userDailyTasks = (db.dailyStudyTasks || []).filter(
    (t) => t.userId === userId
  );

  const sessionTokens = new Set(
    userSessionsAll
      .map((s) => s.clientSessionToken)
      .filter((t): t is string => Boolean(t))
  );
  const sessionIds = new Set(userSessionsAll.map((s) => s.id));

  // Completed STUDY_LEARNING timesheet records not already backed by a StudySession row
  const extraStudyEntries = (db.dailyTimeEntries || []).filter(
    (e) =>
      e.userId === userId &&
      e.status === "COMPLETED" &&
      e.category === "STUDY_LEARNING" &&
      !sessionTokens.has(`dte_${e.id}`) &&
      !(e.sourceRefId && sessionIds.has(e.sourceRefId))
  );

  const getSessionStudiedMins = getSessionActualStudiedMinutes;

  let totalStudyMinutesTillDate = 0;
  let todayStudyMinutes = 0;
  let weekStudyMinutes = 0;
  let monthStudyMinutes = 0;
  let sessionMcqsAttempted = 0;
  let sessionMcqsCorrect = 0;

  const subjectAggMap = new Map<
    string,
    {
      subjectId: string;
      subjectName: string;
      totalMinutes: number;
      sessionsCount: number;
      tasksCompletedCount: number;
    }
  >();

  const bumpSubjectAgg = (
    subId: string,
    subName: string,
    addMins: number,
    incSession: boolean,
    incTask: boolean
  ) => {
    const key = subId || "sub_general";
    const row = subjectAggMap.get(key) || {
      subjectId: key,
      subjectName: subName || subjectNames.get(key) || "General Studies",
      totalMinutes: 0,
      sessionsCount: 0,
      tasksCompletedCount: 0,
    };
    row.totalMinutes += addMins;
    if (incSession && addMins > 0) row.sessionsCount += 1;
    if (incTask) row.tasksCompletedCount += 1;
    subjectAggMap.set(key, row);
  };

  const resolveSessionSubject = (s: StudySession): { id: string; name: string } => {
    const id =
      s.subjectId ||
      (s.topicId ? topicSubjectMap.get(s.topicId) : undefined) ||
      "sub_general";
    const name = subjectNames.get(id) || s.chapterLabel || "General Studies";
    return { id, name };
  };

  for (const s of userSessionsAll) {
    if (s.date > asOfDate) continue;
    const mins = getSessionStudiedMins(s);
    totalStudyMinutesTillDate += mins;
    if (s.date === asOfDate) todayStudyMinutes += mins;
    if (s.date >= weekStart) weekStudyMinutes += mins;
    if (s.date >= monthStart) monthStudyMinutes += mins;

    sessionMcqsAttempted += Math.max(0, s.questionsAttempted ?? 0);
    sessionMcqsCorrect += Math.max(0, s.correctAnswers ?? 0);

    if (mins > 0) {
      const sub = resolveSessionSubject(s);
      bumpSubjectAgg(sub.id, sub.name, mins, true, false);
    }
  }

  for (const e of extraStudyEntries) {
    if (e.date > asOfDate) continue;
    const mins = Math.max(1, Math.round((e.durationSeconds || 0) / 60));
    totalStudyMinutesTillDate += mins;
    if (e.date === asOfDate) todayStudyMinutes += mins;
    if (e.date >= weekStart) weekStudyMinutes += mins;
    if (e.date >= monthStart) monthStudyMinutes += mins;

    const linkedTask = e.sourceRefId?.startsWith("dtk_")
      ? userDailyTasks.find((t) => t.id === e.sourceRefId)
      : undefined;
    bumpSubjectAgg(
      linkedTask?.subjectId || "sub_general",
      linkedTask?.subjectName || "Focused Study",
      mins,
      true,
      false
    );
  }

  for (const dt of userDailyTasks) {
    if (dt.studyDate <= asOfDate && dt.status === "COMPLETED") {
      bumpSubjectAgg(dt.subjectId, dt.subjectName, 0, false, true);
    }
  }

  // Test MCQ stats
  const finishedTests = db.testAttempts.filter(
    (a) =>
      a.userId === userId &&
      a.status !== "IN_PROGRESS" &&
      (a.submittedAt || a.startedAt).slice(0, 10) <= asOfDate
  );
  const testMcqsAttempted = finishedTests.reduce(
    (sum, a) => sum + a.correctCount + a.incorrectCount,
    0
  );
  const testMcqsCorrect = finishedTests.reduce((sum, a) => sum + a.correctCount, 0);
  const totalMcqsAttemptedTillDate = sessionMcqsAttempted + testMcqsAttempted;
  const totalMcqsCorrectTillDate = sessionMcqsCorrect + testMcqsCorrect;
  const overallAccuracyPct =
    totalMcqsAttemptedTillDate > 0
      ? Math.round((totalMcqsCorrectTillDate / totalMcqsAttemptedTillDate) * 100)
      : 0;

  // Daily study tasks summary till current date (strictly mutually exclusive buckets)
  const tasksTillDate = userDailyTasks.filter((t) => t.studyDate <= asOfDate);
  const tasksToday = userDailyTasks.filter((t) => t.studyDate === asOfDate);
  const tasksTillDateCounts = summarizeDailyStudyTaskBuckets(tasksTillDate);
  const tasksTodayCounts = summarizeDailyStudyTaskBuckets(tasksToday);
  const completedTasksCount = tasksTillDateCounts.completed;
  const inProgressTasksCount = tasksTillDateCounts.inProgress;
  const pendingTasksCount = tasksTillDateCounts.pending;

  // Active plan session metrics
  const scheduledPlanSessions = userSessionsAll.filter(
    (s) => !isSyntheticHistoryToken(s.clientSessionToken)
  );
  const completedScheduledSessions = scheduledPlanSessions.filter(
    (s) => s.status === "COMPLETED"
  ).length;
  const upcomingScheduledSessions = scheduledPlanSessions.filter(
    (s) => s.status === "PENDING" && s.date >= asOfDate
  ).length;
  const missedBacklogSessions = scheduledPlanSessions.filter(
    (s) => s.status === "MISSED" || (s.status === "PENDING" && s.date < asOfDate)
  ).length;

  const plannedMinutesTillDate =
    scheduledPlanSessions
      .filter((s) => s.date <= asOfDate && !s.dailyTaskId)
      .reduce((sum, s) => sum + Math.max(0, s.scheduledMinutes), 0) +
    tasksTillDate.reduce((sum, t) => sum + Math.max(0, t.durationMinutes), 0);

  const totalStudyHoursTillDate = Number(
    (totalStudyMinutesTillDate / 60).toFixed(1)
  );
  const estimatedRequiredHours =
    activePlan?.timeBreakdown?.totalEstimatedHours ??
    activePlan?.architectReport?.plan1CourseRoadmap?.estimatedRemainingHours ??
    0;
  const remainingHoursTillTarget =
    estimatedRequiredHours > 0
      ? Math.max(
          0,
          Number((estimatedRequiredHours - totalStudyHoursTillDate).toFixed(1))
        )
      : 0;
  const planAdherencePct =
    plannedMinutesTillDate > 0
      ? Math.min(
          100,
          Math.round((totalStudyMinutesTillDate / plannedMinutesTillDate) * 100)
        )
      : totalStudyMinutesTillDate > 0
      ? 100
      : 0;

  // Collect all unique dates <= asOfDate for Daily Study History ledger
  const candidateDates = new Set<string>([asOfDate]);
  for (const s of userSessionsAll) {
    if (s.date <= asOfDate) candidateDates.add(s.date);
  }
  for (const dt of tasksTillDate) candidateDates.add(dt.studyDate);
  for (const e of extraStudyEntries) {
    if (e.date <= asOfDate) candidateDates.add(e.date);
  }

  const activeDaySet = new Set<string>();
  const dailyHistory: DailyStudyHistoryDay[] = [];
  const sortedDatesDesc = Array.from(candidateDates).sort((a, b) =>
    b.localeCompare(a)
  );

  for (const dateStr of sortedDatesDesc.slice(0, 45)) {
    const daySessions = userSessionsAll.filter((s) => s.date === dateStr);
    const dayTasks = tasksTillDate.filter((t) => t.studyDate === dateStr);
    const dayExtraEntries = extraStudyEntries.filter((e) => e.date === dateStr);

    const items: DailyStudyHistoryItem[] = [];
    const subjectSet = new Set<string>();
    const coveredDailyTaskIds = new Set<string>();

    let dayStudiedMins = 0;
    let dayPlannedMins = 0;
    let dayTasksDone = 0;
    let dayTasksTotal = 0;
    let dayMcqs = 0;
    let dayCorrect = 0;

    for (const s of daySessions) {
      const sub = resolveSessionSubject(s);
      const mins = getSessionStudiedMins(s);
      const isSynth = isSyntheticHistoryToken(s.clientSessionToken);
      if (s.dailyTaskId) coveredDailyTaskIds.add(s.dailyTaskId);

      dayStudiedMins += mins;
      if (!isSynth && !s.dailyTaskId) {
        dayPlannedMins += s.scheduledMinutes;
        dayTasksTotal += 1;
        if (s.status === "COMPLETED") dayTasksDone += 1;
      }
      dayMcqs += Math.max(0, s.questionsAttempted ?? 0);
      dayCorrect += Math.max(0, s.correctAnswers ?? 0);
      if (mins > 0 || s.status === "COMPLETED") subjectSet.add(sub.name);

      const linkedTask = s.dailyTaskId
        ? dayTasks.find((t) => t.id === s.dailyTaskId)
        : undefined;
      const kind: DailyStudyHistoryItem["kind"] = s.dailyTaskId
        ? "DAILY_TASK"
        : s.clientSessionToken?.startsWith("dte_")
        ? "TIMESHEET"
        : s.planId === "manual"
        ? "CALENDAR"
        : "STUDY_PLAN";

      items.push({
        id: s.id,
        title: s.title,
        subjectName: linkedTask?.subjectName || sub.name,
        kind,
        minutes: mins,
        plannedMinutes: s.scheduledMinutes,
        status: s.status,
        mcqsAttempted: s.questionsAttempted ?? 0,
        notes: s.notes || linkedTask?.notes,
        completedAt: s.completedAt,
      });
    }

    // Add day's DailyStudyTasks not yet represented by a completed session,
    // and credit planned time + task completion accurately for all day tasks
    for (const dt of dayTasks) {
      dayPlannedMins += dt.durationMinutes;
      dayTasksTotal += 1;
      if (dt.status === "COMPLETED") {
        dayTasksDone += 1;
        subjectSet.add(dt.subjectName);
      }
      if (!coveredDailyTaskIds.has(dt.id)) {
        if (dt.status === "IN_PROGRESS") subjectSet.add(dt.subjectName);
        items.push({
          id: dt.id,
          title: dt.topicName,
          subjectName: dt.subjectName,
          kind: "DAILY_TASK",
          minutes: dt.actualMinutes || 0,
          plannedMinutes: dt.durationMinutes,
          status: dt.status,
          mcqsAttempted: 0,
          notes: dt.notes,
          completedAt: dt.completedAt,
        });
      }
    }

    for (const e of dayExtraEntries) {
      const mins = Math.max(1, Math.round((e.durationSeconds || 0) / 60));
      dayStudiedMins += mins;
      subjectSet.add("Timesheet Study");
      items.push({
        id: e.id,
        title: e.taskTitle,
        subjectName: "Timesheet Study",
        kind: "TIMESHEET",
        minutes: mins,
        plannedMinutes: e.plannedMinutes || mins,
        status: "COMPLETED",
        mcqsAttempted: 0,
        notes: e.notes,
        completedAt: e.endedAtIso,
      });
    }

    if (dayStudiedMins > 0 || dayTasksDone > 0) {
      activeDaySet.add(dateStr);
    }

    if (items.length > 0 || dateStr === asOfDate) {
      items.sort((a, b) => {
        if (a.status === "COMPLETED" && b.status !== "COMPLETED") return -1;
        if (b.status === "COMPLETED" && a.status !== "COMPLETED") return 1;
        return (b.completedAt || "").localeCompare(a.completedAt || "");
      });

      dailyHistory.push({
        date: dateStr,
        isToday: dateStr === asOfDate,
        totalMinutesStudied: dayStudiedMins,
        plannedMinutes: dayPlannedMins,
        goalCompletionPct:
          dayPlannedMins > 0
            ? Math.min(100, Math.round((dayStudiedMins / dayPlannedMins) * 100))
            : dayStudiedMins > 0
            ? 100
            : 0,
        tasksCompletedCount: dayTasksDone,
        tasksTotalCount: dayTasksTotal,
        mcqsAttempted: dayMcqs,
        mcqsCorrect: dayCorrect,
        subjects: Array.from(subjectSet),
        items,
      });
    }
  }

  const allKnownDates = [
    ...(activePlan?.startDate ? [activePlan.startDate] : []),
    ...(activeGoal?.createdAt ? [activeGoal.createdAt.slice(0, 10)] : []),
    ...sortedDatesDesc,
  ].filter(Boolean);
  const planStartDate =
    allKnownDates.length > 0 ? allKnownDates.sort()[0] : asOfDate;

  const subjectHoursTillDate: SubjectHoursBreakdown[] = Array.from(
    subjectAggMap.values()
  )
    .map((row) => ({
      ...row,
      totalHours: Number((row.totalMinutes / 60).toFixed(1)),
    }))
    .sort((a, b) => b.totalMinutes - a.totalMinutes);

  const activeStudyDaysCount = activeDaySet.size;
  return {
    asOfDate,
    planStartDate,
    totalStudyMinutesTillDate,
    totalStudyHoursTillDate,
    todayStudyMinutes,
    weekStudyMinutes,
    monthStudyMinutes,
    activeStudyDaysCount,
    avgMinutesPerActiveDay:
      activeStudyDaysCount > 0
        ? Math.round(totalStudyMinutesTillDate / activeStudyDaysCount)
        : 0,
    totalMcqsAttemptedTillDate,
    totalMcqsCorrectTillDate,
    overallAccuracyPct,
    dailyTasksTillDate: {
      total: tasksTillDateCounts.total,
      completed: completedTasksCount,
      inProgress: inProgressTasksCount,
      pending: pendingTasksCount,
      completionPct: tasksTillDateCounts.completionPct,
      todayTotal: tasksTodayCounts.total,
      todayCompleted: tasksTodayCounts.completed,
    },
    planStats: {
      planId: activePlan?.id ?? null,
      planTitle: activePlan?.planTitle || "Adaptive Study Plan",
      planVersion: activePlan?.version ?? 1,
      planStatus: activePlan?.status ?? "ACTIVE",
      dailyTargetMinutes: activePlan?.dailyTargetMinutes ?? 240,
      plannedMinutesTillDate,
      completedScheduledSessions,
      totalScheduledSessions: scheduledPlanSessions.length,
      upcomingScheduledSessions,
      missedBacklogSessions,
      estimatedRequiredHours,
      remainingHoursTillTarget,
      planAdherencePct,
    },
    subjectHoursTillDate,
    dailyHistory,
  };
}

/**
 * Updates the active StudyPlan's roadmap progress & remaining hours whenever
 * study sessions, daily tasks, or syllabus topics progress.
 */
export function reconcileActivePlanMetrics(
  db: DatabaseSchema,
  userId: string
): void {
  const activePlan =
    db.studyPlans.find((p) => p.userId === userId && p.status === "ACTIVE") ??
    db.studyPlans.find((p) => p.userId === userId && p.status === "PAUSED");
  if (!activePlan?.architectReport?.plan1CourseRoadmap) return;

  const activeGoal = db.userGoals.find((g) => g.userId === userId && g.isActive);
  const mappedTopics = activeGoal
    ? getMappedTopicsForGoal(db, activeGoal)
    : db.topics.filter((t) => t.status === "PUBLISHED");

  // Only verified syllabus mastery (`PRACTICE_COMPLETED`, `REVISED`, `MASTERED`) counts toward official syllabus completion
  const doneSet = new Set(
    db.topicProgress
      .filter(
        (tp) =>
          tp.userId === userId &&
          ["COMPLETED", "PRACTICE_COMPLETED", "REVISED", "MASTERED"].includes(
            tp.status
          )
      )
      .map((tp) => tp.topicId)
  );

  const completedTopics = mappedTopics.filter((t) => doneSet.has(t.id)).length;
  const roadmap = activePlan.architectReport.plan1CourseRoadmap;
  roadmap.totalMappedTopics = mappedTopics.length || roadmap.totalMappedTopics;
  roadmap.completedTopics = completedTopics;
  roadmap.remainingTopics = Math.max(
    0,
    roadmap.totalMappedTopics - completedTopics
  );

  const summary = buildUnifiedStudyHistoryAndPlanProgress(db, userId);
  const baselineTotalHrs =
    activePlan.timeBreakdown?.totalEstimatedHours ||
    roadmap.estimatedRemainingHours;
  if (summary.totalStudyHoursTillDate > 0 && baselineTotalHrs > 0) {
    roadmap.estimatedRemainingHours = Math.max(
      0,
      Math.round(baselineTotalHrs - summary.totalStudyHoursTillDate)
    );
  }
}

/**
 * Explicitly synchronizes My Study Plan with all completed syllabus topics,
 * Daily Study Tasks, and Timesheet / Calendar logs, promoting upcoming slots safely.
 */
export function syncStudyPlanWithLatestProgress(
  db: DatabaseSchema,
  userId: string,
  options?: { rescheduleMissed?: boolean }
): {
  promotedCount: number;
  completedSessionsSynced: number;
  rescheduledMissedCount: number;
  summaryMessage: string;
} {
  const nowIso = new Date().toISOString();
  const asOfDate = getEffectiveAsOfDate();

  // 1. Collect officially completed syllabus topic IDs from TopicProgress (never auto-marks TopicProgress from daily tasks),
  // plus explicitly completed DailyStudyTask topicIds only for promoting redundant future schedule blocks
  const completedTopicIds = new Set(
    db.topicProgress
      .filter(
        (tp) =>
          tp.userId === userId &&
          ["COMPLETED", "PRACTICE_COMPLETED", "REVISED", "MASTERED"].includes(
            tp.status
          )
      )
      .map((tp) => tp.topicId)
  );
  const completedDailyTaskTopicIds = new Set<string>(completedTopicIds);
  for (const dt of db.dailyStudyTasks || []) {
    if (dt.userId === userId && dt.status === "COMPLETED" && dt.topicId) {
      completedDailyTaskTopicIds.add(dt.topicId);
    }
  }

  let promotedCount = 0;
  for (const topicId of completedDailyTaskTopicIds) {
    promotedCount += adaptPlanOnEarlyCompletion(db, userId, topicId);
  }

  // 2. Sync any pending StudySession whose linked DailyTask or past-due topic is already completed
  const completedTaskTopics = new Set(
    (db.dailyStudyTasks || [])
      .filter((dt) => dt.userId === userId && dt.status === "COMPLETED")
      .map((dt) => `${dt.subjectId}::${dt.topicName.toLowerCase()}`)
  );

  let completedSessionsSynced = 0;
  for (const s of db.studySessions) {
    if (s.userId !== userId || s.status !== "PENDING") continue;
    const isMatchedCompleted =
      (s.topicId && completedTopicIds.has(s.topicId) && s.date <= asOfDate) ||
      (s.subjectId &&
        completedTaskTopics.has(`${s.subjectId}::${s.title.toLowerCase()}`));
    if (isMatchedCompleted) {
      s.status = "COMPLETED";
      s.taskStatus = "PRACTICE_COMPLETED";
      s.completedAt = nowIso;
      completedSessionsSynced += 1;
    }
  }

  let rescheduledMissedCount = 0;
  if (options?.rescheduleMissed) {
    rescheduledMissedCount = rescheduleMissedSessions(db, userId);
  }

  reconcileActivePlanMetrics(db, userId);

  const activePlan = db.studyPlans.find(
    (p) => p.userId === userId && p.status === "ACTIVE"
  );
  const summaryStats = buildUnifiedStudyHistoryAndPlanProgress(db, userId);

  const summaryMessage = `Synced My Study Plan with ${summaryStats.totalStudyHoursTillDate}h total studied till ${summaryStats.asOfDate}, ${completedTopicIds.size} mastered topics${
    promotedCount > 0 ? `, promoted ${promotedCount} upcoming slot(s)` : ""
  }${
    completedSessionsSynced > 0
      ? `, marked ${completedSessionsSynced} matching session(s) done`
      : ""
  }${
    rescheduledMissedCount > 0
      ? `, and rescheduled ${rescheduledMissedCount} missed block(s)`
      : ""
  }.`;

  if (
    promotedCount > 0 ||
    completedSessionsSynced > 0 ||
    rescheduledMissedCount > 0
  ) {
    if (!Array.isArray(db.planAdjustmentLogs)) db.planAdjustmentLogs = [];
    db.planAdjustmentLogs.unshift({
      id: generateId("plog"),
      userId,
      planId: activePlan?.id || "plan",
      planVersion: activePlan?.version ?? 1,
      triggerReason: "Overview & Daily Progress Sync",
      summary: summaryMessage,
      createdAt: nowIso,
    });
  }

  return {
    promotedCount,
    completedSessionsSynced,
    rescheduledMissedCount,
    summaryMessage,
  };
}

