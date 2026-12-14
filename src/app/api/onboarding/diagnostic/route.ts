import { NextResponse } from "next/server";
import { mutateDbAsync, readDbAsync } from "@/lib/db/store";
import { requireAuth } from "@/lib/auth/session";
import { generateId } from "@/lib/auth/crypto";
import type { ExamGroup, PreparationAssessment } from "@/types/domain";

export async function GET(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const examGroup = (searchParams.get("examGroup") || "GROUP_B") as ExamGroup;
  const limit = Math.min(30, Math.max(5, Number(searchParams.get("limit") || 15)));

  const db = await readDbAsync();
  const pool = db.questions.filter(
    (q) =>
      q.publicationStatus === "PUBLISHED" &&
      (examGroup === "BOTH" || q.examGroup === "BOTH" || q.examGroup === examGroup)
  );

  // Sample evenly across subjects & difficulties for authentic baseline coverage
  const bySubject = new Map<string, typeof pool>();
  for (const q of pool) {
    const arr = bySubject.get(q.subjectId) ?? [];
    arr.push(q);
    bySubject.set(q.subjectId, arr);
  }

  const picked: typeof pool = [];
  let round = 0;
  while (picked.length < limit && round < 10) {
    let addedInRound = false;
    for (const [, arr] of bySubject.entries()) {
      if (arr[round] && picked.length < limit) {
        picked.push(arr[round]);
        addedInRound = true;
      }
    }
    if (!addedInRound) break;
    round++;
  }

  const sanitized = picked.map((q) => {
    const sub = db.subjects.find((s) => s.id === q.subjectId);
    return {
      id: q.id,
      textEn: q.textEn,
      textMr: q.textMr,
      options: q.options,
      subjectId: q.subjectId,
      subjectName: sub?.nameEn || "General",
      difficulty: q.difficulty,
    };
  });

  const latestAssessment =
    (db.preparationAssessments || [])
      .filter((a) => a.userId === auth.user.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0] ?? null;

  return NextResponse.json({
    questions: sanitized,
    totalAvailable: pool.length,
    latestAssessment,
  });
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const body = await req.json().catch(() => ({}));
  const {
    examGroup = "GROUP_B",
    targetPostIds = [],
    questionIds = [],
    answers = {},
    timeSpentSeconds = 0,
    subjectConfidence = {},
  } = body as {
    examGroup?: ExamGroup;
    targetPostIds?: string[];
    questionIds?: string[];
    answers?: Record<string, string>;
    timeSpentSeconds?: number;
    subjectConfidence?: Record<string, number>;
  };

  if (!Array.isArray(questionIds) || questionIds.length === 0) {
    return NextResponse.json({ error: "Diagnostic questionIds required" }, { status: 400 });
  }

  const outcome = await mutateDbAsync((db) => {
    let correctAnswers = 0;
    let incorrectAnswers = 0;
    let unattempted = 0;
    const weakTopicIds = new Set<string>();

    const subStats = new Map<string, { subjectName: string; correct: number; total: number }>();

    for (const qId of questionIds) {
      const q = db.questions.find((x) => x.id === qId);
      if (!q) continue;
      const sub = db.subjects.find((s) => s.id === q.subjectId);
      const prev = subStats.get(q.subjectId) || {
        subjectName: sub?.nameEn || q.subjectId,
        correct: 0,
        total: 0,
      };
      prev.total++;

      const chosen = answers[qId];
      if (!chosen) {
        unattempted++;
      } else if (q.correctOptionIds.includes(chosen)) {
        correctAnswers++;
        prev.correct++;
      } else {
        incorrectAnswers++;
        if (q.topicId) weakTopicIds.add(q.topicId);
      }
      subStats.set(q.subjectId, prev);
    }

    const totalQuestions = Math.max(1, correctAnswers + incorrectAnswers + unattempted);
    const accuracyPct = Math.round((correctAnswers / totalQuestions) * 100);

    const subjectBreakdown = Array.from(subStats.entries()).map(([subjectId, stat]) => {
      const subAcc = stat.total > 0 ? Math.round((stat.correct / stat.total) * 100) : 0;
      const conf = Number(subjectConfidence[subjectId] ?? 3);
      const confidenceGapNote =
        conf >= 4 && subAcc < 55
          ? `Overconfidence gap: rated ${conf}/5 but scored ${subAcc}% — schedule concept + MCQ drill`
          : conf <= 2 && subAcc >= 75
          ? `Underestimated strength: rated ${conf}/5 yet scored ${subAcc}%`
          : subAcc < 60
          ? `Needs foundation reinforcement (${subAcc}%)`
          : `On track (${subAcc}%)`;
      return {
        subjectId,
        subjectName: stat.subjectName,
        correct: stat.correct,
        total: stat.total,
        accuracyPct: subAcc,
        selfConfidenceRating: conf,
        confidenceGapNote,
      };
    });

    const assessment: PreparationAssessment = {
      id: generateId("diag"),
      userId: auth.user.id,
      examGroup,
      targetPostIds,
      totalQuestions,
      correctAnswers,
      incorrectAnswers,
      unattempted,
      accuracyPct,
      timeSpentSeconds: Math.max(0, Number(timeSpentSeconds)),
      subjectBreakdown,
      weakTopicIds: Array.from(weakTopicIds),
      createdAt: new Date().toISOString(),
    };

    if (!Array.isArray(db.preparationAssessments)) {
      db.preparationAssessments = [];
    }
    db.preparationAssessments.unshift(assessment);
    return assessment;
  });

  return NextResponse.json({ assessment: outcome }, { status: 201 });
}
