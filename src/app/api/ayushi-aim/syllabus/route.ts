import { NextResponse } from "next/server";
import { apiError, parseJsonBody } from "@/lib/api/response";
import { requireAyushiAccess } from "@/lib/auth/session";
import { mutateDbAsync, readDbAsync } from "@/lib/db/store";
import {
  executeStudentSyllabusAction,
  getStudentAyushiSyllabus,
} from "@/services/ayushi-aim.service";
import { ayushiCreateCustomHierarchySchema } from "@/validators/schemas";

export async function GET(req: Request) {
  const auth = await requireAyushiAccess();
  if (auth.error) return auth.error;

  const url = new URL(req.url);
  const examId = url.searchParams.get("examId");
  const variantId = url.searchParams.get("variantId");

  const db = await readDbAsync(true);
  return NextResponse.json(getStudentAyushiSyllabus(db, auth.user.id, examId, variantId));
}

export async function POST(req: Request) {
  const auth = await requireAyushiAccess();
  if (auth.error) return auth.error;

  const body = await parseJsonBody<Record<string, unknown>>(req);
  if (!body) {
    return apiError("INVALID_JSON", "Invalid JSON payload", 400);
  }

  const parsed = ayushiCreateCustomHierarchySchema.safeParse(body);
  if (!parsed.success) {
    return apiError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message || "Invalid syllabus action payload",
      400
    );
  }

  const outcome = await mutateDbAsync((db) =>
    executeStudentSyllabusAction(db, auth.user.id, parsed.data)
  );
  if ("error" in outcome && outcome.error) {
    return apiError("SYLLABUS_ACTION_ERROR", outcome.error, outcome.status || 400);
  }
  return NextResponse.json(outcome);
}
