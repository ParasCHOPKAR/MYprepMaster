import { NextResponse } from "next/server";
import { apiError, parseJsonBody } from "@/lib/api/response";
import { mutateDbAsync, readDbAsync } from "@/lib/db/store";
import { requireAuth } from "@/lib/auth/session";
import { generateId } from "@/lib/auth/crypto";
import { addDaysIso, todayIsoDate } from "@/lib/utils/format";

export async function GET(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const date = searchParams.get("date");

  const db = await readDbAsync();
  const sessions = db.studySessions
    .filter((s) => s.userId === auth.user.id && (!date || s.date === date))
    .sort((a, b) => a.date.localeCompare(b.date));

  return NextResponse.json({ sessions });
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

    const session = {
      id: generateId("ses"),
      planId: activePlan?.id || "manual",
      userId: auth.user.id,
      date: targetDate,
      topicId: typeof topicId === "string" ? topicId : undefined,
      subjectId: typeof subjectId === "string" ? subjectId : undefined,
      chapterLabel: chapterLabel ? String(chapterLabel) : undefined,
      title: safeTitle,
      sessionType: safeType,
      scheduledMinutes: safeMinutes,
      actualMinutes: safeMinutes,
      completionOutcome: ["YES", "PARTIAL", "NO"].includes(String(completionOutcome))
        ? (completionOutcome as "YES" | "PARTIAL" | "NO")
        : "YES",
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
      completedAt: new Date().toISOString(),
    };
    db.studySessions.push(session);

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
  if (!sessionId) {
    return NextResponse.json({ error: "sessionId is required" }, { status: 400 });
  }

  const deleted = await mutateDbAsync((db) => {
    const before = db.studySessions.length;
    db.studySessions = db.studySessions.filter(
      (s) => !(s.id === sessionId && s.userId === auth.user.id)
    );
    return db.studySessions.length < before;
  });

  if (!deleted) return NextResponse.json({ error: "Session not found" }, { status: 404 });
  return NextResponse.json({ deleted: true });
}
