import { NextResponse } from "next/server";
import { apiError, parseJsonBody } from "@/lib/api/response";
import { requireAyushiAccess } from "@/lib/auth/session";
import { mutateDbAsync } from "@/lib/db/store";
import {
  deleteAyushiStudyRecord,
  updateAyushiStudyRecord,
} from "@/services/ayushi-aim.service";
import { ayushiStudyRecordUpdateSchema } from "@/validators/schemas";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ recordId: string }> }
) {
  const auth = await requireAyushiAccess();
  if (auth.error) return auth.error;

  const { recordId } = await context.params;
  const body = await parseJsonBody<Record<string, unknown>>(req);
  if (!body) {
    return apiError("INVALID_JSON", "Invalid JSON payload", 400);
  }

  const parsed = ayushiStudyRecordUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message || "Invalid update payload",
      400
    );
  }

  const outcome = await mutateDbAsync((db) =>
    updateAyushiStudyRecord(db, auth.user.id, recordId, parsed.data)
  );
  if ("error" in outcome) {
    return apiError("UPDATE_RECORD_ERROR", outcome.error, outcome.status);
  }
  return NextResponse.json(outcome);
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ recordId: string }> }
) {
  const auth = await requireAyushiAccess();
  if (auth.error) return auth.error;

  const { recordId } = await context.params;
  const outcome = await mutateDbAsync((db) =>
    deleteAyushiStudyRecord(db, auth.user.id, recordId)
  );
  if ("error" in outcome) {
    return apiError("DELETE_RECORD_ERROR", outcome.error, outcome.status);
  }
  return NextResponse.json(outcome);
}
