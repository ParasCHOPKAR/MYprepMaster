import { NextResponse } from "next/server";
import { readDbAsync } from "@/lib/db/store";
import { requireAuth } from "@/lib/auth/session";
import { hasPlanFeature } from "@/lib/permissions/entitlements";

export async function GET(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  if (!hasPlanFeature(auth.user, "PYQ_LIBRARY")) {
    return NextResponse.json(
      { error: "Complete PYQ Archive requires the PRO plan." },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(req.url);
  const year = searchParams.get("year");
  const subjectId = searchParams.get("subjectId");
  const examGroup = searchParams.get("examGroup");
  const q = searchParams.get("q")?.toLowerCase().trim();

  const db = await readDbAsync();
  let pyqs = db.questions.filter(
    (item) => item.publicationStatus === "PUBLISHED" && item.sourceType === "OFFICIAL_PYQ"
  );

  const years = Array.from(
    new Set(pyqs.map((p) => p.year).filter((y): y is number => Boolean(y)))
  ).sort((a, b) => b - a);

  if (year && year !== "ALL") pyqs = pyqs.filter((p) => String(p.year) === year);
  if (subjectId && subjectId !== "ALL") pyqs = pyqs.filter((p) => p.subjectId === subjectId);
  if (examGroup && examGroup !== "ALL") {
    pyqs = pyqs.filter((p) => p.examGroup === examGroup || p.examGroup === "BOTH");
  }
  if (q) {
    pyqs = pyqs.filter(
      (p) =>
        p.textEn.toLowerCase().includes(q) ||
        p.textMr.toLowerCase().includes(q) ||
        (p.paperName || "").toLowerCase().includes(q)
    );
  }

  const subjectDistribution = db.subjects
    .map((sub) => ({
      subjectId: sub.id,
      nameEn: sub.nameEn,
      count: db.questions.filter(
        (x) =>
          x.publicationStatus === "PUBLISHED" &&
          x.sourceType === "OFFICIAL_PYQ" &&
          x.subjectId === sub.id
      ).length,
    }))
    .filter((s) => s.count > 0);

  return NextResponse.json({
    pyqs,
    years,
    subjects: db.subjects,
    subjectDistribution,
  });
}
