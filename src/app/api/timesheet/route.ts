import { NextResponse } from "next/server";
import { apiError, parseJsonBody } from "@/lib/api/response";
import { requireAuth } from "@/lib/auth/session";
import { mutateDbAsync, readDbAsync } from "@/lib/db/store";
import { getIstDateKey } from "@/lib/utils/ist-time";
import { loadStudentRoutineForUser } from "@/services/routine-persistence.service";
import {
  buildDailyTimesheetView,
  logManualDailyTaskEntry,
  pauseDailyTaskTimer,
  resumeDailyTaskTimer,
  startDailyTaskTimer,
  stopDailyTaskTimer,
} from "@/services/timesheet.service";
import {
  markLinkedTaskInProgress,
  syncCompletedTimeEntryToTaskAndHistory,
} from "@/services/study-sync.service";
import {
  timesheetManualSchema,
  timesheetPauseSchema,
  timesheetResumeSchema,
  timesheetStartSchema,
  timesheetStopSchema,
  timesheetUpdateSchema,
} from "@/validators/schemas";

export async function GET(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const dateParam = searchParams.get("date");
  const targetDate =
    dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? dateParam : getIstDateKey();

  try {
    const [db, routineData] = await Promise.all([
      readDbAsync(),
      loadStudentRoutineForUser(auth.user.id),
    ]);
    const timesheet = buildDailyTimesheetView({
      db,
      userId: auth.user.id,
      date: targetDate,
      routineCommitments: routineData.hasSavedRoutine ? routineData.commitments : [],
    });
    return NextResponse.json({ timesheet });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to load daily timesheet";
    return apiError("TIMESHEET_LOAD_ERROR", msg, 500);
  }
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const body = await parseJsonBody<Record<string, unknown>>(req);
  if (!body) {
    return apiError("INVALID_JSON", "Invalid JSON payload", 400);
  }

  const action = String(body.action || "");

  try {
    if (action === "start") {
      const parsed = timesheetStartSchema.safeParse(body);
      if (!parsed.success) {
        return apiError(
          "VALIDATION_ERROR",
          parsed.error.issues[0]?.message || "Invalid timer start input",
          400
        );
      }

      const routineData = await loadStudentRoutineForUser(auth.user.id);
      const outcome = await mutateDbAsync((db) => {
        const res = startDailyTaskTimer(db, auth.user.id, parsed.data);
        if (res.startedEntry.sourceType === "STUDY_PLAN") {
          markLinkedTaskInProgress(db, auth.user.id, res.startedEntry.sourceRefId);
        }
        const timesheet = buildDailyTimesheetView({
          db,
          userId: auth.user.id,
          date: res.startedEntry.date,
          routineCommitments: routineData.hasSavedRoutine ? routineData.commitments : [],
        });
        return { ...res, timesheet };
      });

      return NextResponse.json(outcome, { status: 201 });
    }

    if (action === "stop") {
      const parsed = timesheetStopSchema.safeParse(body);
      if (!parsed.success) {
        return apiError(
          "VALIDATION_ERROR",
          parsed.error.issues[0]?.message || "Invalid timer stop request",
          400
        );
      }

      const routineData = await loadStudentRoutineForUser(auth.user.id);
      const outcome = await mutateDbAsync((db) => {
        const stopped = stopDailyTaskTimer(
          db,
          auth.user.id,
          parsed.data.entryId,
          parsed.data.notes
        );
        if (!stopped) return null;
        if (parsed.data.markTaskCompleted && stopped.sourceRefId?.startsWith("dtk_")) {
          const linkedTask = (db.dailyStudyTasks || []).find(
            (t) => t.id === stopped.sourceRefId && t.userId === auth.user.id
          );
          if (linkedTask) {
            const nowIso = new Date().toISOString();
            linkedTask.status = "COMPLETED";
            linkedTask.completedAt = linkedTask.completedAt || nowIso;
            linkedTask.updatedAt = nowIso;
          }
          const syncedSession = db.studySessions.find(
            (s) => s.userId === auth.user.id && s.clientSessionToken === `dte_${stopped.id}`
          );
          if (syncedSession) {
            syncedSession.completionOutcome = "YES";
          }
        }
        const timesheet = buildDailyTimesheetView({
          db,
          userId: auth.user.id,
          date: stopped.date,
          routineCommitments: routineData.hasSavedRoutine ? routineData.commitments : [],
        });
        return { stoppedEntry: stopped, timesheet };
      });

      if (!outcome) {
        return apiError("NOT_FOUND", "Time entry not found", 404);
      }
      return NextResponse.json(outcome);
    }

    if (action === "pause") {
      const parsed = timesheetPauseSchema.safeParse(body);
      if (!parsed.success) {
        return apiError("VALIDATION_ERROR", "Invalid pause timer payload", 400);
      }
      const routineData = await loadStudentRoutineForUser(auth.user.id);
      const outcome = await mutateDbAsync((db) => {
        const paused = pauseDailyTaskTimer(db, auth.user.id, parsed.data.entryId);
        if (!paused) return null;
        const timesheet = buildDailyTimesheetView({
          db,
          userId: auth.user.id,
          date: paused.date,
          routineCommitments: routineData.hasSavedRoutine ? routineData.commitments : [],
        });
        return { pausedEntry: paused, timesheet };
      });
      if (!outcome) {
        return apiError("NOT_FOUND", "No running timer found to pause", 404);
      }
      return NextResponse.json(outcome);
    }

    if (action === "resume") {
      const parsed = timesheetResumeSchema.safeParse(body);
      if (!parsed.success) {
        return apiError("VALIDATION_ERROR", "Invalid resume timer payload", 400);
      }
      const routineData = await loadStudentRoutineForUser(auth.user.id);
      const outcome = await mutateDbAsync((db) => {
        const resumed = resumeDailyTaskTimer(db, auth.user.id, parsed.data.entryId);
        if (!resumed) return null;
        const timesheet = buildDailyTimesheetView({
          db,
          userId: auth.user.id,
          date: resumed.date,
          routineCommitments: routineData.hasSavedRoutine ? routineData.commitments : [],
        });
        return { resumedEntry: resumed, timesheet };
      });
      if (!outcome) {
        return apiError("NOT_FOUND", "No paused timer found to resume", 404);
      }
      return NextResponse.json(outcome);
    }

    if (action === "log-manual") {
      const parsed = timesheetManualSchema.safeParse(body);
      if (!parsed.success) {
        return apiError(
          "VALIDATION_ERROR",
          parsed.error.issues[0]?.message || "Invalid manual timesheet entry",
          400
        );
      }

      const routineData = await loadStudentRoutineForUser(auth.user.id);
      const outcome = await mutateDbAsync((db) => {
        const createdEntry = logManualDailyTaskEntry(db, auth.user.id, parsed.data);
        syncCompletedTimeEntryToTaskAndHistory(db, auth.user.id, createdEntry);
        const timesheet = buildDailyTimesheetView({
          db,
          userId: auth.user.id,
          date: createdEntry.date,
          routineCommitments: routineData.hasSavedRoutine ? routineData.commitments : [],
        });
        return { createdEntry, timesheet };
      });

      return NextResponse.json(outcome, { status: 201 });
    }

    if (action === "update-entry") {
      const parsed = timesheetUpdateSchema.safeParse(body);
      if (!parsed.success) {
        return apiError(
          "VALIDATION_ERROR",
          parsed.error.issues[0]?.message || "Invalid update input",
          400
        );
      }

      const routineData = await loadStudentRoutineForUser(auth.user.id);
      const outcome = await mutateDbAsync((db) => {
        const entry = (db.dailyTimeEntries || []).find(
          (e) => e.id === parsed.data.entryId && e.userId === auth.user.id
        );
        if (!entry) return null;
        if (parsed.data.taskTitle) entry.taskTitle = parsed.data.taskTitle.trim();
        if (typeof parsed.data.notes === "string") entry.notes = parsed.data.notes.trim() || undefined;
        if (typeof parsed.data.durationMinutes === "number" && entry.status === "COMPLETED") {
          entry.durationSeconds = Math.round(parsed.data.durationMinutes * 60);
          const startMs = Date.parse(entry.startedAtIso);
          if (!Number.isNaN(startMs)) {
            entry.endedAtIso = new Date(startMs + entry.durationSeconds * 1000).toISOString();
          }
        }
        entry.updatedAt = new Date().toISOString();
        const timesheet = buildDailyTimesheetView({
          db,
          userId: auth.user.id,
          date: entry.date,
          routineCommitments: routineData.hasSavedRoutine ? routineData.commitments : [],
        });
        return { updatedEntry: entry, timesheet };
      });

      if (!outcome) {
        return apiError("NOT_FOUND", "Time entry not found", 404);
      }
      return NextResponse.json(outcome);
    }

    if (action === "pause") {
      const parsed = timesheetPauseSchema.safeParse(body);
      if (!parsed.success) {
        return apiError("VALIDATION_ERROR", "Invalid pause timer payload", 400);
      }
      const routineData = await loadStudentRoutineForUser(auth.user.id);
      const outcome = await mutateDbAsync((db) => {
        const paused = pauseDailyTaskTimer(db, auth.user.id, parsed.data.entryId);
        if (!paused) return null;
        const timesheet = buildDailyTimesheetView({
          db,
          userId: auth.user.id,
          date: paused.date,
          routineCommitments: routineData.hasSavedRoutine ? routineData.commitments : [],
        });
        return { pausedEntry: paused, timesheet };
      });
      if (!outcome) {
        return apiError("NOT_FOUND", "No running timer found to pause", 404);
      }
      return NextResponse.json(outcome);
    }

    if (action === "resume") {
      const parsed = timesheetResumeSchema.safeParse(body);
      if (!parsed.success) {
        return apiError("VALIDATION_ERROR", "Invalid resume timer payload", 400);
      }
      const routineData = await loadStudentRoutineForUser(auth.user.id);
      const outcome = await mutateDbAsync((db) => {
        const resumed = resumeDailyTaskTimer(db, auth.user.id, parsed.data.entryId);
        if (!resumed) return null;
        const timesheet = buildDailyTimesheetView({
          db,
          userId: auth.user.id,
          date: resumed.date,
          routineCommitments: routineData.hasSavedRoutine ? routineData.commitments : [],
        });
        return { resumedEntry: resumed, timesheet };
      });
      if (!outcome) {
        return apiError("NOT_FOUND", "No paused timer found to resume", 404);
      }
      return NextResponse.json(outcome);
    }

    return apiError("UNSUPPORTED_ACTION", "Unsupported timesheet action", 400);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to update timesheet";
    return apiError("TIMESHEET_MUTATION_ERROR", msg, 500);
  }
}

export async function DELETE(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const entryId = searchParams.get("id");
  const dateParam = searchParams.get("date");

  if (!entryId) {
    return apiError("VALIDATION_ERROR", "Missing entry id", 400);
  }

  try {
    const routineData = await loadStudentRoutineForUser(auth.user.id);
    const outcome = await mutateDbAsync((db) => {
      const list = db.dailyTimeEntries || [];
      const target = list.find((e) => e.id === entryId && e.userId === auth.user.id);
      if (!target) return null;
      db.dailyTimeEntries = list.filter((e) => !(e.id === entryId && e.userId === auth.user.id));
      const targetDate =
        dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? dateParam : target.date;
      const timesheet = buildDailyTimesheetView({
        db,
        userId: auth.user.id,
        date: targetDate,
        routineCommitments: routineData.hasSavedRoutine ? routineData.commitments : [],
      });
      return { deletedId: entryId, timesheet };
    });

    if (!outcome) {
      return apiError("NOT_FOUND", "Time entry not found", 404);
    }
    return NextResponse.json(outcome);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to delete timesheet entry";
    return apiError("TIMESHEET_DELETE_ERROR", msg, 500);
  }
}
