import { NextResponse } from "next/server";
import { apiError, parseJsonBody } from "@/lib/api/response";
import { mutateDbAsync, readDbAsync } from "@/lib/db/store";
import { requireAuth } from "@/lib/auth/session";
import { generateId } from "@/lib/auth/crypto";

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const db = await readDbAsync();
  const bookmarks = db.bookmarks
    .filter((b) => b.userId === auth.user.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return NextResponse.json({ bookmarks });
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const body = await parseJsonBody<{
    itemType?: "TOPIC" | "QUESTION" | "RESOURCE";
    itemId?: string;
    title?: string;
    subtitle?: string;
    href?: string;
  }>(req);
  if (!body) return apiError("INVALID_JSON", "Invalid JSON payload", 400);
  const { itemType, itemId, title, subtitle, href } = body;
  if (!itemType || !itemId || !title) {
    return NextResponse.json({ error: "itemType, itemId, and title are required" }, { status: 400 });
  }

  const result = await mutateDbAsync((db) => {
    const existingIdx = db.bookmarks.findIndex(
      (b) => b.userId === auth.user.id && b.itemType === itemType && b.itemId === itemId
    );
    if (existingIdx >= 0) {
      db.bookmarks.splice(existingIdx, 1);
      return { bookmarked: false };
    }
    const bookmark = {
      id: generateId("bm"),
      userId: auth.user.id,
      itemType,
      itemId,
      title,
      subtitle,
      href,
      createdAt: new Date().toISOString(),
    };
    db.bookmarks.unshift(bookmark);
    return { bookmarked: true, bookmark };
  });

  return NextResponse.json(result);
}

export async function DELETE(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id is required" }, { status: 400 });

  await mutateDbAsync((db) => {
    db.bookmarks = db.bookmarks.filter(
      (b) => !(b.id === id && b.userId === auth.user.id)
    );
  });
  return NextResponse.json({ deleted: true });
}
