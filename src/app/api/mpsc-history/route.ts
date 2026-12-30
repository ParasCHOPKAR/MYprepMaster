import { NextResponse } from "next/server";
import { apiError, parseJsonBody } from "@/lib/api/response";
import { requireMpscAccess } from "@/lib/auth/session";
import { mutateDbAsync, readDbAsync } from "@/lib/db/store";
import {
  deleteMpscHistoryTimeEntry,
  getMpscStudyHistory,
  type MpscHistoryRangeMode,
  updateMpscHistoryRecordRow,
  updateMpscHistoryTimeEntry,
} from "@/services/mpsc-history.service";
import { mpscHistoryPatchSchema } from "@/validators/schemas";

export async function GET(req: Request) {
  const auth = await requireMpscAccess();
  if (auth.error) return auth.error;

  const url = new URL(req.url);
  const rangeMode = (url.searchParams.get("rangeMode") || "weekly") as MpscHistoryRangeMode;
  const date = url.searchParams.get("date") || undefined;
  const startDate = url.searchParams.get("startDate") || undefined;
  const endDate = url.searchParams.get("endDate") || undefined;
  const subjectId = url.searchParams.get("subjectId") || undefined;
  const status = url.searchParams.get("status") || undefined;

  const db = await readDbAsync(true);
  return NextResponse.json(
    getMpscStudyHistory(db, auth.user.id, {
      rangeMode,
      date,
      startDate,
      endDate,
      subjectId,
      status,
    })
  );
}

export async function PATCH(req: Request) {
  const auth = await requireMpscAccess();
  if (auth.error) return auth.error;

  const body = await parseJsonBody<Record<string, unknown>>(req);
  if (!body) return apiError("INVALID_JSON", "Invalid JSON payload", 400);

  const parsed = mpscHistoryPatchSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message || "Invalid MPSC study history update",
      400
    );
  }

  const outcome = await mutateDbAsync((db) => {
    if (parsed.data.kind === "TIME_ENTRY") {
      return updateMpscHistoryTimeEntry(db, auth.user.id, {
        entryId: parsed.data.entryId,
        durationMinutes: parsed.data.durationMinutes,
        notes: parsed.data.notes,
      });
    }
    return updateMpscHistoryRecordRow(db, auth.user.id, parsed.data);
  });

  if ("error" in outcome && outcome.error) {
    return apiError("MPSC_HISTORY_UPDATE_ERROR", outcome.error, outcome.status || 400);
  }
  return NextResponse.json(outcome);
}

export async function DELETE(req: Request) {
  const auth = await requireMpscAccess();
  if (auth.error) return auth.error;

  const url = new URL(req.url);
  const entryId = url.searchParams.get("entryId");
  if (!entryId) return apiError("VALIDATION_ERROR", "entryId query param required", 400);

  const outcome = await mutateDbAsync((db) =>
    deleteMpscHistoryTimeEntry(db, auth.user.id, entryId)
  );
  if ("error" in outcome && outcome.error) {
    return apiError("MPSC_HISTORY_DELETE_ERROR", outcome.error, outcome.status || 400);
  }
  return NextResponse.json(outcome);
}
