import { NextResponse } from "next/server";
import { apiError, parseJsonBody } from "@/lib/api/response";
import { requireAuth } from "@/lib/auth/session";
import { mutateDbAsync } from "@/lib/db/store";
import { loadStudentRoutineForUser } from "@/services/routine-persistence.service";
import {
  computeDailyTaskProgress,
  computeDayCapacitySummary,
  deleteDailyStudyTaskForUser,
  updateDailyStudyTaskForUser,
} from "@/services/daily-task-planner.service";
import { syncDailyTaskCompletionToHistory } from "@/services/study-sync.service";
import { dailyStudyTaskUpdateSchema } from "@/validators/schemas";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ taskId: string }> }
) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { taskId } = await context.params;
  const body = await parseJsonBody<Record<string, unknown>>(req);
  if (!body) {
    return apiError("INVALID_JSON", "Invalid JSON payload", 400);
  }

  const parsed = dailyStudyTaskUpdateSchema.safeParse({ ...body, id: taskId });
  if (!parsed.success) {
    return apiError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message || "Invalid task update data",
      400
    );
  }

  try {
    const routineData = await loadStudentRoutineForUser(auth.user.id);
    const outcome = await mutateDbAsync((db) => {
      const existing = (db.dailyStudyTasks || []).find(
        (t) => t.id === taskId && t.userId === auth.user.id
      );
      const previousStatus = existing?.status || "PENDING";
      const updated = updateDailyStudyTaskForUser(
        db,
        auth.user.id,
        taskId,
        parsed.data
      );
      if (!updated) return null;
      if (parsed.data.status !== undefined) {
        syncDailyTaskCompletionToHistory(db, auth.user.id, updated, previousStatus);
      }
      return {
        task: updated,
        capacity: computeDayCapacitySummary(
          db,
          auth.user.id,
          updated.studyDate,
          routineData.commitments
        ),
        progress: computeDailyTaskProgress(
          db,
          auth.user.id,
          updated.studyDate,
          routineData.commitments
        ),
      };
    });

    if (!outcome) {
      return apiError("NOT_FOUND", "Daily study task not found", 404);
    }
    return NextResponse.json(outcome);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to update task";
    return apiError("DAILY_TASK_PATCH_ERROR", msg, 500);
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ taskId: string }> }
) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { taskId } = await context.params;

  try {
    const deleted = await mutateDbAsync((db) =>
      deleteDailyStudyTaskForUser(db, auth.user.id, taskId)
    );
    if (!deleted) {
      return apiError("NOT_FOUND", "Daily study task not found", 404);
    }
    return NextResponse.json({ deleted: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to delete task";
    return apiError("DAILY_TASK_DELETE_ERROR", msg, 500);
  }
}
