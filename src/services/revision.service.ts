import { generateId } from "@/lib/auth/crypto";
import { addDaysIso, todayIsoDate } from "@/lib/utils/format";
import type { DatabaseSchema, RecallRating, RevisionSchedule } from "@/types/domain";

export const REVISION_INTERVALS = [1, 3, 7, 15, 30, 60];

export function scheduleInitialRevision(
  db: DatabaseSchema,
  userId: string,
  topicId: string,
  sourceType: "TOPIC" | "QUESTION" | "NOTE" | "FLASHCARD" = "TOPIC",
  sourceRefId?: string
) {
  const existing = db.revisionSchedules.find(
    (r) => r.userId === userId && r.topicId === topicId && (r.sourceType ?? "TOPIC") === sourceType
  );
  const tomorrow = addDaysIso(todayIsoDate(), REVISION_INTERVALS[0]);

  if (!existing) {
    db.revisionSchedules.push({
      id: generateId("rev"),
      userId,
      topicId,
      sourceType,
      sourceRefId,
      stageIndex: 0,
      intervalDays: REVISION_INTERVALS[0],
      nextDueDate: tomorrow,
      reviewHistory: [],
      status: "UPCOMING",
    });
  }
}

export function applyAdaptiveRevisionOutcome(
  rev: RevisionSchedule,
  accuracyPercent: number,
  recallRating?: RecallRating,
  confidence = 3
): RevisionSchedule {
  const today = todayIsoDate();
  const effectiveRating: RecallRating =
    recallRating ||
    (accuracyPercent >= 88
      ? "EASY"
      : accuracyPercent >= 70
      ? "GOOD"
      : accuracyPercent >= 50
      ? "HARD"
      : "AGAIN");

  let nextStage = rev.stageIndex;
  let nextInterval = rev.intervalDays;

  if (effectiveRating === "EASY" || (accuracyPercent >= 85 && effectiveRating === "GOOD")) {
    const step = effectiveRating === "EASY" ? 2 : 1;
    nextStage = Math.min(REVISION_INTERVALS.length - 1, rev.stageIndex + step);
    nextInterval = Math.round(REVISION_INTERVALS[nextStage] * (confidence >= 4 ? 1.15 : 1.0));
  } else if (effectiveRating === "GOOD") {
    nextStage = Math.min(REVISION_INTERVALS.length - 1, rev.stageIndex + 1);
    nextInterval = REVISION_INTERVALS[nextStage];
  } else if (effectiveRating === "HARD") {
    nextStage = Math.max(0, rev.stageIndex);
    nextInterval = Math.max(1, Math.round(REVISION_INTERVALS[nextStage] * 0.75));
  } else {
    nextStage = 0;
    nextInterval = 1;
  }

  const reviewedAt = new Date().toISOString();
  rev.stageIndex = nextStage;
  rev.intervalDays = nextInterval;
  rev.lastAccuracy = accuracyPercent;
  rev.lastRecallRating = effectiveRating;
  rev.lastConfidence = confidence;
  rev.lastReviewedAt = reviewedAt;
  rev.nextDueDate = addDaysIso(today, nextInterval);
  rev.status =
    accuracyPercent >= 80 && nextStage === REVISION_INTERVALS.length - 1 && effectiveRating !== "AGAIN"
      ? "COMPLETED"
      : "UPCOMING";

  if (!Array.isArray(rev.reviewHistory)) rev.reviewHistory = [];
  rev.reviewHistory.unshift({
    reviewedAt,
    recallRating: effectiveRating,
    confidence,
    accuracyPercent,
    nextIntervalDays: nextInterval,
  });
  rev.reviewHistory = rev.reviewHistory.slice(0, 20);

  return rev;
}
