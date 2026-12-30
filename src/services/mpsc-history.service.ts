import { addDaysIso } from "@/lib/utils/format";
import { getIstDateKey } from "@/lib/utils/ist-time";
import { getSessionActualStudiedMinutes } from "@/services/progress-metrics.service";
import { reconcileActivePlanMetrics } from "@/services/study-sync.service";
import type {
  DailyStudyTask,
  DailyTimeEntry,
  DatabaseSchema,
  StudySession,
} from "@/types/domain";

export type MpscHistoryRangeMode = "daily" | "weekly" | "monthly" | "custom";

export interface MpscHistoryRecordRow {
  id: string;
  kind: "DAILY_TASK" | "STUDY_PLAN";
  studyDate: string;
  examLabel: string;
  subjectId: string;
  subjectName: string;
  chapterName: string;
  topicName: string;
  sessionSlot: string;
  methodType: string;
  plannedMinutes: number;
  actualMinutes: number;
  status: string;
  notes?: string;
}

function resolveRangeBounds(params: {
  rangeMode: MpscHistoryRangeMode;
  date?: string;
  startDate?: string;
  endDate?: string;
}): { startDate: string; endDate: string } {
  const anchor = params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date) ? params.date : getIstDateKey();
  if (params.rangeMode === "daily") {
    return { startDate: anchor, endDate: anchor };
  }
  if (params.rangeMode === "weekly") {
    return { startDate: addDaysIso(anchor, -6), endDate: anchor };
  }
  if (params.rangeMode === "monthly") {
    return { startDate: addDaysIso(anchor, -29), endDate: anchor };
  }
  const e = params.endDate && /^\d{4}-\d{2}-\d{2}$/.test(params.endDate) ? params.endDate : anchor;
  const s =
    params.startDate && /^\d{4}-\d{2}-\d{2}$/.test(params.startDate) && params.startDate <= e
      ? params.startDate
      : addDaysIso(e, -6);
  return { startDate: s, endDate: e };
}

/**
 * Returns filtered MPSC daily/weekly/monthly/custom Study History combining DailyStudyTasks,
 * scheduled StudySessions, and IST DailyTimeEntry stopwatch/manual logs.
 */
