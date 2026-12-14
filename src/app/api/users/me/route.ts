import { NextResponse } from "next/server";
import { apiError, parseJsonBody } from "@/lib/api/response";
import { mutateDbAsync, readDbAsync } from "@/lib/db/store";
import { generateId } from "@/lib/auth/crypto";
import { requireAuth, sanitizeUser, SESSION_COOKIE_NAME } from "@/lib/auth/session";

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const db = await readDbAsync();
  const activeGoal = db.userGoals.find((g) => g.userId === auth.user.id && g.isActive) ?? null;
  const unreadNotifications = db.notifications.filter(
    (n) => n.userId === auth.user.id && !n.read
  ).length;
  const subscription =
    db.subscriptions.find((s) => s.userId === auth.user.id && s.status === "ACTIVE") ?? null;
  const activePlan =
    db.subscriptionPlans.find((p) => p.code === auth.user.planCode) ??
    db.subscriptionPlans.find((p) => p.code === "FREE") ??
    null;
  const consent = db.consents.find((c) => c.userId === auth.user.id) ?? {
    id: "default",
    userId: auth.user.id,
    essential: true,
    analytics: true,
    aiMemory: true,
    marketing: false,
    updatedAt: new Date().toISOString(),
  };

  return NextResponse.json({
    user: sanitizeUser(auth.user),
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
    phone?: string;
    timezone?: string;
    consent?: Record<string, unknown>;
  }>(req);
  if (!body) return apiError("INVALID_JSON", "Invalid JSON payload", 400);
  const { fullName, preferredLanguage, phone, timezone, consent } = body;

  const updated = await mutateDbAsync((db) => {
    const u = db.users.find((x) => x.id === auth.user.id);
    if (!u) return null;
    if (fullName) u.fullName = String(fullName).trim();
    if (preferredLanguage && ["EN", "HI", "MR", "BOTH"].includes(preferredLanguage)) {
      u.preferredLanguage = preferredLanguage as "EN" | "HI" | "MR" | "BOTH";
    }
    if (phone !== undefined) u.phone = String(phone).trim();
    if (timezone) u.timezone = String(timezone).trim();
    u.updatedAt = new Date().toISOString();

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
          updatedAt: new Date().toISOString(),
        };
        db.consents.push(updatedConsent);
      } else {
        if (typeof consent.analytics === "boolean") updatedConsent.analytics = consent.analytics;
        if (typeof consent.aiMemory === "boolean") updatedConsent.aiMemory = consent.aiMemory;
        if (typeof consent.marketing === "boolean") updatedConsent.marketing = consent.marketing;
        updatedConsent.updatedAt = new Date().toISOString();
      }
    }

    return { user: sanitizeUser(u), consent: updatedConsent ?? null };
  });

  return NextResponse.json(updated);
}

export async function DELETE() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  await mutateDbAsync((db) => {
    const u = db.users.find((x) => x.id === auth.user.id);
    if (u) {
      u.status = "deleted";
      u.updatedAt = new Date().toISOString();
    }
    for (const s of db.sessions) {
      if (s.userId === auth.user.id) s.revokedAt = new Date().toISOString();
    }
    db.aiMemory = db.aiMemory.filter((m) => m.userId !== auth.user.id);
  });

  const res = NextResponse.json({ message: "Account deleted" });
  res.cookies.delete(SESSION_COOKIE_NAME);
  return res;
}
