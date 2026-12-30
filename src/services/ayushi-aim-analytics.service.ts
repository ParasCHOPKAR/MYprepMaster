import { addDaysIso } from "@/lib/utils/format";
import { getIstDateKey } from "@/lib/utils/ist-time";
import {
  computeSessionActiveSeconds,
  ensureAyushiCollections,
  getActiveAyushiTimerForUser,
  recomputeRecordAndTopicActuals,
} from "@/services/ayushi-aim.service";
import type {
  AyushiStudyMethod,
  AyushiTopicStatus,
  DatabaseSchema,
} from "@/types/domain";

/**
 * Computes real MongoDB-backed Daily Dashboard KPIs and filtered study activity cards.
 */
export function getAyushiDailyDashboard(
  db: DatabaseSchema,
  userId: string,
  options?: { date?: string; examId?: string | null; nowMs?: number }
) {
  ensureAyushiCollections(db);
  const nowMs = options?.nowMs ?? Date.now();
  const dateKey = options?.date || getIstDateKey(nowMs);
  const examFilter = options?.examId && options.examId !== "ALL" ? options.examId : null;

  const userRecordsToday = db.ayushiStudyRecords
    .filter((r) => {
      if (r.userId !== userId || r.studyDate !== dateKey) return false;
      if (examFilter && r.examId !== examFilter) return false;
      return true;
    })
    .sort((a, b) => (a.plannedStartHm || "").localeCompare(b.plannedStartHm || ""));

  const completedLogsToday = db.ayushiStudySessionLogs.filter((l) => {
    if (l.userId !== userId || l.studyDate !== dateKey) return false;
    if (examFilter && l.examId !== examFilter) return false;
    return l.status === "COMPLETED";
  });

  const liveActive = getActiveAyushiTimerForUser(db, userId, nowMs);
  const liveTimerBonusSeconds =
    liveActive &&
    liveActive.log.studyDate === dateKey &&
    (!examFilter || liveActive.log.examId === examFilter)
      ? liveActive.elapsedSeconds
      : 0;

  const plannedMinutesToday = userRecordsToday.reduce((s, r) => s + (r.plannedMinutes || 0), 0);
  const actualSecondsToday =
    completedLogsToday.reduce((s, l) => s + (l.durationSeconds || 0), 0) + liveTimerBonusSeconds;
  const actualMinutesToday = Math.round((actualSecondsToday / 60) * 10) / 10;

  const totalRecordsToday = userRecordsToday.length;
  const completedRecordsToday = userRecordsToday.filter(
    (r) => r.completionStatus === "COMPLETED"
  ).length;
  const pendingRecordsToday = Math.max(0, totalRecordsToday - completedRecordsToday);
  const dailyCompletionPct =
    totalRecordsToday > 0 ? Math.round((completedRecordsToday / totalRecordsToday) * 1000) / 10 : 0;

  const sessionsCountToday =
    completedLogsToday.length + (liveActive && liveActive.log.studyDate === dateKey ? 1 : 0);

  return {
    date: dateKey,
    kpis: {
      plannedMinutesToday,
      plannedHoursToday: Math.round((plannedMinutesToday / 60) * 100) / 100,
      actualSecondsToday,
      actualMinutesToday,
      actualHoursToday: Math.round((actualSecondsToday / 3600) * 100) / 100,
      sessionsCountToday,
      totalTopicsToday: totalRecordsToday,
      completedTopicsToday: completedRecordsToday,
      pendingTopicsToday: pendingRecordsToday,
      activeSessionsCount: liveActive ? 1 : 0,
      dailyCompletionPct,
    },
    activeTimer: liveActive,
    records: userRecordsToday,
  };
}

export type AyushiHistoryRangeMode = "daily" | "weekly" | "monthly" | "custom";

function resolveHistoryDateBounds(params: {
  rangeMode: AyushiHistoryRangeMode;
  date?: string;
  startDate?: string;
  endDate?: string;
}): { startDate: string; endDate: string } {
  const anchor = params.date || getIstDateKey();
  if (params.rangeMode === "daily") {
    return { startDate: anchor, endDate: anchor };
  }
  if (params.rangeMode === "weekly") {
    return { startDate: addDaysIso(anchor, -6), endDate: anchor };
  }
  if (params.rangeMode === "monthly") {
    return { startDate: addDaysIso(anchor, -29), endDate: anchor };
  }
  const s = params.startDate && params.startDate <= (params.endDate || anchor)
    ? params.startDate
    : addDaysIso(anchor, -6);
  const e = params.endDate || anchor;
  return { startDate: s, endDate: e };
}

