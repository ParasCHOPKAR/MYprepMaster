export const FOCUS_TIMER_STORAGE_KEY = "mpsc_architect_focus_timer_v1";

/**
 * Starts the global shared focus timer in localStorage and notifies listeners
 * so StudentShell's topbar timer pill stays synchronized across pages.
 */
export function launchGlobalStudyTimer(params: {
  title: string;
  subjectId?: string;
  chapterLabel?: string;
}) {
  if (typeof window === "undefined") return;
  try {
    const now = Date.now();
    window.localStorage.setItem(
      FOCUS_TIMER_STORAGE_KEY,
      JSON.stringify({
        running: true,
        accumulatedSec: 0,
        startedAtMs: now,
        title: params.title,
        subjectId: params.subjectId || "sub_pol",
        chapterLabel: params.chapterLabel || "",
        token: `tok_${now}`,
      })
    );
    window.dispatchEvent(new Event("mpsc_timer_sync"));
  } catch {
    // Ignore storage quota errors safely
  }
}
