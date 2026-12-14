import { NextResponse } from "next/server";
import { mutateDbAsync } from "@/lib/db/store";
import { requireAuth } from "@/lib/auth/session";
import { generateId } from "@/lib/auth/crypto";
import { aiFeedbackSchema } from "@/validators/schemas";

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const body = await req.json();
  const parsed = aiFeedbackSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid feedback" },
      { status: 400 }
    );
  }

  const feedback = await mutateDbAsync((db) => {
    const rec = {
      id: generateId("aifb"),
      userId: auth.user.id,
      ...parsed.data,
      createdAt: new Date().toISOString(),
    };
    db.aiFeedbacks.unshift(rec);
    return rec;
  });

  return NextResponse.json({ feedback }, { status: 201 });
}
