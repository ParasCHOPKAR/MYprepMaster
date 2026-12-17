import { NextResponse } from "next/server";
import { mutateDbAsync, readDbAsync } from "@/lib/db/store";
import { requireAuth } from "@/lib/auth/session";
import { generateId } from "@/lib/auth/crypto";
import { checkAndLogAiQuota, evaluateMainsAnswer } from "@/services/ai.service";
import { hasPlanFeature } from "@/lib/permissions/entitlements";

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  if (!hasPlanFeature(auth.user, "MAINS_EVAL")) {
    return NextResponse.json(
      { error: "Mains Answer Writing & Evaluation requires the PRO plan." },
      { status: 403 }
    );
  }

  const db = await readDbAsync();
  const questions = db.mainsQuestions.filter((q) => q.publicationStatus === "PUBLISHED");
  const submissions = db.mainsSubmissions
    .filter((s) => s.userId === auth.user.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return NextResponse.json({ questions, submissions, subjects: db.subjects });
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  if (!hasPlanFeature(auth.user, "MAINS_EVAL")) {
    return NextResponse.json(
      { error: "Mains Answer Writing & Evaluation requires the PRO plan." },
      { status: 403 }
    );
  }

  const { questionId, answerText } = await req.json();
  if (!questionId || !answerText || String(answerText).trim().length < 20) {
    return NextResponse.json(
      { error: "Please write at least 20 characters for Mains answer evaluation." },
      { status: 400 }
    );
  }

  const outcome = await mutateDbAsync((db) => {
    const q = db.mainsQuestions.find(
      (x) => x.id === questionId && x.publicationStatus === "PUBLISHED"
    );
    if (!q) return { error: "Mains question not found", status: 404 };

    const quota = checkAndLogAiQuota(db, auth.user, "MAINS_EVAL", String(answerText));
    if (!quota.allowed) {
      return {
        error: `Monthly AI quota reached (${quota.used}/${quota.limit}). Upgrade to Pro for higher evaluation limits.`,
        status: 403,
      };
    }

    const evalResult = evaluateMainsAnswer(
      String(answerText),
      q.maxMarks,
      q.wordLimit,
      q.rubricCriteria
    );

    const submission = {
      id: generateId("msub"),
      questionId: q.id,
      userId: auth.user.id,
      answerText: String(answerText),
      wordCount: evalResult.wordCount,
      estimatedScore: evalResult.estimatedScore,
      maxMarks: q.maxMarks,
      feedback: evalResult.feedback,
      flaggedForReview: false,
      createdAt: new Date().toISOString(),
    };
    db.mainsSubmissions.unshift(submission);
    return { submission };
  });

  if ("error" in outcome) {
    return NextResponse.json({ error: outcome.error }, { status: outcome.status });
  }
  return NextResponse.json(outcome, { status: 201 });
}
