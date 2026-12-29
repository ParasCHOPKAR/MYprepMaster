import { NextResponse } from "next/server";
import { apiError, parseJsonBody } from "@/lib/api/response";
import { requireAuth } from "@/lib/auth/session";
import { mutateDbAsync, readDbAsync } from "@/lib/db/store";
import {
  createCustomSubjectForUser,
  getSubjectAndChapterCatalogForUser,
} from "@/services/daily-task-planner.service";
import { customSubjectSchema } from "@/validators/schemas";

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const db = await readDbAsync();
  const catalog = getSubjectAndChapterCatalogForUser(db, auth.user.id);
  return NextResponse.json({ catalog });
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const body = await parseJsonBody<Record<string, unknown>>(req);
  if (!body) {
    return apiError("INVALID_JSON", "Invalid JSON payload", 400);
  }

  const parsed = customSubjectSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message || "Invalid subject name",
      400
    );
  }

  const outcome = await mutateDbAsync((db) => {
    const subject = createCustomSubjectForUser(db, auth.user.id, parsed.data);
    const catalog = getSubjectAndChapterCatalogForUser(db, auth.user.id);
    return { subject, catalog };
  });

  return NextResponse.json(outcome, { status: 201 });
}
