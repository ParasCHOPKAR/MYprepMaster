import { NextResponse } from "next/server";
import { mutateDbAsync } from "@/lib/db/store";
import { requireAuth } from "@/lib/auth/session";
import { generateId } from "@/lib/auth/crypto";
import { evaluateAutomaticPlanAdjustments } from "@/services/planner.service";
import type { AttemptAnswer } from "@/types/domain";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const body = await req.json().catch(() => ({}));
  const autoSubmitted = Boolean(body.autoSubmitted);
  const clientAnswers: AttemptAnswer[] | undefined = Array.isArray(body.answers)
    ? body.answers
    : undefined;

  const result = await mutateDbAsync((db) => {
    const attempt = db.testAttempts.find(
      (a) => a.id === id && a.userId === auth.user.id
    );
    if (!attempt) return { error: "Attempt not found", status: 404 };
    if (attempt.status !== "IN_PROGRESS") {
      return { attempt, alreadySubmitted: true };
    }

    const test = db.tests.find((t) => t.id === attempt.testId);
    if (!test) return { error: "Test configuration missing", status: 404 };

    // Sync final answers snapshot if provided
    if (clientAnswers) {
      for (const ca of clientAnswers) {
        const existing = attempt.answers.find((a) => a.questionId === ca.questionId);
        if (existing) {
          existing.selectedOptionIds = ca.selectedOptionIds || [];
          existing.markedForReview = Boolean(ca.markedForReview);
          existing.timeSpentSec = ca.timeSpentSec || 0;
        }
      }
    }

    let correctCount = 0;
    let incorrectCount = 0;
    let unansweredCount = 0;

    const subjectStats = new Map<string, { total: number; correct: number; incorrect: number }>();

    for (const qid of test.questionIds) {
      const q = db.questions.find((x) => x.id === qid);
      if (!q) continue;

      const ans = attempt.answers.find((a) => a.questionId === qid);
      const selected = ans?.selectedOptionIds ?? [];

      const sStat = subjectStats.get(q.subjectId) || { total: 0, correct: 0, incorrect: 0 };
      sStat.total += 1;

      if (selected.length === 0) {
        unansweredCount++;
      } else {
        const isCorrect =
          selected.length === q.correctOptionIds.length &&
          q.correctOptionIds.every((cid) => selected.includes(cid));
        if (isCorrect) {
          correctCount++;
          sStat.correct += 1;
        } else {
          incorrectCount++;
          sStat.incorrect += 1;
          // Auto-log wrong answers into Mistake Notebook (Phase 3 interconnection)
          if (!Array.isArray(db.mistakeLogs)) db.mistakeLogs = [];
          const qText = q.textEn.slice(0, 200);
          const alreadyLogged = db.mistakeLogs.some(
            (m) => m.userId === auth.user.id && m.questionText === qText && !m.resolved
          );
          if (!alreadyLogged) {
            const wrongOpt = q.options.find((o) => selected.includes(o.id))?.textEn || selected.join(", ");
            const rightOpt = q.options.find((o) => q.correctOptionIds.includes(o.id))?.textEn || q.correctOptionIds.join(", ");
            db.mistakeLogs.unshift({
              id: generateId("err"),
              userId: auth.user.id,
              subjectId: q.subjectId,
              topicId: q.topicId,
              questionText: qText,
              wrongAnswer: wrongOpt,
              correctAnswer: rightOpt,
              reason: `Incorrect in ${test.title} — review concept & explanation.`,
              resolved: false,
              createdAt: new Date().toISOString(),
            });
          }
        }
      }
      subjectStats.set(q.subjectId, sStat);
    }

    const rawScore =
      correctCount * test.positiveMark - incorrectCount * test.negativeMark;
    const attemptedCount = correctCount + incorrectCount;
    const accuracy =
      attemptedCount > 0 ? Number(((correctCount / attemptedCount) * 100).toFixed(1)) : 0;

    attempt.score = Number(rawScore.toFixed(2));
    attempt.maxScore = test.totalMarks;
    attempt.correctCount = correctCount;
    attempt.incorrectCount = incorrectCount;
    attempt.unansweredCount = unansweredCount;
    attempt.accuracy = accuracy;
    attempt.submittedAt = new Date().toISOString();
    attempt.status =
      autoSubmitted || new Date(attempt.expiresAt).getTime() < Date.now()
        ? "AUTO_SUBMITTED"
        : "SUBMITTED";
    attempt.subjectBreakdown = Array.from(subjectStats.entries()).map(([subjectId, st]) => {
      const sub = db.subjects.find((s) => s.id === subjectId);
      return {
        subjectId,
        subjectName: sub?.nameEn || "Subject",
        total: st.total,
        correct: st.correct,
        incorrect: st.incorrect,
        accuracy:
          st.correct + st.incorrect > 0
            ? Number(((st.correct / (st.correct + st.incorrect)) * 100).toFixed(1))
            : 0,
      };
    });

    db.notifications.unshift({
      id: generateId("notif"),
      userId: auth.user.id,
      type: "TEST_RESULT",
      title: `Result Ready: ${test.title}`,
      message: `Score: ${attempt.score}/${attempt.maxScore} (${attempt.accuracy}% accuracy)`,
      href: `/results/${attempt.id}`,
      read: false,
      createdAt: new Date().toISOString(),
    });

    const adjustmentProposal = evaluateAutomaticPlanAdjustments(db, auth.user.id, {
      latestAccuracy: attempt.accuracy,
      subjectBreakdown: attempt.subjectBreakdown,
    });
    if (adjustmentProposal) {
      db.notifications.unshift({
        id: generateId("notif"),
        userId: auth.user.id,
        type: "STUDY_REMINDER",
        title: adjustmentProposal.title,
        message: adjustmentProposal.summary,
        href: "/my-plan",
        read: false,
        createdAt: new Date().toISOString(),
      });
    }

    return { attempt, alreadySubmitted: false, adjustmentProposal };
  });

  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json(result);
}
