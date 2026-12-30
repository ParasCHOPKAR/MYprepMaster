import { NextResponse } from "next/server";
import { requireAyushiAccess } from "@/lib/auth/session";
import { readDbAsync } from "@/lib/db/store";
import { getStudentAyushiExamsState } from "@/services/ayushi-aim.service";
import { getAyushiDailyDashboard } from "@/services/ayushi-aim-analytics.service";

export async function GET(req: Request) {
  const auth = await requireAyushiAccess();
  if (auth.error) return auth.error;

  const url = new URL(req.url);
  const date = url.searchParams.get("date") || undefined;
  const examId = url.searchParams.get("examId") || undefined;

  const db = await readDbAsync(true);
  const examsState = getStudentAyushiExamsState(db, auth.user.id);
  const dashboard = getAyushiDailyDashboard(db, auth.user.id, { date, examId });

  return NextResponse.json({
    ...dashboard,
    examsState,
  });
}
