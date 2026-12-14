import { NextResponse } from "next/server";
import { mutateDbAsync, readDbAsync } from "@/lib/db/store";
import { requireAuth } from "@/lib/auth/session";
import { generateId } from "@/lib/auth/crypto";
import { hasPlanAccess } from "@/lib/permissions/entitlements";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const db = await readDbAsync();
  const test = db.tests.find((t) => t.id === id && t.publicationStatus === "PUBLISHED");
  if (!test) {
    return NextResponse.json({ error: "Test not found" }, { status: 404 });
  }

  if (!hasPlanAccess(auth.user, test.accessLevel)) {
    return NextResponse.json(
      {
        error: `This test requires ${test.accessLevel} plan or higher.`,
        upgradeRequired: true,
        requiredPlan: test.accessLevel,
      },
      { status: 403 }
    );
  }

  // Resume active in-progress attempt if unexpired, else create new
  const existing = db.testAttempts.find(
    (a) =>
      a.testId === test.id &&
      a.userId === auth.user.id &&
      a.status === "IN_PROGRESS" &&
      new Date(a.expiresAt).getTime() > Date.now()
  );

  const attempt =
    existing ??
    (await mutateDbAsync((draft) => {
      const started = Date.now();
      const created = {
        id: generateId("att"),
        testId: test.id,
        userId: auth.user.id,
        startedAt: new Date(started).toISOString(),
        expiresAt: new Date(started + test.durationMinutes * 60 * 1000).toISOString(),
        status: "IN_PROGRESS" as const,
        answers: test.questionIds.map((qid) => ({
          questionId: qid,
          selectedOptionIds: [],
          markedForReview: false,
          timeSpentSec: 0,
        })),
        score: 0,
        maxScore: test.totalMarks,
        correctCount: 0,
        incorrectCount: 0,
        unansweredCount: test.questionIds.length,
        accuracy: 0,
        subjectBreakdown: [],
      };
      draft.testAttempts.push(created);
      return created;
    }));

  // Never expose correctOptionIds or explanations during an active test
  const safeQuestions = test.questionIds
    .map((qid) => db.questions.find((q) => q.id === qid))
    .filter((q): q is NonNullable<typeof q> => Boolean(q))
    .map((q) => ({
      id: q.id,
      type: q.type,
      textEn: q.textEn,
      textMr: q.textMr,
      options: q.options,
      subjectId: q.subjectId,
      difficulty: q.difficulty,
      sourceType: q.sourceType,
      year: q.year,
    }));

  return NextResponse.json({
    attempt,
    test: {
      id: test.id,
      title: test.title,
      durationMinutes: test.durationMinutes,
      totalMarks: test.totalMarks,
      positiveMark: test.positiveMark,
      negativeMark: test.negativeMark,
      instructions: test.instructions,
    },
    questions: safeQuestions,
  });
}
