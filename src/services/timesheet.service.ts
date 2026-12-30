import { generateId } from "@/lib/auth/crypto";
import { getFriendlyCategory, formatDurationHuman, formatHm12h, formatTimeSlotRange } from "@/lib/utils/routine-ui";
import {
  getIstDateKey,
  getIstDayKeyFromDateIso,
} from "@/lib/utils/ist-time";
import { expandCommitmentToDayIntervals, hmToMinutes } from "./availability.service";
import type {
  DailyTimeEntry,
  DailyTimeEntrySource,
  DatabaseSchema,
  DayKey,
  RoutineActivityCategory,
  StudentCommitment,
} from "@/types/domain";

export interface TimesheetPresetTask {
  key: string;
  sourceType: DailyTimeEntrySource;
  sourceRefId?: string;
  title: string;
  category: RoutineActivityCategory;
  customCategory?: string;
  plannedSlotLabel: string;
  plannedMinutes: number;
  sortMin: number;
  trackedSecondsToday: number;
  completedCountToday: number;
  runningEntryId?: string;
  pausedEntryId?: string;
}

export interface DailyTimesheetSummary {
  totalTrackedSeconds: number;
  studyTrackedSeconds: number;
  fitnessHealthTrackedSeconds: number;
  routineEssentialTrackedSeconds: number;
  workCommuteTrackedSeconds: number;
  personalOtherTrackedSeconds: number;
  completedEntriesCount: number;
  plannedRoutineMinutes: number;
  plannedStudyMinutes: number;
  categoryBreakdown: Array<{
    category: RoutineActivityCategory;
    label: string;
    icon: string;
    seconds: number;
    pctOfTracked: number;
  }>;
}

export interface DailyTimesheetPayload {
  date: string;
  dayKey: DayKey;
  activeRunningEntry: DailyTimeEntry | null;
  activeTimerEntry: DailyTimeEntry | null;
  entries: DailyTimeEntry[];
  routineTasks: TimesheetPresetTask[];
  studyPlanTasks: TimesheetPresetTask[];
  summary: DailyTimesheetSummary;
}

/**
 * Computes exact elapsed seconds for any DailyTimeEntry across RUNNING, PAUSED, and COMPLETED states.
 */
export function computeEntryElapsedSeconds(
  entry: DailyTimeEntry,
  nowMs: number = Date.now()
): number {
  if (entry.status === "COMPLETED") {
    return Math.max(0, entry.durationSeconds || 0);
  }
  const acc = Math.max(0, entry.accumulatedSeconds || 0);
  if (entry.status === "PAUSED") {
    return acc;
  }
  const startMs = Date.parse(entry.startedAtIso);
  const activeDelta = Number.isNaN(startMs) ? 0 : Math.max(0, Math.round((nowMs - startMs) / 1000));
  return acc + activeDelta;
}

const FITNESS_CATS = new Set<RoutineActivityCategory>(["GYM", "EXERCISE", "SPORTS", "GYM_SPORTS"]);
const WORK_CATS = new Set<RoutineActivityCategory>(["WORK", "COLLEGE", "COMMUTE"]);
const ESSENTIAL_CATS = new Set<RoutineActivityCategory>([
  "SLEEP",
  "WAKE_UP",
  "FRESH_BATH",
  "BATH_READY",
  "BREAKFAST",
  "LUNCH",
  "DINNER",
  "COOKING",
  "HOUSEHOLD",
  "MEALS",
  "COOKING_CHORES",
]);

function sumCommitmentMinutes(c: StudentCommitment): number {
  return expandCommitmentToDayIntervals(c.startHm, c.endHm).reduce(
    (acc, iv) => acc + Math.max(0, iv.end - iv.start),
    0
  );
}

function getTimeRangeStats(entries: DailyTimeEntry[], sourceRefId?: string, taskTitle?: string) {
  let trackedSecondsToday = 0;
  let completedCountToday = 0;
  let runningEntryId: string | undefined;
  let pausedEntryId: string | undefined;
  const normalizedTitle = (taskTitle || "").trim().toLowerCase();

  for (const e of entries) {
    const matchById = Boolean(sourceRefId && e.sourceRefId && e.sourceRefId === sourceRefId);
    const matchByTitle = !e.sourceRefId && normalizedTitle && e.taskTitle.trim().toLowerCase() === normalizedTitle;
    if (!matchById && !matchByTitle) continue;
    if (e.status === "RUNNING") {
      runningEntryId = e.id;
    } else if (e.status === "PAUSED") {
      pausedEntryId = e.id;
    } else {
      trackedSecondsToday += e.durationSeconds;
      completedCountToday++;
    }
  }

  return { trackedSecondsToday, completedCountToday, runningEntryId, pausedEntryId };
}

