import { NextResponse } from "next/server";
import { apiError, parseJsonBody } from "@/lib/api/response";
import { requireAyushiAccess } from "@/lib/auth/session";
import { mutateDbAsync, readDbAsync } from "@/lib/db/store";
import {
  executeAyushiTimerAction,
  getActiveAyushiTimerForUser,
} from "@/services/ayushi-aim.service";
import { ayushiTimerActionSchema } from "@/validators/schemas";

export async function GET() {
  const auth = await requireAyushiAccess();
  if (auth.error) return auth.error;

  const db = await readDbAsync(true);
  return NextResponse.json({
    activeTimer: getActiveAyushiTimerForUser(db, auth.user.id),
  });
}

export async function POST(req: Request) {
  const auth = await requireAyushiAccess();
  if (auth.error) return auth.error;

  const body = await parseJsonBody<Record<string, unknown>>(req);
  if (!body) {
    return apiError("INVALID_JSON", "Invalid JSON payload", 400);
  }

  const parsed = ayushiTimerActionSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message || "Invalid timer payload",
      400
    );
  }

  const outcome = await mutateDbAsync((db) =>
    executeAyushiTimerAction(db, auth.user.id, parsed.data)
  );
  if ("error" in outcome && outcome.error) {
    return apiError("TIMER_ACTION_ERROR", outcome.error, outcome.status || 400);
  }
  return NextResponse.json(outcome);
}
