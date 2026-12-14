import { NextResponse } from "next/server";
import { readDbAsync } from "@/lib/db/store";
import { requireAuth, sanitizeUser } from "@/lib/auth/session";

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const db = await readDbAsync();
  const uid = auth.user.id;

  const exportPayload = {
    exportedAt: new Date().toISOString(),
    platform: "MPSC MASTER",
    profile: sanitizeUser(auth.user),
    consents: db.consents.find((c) => c.userId === uid) ?? null,
    goals: db.userGoals.filter((g) => g.userId === uid),
    studyPlans: db.studyPlans.filter((p) => p.userId === uid),
    studySessions: db.studySessions.filter((s) => s.userId === uid),
    topicProgress: db.topicProgress.filter((tp) => tp.userId === uid),
    revisionSchedules: db.revisionSchedules.filter((r) => r.userId === uid),
    testAttempts: db.testAttempts.filter((a) => a.userId === uid),
    mainsSubmissions: db.mainsSubmissions.filter((m) => m.userId === uid),
    bookmarks: db.bookmarks.filter((b) => b.userId === uid),
    studentNotes: db.studentNotes.filter((n) => n.userId === uid),
    flashcards: db.flashcards.filter((f) => f.userId === uid),
    aiMemory: db.aiMemory.filter((m) => m.userId === uid),
    subscriptions: db.subscriptions.filter((s) => s.userId === uid),
    payments: db.payments.filter((p) => p.userId === uid),
    supportTickets: db.supportTickets.filter((t) => t.userId === uid),
  };

  return new NextResponse(JSON.stringify(exportPayload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="mpsc-master-data-export-${uid}.json"`,
    },
  });
}
