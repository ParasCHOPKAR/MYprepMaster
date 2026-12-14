import { NextResponse } from "next/server";
import { readDbAsync } from "@/lib/db/store";
import { requireRole } from "@/lib/auth/session";
import { computeAdminProductAnalytics } from "@/services/analytics.service";

export async function GET() {
  const auth = await requireRole(["super_admin", "content_editor", "ai_reviewer"]);
  if (auth.error) return auth.error;

  const db = await readDbAsync();
  const students = db.users.filter((u) => u.role === "student" && u.status !== "deleted");
  const totalRevenueInr = db.payments
    .filter((p) => p.status === "PAID")
    .reduce((acc, p) => acc + p.amountInr, 0);

  const productAnalytics = computeAdminProductAnalytics(db);

  return NextResponse.json({
    metrics: {
      totalStudents: students.length,
      activeStudents: students.filter((s) => s.status === "active").length,
      publishedSyllabusVersions: db.syllabusVersions.filter(
        (v) => v.publicationStatus === "PUBLISHED"
      ).length,
      totalSubjects: db.subjects.length,
      totalTopics: db.topics.length,
      totalQuestions: db.questions.length,
      totalTests: db.tests.length,
      publishedResources: db.resources.filter((r) => r.publicationStatus === "PUBLISHED")
        .length,
      activeSubscriptions: db.subscriptions.filter((s) => s.status === "ACTIVE").length,
      pendingAiReviews: db.aiContentReviews.filter(
        (r) => r.status === "GENERATED" || r.status === "UNDER_REVIEW"
      ).length,
      openSupportTickets: productAnalytics.operations.openSupportTickets,
      totalRevenueInr,
    },
    productAnalytics,
    featureFlags: db.featureFlags,
    recentAuditLogs: db.auditLogs.slice(0, 12),
  });
}
