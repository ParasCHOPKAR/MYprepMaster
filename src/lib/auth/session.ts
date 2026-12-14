import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { mutateDbAsync, readDbAsync } from "@/lib/db/store";
import { generateId, hashToken, signSessionCookie, verifySessionCookie } from "./crypto";
import type { User, UserRole } from "@/types/domain";

export const SESSION_COOKIE_NAME = "mpsc_session";

export async function createSessionForUser(
  userId: string
): Promise<{ cookieValue: string; expiresAt: string }> {
  const sessionId = generateId("sess");
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

  await mutateDbAsync((db) => {
    db.sessions.push({
      id: sessionId,
      userId,
      tokenHash: hashToken(sessionId),
      expiresAt,
      createdAt: new Date().toISOString(),
    });
  });

  return {
    cookieValue: signSessionCookie(sessionId),
    expiresAt,
  };
}

export async function getSessionUser(): Promise<User | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!raw) return null;

  const sessionId = verifySessionCookie(raw);
  if (!sessionId) return null;

  const db = await readDbAsync();
  const sess = db.sessions.find(
    (s) => s.id === sessionId && !s.revokedAt && new Date(s.expiresAt).getTime() > Date.now()
  );
  if (!sess) return null;

  const user = db.users.find((u) => u.id === sess.userId && u.status === "active");
  return user ?? null;
}

export async function revokeCurrentSession(): Promise<void> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!raw) return;
  const sessionId = verifySessionCookie(raw);
  if (!sessionId) return;

  await mutateDbAsync((db) => {
    const sess = db.sessions.find((s) => s.id === sessionId);
    if (sess) sess.revokedAt = new Date().toISOString();
  });
}

export function sanitizeUser(user: User) {
  const { passwordHash: _pw, ...safe } = user;
  void _pw;
  return safe;
}

export async function requireAuth(): Promise<
  { user: User; error?: never } | { user?: never; error: NextResponse }
> {
  const user = await getSessionUser();
  if (!user) {
    return {
      error: NextResponse.json({ error: "Authentication required" }, { status: 401 }),
    };
  }
  return { user };
}

export async function requireRole(
  allowedRoles: UserRole[]
): Promise<{ user: User; error?: never } | { user?: never; error: NextResponse }> {
  const auth = await requireAuth();
  if (auth.error) return auth;
  if (!allowedRoles.includes(auth.user.role)) {
    return {
      error: NextResponse.json({ error: "Insufficient permissions" }, { status: 403 }),
    };
  }
  return { user: auth.user };
}

function isSecureRequest(req?: Request): boolean {
  if (req) {
    const proto = req.headers.get("x-forwarded-proto");
    if (proto) return proto.split(",")[0].trim() === "https";
    try {
      return new URL(req.url).protocol === "https:";
    } catch {
      return false;
    }
  }
  return Boolean(process.env.APP_URL?.startsWith("https://") || process.env.VERCEL);
}

export function attachSessionCookie(res: NextResponse, cookieValue: string, req?: Request) {
  res.cookies.set(SESSION_COOKIE_NAME, cookieValue, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 7 * 24 * 60 * 60,
    secure: isSecureRequest(req),
  });
}
