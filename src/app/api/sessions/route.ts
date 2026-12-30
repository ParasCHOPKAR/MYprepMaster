import { NextResponse } from "next/server";
import { apiError, parseJsonBody } from "@/lib/api/response";
import { mutateDbAsync, readDbAsync } from "@/lib/db/store";
import { requireAuth } from "@/lib/auth/session";
import { generateId } from "@/lib/auth/crypto";
import { addDaysIso, todayIsoDate } from "@/lib/utils/format";
import {
  reconcileActivePlanMetrics,
  stopRunningTimeEntriesForTask,
} from "@/services/study-sync.service";
import { getEffectiveStudySessionsForUser } from "@/services/progress-metrics.service";

export async function GET(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const date = searchParams.get("date");
  const page = Number(searchParams.get("page") || "0");
  const limit = Number(searchParams.get("limit") || "0");

  const db = await readDbAsync();
  const filtered = getEffectiveStudySessionsForUser(db, auth.user.id)
    .filter((s) => !date || s.date === date)
    .sort((a, b) => a.date.localeCompare(b.date));

  const totalCount = filtered.length;
  let sessions = filtered;
  if (limit > 0 && Number.isFinite(limit)) {
    const safeLimit = Math.min(200, Math.max(1, Math.floor(limit)));
    const safePage = page > 0 && Number.isFinite(page) ? Math.floor(page) : 1;
    const startIdx = (safePage - 1) * safeLimit;
    sessions = filtered.slice(startIdx, startIdx + safeLimit);
  }

  return NextResponse.json({ sessions, totalCount });
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const body = await parseJsonBody<Record<string, unknown>>(req);
  if (!body) {
    return apiError("INVALID_JSON", "Invalid JSON payload", 400);
  }
  const {
    title,
    topicId,
    subjectId,
    chapterLabel,
    sessionType = "STUDY",
    minutes,
    notes,
    completionOutcome = "YES",
    understandingRating,
    questionsAttempted = 0,
    correctAnswers = 0,
    incorrectAnswers = 0,
    revisionRequired = false,
    difficultyNotes,
    nextStudyFocus,
    isManual = false,
    clientSessionToken,
    dailyTaskId,
    sessionId,
    timesheetEntryId,
    date,
  } = body;

  const safeMinutes = Number(minutes);
  if (!Number.isFinite(safeMinutes) || safeMinutes <= 0 || safeMinutes > 1440) {
    return NextResponse.json(
      { error: "Study minutes must be between 1 and 1440" },
      { status: 400 }
    );
  }

  const targetDate =
    date && /^\d{4}-\d{2}-\d{2}$/.test(String(date)) ? String(date) : todayIsoDate();
  const safeAttempted = Math.max(0, Math.round(Number(questionsAttempted) || 0));
  const safeCorrect = Math.min(safeAttempted, Math.max(0, Math.round(Number(correctAnswers) || 0)));
  const safeIncorrect =
    safeAttempted > 0
      ? Math.max(0, safeAttempted - safeCorrect)
      : Math.max(0, Math.round(Number(incorrectAnswers) || 0));
  const safeTitle = typeof title === "string" && title.trim() ? title.trim() : "Focused Study Session";
  const safeType = ["STUDY", "REVISION", "PRACTICE", "MOCK"].includes(String(sessionType))
    ? (String(sessionType) as "STUDY" | "REVISION" | "PRACTICE" | "MOCK")
    : "STUDY";

  const outcome = await mutateDbAsync((db) => {
    if (clientSessionToken) {
      const existing = db.studySessions.find(
        (s) => s.userId === auth.user.id && s.clientSessionToken === clientSessionToken
      );
      if (existing) {
        return { session: existing, duplicate: true };
      }
    }

    // Overlap / duplicate detection
    const sameDaySessions = db.studySessions.filter(
      (s) => s.userId === auth.user.id && s.date === targetDate && s.status === "COMPLETED"
    );
    const recentOverlap = sameDaySessions.find(
      (s) =>
        s.completedAt &&
        Math.abs(Date.now() - new Date(s.completedAt).getTime()) < 2 * 60 * 1000 &&
        s.title === (title || "Focused Study Session")
    );
    const totalDayMins = sameDaySessions.reduce(
      (acc, s) => acc + (s.actualMinutes || s.scheduledMinutes),
      0
    );

    const overlapWarning = recentOverlap
      ? "Possible duplicate session logged within 2 minutes. You can remove duplicates below."
      : totalDayMins + Number(minutes) > 960
      ? "Daily logged total exceeds 16 hours — please verify your manual time entry."
      : undefined;

    const activePlan = db.studyPlans.find(
      (p) => p.userId === auth.user.id && p.status === "ACTIVE"
    );
    const resolvedOutcome: "YES" | "PARTIAL" | "NO" = ["YES", "PARTIAL", "NO"].includes(
      String(completionOutcome)
    )
      ? (completionOutcome as "YES" | "PARTIAL" | "NO")
      : "YES";
    const resolvedDailyTaskId = typeof dailyTaskId === "string" && dailyTaskId ? dailyTaskId : undefined;
    const resolvedSessionId = typeof sessionId === "string" && sessionId ? sessionId : undefined;
    const resolvedEntryId =
      typeof timesheetEntryId === "string" && timesheetEntryId ? timesheetEntryId : undefined;
    const nowIso = new Date().toISOString();

    const existingPlannedSession = resolvedSessionId
      ? db.studySessions.find(
          (s) => s.id === resolvedSessionId && s.userId === auth.user.id
        )
      : undefined;

    let session;
    if (existingPlannedSession) {
      existingPlannedSession.actualMinutes =
        (existingPlannedSession.actualMinutes || 0) + safeMinutes;
      existingPlannedSession.completionOutcome = resolvedOutcome;
      existingPlannedSession.understandingRating =
        typeof understandingRating === "number"
          ? Math.max(1, Math.min(5, understandingRating))
          : existingPlannedSession.understandingRating;
      existingPlannedSession.questionsAttempted =
        (existingPlannedSession.questionsAttempted ?? 0) + safeAttempted;
      existingPlannedSession.correctAnswers =
        (existingPlannedSession.correctAnswers ?? 0) + safeCorrect;
      existingPlannedSession.incorrectAnswers =
        (existingPlannedSession.incorrectAnswers ?? 0) + safeIncorrect;
      existingPlannedSession.revisionRequired = Boolean(revisionRequired);
      if (difficultyNotes) existingPlannedSession.difficultyNotes = String(difficultyNotes);
      if (nextStudyFocus) existingPlannedSession.nextStudyFocus = String(nextStudyFocus);
      if (typeof notes === "string" && notes.trim()) {
        existingPlannedSession.notes = existingPlannedSession.notes
          ? `${existingPlannedSession.notes}\n${notes.trim()}`
          : notes.trim();
      }
      if (typeof clientSessionToken === "string") {
        existingPlannedSession.clientSessionToken = clientSessionToken;
      }
      if (resolvedOutcome !== "NO") {
        existingPlannedSession.status = "COMPLETED";
        existingPlannedSession.taskStatus =
          resolvedOutcome === "YES" ? "PRACTICE_COMPLETED" : "IN_PROGRESS";
        existingPlannedSession.completedAt = nowIso;
      }
      session = existingPlannedSession;
    } else {
      session = {
        id: generateId("ses"),
        planId: activePlan?.id || "manual",
        userId: auth.user.id,
        date: targetDate,
        dailyTaskId: resolvedDailyTaskId,
        topicId: typeof topicId === "string" ? topicId : undefined,
        subjectId: typeof subjectId === "string" ? subjectId : undefined,
        chapterLabel: chapterLabel ? String(chapterLabel) : undefined,
        title: safeTitle,
        sessionType: safeType,
        scheduledMinutes: safeMinutes,
        actualMinutes: safeMinutes,
        completionOutcome: resolvedOutcome,
        understandingRating:
          typeof understandingRating === "number"
            ? Math.max(1, Math.min(5, understandingRating))
            : undefined,
        questionsAttempted: safeAttempted,
        correctAnswers: safeCorrect,
        incorrectAnswers: safeIncorrect,
        revisionRequired: Boolean(revisionRequired),
        difficultyNotes: difficultyNotes ? String(difficultyNotes) : undefined,
        nextStudyFocus: nextStudyFocus ? String(nextStudyFocus) : undefined,
        isManual: Boolean(isManual),
        status: "COMPLETED" as const,
        notes: typeof notes === "string" ? notes : "",
        clientSessionToken: typeof clientSessionToken === "string" ? clientSessionToken : undefined,
        completedAt: nowIso,
      };
      db.studySessions.push(session);
    }

    // Stop any matching active IST Timesheet timer without duplicating the StudySession row
    stopRunningTimeEntriesForTask(db, auth.user.id, {
      dailyTaskId: resolvedDailyTaskId,
      sessionId: resolvedSessionId,
      timesheetEntryId: resolvedEntryId,
      overrideDurationMinutes: safeMinutes,
      skipHistoryInsert: true,
      notes: typeof notes === "string" ? notes : undefined,
    });

    // Credit tracked time & explicit completion onto any linked DailyStudyTask
    if (resolvedDailyTaskId) {
      const linkedTask = (db.dailyStudyTasks || []).find(
        (t) => t.id === resolvedDailyTaskId && t.userId === auth.user.id
      );
      if (linkedTask) {
        linkedTask.actualMinutes = (linkedTask.actualMinutes || 0) + safeMinutes;
        if (resolvedOutcome === "YES") {
          linkedTask.status = "COMPLETED";
          linkedTask.completedAt = linkedTask.completedAt || nowIso;
        } else if (linkedTask.status === "PENDING") {
          linkedTask.status = "IN_PROGRESS";
        }
        linkedTask.updatedAt = nowIso;
      }
    }

    reconcileActivePlanMetrics(db, auth.user.id);

    // Automatically enqueue a revision item if topicId provided and review requested or low understanding
    const safeTopicId = typeof topicId === "string" ? topicId : undefined;
    if (safeTopicId && (Boolean(revisionRequired) || (typeof understandingRating === "number" && understandingRating <= 3))) {
      const existingRev = db.revisionSchedules.find(
        (r) => r.userId === auth.user.id && r.topicId === safeTopicId
      );
      if (existingRev) {
        existingRev.nextDueDate = addDaysIso(targetDate, 1);
        existingRev.intervalDays = 1;
        existingRev.status = "DUE";
      } else {
        db.revisionSchedules.push({
          id: generateId("rev"),
          userId: auth.user.id,
          topicId: safeTopicId,
          sourceType: "TOPIC",
          stageIndex: 0,
          intervalDays: 1,
          nextDueDate: addDaysIso(targetDate, 1),
          status: "DUE",
        });
      }
    }

    return { session, duplicate: false, overlapWarning };
  });

  return NextResponse.json(outcome, { status: outcome.duplicate ? 200 : 201 });
}

