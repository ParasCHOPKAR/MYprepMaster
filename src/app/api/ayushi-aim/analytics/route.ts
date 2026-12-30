import { NextResponse } from "next/server";
import { requireAyushiAccess } from "@/lib/auth/session";
import { readDbAsync } from "@/lib/db/store";
import { getAyushiAnalyticsReport } from "@/services/ayushi-aim-analytics.service";

export async function GET(req: Request) {
  const auth = await requireAyushiAccess();
  if (auth.error) return auth.error;

  const url = new URL(req.url);
  const startDate = url.searchParams.get("startDate") || undefined;
  const endDate = url.searchParams.get("endDate") || undefined;
  const examId = url.searchParams.get("examId") || undefined;

  const db = await readDbAsync(true);
  return NextResponse.json(
    getAyushiAnalyticsReport(db, auth.user.id, {
      startDate,
      endDate,
      examId,
    })
  );
}
