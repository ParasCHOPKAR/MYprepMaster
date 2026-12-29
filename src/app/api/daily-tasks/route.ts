import { NextResponse } from "next/server";
import { apiError, parseJsonBody } from "@/lib/api/response";
import { requireAuth } from "@/lib/auth/session";
import { mutateDbAsync, readDbAsync } from "@/lib/db/store";
import { getIstDateKey } from "@/lib/utils/ist-time";
import { loadStudentRoutineForUser } from "@/services/routine-persistence.service";
import {
  computeDailyTaskProgress,
  computeDayCapacitySummary,
  createDailyStudyTasksForUser,
  deleteDailyStudyTaskForUser,
  generateSuggestedDailyTasksForDate,
  getStudentDailySessions,
  getSubjectAndChapterCatalogForUser,
  setDailyPlanningModeForUser,
  updateDailyStudyTaskForUser,
} from "@/services/daily-task-planner.service";
import {
  dailyStudyTaskCreateSchema,
  dailyStudyTaskUpdateSchema,
} from "@/validators/schemas";

export async function GET(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const dateParam = searchParams.get("date");
  const targetDate =
    dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? dateParam : getIstDateKey();
  const scope = searchParams.get("scope") || "day"; // "day" | "all"
  const statusFilter = searchParams.get("status"); // "PENDING" | "IN_PROGRESS" | "COMPLETED"
  const subjectFilter = searchParams.get("subjectId");

  try {
    const [db, routineData] = await Promise.all([
      readDbAsync(),
      loadStudentRoutineForUser(auth.user.id),
    ]);

    const activeGoal = db.userGoals.find((g) => g.userId === auth.user.id && g.isActive);
    const catalog = getSubjectAndChapterCatalogForUser(db, auth.user.id);
    const sessionInfo = getStudentDailySessions(
      db,
      auth.user.id,
      targetDate,
      routineData.commitments
    );
    const capacity = computeDayCapacitySummary(
      db,
      auth.user.id,
      targetDate,
      routineData.commitments
    );
    const progress = computeDailyTaskProgress(
      db,
      auth.user.id,
      targetDate,
      routineData.commitments
    );

    const allUserTasks = (db.dailyStudyTasks || []).filter(
      (t) => t.userId === auth.user.id
    );
    let tasks =
      scope === "all"
        ? allUserTasks
        : allUserTasks.filter((t) => t.studyDate === targetDate);

    if (statusFilter && ["PENDING", "IN_PROGRESS", "COMPLETED"].includes(statusFilter)) {
      tasks = tasks.filter((t) => t.status === statusFilter);
    }
    if (subjectFilter && subjectFilter !== "ALL") {
      tasks = tasks.filter((t) => t.subjectId === subjectFilter);
    }

    return NextResponse.json({
      studyDate: targetDate,
      planningMode: activeGoal?.dailyPlanningMode || "CUSTOM_SELF",
      examType: activeGoal?.examGroup || "GROUP_B",
      tasks,
      allTasksCount: allUserTasks.length,
      catalog,
      sessions: sessionInfo.sessions,
      isWeeklyOffDay: sessionInfo.isWeeklyOffDay,
      capacity,
      progress,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to load daily study tasks";
    return apiError("DAILY_TASKS_LOAD_ERROR", msg, 500);
  }
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const body = await parseJsonBody<Record<string, unknown>>(req);
  if (!body) {
    return apiError("INVALID_JSON", "Invalid JSON payload", 400);
  }

  const action = String(body.action || "create");

  try {
    const routineData = await loadStudentRoutineForUser(auth.user.id);

    if (action === "set-planning-mode") {
      const mode = body.mode;
      if (mode !== "CUSTOM_SELF" && mode !== "MYPREPMASTER_SUGGESTIONS") {
        return apiError("VALIDATION_ERROR", "Valid planning mode required", 400);
      }
      await mutateDbAsync((db) => {
        setDailyPlanningModeForUser(db, auth.user.id, mode);
      });
      return NextResponse.json({ planningMode: mode });
    }

    if (action === "generate-suggestions") {
      const dateStr =
        typeof body.studyDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.studyDate)
          ? body.studyDate
          : getIstDateKey();

      const outcome = await mutateDbAsync((db) => {
        const res = generateSuggestedDailyTasksForDate(
          db,
          auth.user.id,
          dateStr,
          routineData.commitments
        );
        const progress = computeDailyTaskProgress(
          db,
          auth.user.id,
          dateStr,
          routineData.commitments
        );
        return { ...res, progress };
      });
      return NextResponse.json(outcome, { status: 201 });
    }

    // Create 1 or multiple custom topics under subject + chapter
    const parsed = dailyStudyTaskCreateSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message || "Invalid daily study task data",
        400
      );
    }

    if (!parsed.data.topicName && (!parsed.data.topics || parsed.data.topics.length === 0)) {
      return apiError(
        "VALIDATION_ERROR",
        "Please enter at least one topic name",
        400
      );
    }

    const outcome = await mutateDbAsync((db) => {
      const res = createDailyStudyTasksForUser(
        db,
        auth.user.id,
        {
          ...parsed.data,
          source: "SELF_CREATED",
        },
        routineData.commitments
      );
      const progress = computeDailyTaskProgress(
        db,
        auth.user.id,
        parsed.data.studyDate,
        routineData.commitments
      );
      return { ...res, progress };
    });

    return NextResponse.json(outcome, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to save daily task";
    return apiError("DAILY_TASKS_CREATE_ERROR", msg, 500);
  }
}

