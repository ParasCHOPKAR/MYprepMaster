import { NextResponse } from "next/server";
import { apiError, parseJsonBody } from "@/lib/api/response";
import { mutateDbAsync, readDbAsync } from "@/lib/db/store";
import { requireAuth } from "@/lib/auth/session";
import type { MistakeType } from "@/types/domain";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const db = await readDbAsync();
  const attempt = db.testAttempts.find(
    (a) => a.id === id && (a.userId === auth.user.id || auth.user.role === "super_admin")
  );
  if (!attempt) {
    return NextResponse.json({ error: "Result not found" }, { status: 404 });
  }
  if (attempt.status === "IN_PROGRESS") {
    return NextResponse.json({ error: "Test has not been submitted yet" }, { status: 400 });
  }

  const test = db.tests.find((t) => t.id === attempt.testId);
  const details = (test?.questionIds || [])
    .map((qid) => {
      const q = db.questions.find((x) => x.id === qid);
      if (!q) return null;
      const ans = attempt.answers.find((a) => a.questionId === qid);
      const selected = ans?.selectedOptionIds ?? [];
      const isCorrect =
        selected.length > 0 &&
        selected.length === q.correctOptionIds.length &&
        q.correctOptionIds.every((c) => selected.includes(c));
      return {
        question: q,
        selectedOptionIds: selected,
        isCorrect,
        isUnanswered: selected.length === 0,
        timeSpentSec: ans?.timeSpentSec ?? 0,
        mistakeType: ans?.mistakeType ?? null,
      };
    })
    .filter((d): d is NonNullable<typeof d> => Boolean(d));

  return NextResponse.json({ attempt, test, details });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const body = await parseJsonBody<{ questionId?: string; mistakeType?: MistakeType }>(req);
  if (!body) return apiError("INVALID_JSON", "Invalid JSON payload", 400);
  const { questionId, mistakeType } = body;

  const validTypes: MistakeType[] = [
    "CONCEPTUAL",
    "MEMORY",
    "CALCULATION",
    "MISREAD",
    "TIME_MANAGEMENT",
  ];
  if (!questionId || !mistakeType || !validTypes.includes(mistakeType)) {
    return NextResponse.json({ error: "Invalid mistake classification" }, { status: 400 });
  }

  const ok = await mutateDbAsync((db) => {
    const attempt = db.testAttempts.find(
      (a) => a.id === id && a.userId === auth.user.id
    );
    if (!attempt) return false;
    const ans = attempt.answers.find((a) => a.questionId === questionId);
    if (!ans) return false;
    ans.mistakeType = mistakeType;
    return true;
  });

  if (!ok) return NextResponse.json({ error: "Attempt or question not found" }, { status: 404 });
  return NextResponse.json({ updated: true });
}
