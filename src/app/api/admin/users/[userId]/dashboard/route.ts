import { NextResponse } from "next/server";
import { apiError } from "@/lib/api/response";
import { requireRole } from "@/lib/auth/session";
import { isProductionRealDbMode, readDbAsync } from "@/lib/db/store";
import { buildAdminStudentDashboardSnapshot } from "@/services/admin-student-dashboard.service";
import type { AyushiHistoryRangeMode } from "@/services/ayushi-aim-analytics.service";
import type { AyushiTopicStatus } from "@/types/domain";

export async function GET(
  req: Request,
  context: { params: Promise<{ userId: string }> }
) {
  const auth = await requireRole(["super_admin"]);
  if (auth.error) return auth.error;

  const { userId } = await context.params;
  const { searchParams } = new URL(req.url);
  const date = searchParams.get("date") || undefined;
  const rawRange = searchParams.get("historyRangeMode");
  const historyRangeMode: AyushiHistoryRangeMode =
    rawRange === "daily" || rawRange === "weekly" || rawRange === "monthly" || rawRange === "custom"
      ? rawRange
      : "weekly";
  const historyStartDate = searchParams.get("historyStartDate") || undefined;
  const historyEndDate = searchParams.get("historyEndDate") || undefined;
  const ayushiExamId = searchParams.get("ayushiExamId") || undefined;
  const ayushiSubjectId = searchParams.get("ayushiSubjectId") || undefined;
  const ayushiStatus = (searchParams.get("ayushiStatus") as AyushiTopicStatus | "ALL" | null) || undefined;

  const db = await readDbAsync(true);
  const snapshot = buildAdminStudentDashboardSnapshot(db, auth.user, userId, {
    date,
    historyRangeMode,
    historyStartDate,
    historyEndDate,
    ayushiExamId,
    ayushiSubjectId,
    ayushiStatus,
    includeDemoUsers: !isProductionRealDbMode(),
  });

  if ("error" in snapshot && snapshot.error) {
    return apiError("USER_NOT_FOUND", snapshot.error, snapshot.status ?? 404);
  }

  return NextResponse.json(snapshot);
}