/**
 * Returns daily/weekly/monthly/custom Study History with multi-dimensional filtering.
 */
export function getAyushiStudyHistory(
  db: DatabaseSchema,
  userId: string,
  params: {
    rangeMode?: AyushiHistoryRangeMode;
    date?: string;
    startDate?: string;
    endDate?: string;
    examId?: string | null;
    subjectId?: string | null;
    status?: AyushiTopicStatus | "ALL" | null;
  }
) {
  ensureAyushiCollections(db);
  const rangeMode = params.rangeMode || "weekly";
  const bounds = resolveHistoryDateBounds({
    rangeMode,
    date: params.date,
    startDate: params.startDate,
    endDate: params.endDate,
  });

  const examFilter = params.examId && params.examId !== "ALL" ? params.examId : null;
  const subjectFilter = params.subjectId && params.subjectId !== "ALL" ? params.subjectId : null;
  const statusFilter = params.status && params.status !== "ALL" ? params.status : null;

  const records = db.ayushiStudyRecords
    .filter((r) => {
      if (r.userId !== userId) return false;
      if (r.studyDate < bounds.startDate || r.studyDate > bounds.endDate) return false;
      if (examFilter && r.examId !== examFilter) return false;
      if (subjectFilter && r.subjectId !== subjectFilter) return false;
      if (statusFilter && r.completionStatus !== statusFilter) return false;
      return true;
    })
    .sort((a, b) => {
      if (a.studyDate !== b.studyDate) return b.studyDate.localeCompare(a.studyDate);
      return b.createdAt.localeCompare(a.createdAt);
    });

  const allowedRecordIds = new Set(records.map((r) => r.id));
  const sessionLogs = db.ayushiStudySessionLogs
    .filter((l) => {
      if (l.userId !== userId) return false;
      if (l.studyDate < bounds.startDate || l.studyDate > bounds.endDate) return false;
      if (examFilter && l.examId !== examFilter) return false;
      if (subjectFilter && l.subjectId !== subjectFilter) return false;
      if (statusFilter && !allowedRecordIds.has(l.recordId)) return false;
      return true;
    })
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt));

  const totalPlannedMinutes = records.reduce((s, r) => s + (r.plannedMinutes || 0), 0);
  const totalActualSeconds = sessionLogs
    .filter((l) => l.status === "COMPLETED")
    .reduce((s, l) => s + (l.durationSeconds || 0), 0);

  return {
    rangeMode,
    startDate: bounds.startDate,
    endDate: bounds.endDate,
    summary: {
      recordsCount: records.length,
      sessionsCount: sessionLogs.filter((l) => l.status === "COMPLETED").length,
      totalPlannedMinutes,
      totalActualSeconds,
      totalActualMinutes: Math.round((totalActualSeconds / 60) * 10) / 10,
    },
    records,
    sessionLogs,
  };
}

/**
 * Allows editing a student's completed/manual session log and recalculates parent actual totals.
 */
export function updateAyushiSessionLog(
  db: DatabaseSchema,
  userId: string,
  input: {
    logId: string;
    durationMinutes?: number;
    studyDate?: string;
    studyMethod?: AyushiStudyMethod;
    notes?: string;
  }
) {
  ensureAyushiCollections(db);
  const log = db.ayushiStudySessionLogs.find((l) => l.id === input.logId && l.userId === userId);
  if (!log) return { error: "Session log not found", status: 404 };
  if (log.status === "RUNNING") {
    return { error: "Stop the running timer before editing this log", status: 409 };
  }

  if (input.durationMinutes !== undefined) {
    const secs = Math.round(input.durationMinutes * 60);
    log.durationSeconds = secs;
    log.accumulatedSeconds = secs;
    log.durationMinutes = Math.round(input.durationMinutes * 10) / 10;
  }
  if (input.studyDate) log.studyDate = input.studyDate;
  if (input.studyMethod) log.studyMethod = input.studyMethod;
  if (input.notes !== undefined) log.notes = input.notes.trim() || undefined;
  log.updatedAt = new Date().toISOString();

  recomputeRecordAndTopicActuals(db, userId, log.recordId);
  return { sessionLog: log };
}

/**
 * Deletes an individual completed/manual session log and recalculates parent record & topic totals.
 */
