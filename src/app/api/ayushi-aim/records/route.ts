import { NextResponse } from "next/server";
import { apiError, parseJsonBody } from "@/lib/api/response";
import { requireAyushiAccess } from "@/lib/auth/session";
import { mutateDbAsync, readDbAsync } from "@/lib/db/store";
import {
  createAyushiStudyRecord,
  listAyushiStudyRecords,
} from "@/services/ayushi-aim.service";
import { ayushiStudyRecordCreateSchema } from "@/validators/schemas";

export async function GET(req: Request) {
  const auth = await requireAyushiAccess();
  if (auth.error) return auth.error;

  const url = new URL(req.url);
  const date = url.searchParams.get("date") || undefined;
  const examId = url.searchParams.get("examId") || undefined;

  const db = await readDbAsync(true);
  return NextResponse.json(listAyushiStudyRecords(db, auth.user.id, { date, examId }));
}

export async function POST(req: Request) {
  const auth = await requireAyushiAccess();
  if (auth.error) return auth.error;

  const body = await parseJsonBody<Record<string, unknown>>(req);
  if (!body) {
    return apiError("INVALID_JSON", "Invalid JSON payload", 400);
  }

  const parsed = ayushiStudyRecordCreateSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message || "Invalid planned study record",
      400
    );
  }

  const outcome = await mutateDbAsync((db) =>
    createAyushiStudyRecord(db, auth.user.id, parsed.data)
  );
  if ("error" in outcome) {
    return apiError("CREATE_RECORD_ERROR", outcome.error, outcome.status);
  }
  return NextResponse.json(outcome, { status: outcome.idempotent ? 200 : 201 });
}
