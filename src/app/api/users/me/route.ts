import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { apiError, parseJsonBody } from "@/lib/api/response";
import { mutateDbAsync, readDbAsync } from "@/lib/db/store";
import { generateId, hashPassword, verifyPassword, verifySessionCookie } from "@/lib/auth/crypto";
import { appendAuditLog } from "@/lib/auth/audit";
import { normalizePlanCode } from "@/lib/permissions/entitlements";
import {
  clearSessionCookie,
  getSessionUser,
  isUserOnboardingCompleted,
  requireAuth,
  sanitizeUser,
  SESSION_COOKIE_NAME,
} from "@/lib/auth/session";

export async function GET(req: Request) {
  const freshSessionUser = await getSessionUser(true);
  if (!freshSessionUser) {
    const res = NextResponse.json({ error: "Authentication required" }, { status: 401 });
    clearSessionCookie(res, req);
    return res;
  }

  const db = await readDbAsync(true);
  const currentUser =
    db.users.find(
      (u) => u.id === freshSessionUser.id && u.status === "active" && u.emailVerified
    ) ?? null;

  if (!currentUser) {
    const res = NextResponse.json({ error: "Authentication required" }, { status: 401 });
    clearSessionCookie(res, req);
    return res;
  }

  const onboardingCompleted = isUserOnboardingCompleted(db, currentUser);
  const activeGoal = db.userGoals.find((g) => g.userId === currentUser.id && g.isActive) ?? null;
  const unreadNotifications = db.notifications.filter(
    (n) => n.userId === currentUser.id && !n.read
  ).length;
  const subscription =
    db.subscriptions
      .filter((s) => s.userId === currentUser.id && s.status === "ACTIVE")
      .sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0] ?? null;
  const normPlan = normalizePlanCode(currentUser.planCode);
  const activePlan =
    db.subscriptionPlans.find((p) => p.code === normPlan) ??
    db.subscriptionPlans.find((p) => p.code === currentUser.planCode) ??
    db.subscriptionPlans.find((p) => p.code === "FREE") ??
    null;
  const consent = db.consents.find((c) => c.userId === currentUser.id) ?? {
    id: "default",
    userId: currentUser.id,
    essential: true,
    analytics: true,
    aiMemory: true,
    marketing: false,
    updatedAt: new Date().toISOString(),
  };

  return NextResponse.json({
    user: sanitizeUser(currentUser, onboardingCompleted),
    onboardingCompleted,
    activeGoal,
    unreadNotifications,
    subscription,
    activePlan,
    consent,
  });
}

export async function PATCH(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const body = await parseJsonBody<{
    fullName?: string;
    preferredLanguage?: string;
    timezone?: string;
    currentPassword?: string;
    newPassword?: string;
    consent?: Record<string, unknown>;
  }>(req);
  if (!body) return apiError("INVALID_JSON", "Invalid JSON payload", 400);
  const { fullName, preferredLanguage, timezone, currentPassword, newPassword, consent } = body;

  const cookieStore = await cookies();
  const rawCookie = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const currentSessionId = rawCookie ? verifySessionCookie(rawCookie) : null;

  const outcome = await mutateDbAsync((db) => {
    const u = db.users.find((x) => x.id === auth.user.id);
    if (!u) return { error: "Account not found", status: 404 as const };

    const nowIso = new Date().toISOString();

    if (newPassword !== undefined) {
      if (!currentPassword || !verifyPassword(String(currentPassword), u.passwordHash)) {
        return { error: "Current password is incorrect", status: 400 as const };
      }
      if (String(newPassword).length < 8) {
        return { error: "New password must be at least 8 characters", status: 400 as const };
      }
      u.passwordHash = hashPassword(String(newPassword));
      for (const s of db.sessions) {
        if (s.userId === u.id && !s.revokedAt && s.id !== currentSessionId) {
          s.revokedAt = nowIso;
        }
      }
      appendAuditLog(db, {
        actorId: u.id,
        actorEmail: u.email,
        actorRole: u.role,
        action: "AUTH_PASSWORD_CHANGED",
        entityType: "User",
        entityId: u.id,
        details: "Password updated from account settings; other sessions revoked",
      });
    }

    if (fullName && String(fullName).trim().length >= 2) {
      u.fullName = String(fullName).trim();
    }
    if (preferredLanguage && ["EN", "HI", "MR", "BOTH"].includes(preferredLanguage)) {
      u.preferredLanguage = preferredLanguage as "EN" | "HI" | "MR" | "BOTH";
    }
    if (timezone) u.timezone = String(timezone).trim();
    u.updatedAt = nowIso;

    let updatedConsent = db.consents.find((c) => c.userId === auth.user.id);
    if (consent && typeof consent === "object") {
      if (!updatedConsent) {
        updatedConsent = {
          id: generateId("con"),
          userId: auth.user.id,
          essential: true,
          analytics: Boolean(consent.analytics ?? true),
          aiMemory: Boolean(consent.aiMemory ?? true),
          marketing: Boolean(consent.marketing ?? false),
          updatedAt: nowIso,
        };
        db.consents.push(updatedConsent);
      } else {
        if (typeof consent.analytics === "boolean") updatedConsent.analytics = consent.analytics;
        if (typeof consent.aiMemory === "boolean") updatedConsent.aiMemory = consent.aiMemory;
        if (typeof consent.marketing === "boolean") updatedConsent.marketing = consent.marketing;
        updatedConsent.updatedAt = nowIso;
      }
    }

    appendAuditLog(db, {
      actorId: u.id,
      actorEmail: u.email,
      actorRole: u.role,
      action: "AUTH_PROFILE_UPDATED",
      entityType: "User",
      entityId: u.id,
      details: "Updated profile settings or preferences",
    });

    const onboardingCompleted = isUserOnboardingCompleted(db, u);
    return {
      user: sanitizeUser(u, onboardingCompleted),
      onboardingCompleted,
      consent: updatedConsent ?? null,
    };
  });

  if ("error" in outcome && outcome.error) {
    return apiError("PROFILE_UPDATE_ERROR", outcome.error, outcome.status);
  }

  return NextResponse.json(outcome);
}

export async function DELETE(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  await mutateDbAsync((db) => {
    const u = db.users.find((x) => x.id === auth.user.id);
    const nowIso = new Date().toISOString();
    if (u) {
      u.status = "deleted";
      u.updatedAt = nowIso;
      appendAuditLog(db, {
        actorId: u.id,
        actorEmail: u.email,
        actorRole: u.role,
        action: "AUTH_ACCOUNT_DELETED",
        entityType: "User",
        entityId: u.id,
        details: "User requested account deletion; sessions revoked",
      });
    }
    for (const s of db.sessions) {
      if (s.userId === auth.user.id && !s.revokedAt) s.revokedAt = nowIso;
    }
    db.aiMemory = db.aiMemory.filter((m) => m.userId !== auth.user.id);
  });

  const res = NextResponse.json({ message: "Account deleted" });
  clearSessionCookie(res, req);
  return res;
}