export function getMpscStudyHistory(
  db: DatabaseSchema,
  userId: string,
  params: {
    rangeMode?: MpscHistoryRangeMode;
    date?: string;
    startDate?: string;
    endDate?: string;
    subjectId?: string | null;
    status?: string | null;
  }
) {
  const rangeMode = params.rangeMode || "weekly";
  const bounds = resolveRangeBounds({
    rangeMode,
    date: params.date,
    startDate: params.startDate,
    endDate: params.endDate,
  });

  const subjectFilter = params.subjectId && params.subjectId !== "ALL" ? params.subjectId : null;
  const statusFilter = params.status && params.status !== "ALL" ? params.status : null;

  const subjectMap = new Map<string, string>();
  for (const s of db.subjects) {
    subjectMap.set(s.id, s.nameEn);
  }
  for (const cs of db.customSubjects || []) {
    if (cs.userId === userId) subjectMap.set(cs.id, cs.nameEn);
  }

  const selectableSubjects = [
    ...db.subjects
      .filter((s) => s.status === "PUBLISHED")
      .map((s) => ({ id: s.id, name: s.nameEn, isCustom: false })),
    ...(db.customSubjects || [])
      .filter((cs) => cs.userId === userId)
      .map((cs) => ({ id: cs.id, name: cs.nameEn, isCustom: true })),
  ];

  const activeGoal = db.userGoals.find((g) => g.userId === userId && g.isActive) ?? null;
  const defaultExamLabel = activeGoal?.examGroup || "MPSC";

  const records: MpscHistoryRecordRow[] = [];

  for (const task of db.dailyStudyTasks || []) {
    if (task.userId !== userId) continue;
    if (task.studyDate < bounds.startDate || task.studyDate > bounds.endDate) continue;
    if (subjectFilter && task.subjectId !== subjectFilter) continue;
    if (statusFilter && task.status !== statusFilter) continue;

    records.push({
      id: task.id,
      kind: "DAILY_TASK",
      studyDate: task.studyDate,
      examLabel: task.examType || defaultExamLabel,
      subjectId: task.subjectId,
      subjectName: task.subjectName || subjectMap.get(task.subjectId) || "Subject",
      chapterName: task.chapterName,
      topicName: task.topicName,
      sessionSlot: `${task.sessionName} (${task.sessionStartTime}–${task.sessionEndTime})`,
      methodType: task.source === "MYPREPMASTER_SUGGESTED" ? "Suggested Task" : "Self-Created Task",
      plannedMinutes: task.durationMinutes || 0,
      actualMinutes: task.actualMinutes ?? 0,
      status: task.status,
      notes: task.notes,
    });
  }

  const linkedTaskIds = new Set(records.map((r) => r.id));

  for (const ses of db.studySessions) {
    if (ses.userId !== userId) continue;
    if (ses.date < bounds.startDate || ses.date > bounds.endDate) continue;
    if (ses.dailyTaskId && linkedTaskIds.has(ses.dailyTaskId)) continue;
    const resolvedSubId = ses.subjectId || "general";
    if (subjectFilter && resolvedSubId !== subjectFilter) continue;

    const normalizedStatus =
      ses.status === "COMPLETED"
        ? "COMPLETED"
        : ses.status === "MISSED"
        ? "MISSED"
        : ses.taskStatus === "IN_PROGRESS"
        ? "IN_PROGRESS"
        : "PENDING";

    if (statusFilter && normalizedStatus !== statusFilter) continue;

    records.push({
      id: ses.id,
      kind: "STUDY_PLAN",
      studyDate: ses.date,
      examLabel: defaultExamLabel,
      subjectId: resolvedSubId,
      subjectName: subjectMap.get(resolvedSubId) || "General / Mixed",
      chapterName: ses.chapterLabel || "Scheduled Unit",
      topicName: ses.title,
      sessionSlot: ses.plannedTimeSlot || ses.scheduledWindow || "MORNING",
      methodType: ses.sessionType,
      plannedMinutes: ses.scheduledMinutes || 0,
      actualMinutes: getSessionActualStudiedMinutes(ses),
      status: normalizedStatus,
      notes: ses.notes,
    });
  }

  records.sort((a, b) => {
    if (a.studyDate !== b.studyDate) return b.studyDate.localeCompare(a.studyDate);
    return a.sessionSlot.localeCompare(b.sessionSlot);
  });

  const timeEntries: DailyTimeEntry[] = (db.dailyTimeEntries || [])
    .filter((entry) => {
      if (entry.userId !== userId) return false;
      if (entry.date < bounds.startDate || entry.date > bounds.endDate) return false;
      if (subjectFilter) {
        // When subject filter active, include timer entries linked to visible records or matching subject name
        const subName = subjectMap.get(subjectFilter)?.toLowerCase() || "";
        const linkedVisible = entry.sourceRefId && records.some((r) => r.id === entry.sourceRefId);
        if (!linkedVisible && (!subName || !entry.taskTitle.toLowerCase().includes(subName))) {
          return false;
        }
      }
      if (statusFilter === "COMPLETED" && entry.status !== "COMPLETED") return false;
      return true;
    })
    .sort((a, b) => b.startedAtIso.localeCompare(a.startedAtIso));

  const totalPlannedMinutes = records.reduce((s, r) => s + (r.plannedMinutes || 0), 0);
  const recordActualMinutes = records.reduce((s, r) => s + (r.actualMinutes || 0), 0);
  const completedEntries = timeEntries.filter((e) => e.status === "COMPLETED");
  const timerTrackedSeconds = completedEntries.reduce((s, e) => s + (e.durationSeconds || 0), 0);
  const timerTrackedMinutes = Math.round((timerTrackedSeconds / 60) * 10) / 10;

  return {
    rangeMode,
    startDate: bounds.startDate,
    endDate: bounds.endDate,
    subjects: selectableSubjects,
    summary: {
      recordsCount: records.length,
      completedRecordsCount: records.filter((r) => r.status === "COMPLETED").length,
      sessionsCount: completedEntries.length,
      totalPlannedMinutes,
      recordActualMinutes,
      timerTrackedSeconds,
      timerTrackedMinutes,
    },
    records,
    timeEntries,
  };
}

