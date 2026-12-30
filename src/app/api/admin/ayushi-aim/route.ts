import { NextResponse } from "next/server";
import { apiError, parseJsonBody } from "@/lib/api/response";
import { requireRole } from "@/lib/auth/session";
import { mutateDbAsync, readDbAsync } from "@/lib/db/store";
import {
  executeAdminAyushiAction,
  getAdminAyushiPayload,
} from "@/services/ayushi-aim.service";
import { ayushiAdminActionSchema } from "@/validators/schemas";

export async function GET() {
  const auth = await requireRole(["super_admin", "content_editor"]);
  if (auth.error) return auth.error;

  const db = await readDbAsync(true);
  return NextResponse.json(getAdminAyushiPayload(db));
}

export async function POST(req: Request) {
  const auth = await requireRole(["super_admin", "content_editor"]);
  if (auth.error) return auth.error;

  const body = await parseJsonBody<Record<string, unknown>>(req);
  if (!body) {
    return apiError("INVALID_JSON", "Invalid JSON payload", 400);
  }

  const parsed = ayushiAdminActionSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message || "Invalid Ayushi Aim admin payload",
      400
    );
  }

  const outcome = await mutateDbAsync((db) =>
    executeAdminAyushiAction(db, auth.user, parsed.data)
  );
  if ("error" in outcome && outcome.error) {
    return apiError("ADMIN_AYUSHI_ERROR", outcome.error, outcome.status || 400);
  }
  const updated = await readDbAsync(true);
  return NextResponse.json({
    ...outcome,
    catalog: getAdminAyushiPayload(updated),
  });
}
