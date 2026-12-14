import { NextResponse } from "next/server";
import { apiError, parseJsonBody } from "@/lib/api/response";
import { mutateDbAsync, readDbAsync } from "@/lib/db/store";
import { requireAuth } from "@/lib/auth/session";
import { generateId } from "@/lib/auth/crypto";

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const db = await readDbAsync();
  const subjectMap = new Map(db.subjects.map((s) => [s.id, s.nameEn]));
  const topicMap = new Map(db.topics.map((t) => [t.id, t.titleEn]));
  const mistakes = (db.mistakeLogs || [])
    .filter((m) => m.userId === auth.user.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((m) => ({
      ...m,
      subjectName: subjectMap.get(m.subjectId) || "General Studies",
      topicName: m.topicId ? topicMap.get(m.topicId) : undefined,
    }));

  return NextResponse.json({ mistakes, subjects: db.subjects.filter((s) => s.status === "PUBLISHED") });
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const body = await parseJsonBody<Record<string, unknown>>(req);
  if (!body) return apiError("INVALID_JSON", "Invalid JSON payload", 400);
  const { subjectId, topicId, questionText, wrongAnswer, correctAnswer, reason } = body;
  if (!questionText || !reason) {
    return NextResponse.json({ error: "Question and mistake reason are required" }, { status: 400 });
  }

  const entry = await mutateDbAsync((db) => {
    if (!Array.isArray(db.mistakeLogs)) db.mistakeLogs = [];
    const created = {
      id: generateId("err"),
      userId: auth.user.id,
      subjectId: typeof subjectId === "string" ? subjectId : "sub_pol",
      topicId: typeof topicId === "string" ? topicId : undefined,
      questionText: String(questionText).trim(),
      wrongAnswer: String(wrongAnswer || "").trim(),
      correctAnswer: String(correctAnswer || "").trim(),
      reason: String(reason).trim(),
      resolved: false,
      createdAt: new Date().toISOString(),
    };
    db.mistakeLogs.unshift(created);
    return created;
  });

  return NextResponse.json({ mistake: entry }, { status: 201 });
}

export async function PATCH(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const body = await parseJsonBody<{ id?: string; resolved?: boolean }>(req);
  if (!body) return apiError("INVALID_JSON", "Invalid JSON payload", 400);
  const { id, resolved } = body;
  const updated = await mutateDbAsync((db) => {
    const item = (db.mistakeLogs || []).find((m) => m.id === id && m.userId === auth.user.id);
    if (!item) return null;
    item.resolved = Boolean(resolved);
    return item;
  });

  if (!updated) return NextResponse.json({ error: "Mistake record not found" }, { status: 404 });
  return NextResponse.json({ mistake: updated });
}

export async function DELETE(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  await mutateDbAsync((db) => {
    db.mistakeLogs = (db.mistakeLogs || []).filter(
      (m) => !(m.id === id && m.userId === auth.user.id)
    );
  });

  return NextResponse.json({ ok: true });
}
