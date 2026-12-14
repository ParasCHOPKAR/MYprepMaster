import { NextResponse } from "next/server";
import { apiError, parseJsonBody } from "@/lib/api/response";
import { mutateDbAsync, readDbAsync } from "@/lib/db/store";
import { requireAuth } from "@/lib/auth/session";
import {
  applyAdaptiveRevisionOutcome,
  REVISION_INTERVALS,
  scheduleInitialRevision,
} from "@/services/revision.service";
import { todayIsoDate } from "@/lib/utils/format";
import { hasPlanFeature } from "@/lib/permissions/entitlements";
import type { RecallRating } from "@/types/domain";

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  if (!hasPlanFeature(auth.user, "SPACED_REVISION")) {
    return NextResponse.json(
      { error: "Spaced Revision requires the STARTER plan or higher." },
      { status: 403 }
    );
  }

  const db = await readDbAsync();
  const today = todayIsoDate();

  const items = db.revisionSchedules
    .filter((r) => r.userId === auth.user.id)
    .map((r) => {
      const topic = db.topics.find((t) => t.id === r.topicId);
      const subject = topic ? db.subjects.find((s) => s.id === topic.subjectId) : null;
      const bucket = r.paused
        ? "PAUSED"
        : r.status === "COMPLETED"
        ? "COMPLETED"
        : r.nextDueDate < today
        ? "OVERDUE"
        : r.nextDueDate === today
        ? "DUE_TODAY"
        : "UPCOMING";

      return {
        ...r,
        bucket,
        topicTitleEn: topic?.titleEn || "Topic",
        topicTitleMr: topic?.titleMr || "",
        subjectName: subject?.nameEn || "Subject",
        subjectColor: subject?.color || "#1d4ed8",
        summaryEn: topic?.summaryEn || "",
      };
    });

  const flashcards = db.flashcards.filter((f) => f.userId === auth.user.id);

  return NextResponse.json({
    intervals: REVISION_INTERVALS,
    dueToday: items.filter((i) => i.bucket === "DUE_TODAY"),
    overdue: items.filter((i) => i.bucket === "OVERDUE"),
    upcoming: items.filter((i) => i.bucket === "UPCOMING"),
    completed: items.filter((i) => i.bucket === "COMPLETED"),
    paused: items.filter((i) => i.bucket === "PAUSED"),
    flashcards,
  });
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  if (!hasPlanFeature(auth.user, "SPACED_REVISION")) {
    return NextResponse.json(
      { error: "Spaced Revision requires the STARTER plan or higher." },
      { status: 403 }
    );
  }

  const body = await parseJsonBody<Record<string, unknown>>(req);
  if (!body) return apiError("INVALID_JSON", "Invalid JSON payload", 400);

  if (body.action === "create-from-item") {
    const topicId = typeof body.topicId === "string" ? body.topicId : "";
    const sourceType =
      body.sourceType === "NOTE" || body.sourceType === "QUESTION" || body.sourceType === "FLASHCARD"
        ? body.sourceType
        : "TOPIC";
    const sourceRefId = typeof body.sourceRefId === "string" ? body.sourceRefId : undefined;
    if (!topicId) {
      return NextResponse.json({ error: "topicId is required" }, { status: 400 });
    }
    await mutateDbAsync((db) => {
      scheduleInitialRevision(db, auth.user.id, topicId, sourceType, sourceRefId);
    });
    return NextResponse.json({ message: "Added to spaced repetition queue" }, { status: 201 });
  }

  if (body.action === "reschedule") {
    const { revisionId, nextDueDate } = body;
    if (!revisionId || !nextDueDate || !/^\d{4}-\d{2}-\d{2}$/.test(String(nextDueDate))) {
      return NextResponse.json({ error: "revisionId and YYYY-MM-DD nextDueDate required" }, { status: 400 });
    }
    const updated = await mutateDbAsync((db) => {
      const rev = db.revisionSchedules.find(
        (r) => r.id === revisionId && r.userId === auth.user.id
      );
      if (!rev) return null;
      rev.nextDueDate = String(nextDueDate);
      rev.status = "UPCOMING";
      return rev;
    });
    if (!updated) return NextResponse.json({ error: "Revision item not found" }, { status: 404 });
    return NextResponse.json({ revision: updated });
  }

  if (body.action === "toggle-pause") {
    const { revisionId } = body;
    const updated = await mutateDbAsync((db) => {
      const rev = db.revisionSchedules.find(
        (r) => r.id === revisionId && r.userId === auth.user.id
      );
      if (!rev) return null;
      rev.paused = !rev.paused;
      return rev;
    });
    if (!updated) return NextResponse.json({ error: "Revision item not found" }, { status: 404 });
    return NextResponse.json({ revision: updated });
  }

  const revisionId = typeof body.revisionId === "string" ? body.revisionId : "";
  const accuracyPercent = body.accuracyPercent;
  const rawRating = typeof body.recallRating === "string" ? body.recallRating : "";
  const confidence = body.confidence;
  if (!revisionId || typeof accuracyPercent !== "number") {
    return NextResponse.json(
      { error: "revisionId and accuracyPercent (0-100) are required" },
      { status: 400 }
    );
  }

  const validRating: RecallRating | undefined = ["AGAIN", "HARD", "GOOD", "EASY"].includes(
    rawRating
  )
    ? (rawRating as RecallRating)
    : undefined;
  const confNum = Math.min(5, Math.max(1, Number(confidence || 3)));

  const updated = await mutateDbAsync((db) => {
    const rev = db.revisionSchedules.find(
      (r) => r.id === revisionId && r.userId === auth.user.id
    );
    if (!rev) return null;
    applyAdaptiveRevisionOutcome(
      rev,
      Math.max(0, Math.min(100, accuracyPercent)),
      validRating,
      confNum
    );

    if (accuracyPercent < 50 || validRating === "AGAIN") {
      const tp = db.topicProgress.find(
        (p) => p.userId === auth.user.id && p.topicId === rev.topicId
      );
      if (tp) tp.status = "NEEDS_REVISION";
    }
    return rev;
  });

  if (!updated) return NextResponse.json({ error: "Revision schedule not found" }, { status: 404 });
  return NextResponse.json({ revision: updated });
}
