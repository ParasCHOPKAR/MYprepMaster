import { generateId } from "@/lib/auth/crypto";
import { todayIsoDate } from "@/lib/utils/format";
import type { DatabaseSchema, NotificationItem } from "@/types/domain";

/**
 * Generates deduplicated, preference-aware contextual notifications for Phase 1–4 workflows:
 * spaced revision due, backlog sessions, pending plan adjustments, and weekly report readiness.
 */
export function syncSmartNotificationsForUser(
  db: DatabaseSchema,
  userId: string
): NotificationItem[] {
  const pref = db.notificationPreferences.find((p) => p.userId === userId);
  if (pref && !pref.inAppEnabled) {
    return db.notifications.filter((n) => n.userId === userId);
  }

  const today = todayIsoDate();
  const existingUserNotifs = db.notifications.filter((n) => n.userId === userId);

  const hasTodayKey = (type: string, marker: string) =>
    existingUserNotifs.some(
      (n) =>
        n.type === type &&
        n.createdAt.slice(0, 10) === today &&
        n.title.includes(marker)
    );

  const nowIso = new Date().toISOString();

  // 1. Due / overdue spaced revision reminder
  if (!pref || pref.revisionDueReminder) {
    const dueCount = db.revisionSchedules.filter(
      (r) =>
        r.userId === userId &&
        !r.paused &&
        r.status !== "COMPLETED" &&
        r.nextDueDate <= today
    ).length;

    if (dueCount > 0 && !hasTodayKey("REVISION_DUE", "Revisions Due")) {
      db.notifications.unshift({
        id: generateId("notif"),
        userId,
        type: "REVISION_DUE",
        title: `${dueCount} Revisions Due Today`,
        message: `You have ${dueCount} spaced-repetition item(s) ready in Revision Centre to protect retention.`,
        href: "/revision",
        read: false,
        createdAt: nowIso,
      });
    }
  }

  // 2. Missed sessions / backlog alert
  const missedCount = db.studySessions.filter(
    (s) =>
      s.userId === userId &&
      (s.status === "MISSED" || (s.status === "PENDING" && s.date < today))
  ).length;
  if (missedCount > 0 && !hasTodayKey("MISSED_SESSION", "Missed Session Backlog")) {
    db.notifications.unshift({
      id: generateId("notif"),
      userId,
      type: "MISSED_SESSION",
      title: `Missed Session Backlog (${missedCount})`,
      message: `${missedCount} scheduled block(s) slipped past due date. Reschedule safely in Timer & Calendar.`,
      href: "/calendar",
      read: false,
      createdAt: nowIso,
    });
  }

  // 3. Pending adaptive plan adjustment proposal
  const pendingProps = db.planProposals.filter(
    (p) => p.userId === userId && p.status === "PENDING"
  );
  if (pendingProps.length > 0 && !hasTodayKey("STUDY_REMINDER", "Plan Adjustment")) {
    db.notifications.unshift({
      id: generateId("notif"),
      userId,
      type: "STUDY_REMINDER",
      title: `AI Plan Adjustment Proposal Ready (${pendingProps.length})`,
      message: pendingProps[0].summary,
      href: "/my-plan",
      read: false,
      createdAt: nowIso,
    });
  }

  // 4. Daily study / weekly report summary
  if (!pref || pref.dailyStudyReminder) {
    const todayTasks = db.studySessions.filter(
      (s) => s.userId === userId && s.date === today && s.status !== "COMPLETED"
    );
    if (todayTasks.length > 0 && !hasTodayKey("STUDY_REMINDER", "Today's Study Plan")) {
      db.notifications.unshift({
        id: generateId("notif"),
        userId,
        type: "STUDY_REMINDER",
        title: `Today's Study Plan (${todayTasks.length} tasks)`,
        message: `Next recommended block: ${todayTasks[0].title} (${todayTasks[0].scheduledMinutes} min).`,
        href: "/today",
        read: false,
        createdAt: nowIso,
      });
    }
  }

  return db.notifications
    .filter((n) => n.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
