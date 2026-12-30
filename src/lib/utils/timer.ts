export const FOCUS_TIMER_STORAGE_KEY = "mpsc_architect_focus_timer_v1";
export const TIMER_SYNC_EVENT = "mpsc_timer_sync";
export const STUDY_HISTORY_SYNC_EVENT = "mpsc_study_history_sync";

export type FocusTimerSource =
  | "TODAY_DAILY_TASK"
  | "TODAY_GUIDED"
  | "TIMESHEET"
  | "CALENDAR";

export interface StoredFocusTimerState {
  running: boolean;
  accumulatedSec: number;
  startedAtMs: number | null;
  title: string;
  subjectId: string;
  chapterLabel: string;
  token: string;
  dailyTaskId?: string;
  sessionId?: string;
  timesheetEntryId?: string;
  plannedMinutes?: number;
  source?: FocusTimerSource;
}

export function readGlobalStudyTimer(): StoredFocusTimerState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(FOCUS_TIMER_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as StoredFocusTimerState;
  } catch {
    return null;
  }
}

export function computeElapsedTimerSeconds(st: StoredFocusTimerState | null): number {
  if (!st) return 0;
  const base = Math.max(0, Number(st.accumulatedSec || 0));
  if (st.running && st.startedAtMs) {
    return base + Math.max(0, Math.floor((Date.now() - st.startedAtMs) / 1000));
  }
  return base;
}

export function formatElapsedClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  if (h > 0) {
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function notifyStudyHistoryUpdated(): void {
  if (typeof window === "undefined") return;
  try {
    window.dispatchEvent(new Event(STUDY_HISTORY_SYNC_EVENT));
    window.dispatchEvent(new Event(TIMER_SYNC_EVENT));
  } catch {
    // Ignore dispatch errors
  }
}

/**
 * Starts the global Focus Timer persisted in localStorage so Today's Study,
 * Dashboard Overview, Calendar Timer, Daily Timesheet & StudentShell header stay synced.
 */
export function launchGlobalStudyTimer(params: {
  title: string;
  subjectId?: string;
  chapterLabel?: string;
  dailyTaskId?: string;
  sessionId?: string;
  timesheetEntryId?: string;
  plannedMinutes?: number;
  source?: FocusTimerSource;
}) {
  if (typeof window === "undefined") return;
  try {
    const now = Date.now();
    const state: StoredFocusTimerState = {
      running: true,
      accumulatedSec: 0,
      startedAtMs: now,
      title: params.title,
      subjectId: params.subjectId || "sub_pol",
      chapterLabel: params.chapterLabel || "",
      token: params.timesheetEntryId ? `dte_${params.timesheetEntryId}` : `tok_${now}`,
      dailyTaskId: params.dailyTaskId,
      sessionId: params.sessionId,
      timesheetEntryId: params.timesheetEntryId,
      plannedMinutes: params.plannedMinutes,
      source: params.source,
    };
    window.localStorage.setItem(FOCUS_TIMER_STORAGE_KEY, JSON.stringify(state));
    window.dispatchEvent(new Event(TIMER_SYNC_EVENT));
  } catch {
    // Ignore storage quota errors safely
  }
}

/**
 * Stops/clears the global Focus Timer if it matches the completed/stopped task or entry.
 */
export function clearGlobalStudyTimerIfMatches(match?: {
  dailyTaskId?: string;
  sessionId?: string;
  timesheetEntryId?: string;
}): void {
  if (typeof window === "undefined") return;
  try {
    if (!match) {
      window.localStorage.removeItem(FOCUS_TIMER_STORAGE_KEY);
      window.dispatchEvent(new Event(TIMER_SYNC_EVENT));
      return;
    }
    const cur = readGlobalStudyTimer();
    if (!cur) return;
    const isMatch =
      (match.dailyTaskId && cur.dailyTaskId === match.dailyTaskId) ||
      (match.sessionId && cur.sessionId === match.sessionId) ||
      (match.timesheetEntryId && cur.timesheetEntryId === match.timesheetEntryId);
    if (isMatch) {
      window.localStorage.removeItem(FOCUS_TIMER_STORAGE_KEY);
      window.dispatchEvent(new Event(TIMER_SYNC_EVENT));
    }
  } catch {
    // Ignore storage errors safely
  }
}

/**
 * Reconciles the persisted client focus timer with the authoritative backend DailyTimeEntry
 * (`RUNNING` or `PAUSED`) so browser refresh / tab switches never lose or drift timer state.
 */
export function syncGlobalStudyTimerFromServerEntry(
  entry: {
    id: string;
    taskTitle: string;
    sourceRefId?: string;
    plannedMinutes?: number;
    startedAtIso: string;
    accumulatedSeconds?: number;
    durationSeconds?: number;
    status: "RUNNING" | "PAUSED" | "COMPLETED";
  } | null | undefined
): void {
  if (typeof window === "undefined") return;
  try {
    if (!entry || entry.status === "COMPLETED") {
      const cur = readGlobalStudyTimer();
      // If local timer claims it was backed by a timesheet entry that backend closed, clear it cleanly
      if (cur?.timesheetEntryId && (!entry || entry.id === cur.timesheetEntryId)) {
        window.localStorage.removeItem(FOCUS_TIMER_STORAGE_KEY);
        window.dispatchEvent(new Event(TIMER_SYNC_EVENT));
      }
      return;
    }

    const cur = readGlobalStudyTimer();
    const isPaused = entry.status === "PAUSED";
    const startMs = Date.parse(entry.startedAtIso);
    const nextState: StoredFocusTimerState = {
      running: !isPaused,
      accumulatedSec: Math.max(0, entry.accumulatedSeconds ?? entry.durationSeconds ?? 0),
      startedAtMs: !isPaused && !Number.isNaN(startMs) ? startMs : null,
      title: entry.taskTitle,
      subjectId: cur?.subjectId || "sub_pol",
      chapterLabel: cur?.chapterLabel || "",
      token: `dte_${entry.id}`,
      dailyTaskId: entry.sourceRefId?.startsWith("dtk_")
        ? entry.sourceRefId
        : cur?.dailyTaskId,
      sessionId:
        entry.sourceRefId && !entry.sourceRefId.startsWith("dtk_")
          ? entry.sourceRefId
          : cur?.sessionId,
      timesheetEntryId: entry.id,
      plannedMinutes: entry.plannedMinutes ?? cur?.plannedMinutes,
      source: cur?.source || "TIMESHEET",
    };

    window.localStorage.setItem(FOCUS_TIMER_STORAGE_KEY, JSON.stringify(nextState));
    window.dispatchEvent(new Event(TIMER_SYNC_EVENT));
  } catch {
    // Ignore storage quota errors safely
  }
}
