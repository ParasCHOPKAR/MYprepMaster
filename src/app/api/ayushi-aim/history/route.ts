import { NextResponse } from "next/server";
import { apiError, parseJsonBody } from "@/lib/api/response";
import { requireAyushiAccess } from "@/lib/auth/session";
import { mutateDbAsync, readDbAsync } from "@/lib/db/store";
import {
  type AyushiHistoryRangeMode,
  deleteAyushiSessionLog,
  getAyushiStudyHistory,
  updateAyushiSessionLog,
} from "@/services/ayushi-aim-analytics.service";
import type { AyushiTopicStatus } from "@/types/domain";
import { ayushiSessionLogUpdateSchema } from "@/validators/schemas";

export async function GET(req: Request) {
  const auth = await requireAyushiAccess();
  if (auth.error) return auth.error;

  const url = new URL(req.url);
  const rangeMode = (url.searchParams.get("rangeMode") || "weekly") as AyushiHistoryRangeMode;
  const date = url.searchParams.get("date") || undefined;
  const startDate = url.searchParams.get("startDate") || undefined;
  const endDate = url.searchParams.get("endDate") || undefined;
  const examId = url.searchParams.get("examId") || undefined;
  const subjectId = url.searchParams.get("subjectId") || undefined;
  const status = (url.searchParams.get("status") || "ALL") as AyushiTopicStatus | "ALL";

  const db = await readDbAsync(true);
  return NextResponse.json(
    getAyushiStudyHistory(db, auth.user.id, {
      rangeMode,
      date,
      startDate,
      endDate,
      examId,
      subjectId,
      status,
    })
  );
}

export async function PATCH(req: Request) {
  const auth = await requireAyushiAccess();
  if (auth.error) return auth.error;

  const body = await parseJsonBody<Record<string, unknown>>(req);
  if (!body) return apiError("INVALID_JSON", "Invalid JSON payload", 400);

  const parsed = ayushiSessionLogUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message || "Invalid session log update",
      400
    );
  }

  const outcome = await mutateDbAsync((db) =>
    updateAyushiSessionLog(db, auth.user.id, parsed.data)
  );
  if ("error" in outcome && outcome.error) {
    return apiError("HISTORY_UPDATE_ERROR", outcome.error, outcome.status || 400);
  }
  return NextResponse.json(outcome);
}

export async function DELETE(req: Request) {
  const auth = await requireAyushiAccess();
  if (auth.error) return auth.error;

  const url = new URL(req.url);
  const logId = url.searchParams.get("logId");
  if (!logId) return apiError("VALIDATION_ERROR", "logId query param required", 400);

  const outcome = await mutateDbAsync((db) =>
    deleteAyushiSessionLog(db, auth.user.id, logId)
  );
  if ("error" in outcome) {
    return apiError("HISTORY_DELETE_ERROR", outcome.error, outcome.status);
  }
  return NextResponse.json(outcome);
}
