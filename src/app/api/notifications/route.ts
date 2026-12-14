import { NextResponse } from "next/server";
import { apiError, parseJsonBody } from "@/lib/api/response";
import { mutateDbAsync } from "@/lib/db/store";
import { requireAuth } from "@/lib/auth/session";
import { syncSmartNotificationsForUser } from "@/services/notification.service";

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { notifications, preferences } = await mutateDbAsync((db) => {
    const synced = syncSmartNotificationsForUser(db, auth.user.id);
    const prefs = db.notificationPreferences.find(
      (p) => p.userId === auth.user.id
    ) ?? {
      userId: auth.user.id,
      inAppEnabled: true,
      emailEnabled: true,
      pushEnabled: false,
      dailyStudyReminder: true,
      revisionDueReminder: true,
      currentAffairsDigest: true,
      quietHoursEnabled: true,
      quietStart: "22:00",
      quietEnd: "06:00",
    };
    return { notifications: synced, preferences: prefs };
  });

  const unreadCount = notifications.filter((n) => !n.read).length;
  return NextResponse.json({ notifications, unreadCount, preferences });
}

export async function PATCH(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const body = await parseJsonBody<{
    markAllRead?: boolean;
    notificationId?: string;
    preferences?: Record<string, unknown>;
  }>(req);
  if (!body) return apiError("INVALID_JSON", "Invalid JSON payload", 400);

  await mutateDbAsync((db) => {
    if (body.markAllRead) {
      for (const n of db.notifications) {
        if (n.userId === auth.user.id) n.read = true;
      }
    }
    if (body.notificationId) {
      const target = db.notifications.find(
        (n) => n.id === body.notificationId && n.userId === auth.user.id
      );
      if (target) target.read = true;
    }
    if (body.preferences && typeof body.preferences === "object") {
      let pref = db.notificationPreferences.find((p) => p.userId === auth.user.id);
      if (!pref) {
        pref = {
          userId: auth.user.id,
          inAppEnabled: true,
          emailEnabled: true,
          pushEnabled: false,
          dailyStudyReminder: true,
          revisionDueReminder: true,
          currentAffairsDigest: true,
          quietHoursEnabled: true,
          quietStart: "22:00",
          quietEnd: "06:00",
        };
        db.notificationPreferences.push(pref);
      }
      const p = body.preferences;
      if (typeof p.inAppEnabled === "boolean") pref.inAppEnabled = p.inAppEnabled;
      if (typeof p.emailEnabled === "boolean") pref.emailEnabled = p.emailEnabled;
      if (typeof p.pushEnabled === "boolean") pref.pushEnabled = p.pushEnabled;
      if (typeof p.dailyStudyReminder === "boolean") pref.dailyStudyReminder = p.dailyStudyReminder;
      if (typeof p.revisionDueReminder === "boolean") pref.revisionDueReminder = p.revisionDueReminder;
      if (typeof p.currentAffairsDigest === "boolean") pref.currentAffairsDigest = p.currentAffairsDigest;
      if (typeof p.quietHoursEnabled === "boolean") pref.quietHoursEnabled = p.quietHoursEnabled;
      if (typeof p.quietStart === "string" && /^\d{2}:\d{2}$/.test(p.quietStart)) pref.quietStart = p.quietStart;
      if (typeof p.quietEnd === "string" && /^\d{2}:\d{2}$/.test(p.quietEnd)) pref.quietEnd = p.quietEnd;
    }
  });

  return NextResponse.json({ updated: true });
}
