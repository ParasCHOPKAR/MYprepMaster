import { NextResponse } from "next/server";
import { apiError } from "@/lib/api/response";
import { requireRole } from "@/lib/auth/session";
import { isProductionRealDbMode, readDbAsync } from "@/lib/db/store";
import { buildAdminStudentDashboardSnapshot } from "@/services/admin-student-dashboard.service";

export async function GET(
  req: Request,
  context: { params: Promise<{ userId: string }> }
) {
  const auth = await requireRole(["super_admin"]);
  if (auth.error) return auth.error;

  const { userId } = await context.params;
  const { searchParams } = new URL(req.url);
  const date = searchParams.get("date") || undefined;

  const db = await readDbAsync(true);
  const snapshot = buildAdminStudentDashboardSnapshot(db, auth.user, userId, {
    date,
    includeDemoUsers: !isProductionRealDbMode(),
  });

  if ("error" in snapshot && snapshot.error) {
    return apiError("USER_NOT_FOUND", snapshot.error, snapshot.status ?? 404);
  }

  return NextResponse.json(snapshot);
}
