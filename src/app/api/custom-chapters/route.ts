import { NextResponse } from "next/server";
import { apiError, parseJsonBody } from "@/lib/api/response";
import { requireAuth } from "@/lib/auth/session";
import { mutateDbAsync } from "@/lib/db/store";
import {
  createCustomChapterForUser,
  getSubjectAndChapterCatalogForUser,
} from "@/services/daily-task-planner.service";
import { customChapterSchema } from "@/validators/schemas";

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const body = await parseJsonBody<Record<string, unknown>>(req);
  if (!body) {
    return apiError("INVALID_JSON", "Invalid JSON payload", 400);
  }

  const parsed = customChapterSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message || "Invalid chapter name",
      400
    );
  }

  const outcome = await mutateDbAsync((db) => {
    const chapter = createCustomChapterForUser(db, auth.user.id, parsed.data);
    if (!chapter) return null;
    const catalog = getSubjectAndChapterCatalogForUser(db, auth.user.id);
    return { chapter, catalog };
  });

  if (!outcome) {
    return apiError("NOT_FOUND", "Parent subject not found", 404);
  }

  return NextResponse.json(outcome, { status: 201 });
}