export async function PATCH(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const body = await parseJsonBody<Record<string, unknown>>(req);
  if (!body) {
    return apiError("INVALID_JSON", "Invalid JSON payload", 400);
  }
  const {
    sessionId,
    status,
    actualMinutes,
    notes,
    completionOutcome,
    understandingRating,
    questionsAttempted,
    correctAnswers,
    incorrectAnswers,
    revisionRequired,
    difficultyNotes,
    nextStudyFocus,
  } = body;
  if (!sessionId || typeof sessionId !== "string") {
    return NextResponse.json({ error: "sessionId is required" }, { status: 400 });
  }

  const updated = await mutateDbAsync((db) => {
    const s = db.studySessions.find(
      (x) => x.id === sessionId && x.userId === auth.user.id
    );
    if (!s) return null;
    if (typeof status === "string" && ["PENDING", "COMPLETED", "MISSED"].includes(status)) {
      s.status = status as "PENDING" | "COMPLETED" | "MISSED";
      if (status === "COMPLETED") {
        s.completedAt = new Date().toISOString();
      }
    }
    if (typeof actualMinutes === "number" && actualMinutes >= 0) s.actualMinutes = actualMinutes;
    if (notes !== undefined) s.notes = String(notes);
    if (typeof completionOutcome === "string" && ["YES", "PARTIAL", "NO"].includes(completionOutcome)) {
      s.completionOutcome = completionOutcome as "YES" | "PARTIAL" | "NO";
    }
    if (typeof understandingRating === "number") {
      s.understandingRating = Math.max(1, Math.min(5, understandingRating));
    }
    if (typeof questionsAttempted === "number") s.questionsAttempted = Math.max(0, questionsAttempted);
    if (typeof correctAnswers === "number") {
      const cap = s.questionsAttempted ?? questionsAttempted;
      s.correctAnswers = typeof cap === "number" ? Math.min(cap, Math.max(0, correctAnswers)) : Math.max(0, correctAnswers);
    }
    if (typeof incorrectAnswers === "number") s.incorrectAnswers = Math.max(0, incorrectAnswers);
    if (typeof revisionRequired === "boolean") s.revisionRequired = revisionRequired;
    if (difficultyNotes !== undefined) s.difficultyNotes = String(difficultyNotes);
    if (nextStudyFocus !== undefined) s.nextStudyFocus = String(nextStudyFocus);
    reconcileActivePlanMetrics(db, auth.user.id);
    return s;
  });

  if (!updated) return NextResponse.json({ error: "Session not found" }, { status: 404 });
  return NextResponse.json({ session: updated });
}