export async function PATCH(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const body = await parseJsonBody<Record<string, unknown>>(req);
  if (!body) {
    return apiError("INVALID_JSON", "Invalid JSON payload", 400);
  }

  const parsed = dailyStudyTaskUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message || "Invalid daily study task update",
      400
    );
  }

  try {
    const routineData = await loadStudentRoutineForUser(auth.user.id);
    const outcome = await mutateDbAsync((db) => {
      const updatedTask = updateDailyStudyTaskForUser(
        db,
        auth.user.id,
        parsed.data.id,
        parsed.data
      );
      if (!updatedTask) return null;
      const capacity = computeDayCapacitySummary(
        db,
        auth.user.id,
        updatedTask.studyDate,
        routineData.commitments
      );
      const progress = computeDailyTaskProgress(
        db,
        auth.user.id,
        updatedTask.studyDate,
        routineData.commitments
      );
      return { task: updatedTask, capacity, progress };
    });

    if (!outcome) {
      return apiError("NOT_FOUND", "Daily study task not found", 404);
    }

    return NextResponse.json(outcome);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to update daily task";
    return apiError("DAILY_TASKS_UPDATE_ERROR", msg, 500);
  }
}

export async function DELETE(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  const targetDate = searchParams.get("date") || getIstDateKey();

  if (!id) {
    return apiError("VALIDATION_ERROR", "Task id required", 400);
  }

  try {
    const routineData = await loadStudentRoutineForUser(auth.user.id);
    const outcome = await mutateDbAsync((db) => {
      const deleted = deleteDailyStudyTaskForUser(db, auth.user.id, id);
      if (!deleted) return null;
      const progress = computeDailyTaskProgress(
        db,
        auth.user.id,
        targetDate,
        routineData.commitments
      );
      const capacity = computeDayCapacitySummary(
        db,
        auth.user.id,
        targetDate,
        routineData.commitments
      );
      return { deleted: true, progress, capacity };
    });

    if (!outcome) {
      return apiError("NOT_FOUND", "Daily study task not found", 404);
    }
    return NextResponse.json(outcome);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to delete daily task";
    return apiError("DAILY_TASKS_DELETE_ERROR", msg, 500);
  }
}
