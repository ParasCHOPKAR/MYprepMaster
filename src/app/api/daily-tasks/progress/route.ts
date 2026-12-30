import { NextResponse } from "next/server";
import { apiError } from "@/lib/api/response";
import { requireAuth } from "@/lib/auth/session";
import { readDbAsync } from "@/lib/db/store";
import { getIstDateKey } from "@/lib/utils/ist-time";
import { loadStudentRoutineForUser } from "@/services/routine-persistence.service";
import { computeDailyTaskProgress } from "@/services/daily-task-planner.service";

export async function GET(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const dateParam = searchParams.get("date");
  const targetDate =
    dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? dateParam : getIstDateKey();

  try {
    const [db, routineData] = await Promise.all([
      readDbAsync(),
      loadStudentRoutineForUser(auth.user.id),
    ]);
    const progress = computeDailyTaskProgress(
      db,
      auth.user.id,
      targetDate,
      routineData.hasSavedRoutine ? routineData.commitments : []
    );
    return NextResponse.json({ progress });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to load task progress";
    return apiError("DAILY_PROGRESS_ERROR", msg, 500);
  }
}