export function buildDailyTimesheetView(params: {
  db: DatabaseSchema;
  userId: string;
  date?: string;
  routineCommitments?: StudentCommitment[];
}): DailyTimesheetPayload {
  const { db, userId, routineCommitments } = params;
  const targetDate =
    params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date) ? params.date : getIstDateKey();
  const dayKey = getIstDayKeyFromDateIso(targetDate);

  const allUserEntries = (db.dailyTimeEntries || []).filter((e) => e.userId === userId);
  const activeRunningEntry =
    allUserEntries.find((e) => e.status === "RUNNING") ?? null;
  const activeTimerEntry =
    activeRunningEntry ??
    allUserEntries.find((e) => e.status === "PAUSED") ??
    null;

  const entries = allUserEntries
    .filter((e) => e.date === targetDate)
    .sort((a, b) => b.startedAtIso.localeCompare(a.startedAtIso));

  const commitments = (
    routineCommitments ?? (db.studentCommitments || []).filter((c) => c.userId === userId)
  ).filter((c) => c.days.includes(dayKey));

  const routineTasks: TimesheetPresetTask[] = commitments
    .map((c) => {
      const stats = getTimeRangeStats(entries, c.id, c.title);
      const mins = sumCommitmentMinutes(c);
      return {
        key: `rt_${c.id}`,
        sourceType: "ROUTINE" as const,
        sourceRefId: c.id,
        title: c.title,
        category: c.category,
        customCategory: c.customCategory,
        plannedSlotLabel: `${formatHm12h(c.startHm)} – ${formatHm12h(c.endHm)} (${formatDurationHuman(mins)})`,
        plannedMinutes: mins,
        sortMin: hmToMinutes(c.startHm, 0),
        ...stats,
      };
    })
    .sort((a, b) => a.sortMin - b.sortMin);

  const sessionsToday = (db.studySessions || []).filter(
    (s) =>
      s.userId === userId &&
      s.date === targetDate &&
      !s.clientSessionToken?.startsWith("dte_") &&
      !s.clientSessionToken?.startsWith("dtk_done_")
  );

  const dailyTasksToday = (db.dailyStudyTasks || []).filter(
    (t) => t.userId === userId && t.studyDate === targetDate
  );

  const dailyTaskPresets: TimesheetPresetTask[] = dailyTasksToday.map((t, idx) => {
    const title = `${t.subjectName}: ${t.topicName}`;
    const stats = getTimeRangeStats(entries, t.id, title);
    const slotText = formatTimeSlotRange(`${t.sessionStartTime}–${t.sessionEndTime}`);
    return {
      key: `dtk_${t.id}`,
      sourceType: "STUDY_PLAN" as const,
      sourceRefId: t.id,
      title,
      category: "STUDY_LEARNING" as const,
      plannedSlotLabel: `${slotText} • ${t.sessionName} • ${t.durationMinutes} min planned (${t.status})`,
      plannedMinutes: t.durationMinutes,
      sortMin: hmToMinutes(t.sessionStartTime, 400 + idx * 45),
      ...stats,
    };
  });

  const sessionPresets: TimesheetPresetTask[] = sessionsToday.map((s, idx) => {
    const stats = getTimeRangeStats(entries, s.id, s.title);
    const slotText = s.plannedTimeSlot ? formatTimeSlotRange(s.plannedTimeSlot) : "Flexible Slot";
    const startPart = (s.plannedTimeSlot || "07:00").split("–")[0]?.trim() || "07:00";
    return {
      key: `sp_${s.id}`,
      sourceType: "STUDY_PLAN" as const,
      sourceRefId: s.id,
      title: s.title,
      category: "STUDY_LEARNING" as const,
      plannedSlotLabel: `${slotText} • ${s.scheduledMinutes} min planned`,
      plannedMinutes: s.scheduledMinutes,
      sortMin: hmToMinutes(startPart, 420 + idx * 60),
      ...stats,
    };
  });

  const studyPlanTasks: TimesheetPresetTask[] = [...dailyTaskPresets, ...sessionPresets].sort(
    (a, b) => a.sortMin - b.sortMin
  );

  // Compute End-of-Day Summary
  const completedEntries = entries.filter((e) => e.status === "COMPLETED");
  let totalTrackedSeconds = 0;
  let studyTrackedSeconds = 0;
  let fitnessHealthTrackedSeconds = 0;
  let routineEssentialTrackedSeconds = 0;
  let workCommuteTrackedSeconds = 0;
  let personalOtherTrackedSeconds = 0;
  const catMap = new Map<RoutineActivityCategory, number>();

  for (const e of completedEntries) {
    const sec = Math.max(0, e.durationSeconds || 0);
    totalTrackedSeconds += sec;
    catMap.set(e.category, (catMap.get(e.category) || 0) + sec);

    if (e.category === "STUDY_LEARNING" || e.sourceType === "STUDY_PLAN") {
      studyTrackedSeconds += sec;
    } else if (FITNESS_CATS.has(e.category)) {
      fitnessHealthTrackedSeconds += sec;
    } else if (WORK_CATS.has(e.category)) {
      workCommuteTrackedSeconds += sec;
    } else if (ESSENTIAL_CATS.has(e.category)) {
      routineEssentialTrackedSeconds += sec;
    } else {
      personalOtherTrackedSeconds += sec;
    }
  }

  const categoryBreakdown = Array.from(catMap.entries())
    .map(([category, seconds]) => {
      const info = getFriendlyCategory(category);
      return {
        category,
        label: info.label,
        icon: info.icon,
        seconds,
        pctOfTracked:
          totalTrackedSeconds > 0 ? Math.round((seconds / totalTrackedSeconds) * 100) : 0,
      };
    })
    .sort((a, b) => b.seconds - a.seconds);

  const plannedRoutineMinutes = routineTasks.reduce((acc, t) => acc + t.plannedMinutes, 0);
  const plannedStudyMinutes = studyPlanTasks.reduce((acc, t) => acc + t.plannedMinutes, 0);

  return {
    date: targetDate,
    dayKey,
    activeRunningEntry,
    activeTimerEntry,
    entries,
    routineTasks,
    studyPlanTasks,
    summary: {
      totalTrackedSeconds,
      studyTrackedSeconds,
      fitnessHealthTrackedSeconds,
      routineEssentialTrackedSeconds,
      workCommuteTrackedSeconds,
      personalOtherTrackedSeconds,
      completedEntriesCount: completedEntries.length,
      plannedRoutineMinutes,
      plannedStudyMinutes,
      categoryBreakdown,
    },
  };
}

