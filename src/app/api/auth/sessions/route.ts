import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { mutateDbAsync, readDbAsync } from "@/lib/db/store";
import { requireAuth, SESSION_COOKIE_NAME } from "@/lib/auth/session";
import { verifySessionCookie } from "@/lib/auth/crypto";

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const cookieStore = await cookies();
  const raw = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const currentSessionId = raw ? verifySessionCookie(raw) : null;

  const db = await readDbAsync();
  const sessions = db.sessions
    .filter(
      (s) =>
        s.userId === auth.user.id &&
        !s.revokedAt &&
        new Date(s.expiresAt).getTime() > Date.now()
    )
    .map((s) => ({
      id: s.id,
      userAgent: s.userAgent,
      ipAddress: s.ipAddress,
      createdAt: s.createdAt,
      expiresAt: s.expiresAt,
      isCurrent: s.id === currentSessionId,
    }));

  return NextResponse.json({ sessions });
}

export async function DELETE(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const sessionId = searchParams.get("sessionId");
  const revokeOthers = searchParams.get("others") === "true";

  const cookieStore = await cookies();
  const raw = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const currentSessionId = raw ? verifySessionCookie(raw) : null;

  const revokedCount = await mutateDbAsync((db) => {
    let count = 0;
    const nowIso = new Date().toISOString();
    for (const s of db.sessions) {
      if (s.userId !== auth.user.id || s.revokedAt) continue;
      if (revokeOthers && s.id !== currentSessionId) {
        s.revokedAt = nowIso;
        count++;
      } else if (sessionId && s.id === sessionId) {
        s.revokedAt = nowIso;
        count++;
      }
    }
    return count;
  });

  return NextResponse.json({ revokedCount });
}
