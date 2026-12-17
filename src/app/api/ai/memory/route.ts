import { NextResponse } from "next/server";
import { mutateDbAsync, readDbAsync } from "@/lib/db/store";
import { requireAuth } from "@/lib/auth/session";
import { generateId } from "@/lib/auth/crypto";
import { aiMemorySchema } from "@/validators/schemas";
import { hasPlanFeature } from "@/lib/permissions/entitlements";

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  if (!hasPlanFeature(auth.user, "AI_COACH")) {
    return NextResponse.json(
      { error: "AI Memory requires the AI Coach or Pro plan." },
      { status: 403 }
    );
  }

  const db = await readDbAsync();
  const memories = db.aiMemory.filter((m) => m.userId === auth.user.id);
  const consent = db.consents.find((c) => c.userId === auth.user.id);
  return NextResponse.json({
    memories,
    globalAiMemoryOptIn: consent ? consent.aiMemory : true,
  });
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  if (!hasPlanFeature(auth.user, "AI_COACH")) {
    return NextResponse.json(
      { error: "AI Memory requires the AI Coach or Pro plan." },
      { status: 403 }
    );
  }

  const body = await req.json();
  const parsed = aiMemorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid AI memory item" },
      { status: 400 }
    );
  }

  const created = await mutateDbAsync((db) => {
    const item = {
      id: generateId("aimem"),
      userId: auth.user.id,
      ...parsed.data,
      updatedAt: new Date().toISOString(),
    };
    db.aiMemory.unshift(item);
    return item;
  });

  return NextResponse.json({ memory: created }, { status: 201 });
}

export async function PATCH(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  if (!hasPlanFeature(auth.user, "AI_COACH")) {
    return NextResponse.json(
      { error: "AI Memory requires the AI Coach or Pro plan." },
      { status: 403 }
    );
  }

  const { id, value, optIn } = await req.json();
  if (!id) return NextResponse.json({ error: "Memory id required" }, { status: 400 });

  const updated = await mutateDbAsync((db) => {
    const item = db.aiMemory.find((m) => m.id === id && m.userId === auth.user.id);
    if (!item) return null;
    if (typeof value === "string" && value.trim()) item.value = value.trim();
    if (typeof optIn === "boolean") item.optIn = optIn;
    item.updatedAt = new Date().toISOString();
    return item;
  });

  if (!updated) return NextResponse.json({ error: "Memory item not found" }, { status: 404 });
  return NextResponse.json({ memory: updated });
}

export async function DELETE(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  if (!hasPlanFeature(auth.user, "AI_COACH")) {
    return NextResponse.json(
      { error: "AI Memory requires the AI Coach or Pro plan." },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  const clearAll = searchParams.get("all") === "true";

  await mutateDbAsync((db) => {
    if (clearAll) {
      db.aiMemory = db.aiMemory.filter((m) => m.userId !== auth.user.id);
    } else if (id) {
      db.aiMemory = db.aiMemory.filter(
        (m) => !(m.id === id && m.userId === auth.user.id)
      );
    }
  });

  return NextResponse.json({ deleted: true });
}
