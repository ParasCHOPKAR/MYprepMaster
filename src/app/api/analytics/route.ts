import { NextResponse } from "next/server";
import { readDbAsync } from "@/lib/db/store";
import { requireAuth } from "@/lib/auth/session";
import { computeStudentAnalytics } from "@/services/analytics.service";
import { getStudentCommandCentre } from "@/services/command-centre.service";
import { hasPlanFeature } from "@/lib/permissions/entitlements";

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  if (!hasPlanFeature(auth.user, "ADVANCED_ANALYTICS")) {
    return NextResponse.json(
      { error: "Advanced performance analytics require the PRO plan." },
      { status: 403 }
    );
  }

  const db = await readDbAsync();
  const analytics = computeStudentAnalytics(db, auth.user.id);
  const commandCentre = getStudentCommandCentre(db, auth.user.id);
  return NextResponse.json({ analytics, commandCentre });
}
