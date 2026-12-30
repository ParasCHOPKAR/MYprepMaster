import type { DailyStudyTask, DailyTaskStatus, StudySession } from "@/types/domain";

export type CanonicalTaskWorkflowStatus =
  | "NOT_STARTED"
  | "IN_PROGRESS"
  | "LEARNING_COMPLETED"
  | "PRACTICE_COMPLETED"
  | "MASTERED";

export interface MutuallyExclusiveTaskCounts {
  total: number;
  completed: number;
  inProgress: number;
  pending: number;
  remaining: number;
  completionPct: number;
}

export type MutuallyExclusiveBucket = "COMPLETED" | "IN_PROGRESS" | "PENDING";

/**
 * Maps a DailyStudyTask status to one strictly mutually exclusive bucket.
 */
export function mapDailyTaskStatusToBucket(status: DailyTaskStatus): MutuallyExclusiveBucket {
  if (status === "COMPLETED") return "COMPLETED";
  if (status === "IN_PROGRESS") return "IN_PROGRESS";
  return "PENDING";
}

/**
 * Maps a guided StudySession/syllabus workflow status to one mutually exclusive bucket.
 * Reading notes alone ("LEARNING_COMPLETED") remains IN_PROGRESS until practice/explicit completion.
 */
export function mapGuidedWorkflowStatusToBucket(
  status: CanonicalTaskWorkflowStatus
): MutuallyExclusiveBucket {
  if (status === "PRACTICE_COMPLETED" || status === "MASTERED") return "COMPLETED";
  if (status === "IN_PROGRESS" || status === "LEARNING_COMPLETED") return "IN_PROGRESS";
  return "PENDING";
}

/**
 * Canonical mutually exclusive calculator guaranteeing:
 * - total === completed + inProgress + pending
 * - remaining === inProgress + pending
 * - completionPct === (total > 0 ? Math.round((completed / total) * 1000) / 10 : 0)
 */
export function summarizeMutuallyExclusiveBuckets(
  buckets: MutuallyExclusiveBucket[]
): MutuallyExclusiveTaskCounts {
  let completed = 0;
  let inProgress = 0;
  let pending = 0;

  for (const b of buckets) {
    if (b === "COMPLETED") completed += 1;
    else if (b === "IN_PROGRESS") inProgress += 1;
    else pending += 1;
  }

  const total = completed + inProgress + pending;
  const remaining = inProgress + pending;
  const completionPct =
    total > 0 ? Math.round((completed / total) * 1000) / 10 : 0;

  return {
    total,
    completed,
    inProgress,
    pending,
    remaining,
    completionPct,
  };
}

/**
 * Summarizes DailyStudyTasks with mutually exclusive Completed / In Progress / Pending counts.
 */
export function summarizeDailyStudyTaskBuckets(
  tasks: DailyStudyTask[]
): MutuallyExclusiveTaskCounts {
  return summarizeMutuallyExclusiveBuckets(
    tasks.map((t) => mapDailyTaskStatusToBucket(t.status))
  );
}

/**
 * Combined Overview / Today progress across custom DailyStudyTasks and guided syllabus blocks.
 * Never double-counts in-progress tasks as pending, and never counts lesson-opening alone as completed.
 */
export function summarizeCombinedTodayTasks(
  dailyTasks: DailyStudyTask[],
  guidedTasks: Array<{ status: CanonicalTaskWorkflowStatus }>
): MutuallyExclusiveTaskCounts {
  const buckets: MutuallyExclusiveBucket[] = [
    ...dailyTasks.map((t) => mapDailyTaskStatusToBucket(t.status)),
    ...guidedTasks.map((g) => mapGuidedWorkflowStatusToBucket(g.status)),
  ];
  return summarizeMutuallyExclusiveBuckets(buckets);
}

/**
 * Computes actual studied minutes for a StudySession without inflating unstarted planned durations.
 */
export function getSessionActualStudiedMinutes(s: StudySession): number {
  if (s.status === "COMPLETED") return Math.max(0, s.actualMinutes || s.scheduledMinutes);
  return s.actualMinutes > 0 ? s.actualMinutes : 0;
}
