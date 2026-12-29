import { generateId } from "@/lib/auth/crypto";
import { todayIsoDate } from "@/lib/utils/format";
import type {
  DailyStudyTask,
  DailyTimeEntry,
  DatabaseSchema,
  StudySession,
} from "@/types/domain";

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
    if (e.userId !== userId || e.status !== "RUNNING") return false;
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
    const computedSec = Number.isNaN(startMs)
      ? 60
      : Math.max(1, Math.round((nowMs - startMs) / 1000));
    const overrideSec =
      typeof params.overrideDurationMinutes === "number" &&
      params.overrideDurationMinutes > 0
        ? Math.round(params.overrideDurationMinutes * 60)
        : 0;
    entry.durationSeconds = Math.max(computedSec, overrideSec);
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
  }
}
