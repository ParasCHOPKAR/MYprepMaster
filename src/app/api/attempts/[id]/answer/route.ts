import { NextResponse } from "next/server";
import { apiError, parseJsonBody } from "@/lib/api/response";
import { mutateDbAsync } from "@/lib/db/store";
import { requireAuth } from "@/lib/auth/session";
import type { MistakeType } from "@/types/domain";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const body = await parseJsonBody<{
    questionId?: string;
    selectedOptionIds?: string[];
    markedForReview?: boolean;
    timeSpentSec?: number;
    mistakeType?: MistakeType;
    confidence?: number;
  }>(req);
  if (!body) {
    return apiError("INVALID_JSON", "Invalid JSON payload", 400);
  }
  const { questionId, selectedOptionIds, markedForReview, timeSpentSec, mistakeType, confidence } =
    body;
  if (!questionId || typeof questionId !== "string") {
    return apiError("VALIDATION_ERROR", "questionId is required", 400);
  }

  const res = await mutateDbAsync((db) => {
    const attempt = db.testAttempts.find(
      (a) => a.id === id && a.userId === auth.user.id
    );
    if (!attempt) return { error: "Attempt not found", status: 404 };

    // Allow tagging mistakeType after submission on the results review screen
    if (attempt.status !== "IN_PROGRESS") {
      if (mistakeType && questionId) {
        const ans = attempt.answers.find((a) => a.questionId === questionId);
        if (ans) {
          ans.mistakeType = mistakeType;
          return { saved: true, mistakeType };
        }
      }
      return { error: "Test attempt is already submitted", status: 409 };
    }

    const ans = attempt.answers.find((a) => a.questionId === questionId);
    if (ans) {
      if (Array.isArray(selectedOptionIds)) ans.selectedOptionIds = selectedOptionIds;
      if (typeof markedForReview === "boolean") ans.markedForReview = markedForReview;
      if (typeof timeSpentSec === "number") ans.timeSpentSec = timeSpentSec;
      if (typeof confidence === "number") ans.confidence = confidence;
      if (mistakeType) ans.mistakeType = mistakeType;
    } else {
      attempt.answers.push({
        questionId,
        selectedOptionIds: Array.isArray(selectedOptionIds) ? selectedOptionIds : [],
        markedForReview: Boolean(markedForReview),
        timeSpentSec: Number(timeSpentSec) || 0,
        confidence: typeof confidence === "number" ? confidence : undefined,
        mistakeType,
      });
    }
    return { saved: true };
  });

  if ("error" in res) {
    return NextResponse.json({ error: res.error }, { status: res.status });
  }
  return NextResponse.json(res);
}
