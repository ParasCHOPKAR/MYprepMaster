import { NextResponse } from "next/server";
import { apiError, parseJsonBody } from "@/lib/api/response";
import { mutateDbAsync, readDbAsync } from "@/lib/db/store";
import { generateId } from "@/lib/auth/crypto";
import { getSessionUser, requireAuth } from "@/lib/auth/session";
import { computeStudentAnalytics } from "@/services/analytics.service";
import { getDailyQuestionLimit, hasPlanFeature } from "@/lib/permissions/entitlements";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const subjectId = searchParams.get("subjectId");
  const topicId = searchParams.get("topicId");
  const difficulty = searchParams.get("difficulty");
  const mode = searchParams.get("mode") || "MIXED";
  const count = Math.min(50, Math.max(1, Number(searchParams.get("count") || 10)));

  const db = await readDbAsync();
  const user = await getSessionUser();
  const dailyLimit = user ? getDailyQuestionLimit(user.planCode) : 15;

  if (user) {
    if (mode === "WEAK_TOPIC" && !hasPlanFeature(user, "ADVANCED_ANALYTICS")) {
      return NextResponse.json(
        { error: "Weak-topic practice is included in the Pro plan." },
        { status: 403 }
      );
    }
    if (mode === "CURRENT_AFFAIRS" && !hasPlanFeature(user, "CURRENT_AFFAIRS")) {
      return NextResponse.json(
        { error: "Current Affairs quiz is included in Starter plan or higher." },
        { status: 403 }
      );
    }
    if (mode === "REVISION" && !hasPlanFeature(user, "SPACED_REVISION")) {
      return NextResponse.json(
        { error: "Revision quiz is included in Starter plan or higher." },
        { status: 403 }
      );
    }
  }

  let list = db.questions.filter((q) => q.publicationStatus === "PUBLISHED");

  if (subjectId) list = list.filter((q) => q.subjectId === subjectId);
  if (topicId) list = list.filter((q) => q.topicId === topicId);
  if (difficulty && difficulty !== "ALL") list = list.filter((q) => q.difficulty === difficulty);

  if (mode === "WEAK_TOPIC" && user) {
    const analytics = computeStudentAnalytics(db, user.id);
    const weakIds = new Set(analytics.weakTopics.map((w) => w.topicId));
    const weakQs = list.filter((q) => q.topicId && weakIds.has(q.topicId));
    if (weakQs.length > 0) list = weakQs;
  } else if (mode === "CURRENT_AFFAIRS") {
    const caIds = new Set(db.currentAffairs.flatMap((c) => c.linkedQuestionIds));
    const caQs = list.filter((q) => caIds.has(q.id) || q.subjectId === "sub_ca");
    if (caQs.length > 0) list = caQs;
  }

  const effectiveCount = Math.min(count, dailyLimit);

  return NextResponse.json({
    questions: list.slice(0, effectiveCount),
    totalAvailable: list.length,
    dailyLimit,
  });
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const body = await parseJsonBody<{ questionId?: string; selectedOptionIds?: string[] }>(req);
  if (!body) return apiError("INVALID_JSON", "Invalid JSON payload", 400);
  const { questionId, selectedOptionIds } = body;
  if (!questionId || typeof questionId !== "string") {
    return apiError("VALIDATION_ERROR", "questionId is required", 400);
  }
  const db = await readDbAsync();
  const q = db.questions.find((x) => x.id === questionId && x.publicationStatus === "PUBLISHED");
  if (!q) {
    return NextResponse.json({ error: "Question not found" }, { status: 404 });
  }

  const selected = Array.isArray(selectedOptionIds) ? selectedOptionIds : [];
  const isCorrect =
    selected.length === q.correctOptionIds.length &&
    q.correctOptionIds.every((id) => selected.includes(id));

  // Shared single-source-of-truth: log mistakes automatically & update topic practice tracking
  await mutateDbAsync((draft) => {
    if (!Array.isArray(draft.mistakeLogs)) draft.mistakeLogs = [];
    if (!isCorrect) {
      const exists = draft.mistakeLogs.find(
        (m) => m.userId === auth.user.id && m.questionId === q.id && !m.resolved
      );
      if (!exists) {
        const wrongText = q.options
          .filter((o) => selected.includes(o.id))
          .map((o) => o.textEn)
          .join(", ");
        const rightText = q.options
          .filter((o) => q.correctOptionIds.includes(o.id))
          .map((o) => o.textEn)
          .join(", ");
        draft.mistakeLogs.unshift({
          id: generateId("err"),
          userId: auth.user.id,
          subjectId: q.subjectId,
          topicId: q.topicId,
          questionId: q.id,
          questionText: q.textEn,
          wrongAnswer: wrongText || "Skipped",
          correctAnswer: rightText,
          reason: "Answered incorrectly in practice — needs concept + explanation review",
          resolved: false,
          createdAt: new Date().toISOString(),
        });
      }
    }

    if (q.topicId) {
      const topic = draft.topics.find((t) => t.id === q.topicId);
      if (topic) {
        let prog = draft.topicProgress.find(
          (tp) => tp.userId === auth.user.id && tp.topicId === topic.id
        );
        const nowIso = new Date().toISOString();
        if (!prog) {
          prog = {
            id: generateId("tp"),
            userId: auth.user.id,
            topicId: topic.id,
            chapterId: topic.chapterId,
            subjectId: topic.subjectId,
            status: isCorrect ? "PRACTICE_COMPLETED" : "NEEDS_REVISION",
            timeSpentMinutes: 2,
            practiceAttemptsCount: 1,
            practiceAccuracyPct: isCorrect ? 100 : 0,
            lastActivityAt: nowIso,
          };
          draft.topicProgress.push(prog);
        } else {
          const prevCount = prog.practiceAttemptsCount ?? 0;
          const prevAcc = prog.practiceAccuracyPct ?? (isCorrect ? 100 : 0);
          const nextCount = prevCount + 1;
          prog.practiceAttemptsCount = nextCount;
          prog.practiceAccuracyPct = Math.round(((prevAcc * prevCount) + (isCorrect ? 100 : 0)) / nextCount);
          if (prog.status !== "MASTERED" && prog.status !== "COMPLETED") {
            prog.status = isCorrect ? "PRACTICE_COMPLETED" : "IN_PROGRESS";
          }
          prog.lastActivityAt = nowIso;
        }
      }
    }
  });

  return NextResponse.json({
    isCorrect,
    correctOptionIds: q.correctOptionIds,
    explanationEn: q.explanationEn,
    explanationMr: q.explanationMr,
  });
}