export async function DELETE(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const sessionId = searchParams.get("sessionId");
  const scope = searchParams.get("scope");

  if (scope === "unstarted-backlog" || scope === "unstarted-auto") {
    const today = todayIsoDate();
    const removedCount = await mutateDbAsync((db) => {
      const before = db.studySessions.length;
      db.studySessions = db.studySessions.filter((s) => {
        if (s.userId !== auth.user.id) return true;
        const isUnstartedZero =
          s.status !== "COMPLETED" &&
          (s.actualMinutes || 0) === 0 &&
          !s.dailyTaskId &&
          !s.clientSessionToken?.startsWith("dte_");
        if (!isUnstartedZero) return true;
        if (scope === "unstarted-backlog") {
          const isBacklog = s.status === "MISSED" || (s.status === "PENDING" && s.date < today);
          return !isBacklog;
        }
        // scope === "unstarted-auto": remove all unstarted non-manual auto-generated schedule blocks
        return Boolean(s.isManual);
      });
      reconcileActivePlanMetrics(db, auth.user.id);
      return before - db.studySessions.length;
    });
    return NextResponse.json({ deleted: true, removedCount });
  }

  if (!sessionId) {
    return NextResponse.json({ error: "sessionId is required" }, { status: 400 });
  }

  const deleted = await mutateDbAsync((db) => {
    const before = db.studySessions.length;
    db.studySessions = db.studySessions.filter(
      (s) => !(s.id === sessionId && s.userId === auth.user.id)
    );
    reconcileActivePlanMetrics(db, auth.user.id);
    return db.studySessions.length < before;
  });

  if (!deleted) return NextResponse.json({ error: "Session not found" }, { status: 404 });
  return NextResponse.json({ deleted: true });
}