/**
 * Updates a DailyStudyTask or StudySession row directly from the MPSC Excel Sheet UI.
 */
export function updateMpscHistoryRecordRow(
  db: DatabaseSchema,
  userId: string,
  input:
    | {
        kind: "DAILY_TASK";
        recordId: string;
        actualMinutes?: number;
        status?: DailyStudyTask["status"];
        notes?: string;
      }
    | {
        kind: "STUDY_PLAN";
        recordId: string;
        actualMinutes?: number;
        status?: StudySession["status"];
        notes?: string;
      }
) {
  const nowIso = new Date().toISOString();

  if (input.kind === "DAILY_TASK") {
    const task = (db.dailyStudyTasks || []).find(
      (t) => t.id === input.recordId && t.userId === userId
    );
    if (!task) return { error: "Daily task record not found", status: 404 as const };
    if (input.actualMinutes !== undefined) task.actualMinutes = Math.round(input.actualMinutes);
    if (input.status !== undefined) {
      task.status = input.status;
      task.completedAt = input.status === "COMPLETED" ? task.completedAt || nowIso : undefined;
    }
    if (input.notes !== undefined) task.notes = input.notes.trim() || undefined;
    task.updatedAt = nowIso;
    reconcileActivePlanMetrics(db, userId);
    return { updatedTask: task };
  }

  const ses = db.studySessions.find((s) => s.id === input.recordId && s.userId === userId);
  if (!ses) return { error: "Study session record not found", status: 404 as const };
  if (input.actualMinutes !== undefined) ses.actualMinutes = Math.round(input.actualMinutes);
  if (input.status !== undefined) {
    ses.status = input.status;
    if (input.status === "COMPLETED") {
      ses.completedAt = ses.completedAt || nowIso;
    } else if (input.status === "PENDING") {
      ses.completedAt = undefined;
    }
  }
  if (input.notes !== undefined) ses.notes = input.notes.trim() || undefined;
  reconcileActivePlanMetrics(db, userId);
  return { updatedSession: ses };
}

/**
 * Updates a completed/manual MPSC DailyTimeEntry log cleanly (rejects RUNNING timers).
 */
export function updateMpscHistoryTimeEntry(
  db: DatabaseSchema,
  userId: string,
  input: { entryId: string; durationMinutes?: number; notes?: string }
) {
  const entry = (db.dailyTimeEntries || []).find(
    (e) => e.id === input.entryId && e.userId === userId
  );
  if (!entry) return { error: "Time entry not found", status: 404 as const };
  if (entry.status === "RUNNING") {
    return { error: "Stop the active timer before editing this log", status: 409 as const };
  }

  if (input.durationMinutes !== undefined) {
    const secs = Math.max(60, Math.round(input.durationMinutes * 60));
    entry.durationSeconds = secs;
    entry.accumulatedSeconds = secs;
  }
  if (input.notes !== undefined) {
    entry.notes = input.notes.trim() || undefined;
  }
  entry.updatedAt = new Date().toISOString();
  reconcileActivePlanMetrics(db, userId);
  return { updatedEntry: entry };
}

/**
 * Deletes an owned non-running MPSC DailyTimeEntry log.
 */
export function deleteMpscHistoryTimeEntry(
  db: DatabaseSchema,
  userId: string,
  entryId: string
) {
  const list = db.dailyTimeEntries || [];
  const target = list.find((e) => e.id === entryId && e.userId === userId);
  if (!target) return { error: "Time entry not found", status: 404 as const };
  if (target.status === "RUNNING") {
    return { error: "Stop the active timer before deleting this log", status: 409 as const };
  }
  db.dailyTimeEntries = list.filter((e) => !(e.id === entryId && e.userId === userId));
  reconcileActivePlanMetrics(db, userId);
  return { deletedId: entryId };
}