export function deleteAyushiSessionLog(
  db: DatabaseSchema,
  userId: string,
  logId: string
): { deletedId: string } | { error: string; status: number } {
  ensureAyushiCollections(db);
  const idx = db.ayushiStudySessionLogs.findIndex((l) => l.id === logId && l.userId === userId);
  if (idx === -1) return { error: "Session log not found", status: 404 };
  const log = db.ayushiStudySessionLogs[idx];
  if (log.status === "RUNNING") {
    return { error: "Stop the running timer before deleting this log", status: 409 };
  }
  db.ayushiStudySessionLogs.splice(idx, 1);
  recomputeRecordAndTopicActuals(db, userId, log.recordId);
  return { deletedId: logId };
}

/**
 * Computes comprehensive real MongoDB study analytics across date ranges and examinations.
 */
export function getAyushiAnalyticsReport(
  db: DatabaseSchema,
  userId: string,
  params: {
    startDate?: string;
    endDate?: string;
    examId?: string | null;
    nowMs?: number;
  }
) {
  ensureAyushiCollections(db);
  const nowMs = params.nowMs ?? Date.now();
  const today = getIstDateKey(nowMs);
  const endDate = params.endDate || today;
  const startDate = params.startDate && params.startDate <= endDate ? params.startDate : addDaysIso(endDate, -29);
  const examFilter = params.examId && params.examId !== "ALL" ? params.examId : null;

  const userRecords = db.ayushiStudyRecords.filter(
    (r) =>
      r.userId === userId &&
      r.studyDate >= startDate &&
      r.studyDate <= endDate &&
      (!examFilter || r.examId === examFilter)
  );

  const completedLogs = db.ayushiStudySessionLogs.filter(
    (l) =>
      l.userId === userId &&
      l.status === "COMPLETED" &&
      l.studyDate >= startDate &&
      l.studyDate <= endDate &&
      (!examFilter || l.examId === examFilter)
  );

  const liveActive = getActiveAyushiTimerForUser(db, userId, nowMs);
  const includeLiveInRange =
    liveActive &&
    liveActive.log.studyDate >= startDate &&
    liveActive.log.studyDate <= endDate &&
    (!examFilter || liveActive.log.examId === examFilter);

  const totalActualSeconds =
    completedLogs.reduce((s, l) => s + (l.durationSeconds || 0), 0) +
    (includeLiveInRange ? computeSessionActiveSeconds(liveActive!.log, nowMs) : 0);
  const totalPlannedMinutes = userRecords.reduce((s, r) => s + (r.plannedMinutes || 0), 0);

  // Daily trend across range (up to 31 explicit days or active dates)
  const dayPlannedMap = new Map<string, number>();
  const dayActualMap = new Map<string, number>();

  for (const r of userRecords) {
    dayPlannedMap.set(r.studyDate, (dayPlannedMap.get(r.studyDate) || 0) + (r.plannedMinutes || 0));
  }
  for (const l of completedLogs) {
    dayActualMap.set(l.studyDate, (dayActualMap.get(l.studyDate) || 0) + (l.durationSeconds || 0));
  }
  if (includeLiveInRange) {
    const dk = liveActive!.log.studyDate;
    dayActualMap.set(dk, (dayActualMap.get(dk) || 0) + liveActive!.elapsedSeconds);
  }

  // Generate contiguous daily series (capped at last 60 days if huge custom span)
  const dailySeries: Array<{
    date: string;
    plannedMinutes: number;
    actualMinutes: number;
    plannedHours: number;
    actualHours: number;
  }> = [];
  let cursor = startDate;
  for (let i = 0; i < 62 && cursor <= endDate; i += 1) {
    const pMin = dayPlannedMap.get(cursor) || 0;
    const aSec = dayActualMap.get(cursor) || 0;
    const aMin = Math.round((aSec / 60) * 10) / 10;
    dailySeries.push({
      date: cursor,
      plannedMinutes: pMin,
      actualMinutes: aMin,
      plannedHours: Math.round((pMin / 60) * 100) / 100,
      actualHours: Math.round((aSec / 3600) * 100) / 100,
    });
    cursor = addDaysIso(cursor, 1);
  }

  // Weekly & monthly rollups anchored to endDate
  const weekStart = addDaysIso(endDate, -6);
  const weeklyActualSeconds = completedLogs
    .filter((l) => l.studyDate >= weekStart && l.studyDate <= endDate)
    .reduce((s, l) => s + l.durationSeconds, 0);

  const monthPrefix = endDate.slice(0, 7);
  const monthlyActualSeconds = completedLogs
    .filter((l) => l.studyDate.startsWith(monthPrefix))
    .reduce((s, l) => s + l.durationSeconds, 0);

  // Weekly breakdown within selected range (group into 7-day buckets)
  const weeklyHoursMap = new Map<string, { weekLabel: string; actualSeconds: number; plannedMinutes: number }>();
  for (const row of dailySeries) {
    const d = new Date(`${row.date}T00:00:00Z`);
    const day = d.getUTCDay();
    const diffToMon = (day + 6) % 7;
    const monday = addDaysIso(row.date, -diffToMon);
    const entry = weeklyHoursMap.get(monday) || {
      weekLabel: monday,
      actualSeconds: 0,
      plannedMinutes: 0,
    };
    entry.plannedMinutes += row.plannedMinutes;
    entry.actualSeconds += Math.round(row.actualMinutes * 60);
    weeklyHoursMap.set(monday, entry);
  }

  const weeklySeries = Array.from(weeklyHoursMap.values()).map((w) => ({
    weekStart: w.weekLabel,
    plannedHours: Math.round((w.plannedMinutes / 60) * 100) / 100,
    actualHours: Math.round((w.actualSeconds / 3600) * 100) / 100,
  }));

  // Monthly breakdown
  const monthlyMap = new Map<string, { month: string; actualSeconds: number; plannedMinutes: number }>();
  for (const r of userRecords) {
    const m = r.studyDate.slice(0, 7);
    const item = monthlyMap.get(m) || { month: m, actualSeconds: 0, plannedMinutes: 0 };
    item.plannedMinutes += r.plannedMinutes || 0;
    monthlyMap.set(m, item);
  }
  for (const l of completedLogs) {
    const m = l.studyDate.slice(0, 7);
    const item = monthlyMap.get(m) || { month: m, actualSeconds: 0, plannedMinutes: 0 };
    item.actualSeconds += l.durationSeconds || 0;
    monthlyMap.set(m, item);
  }
  const monthlySeries = Array.from(monthlyMap.values())
    .sort((a, b) => a.month.localeCompare(b.month))
    .map((m) => ({
      month: m.month,
      plannedHours: Math.round((m.plannedMinutes / 60) * 100) / 100,
      actualHours: Math.round((m.actualSeconds / 3600) * 100) / 100,
    }));

  // Exam-wise study hours
  const examNameMap = new Map(db.ayushiExams.map((e) => [e.id, e.code]));
  const examAgg = new Map<string, { examId: string; examCode: string; plannedMinutes: number; actualSeconds: number }>();
  for (const r of userRecords) {
    const row = examAgg.get(r.examId) || {
      examId: r.examId,
      examCode: r.examName || examNameMap.get(r.examId) || r.examId,
      plannedMinutes: 0,
      actualSeconds: 0,
    };
    row.plannedMinutes += r.plannedMinutes || 0;
    examAgg.set(r.examId, row);
  }
  for (const l of completedLogs) {
    const row = examAgg.get(l.examId) || {
      examId: l.examId,
      examCode: examNameMap.get(l.examId) || l.examId,
      plannedMinutes: 0,
      actualSeconds: 0,
    };
    row.actualSeconds += l.durationSeconds || 0;
    examAgg.set(l.examId, row);
  }
  const examHours = Array.from(examAgg.values()).map((e) => ({
    ...e,
    plannedHours: Math.round((e.plannedMinutes / 60) * 100) / 100,
    actualHours: Math.round((e.actualSeconds / 3600) * 100) / 100,
  }));

  // Subject-wise study hours
  const subjectNameMap = new Map(db.ayushiSubjects.map((s) => [s.id, s.name]));
  const subjectAgg = new Map<string, { subjectId: string; subjectName: string; plannedMinutes: number; actualSeconds: number }>();
  for (const r of userRecords) {
    const row = subjectAgg.get(r.subjectId) || {
      subjectId: r.subjectId,
      subjectName: r.subjectName || subjectNameMap.get(r.subjectId) || "Subject",
      plannedMinutes: 0,
      actualSeconds: 0,
    };
    row.plannedMinutes += r.plannedMinutes || 0;
    subjectAgg.set(r.subjectId, row);
  }
  for (const l of completedLogs) {
    const row = subjectAgg.get(l.subjectId) || {
      subjectId: l.subjectId,
      subjectName: subjectNameMap.get(l.subjectId) || "Subject",
      plannedMinutes: 0,
      actualSeconds: 0,
    };
    row.actualSeconds += l.durationSeconds || 0;
    subjectAgg.set(l.subjectId, row);
  }
  const subjectHours = Array.from(subjectAgg.values())
    .sort((a, b) => b.actualSeconds - a.actualSeconds)
    .map((s) => ({
      ...s,
      plannedHours: Math.round((s.plannedMinutes / 60) * 100) / 100,
      actualHours: Math.round((s.actualSeconds / 3600) * 100) / 100,
    }));

  // Topic & Chapter syllabus completion for selected/active exams
  const selectedUserExamIds = db.ayushiUserExams
    .filter((ue) => ue.userId === userId && ue.isActive)
    .map((ue) => ue.examId);
  const targetExamIds = new Set(
    examFilter ? [examFilter] : selectedUserExamIds.length > 0 ? selectedUserExamIds : []
  );

  const visibleTopics = db.ayushiTopics.filter(
    (t) =>
      t.isActive &&
      (!t.userId || t.userId === userId) &&
      (targetExamIds.size === 0 || targetExamIds.has(t.examId))
  );
  const progressMap = new Map(
    db.ayushiTopicProgress
      .filter((tp) => tp.userId === userId && (!examFilter || tp.examId === examFilter))
      .map((tp) => [`${tp.examId}:${tp.topicId}`, tp])
  );

  const completedTopicsCount = visibleTopics.filter(
    (t) => progressMap.get(`${t.examId}:${t.id}`)?.status === "COMPLETED"
  ).length;
  const remainingTopicsCount = Math.max(0, visibleTopics.length - completedTopicsCount);

  const chapterNameMap = new Map(db.ayushiChapters.map((c) => [c.id, c.name]));
  const chapterCompletionAgg = new Map<
    string,
    { chapterId: string; chapterName: string; totalTopics: number; completedTopics: number }
  >();
  for (const t of visibleTopics) {
    const ch = chapterCompletionAgg.get(t.chapterId) || {
      chapterId: t.chapterId,
      chapterName: chapterNameMap.get(t.chapterId) || "Chapter",
      totalTopics: 0,
      completedTopics: 0,
    };
    ch.totalTopics += 1;
    if (progressMap.get(`${t.examId}:${t.id}`)?.status === "COMPLETED") {
      ch.completedTopics += 1;
    }
    chapterCompletionAgg.set(t.chapterId, ch);
  }
  const chapterCompletion = Array.from(chapterCompletionAgg.values()).map((c) => ({
    ...c,
    completionPct: c.totalTopics > 0 ? Math.round((c.completedTopics / c.totalTopics) * 1000) / 10 : 0,
  }));

  // Study consistency (active study days out of selected span, plus current IST streak)
  const activeDatesInRange = new Set(
    completedLogs.filter((l) => l.durationSeconds > 0).map((l) => l.studyDate)
  );
  const spanDays = Math.max(1, dailySeries.length);
  const consistencyPct = Math.round((activeDatesInRange.size / spanDays) * 1000) / 10;

  let currentStreakDays = 0;
  const allUserActiveDates = new Set(
    db.ayushiStudySessionLogs
      .filter((l) => l.userId === userId && l.status === "COMPLETED" && l.durationSeconds > 0)
      .map((l) => l.studyDate)
  );
  let checkDay = today;
  if (!allUserActiveDates.has(checkDay)) {
    checkDay = addDaysIso(today, -1);
  }
  while (allUserActiveDates.has(checkDay)) {
    currentStreakDays += 1;
    checkDay = addDaysIso(checkDay, -1);
  }

  return {
    range: { startDate, endDate, spanDays },
    totals: {
      totalActualSeconds,
      totalActualHours: Math.round((totalActualSeconds / 3600) * 100) / 100,
      totalPlannedMinutes,
      totalPlannedHours: Math.round((totalPlannedMinutes / 60) * 100) / 100,
      weeklyActualHours: Math.round((weeklyActualSeconds / 3600) * 100) / 100,
      monthlyActualHours: Math.round((monthlyActualSeconds / 3600) * 100) / 100,
      activeStudyDays: activeDatesInRange.size,
      consistencyPct,
      currentStreakDays,
      totalTopics: visibleTopics.length,
      completedTopics: completedTopicsCount,
      remainingTopics: remainingTopicsCount,
    },
    dailySeries,
    weeklySeries,
    monthlySeries,
    examHours,
    subjectHours,
    chapterCompletion,
    studyMethods: AYUSHI_STUDY_METHODS_BREAKDOWN(completedLogs),
  };
}

function AYUSHI_STUDY_METHODS_BREAKDOWN(
  logs: Array<{ studyMethod: AyushiStudyMethod; durationSeconds: number }>
) {
  const byMethod = new Map<AyushiStudyMethod, number>();
  for (const l of logs) {
    byMethod.set(l.studyMethod, (byMethod.get(l.studyMethod) || 0) + (l.durationSeconds || 0));
  }
  return Array.from(byMethod.entries()).map(([method, seconds]) => ({
    method,
    actualHours: Math.round((seconds / 3600) * 100) / 100,
  }));
}
