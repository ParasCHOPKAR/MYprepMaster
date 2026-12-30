import { NextResponse } from "next/server";
import { apiError, parseJsonBody } from "@/lib/api/response";
import { requireAyushiAccess } from "@/lib/auth/session";
import { mutateDbAsync, readDbAsync } from "@/lib/db/store";
import {
  getStudentAyushiExamsState,
  saveStudentAyushiExams,
} from "@/services/ayushi-aim.service";
import { ayushiSelectExamsSchema } from "@/validators/schemas";

export async function GET() {
  const auth = await requireAyushiAccess();
  if (auth.error) return auth.error;

  const db = await readDbAsync(true);
  return NextResponse.json(getStudentAyushiExamsState(db, auth.user.id));
}

export async function POST(req: Request) {
  const auth = await requireAyushiAccess();
  if (auth.error) return auth.error;

  const body = await parseJsonBody<Record<string, unknown>>(req);
  if (!body) {
    return apiError("INVALID_JSON", "Invalid JSON payload", 400);
  }

  const parsed = ayushiSelectExamsSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message || "Invalid examination selection",
      400
    );
  }

  const outcome = await mutateDbAsync((db) =>
    saveStudentAyushiExams(db, auth.user.id, parsed.data.selections)
  );
  if ("error" in outcome) {
    return apiError("EXAM_SELECTION_ERROR", outcome.error, outcome.status);
  }

  const latestDb = await readDbAsync(true);
  return NextResponse.json(getStudentAyushiExamsState(latestDb, auth.user.id));
}
