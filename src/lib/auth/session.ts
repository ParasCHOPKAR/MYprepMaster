import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { hasAyushiModuleAccess, hasMpscModuleAccess } from "@/lib/permissions/entitlements";
import { mutateDbAsync, readDbAsync } from "@/lib/db/store";
import {
  extractRequestMeta,
  generateId,
  hashToken,
  signSessionCookie,
  verifySessionCookie,
} from "./crypto";
import { appendAuditLog } from "./audit";
import { isUserOnboardingCompleted, sanitizeUser } from "./onboarding";
import type { DatabaseSchema, User, UserRole } from "@/types/domain";

export const SESSION_COOKIE_NAME = "mpsc_session";
export { isUserOnboardingCompleted, sanitizeUser };

export async function createSessionForUser(
  userId: string,
  req?: Request
): Promise<{ cookieValue: string; expiresAt: string; sessionId: string }> {
  const sessionId = generateId("sess");
  const nowIso = new Date().toISOString();
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  const meta = extractRequestMeta(req);

  await mutateDbAsync((db) => {
    db.sessions.push({
      id: sessionId,
      userId,
      tokenHash: hashToken(sessionId),
      userAgent: meta.userAgent,
      ipAddress: meta.ipAddress,
      lastActiveAt: nowIso,
      expiresAt,
      createdAt: nowIso,
    });
  });

  return {
    sessionId,
    cookieValue: signSessionCookie(sessionId),
    expiresAt,
  };
}

export async function getSessionUserFromDb(db: DatabaseSchema): Promise<User | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!raw) return null;

  const sessionId = verifySessionCookie(raw);
  if (!sessionId) return null;

  const sess = db.sessions.find(
    (s) => s.id === sessionId && !s.revokedAt && new Date(s.expiresAt).getTime() > Date.now()
  );
  if (!sess) return null;

  const user = db.users.find(
    (u) => u.id === sess.userId && u.status === "active" && u.emailVerified
  );
  return user ?? null;
}

export async function getSessionUser(forceRefresh = false): Promise<User | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!raw) return null;

  const sessionId = verifySessionCookie(raw);
  if (!sessionId) return null;

  const db = await readDbAsync(forceRefresh);
  const sess = db.sessions.find(
    (s) => s.id === sessionId && !s.revokedAt && new Date(s.expiresAt).getTime() > Date.now()
  );
  if (!sess) return null;

  const user = db.users.find(
    (u) => u.id === sess.userId && u.status === "active" && u.emailVerified
  );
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
    if (sess) {
      sess.revokedAt = new Date().toISOString();
      const user = db.users.find((u) => u.id === sess.userId);
      if (user) {
        appendAuditLog(db, {
          actorId: user.id,
          actorEmail: user.email,
          actorRole: user.role,
          action: "AUTH_LOGOUT",
          entityType: "Session",
          entityId: sess.id,
          details: "Signed out and revoked current session",
        });
      }
    }
  });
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

export async function requireAyushiAccess(): Promise<
  { user: User; error?: never } | { user?: never; error: NextResponse }
> {
  const auth = await requireAuth();
  if (auth.error) return auth;
  if (!hasAyushiModuleAccess(auth.user)) {
    return {
      error: NextResponse.json(
        {
          code: "MODULE_ACCESS_DENIED",
          error: "Ayushi Aim module access has not been enabled for your account. Contact an administrator.",
        },
        { status: 403 }
      ),
    };
  }
  return { user: auth.user };
}

export async function requireMpscAccess(): Promise<
  { user: User; error?: never } | { user?: never; error: NextResponse }
> {
  const auth = await requireAuth();
  if (auth.error) return auth;
  if (!hasMpscModuleAccess(auth.user)) {
    return {
      error: NextResponse.json(
        {
          code: "MODULE_ACCESS_DENIED",
          error: "MPSC module access is disabled for your account (Ayushi Aim Only access).",
        },
        { status: 403 }
      ),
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

export function clearSessionCookie(res: NextResponse, req?: Request) {
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    secure: isSecureRequest(req),
  });
}