function finalizeRunningEntry(
  db: DatabaseSchema,
  entry: DailyTimeEntry,
  nowMs: number,
  notesOverride?: string
): DailyTimeEntry {
  const computedElapsed = computeEntryElapsedSeconds(entry, nowMs);
  const elapsedSec = Math.max(1, computedElapsed || entry.durationSeconds || 60);
  const nowIso = new Date(nowMs).toISOString();

  entry.endedAtIso = nowIso;
  entry.pausedAtIso = undefined;
  entry.accumulatedSeconds = elapsedSec;
  entry.durationSeconds = elapsedSec;
  entry.status = "COMPLETED";
  if (typeof notesOverride === "string" && notesOverride.trim()) {
    entry.notes = notesOverride.trim();
  }
  entry.updatedAt = nowIso;

  // Credit tracked study time directly onto the linked StudySession or DailyStudyTask when stopped.
  // Never mark a task/session COMPLETED implicitly just because time elapsed; completion requires explicit action.
  const addMins = Math.max(1, Math.round(elapsedSec / 60));
  let linkedSession: (typeof db.studySessions)[number] | undefined;
  let linkedTask: NonNullable<typeof db.dailyStudyTasks>[number] | undefined;

  if (entry.sourceType === "STUDY_PLAN" && entry.sourceRefId) {
    linkedSession = db.studySessions.find(
      (s) => s.id === entry.sourceRefId && s.userId === entry.userId
    );
    if (linkedSession) {
      linkedSession.actualMinutes = (linkedSession.actualMinutes || 0) + addMins;
      if (!linkedSession.taskStatus || linkedSession.taskStatus === "NOT_STARTED") {
        linkedSession.taskStatus = "IN_PROGRESS";
      }
    } else if (entry.sourceRefId.startsWith("dtk_")) {
      linkedTask = (db.dailyStudyTasks || []).find(
        (t) => t.id === entry.sourceRefId && t.userId === entry.userId
      );
      if (linkedTask) {
        linkedTask.actualMinutes = (linkedTask.actualMinutes || 0) + addMins;
        if (linkedTask.status === "PENDING") {
          linkedTask.status = "IN_PROGRESS";
        }
        linkedTask.updatedAt = nowIso;
      }
    }
  }

  // Record completed STUDY_LEARNING sessions into StudySession history for Calendar & Overview
  if (entry.category === "STUDY_LEARNING" && !linkedSession) {
    const historyToken = `dte_${entry.id}`;
    const alreadyExists = db.studySessions.some(
      (s) => s.userId === entry.userId && s.clientSessionToken === historyToken
    );
    if (!alreadyExists) {
      const activePlan = db.studyPlans.find(
        (p) => p.userId === entry.userId && p.status === "ACTIVE"
      );
      db.studySessions.push({
        id: `ses_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
        planId: activePlan?.id || "manual",
        userId: entry.userId,
        date: entry.date,
        dailyTaskId: linkedTask?.id,
        topicId: linkedTask?.topicId,
        subjectId: linkedTask?.subjectId,
        chapterLabel: linkedTask?.chapterName,
        title: linkedTask
          ? `${linkedTask.subjectName}: ${linkedTask.topicName}`
          : entry.taskTitle,
        sessionType: "STUDY",
        scheduledMinutes: linkedTask?.durationMinutes || entry.plannedMinutes || addMins,
        actualMinutes: addMins,
        completionOutcome: linkedTask?.status === "COMPLETED" ? "YES" : "PARTIAL",
        isManual: false,
        status: "COMPLETED",
        notes: entry.notes || "",
        clientSessionToken: historyToken,
        completedAt: nowIso,
      });
    }
  }

  return entry;
}

export function startDailyTaskTimer(
  db: DatabaseSchema,
  userId: string,
  input: {
    taskTitle: string;
    category?: RoutineActivityCategory;
    customCategory?: string;
    sourceType?: DailyTimeEntrySource;
    sourceRefId?: string;
    plannedMinutes?: number;
    date?: string;
    notes?: string;
  },
  nowMs: number = Date.now()
): { startedEntry: DailyTimeEntry; autoStoppedEntry: DailyTimeEntry | null } {
  if (!Array.isArray(db.dailyTimeEntries)) {
    db.dailyTimeEntries = [];
  }

  const nowIso = new Date(nowMs).toISOString();
  let autoStoppedEntry: DailyTimeEntry | null = null;

  // Auto-stop any active (RUNNING or PAUSED) timer for this student so strictly 1 timer runs per user
  for (const existing of db.dailyTimeEntries) {
    if (existing.userId === userId && (existing.status === "RUNNING" || existing.status === "PAUSED")) {
      autoStoppedEntry = finalizeRunningEntry(db, existing, nowMs);
    }
  }

  const dateIso =
    input.date && /^\d{4}-\d{2}-\d{2}$/.test(input.date) ? input.date : getIstDateKey(nowMs);

  const startedEntry: DailyTimeEntry = {
    id: generateId("dte"),
    userId,
    date: dateIso,
    taskTitle: input.taskTitle.trim(),
    category: input.category || "OTHER",
    customCategory: input.customCategory?.trim() || undefined,
    sourceType: input.sourceType || "CUSTOM",
    sourceRefId: input.sourceRefId,
    plannedMinutes: input.plannedMinutes,
    startedAtIso: nowIso,
    accumulatedSeconds: 0,
    durationSeconds: 0,
    status: "RUNNING",
    notes: input.notes?.trim() || undefined,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  db.dailyTimeEntries.unshift(startedEntry);
  return { startedEntry, autoStoppedEntry };
}

export function stopDailyTaskTimer(
  db: DatabaseSchema,
  userId: string,
  entryId: string,
  notes?: string,
  nowMs: number = Date.now()
): DailyTimeEntry | null {
  const entry = (db.dailyTimeEntries || []).find(
    (e) => e.id === entryId && e.userId === userId
  );
  if (!entry) return null;
  if (entry.status === "COMPLETED") return entry;
  return finalizeRunningEntry(db, entry, nowMs, notes);
}

export function pauseDailyTaskTimer(
  db: DatabaseSchema,
  userId: string,
  entryId?: string,
  nowMs: number = Date.now()
): DailyTimeEntry | null {
  const entry = (db.dailyTimeEntries || []).find(
    (e) =>
      e.userId === userId &&
      e.status === "RUNNING" &&
      (!entryId || e.id === entryId)
  );
  if (!entry) return null;

  const totalSec = computeEntryElapsedSeconds(entry, nowMs);
  const nowIso = new Date(nowMs).toISOString();
  entry.accumulatedSeconds = totalSec;
  entry.durationSeconds = totalSec;
  entry.pausedAtIso = nowIso;
  entry.status = "PAUSED";
  entry.updatedAt = nowIso;
  return entry;
}

export function resumeDailyTaskTimer(
  db: DatabaseSchema,
  userId: string,
  entryId?: string,
  nowMs: number = Date.now()
): DailyTimeEntry | null {
  const entries = db.dailyTimeEntries || [];
  const target = entries.find(
    (e) =>
      e.userId === userId &&
      (e.status === "PAUSED" || e.status === "RUNNING") &&
      (!entryId || e.id === entryId)
  );
  if (!target) return null;
  if (target.status === "RUNNING") return target;

  // Enforce 1 active timer rule before resuming
  for (const other of entries) {
    if (
      other.userId === userId &&
      other.id !== target.id &&
      (other.status === "RUNNING" || other.status === "PAUSED")
    ) {
      finalizeRunningEntry(db, other, nowMs);
    }
  }

  const nowIso = new Date(nowMs).toISOString();
  target.accumulatedSeconds = Math.max(0, target.accumulatedSeconds ?? target.durationSeconds ?? 0);
  target.startedAtIso = nowIso;
  target.pausedAtIso = undefined;
  target.status = "RUNNING";
  target.updatedAt = nowIso;
  return target;
}

export function logManualDailyTaskEntry(
  db: DatabaseSchema,
  userId: string,
  input: {
    taskTitle: string;
    category?: RoutineActivityCategory;
    customCategory?: string;
    sourceType?: DailyTimeEntrySource;
    sourceRefId?: string;
    plannedMinutes?: number;
    date: string;
    startHm: string;
    endHm: string;
    notes?: string;
  }
): DailyTimeEntry {
  if (!Array.isArray(db.dailyTimeEntries)) {
    db.dailyTimeEntries = [];
  }

  const startMs = Date.parse(`${input.date}T${input.startHm}:00+05:30`);
  let endMs =
    input.endHm === "24:00"
      ? Date.parse(`${input.date}T00:00:00+05:30`) + 24 * 60 * 60 * 1000
      : Date.parse(`${input.date}T${input.endHm}:00+05:30`);

  if (endMs <= startMs) {
    endMs += 24 * 60 * 60 * 1000;
  }

  const durationSeconds = Math.max(60, Math.round((endMs - startMs) / 1000));
  const nowIso = new Date().toISOString();

  const created: DailyTimeEntry = {
    id: generateId("dte"),
    userId,
    date: input.date,
    taskTitle: input.taskTitle.trim(),
    category: input.category || "OTHER",
    customCategory: input.customCategory?.trim() || undefined,
    sourceType: input.sourceType || "CUSTOM",
    sourceRefId: input.sourceRefId,
    plannedMinutes: input.plannedMinutes,
    startedAtIso: new Date(startMs).toISOString(),
    endedAtIso: new Date(endMs).toISOString(),
    durationSeconds,
    status: "COMPLETED",
    notes: input.notes?.trim() || undefined,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  if (created.sourceType === "STUDY_PLAN" && created.sourceRefId) {
    const linked = db.studySessions.find(
      (s) => s.id === created.sourceRefId && s.userId === userId
    );
    if (linked) {
      const addMins = Math.round(durationSeconds / 60);
      linked.actualMinutes = (linked.actualMinutes || 0) + addMins;
      if (!linked.taskStatus || linked.taskStatus === "NOT_STARTED") {
        linked.taskStatus = "IN_PROGRESS";
      }
    }
  }

  db.dailyTimeEntries.unshift(created);
  return created;
}
