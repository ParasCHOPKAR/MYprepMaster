import { NextResponse } from "next/server";
import { apiError, parseJsonBody } from "@/lib/api/response";
import { mutateDbAsync, readDbAsync } from "@/lib/db/store";
import { requireAuth } from "@/lib/auth/session";
import { generateId } from "@/lib/auth/crypto";
import { computeStudentAnalytics } from "@/services/analytics.service";
import { getStudentCommandCentre } from "@/services/command-centre.service";
import { adaptPlanOnEarlyCompletion } from "@/services/planner.service";
import { scheduleInitialRevision } from "@/services/revision.service";
import { reconcileActivePlanMetrics } from "@/services/study-sync.service";
import type { TopicMasteryStatus } from "@/types/domain";

const ALLOWED_STATUSES: TopicMasteryStatus[] = [
  "NOT_STARTED",
  "IN_PROGRESS",
  "LEARNING_COMPLETED",
  "PRACTICE_COMPLETED",
  "REVISED",
  "MASTERED",
  "COMPLETED",
  "NEEDS_REVISION",
];

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const db = await readDbAsync();
  const analytics = computeStudentAnalytics(db, auth.user.id);
  const commandCentre = getStudentCommandCentre(db, auth.user.id);
  const progressList = db.topicProgress.filter((tp) => tp.userId === auth.user.id);

  return NextResponse.json({ analytics, commandCentre, progressList });
}

export async function PATCH(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const body = await parseJsonBody<{ topicId?: string; status?: TopicMasteryStatus; addMinutes?: number }>(req);
  if (!body) return apiError("INVALID_JSON", "Invalid JSON payload", 400);
  const { topicId, status, addMinutes = 0 } = body;
  if (!topicId || !status || !ALLOWED_STATUSES.includes(status)) {
    return NextResponse.json({ error: "Invalid topicId or status" }, { status: 400 });
  }
  const safeAddMinutes = Math.max(0, Number(addMinutes) || 0);

  const isDone =
    status === "COMPLETED" ||
    status === "PRACTICE_COMPLETED" ||
    status === "REVISED" ||
    status === "MASTERED";

  const result = await mutateDbAsync((db) => {
    const topic = db.topics.find((t) => t.id === topicId);
    if (!topic) return { error: "Topic not found", status: 404 };

    let prog = db.topicProgress.find(
      (tp) => tp.userId === auth.user.id && tp.topicId === topicId
    );
    const nowIso = new Date().toISOString();

    if (!prog) {
      prog = {
        id: generateId("tp"),
        userId: auth.user.id,
        topicId: topic.id,
        chapterId: topic.chapterId,
        subjectId: topic.subjectId,
        status,
        timeSpentMinutes: safeAddMinutes,
        lastActivityAt: nowIso,
        completedAt: isDone ? nowIso : undefined,
      };
      db.topicProgress.push(prog);
    } else {
      prog.status = status;
      prog.timeSpentMinutes += safeAddMinutes;
      prog.lastActivityAt = nowIso;
      if (isDone) {
        prog.completedAt = nowIso;
      }
    }

    if (isDone || status === "NEEDS_REVISION") {
      scheduleInitialRevision(db, auth.user.id, topicId);
    }
    if (isDone) {
      adaptPlanOnEarlyCompletion(db, auth.user.id, topicId);
    }
    reconcileActivePlanMetrics(db, auth.user.id);

    return { progress: prog };
  });

  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json(result);
}
