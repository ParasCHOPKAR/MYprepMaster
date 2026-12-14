import { NextResponse } from "next/server";
import { apiError, parseJsonBody } from "@/lib/api/response";
import { mutateDbAsync, readDbAsync } from "@/lib/db/store";
import { requireAuth } from "@/lib/auth/session";
import { generateId } from "@/lib/auth/crypto";
import { noteSchema } from "@/validators/schemas";

export async function GET(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const subjectId = searchParams.get("subjectId");
  const q = searchParams.get("q")?.toLowerCase().trim();

  const db = await readDbAsync();
  let notes = db.studentNotes.filter((n) => n.userId === auth.user.id);
  if (subjectId && subjectId !== "ALL") notes = notes.filter((n) => n.subjectId === subjectId);
  if (q) {
    notes = notes.filter(
      (n) => n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q)
    );
  }
  notes = notes.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return NextResponse.json({ notes, subjects: db.subjects });
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const body = await parseJsonBody<Record<string, unknown>>(req);
  if (!body) return apiError("INVALID_JSON", "Invalid JSON payload", 400);
  const parsed = noteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid note" },
      { status: 400 }
    );
  }

  const note = await mutateDbAsync((db) => {
    const created = {
      id: generateId("note"),
      userId: auth.user.id,
      ...parsed.data,
      updatedAt: new Date().toISOString(),
    };
    db.studentNotes.unshift(created);
    return created;
  });

  return NextResponse.json({ note }, { status: 201 });
}

export async function PATCH(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const body = await parseJsonBody<{
    id?: string;
    title?: string;
    content?: string;
    language?: "EN" | "HI" | "MR" | "BOTH";
  }>(req);
  if (!body) return apiError("INVALID_JSON", "Invalid JSON payload", 400);
  const { id, title, content, language } = body;
  if (!id) return NextResponse.json({ error: "id is required" }, { status: 400 });

  const updated = await mutateDbAsync((db) => {
    const note = db.studentNotes.find((n) => n.id === id && n.userId === auth.user.id);
    if (!note) return null;
    if (title) note.title = String(title);
    if (content) note.content = String(content);
    if (language) note.language = language;
    note.updatedAt = new Date().toISOString();
    return note;
  });

  if (!updated) return NextResponse.json({ error: "Note not found" }, { status: 404 });
  return NextResponse.json({ note: updated });
}

export async function DELETE(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id is required" }, { status: 400 });

  await mutateDbAsync((db) => {
    db.studentNotes = db.studentNotes.filter(
      (n) => !(n.id === id && n.userId === auth.user.id)
    );
  });
  return NextResponse.json({ deleted: true });
}
