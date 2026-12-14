import { NextResponse } from "next/server";
import { mutateDbAsync, readDbAsync } from "@/lib/db/store";
import { requireAuth } from "@/lib/auth/session";
import { generateId } from "@/lib/auth/crypto";

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const db = await readDbAsync();
  const flashcards = db.flashcards.filter((f) => f.userId === auth.user.id);
  return NextResponse.json({ flashcards });
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { front, back, topicId, subjectId } = await req.json();
  if (!front || !back) {
    return NextResponse.json({ error: "Front and back text required" }, { status: 400 });
  }

  const card = await mutateDbAsync((db) => {
    const created = {
      id: generateId("fc"),
      userId: auth.user.id,
      front: String(front),
      back: String(back),
      topicId,
      subjectId,
      source: "USER" as const,
      createdAt: new Date().toISOString(),
    };
    db.flashcards.unshift(created);
    return created;
  });

  return NextResponse.json({ flashcard: card }, { status: 201 });
}
