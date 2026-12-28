import type { DayKey, RoutineActivityCategory, RoutineMode, RoutineTemplateId, StudentCommitment } from "@/types/domain";

export const ROUTINE_DRAFT_STORAGE_KEY = "mpsc_routine_onboarding_draft_v1";

export interface StoredRoutineDraft {
  commitments?: StudentCommitment[];
  weeklyHolidays?: DayKey[];
  unavailableDates?: string[];
  preferredSessionMinutes?: number;
  breakMinutes?: number;
  maxDailyHours?: number;
  unallocatedUsagePct?: number;
  routineMode?: RoutineMode;
  selectedTemplateId?: RoutineTemplateId;
}

export function loadRoutineDraftFromSession(): StoredRoutineDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(ROUTINE_DRAFT_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as StoredRoutineDraft) : null;
  } catch {
    return null;
  }
}

export function saveRoutineDraftToSession(draft: StoredRoutineDraft): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(ROUTINE_DRAFT_STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // Ignore storage quota / private mode issues
  }
}

export function clearRoutineDraftFromSession(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(ROUTINE_DRAFT_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

/**
 * Formats a "HH:MM" 24-hour string into a student-friendly 12-hour string like "6:00 AM" or "11:00 PM".
 */
export function formatHm12h(hm: string): string {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hm.trim());
  if (!m) return hm;
  const hh = Number(m[1]);
  const mm = Number(m[2]);
  if (hh === 24 && mm === 0) return "12:00 AM";
  const period = hh >= 12 ? "PM" : "AM";
  const hour12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${hour12}:${String(mm).padStart(2, "0")} ${period}`;
}

/**
 * Converts a 24h slot string like "07:00 – 08:30" into "7:00 AM – 8:30 AM" cleanly.
 */
export function formatTimeSlotRange(slot?: string): string {
  if (!slot) return "";
  const parts = slot.split(/\s*[–-]\s*/);
  if (parts.length !== 2) return formatHm12h(slot);
  return `${formatHm12h(parts[0])} – ${formatHm12h(parts[1])}`;
}

export function formatMinutesAsHmLabel(mins: number): string {
  const clamped = Math.max(0, Math.min(1440, Math.round(mins)));
  if (clamped === 1440 || clamped === 0) return "12:00 AM";
  const hh = Math.floor(clamped / 60);
  const mm = clamped % 60;
  const period = hh >= 12 ? "PM" : "AM";
  const hour12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${hour12}:${String(mm).padStart(2, "0")} ${period}`;
}

export function formatDurationHuman(totalMinutes: number): string {
  if (totalMinutes <= 0) return "0 min";
  const hrs = Math.floor(totalMinutes / 60);
  const rem = totalMinutes % 60;
  if (hrs === 0) return `${rem} min`;
  return rem > 0 ? `${hrs}h ${rem}m` : `${hrs} hr${hrs > 1 ? "s" : ""}`;
}

const CATEGORY_FRIENDLY_MAP: Record<RoutineActivityCategory, { label: string; icon: string }> = {
  SLEEP: { label: "Sleep", icon: "😴" },
  WAKE_UP: { label: "Wake Up", icon: "☀️" },
  FRESH_BATH: { label: "Fresh & Brush", icon: "🪥" },
  BATH_READY: { label: "Bath & Get Ready", icon: "🚿" },
  BREAKFAST: { label: "Breakfast", icon: "🍳" },
  LUNCH: { label: "Lunch", icon: "🍛" },
  DINNER: { label: "Dinner", icon: "🍽️" },
  COOKING: { label: "Cooking", icon: "👩‍🍳" },
  WORK: { label: "Office / Work", icon: "💼" },
  COLLEGE: { label: "College / Classes", icon: "🎓" },
  GYM: { label: "Gym", icon: "🏋️" },
  EXERCISE: { label: "Exercise / Walk", icon: "🏃" },
  SPORTS: { label: "Sports", icon: "⚽" },
  COMMUTE: { label: "Travel / Commute", icon: "🚌" },
  HOUSEHOLD: { label: "Household Work", icon: "🏠" },
  FAMILY_TIME: { label: "Family Time", icon: "👨‍👩‍👧" },
  PERSONAL_TIME: { label: "Personal Time", icon: "🪴" },
  ENTERTAINMENT: { label: "Relax / Entertainment", icon: "🎧" },
  SOCIAL: { label: "Social / Friends", icon: "🤝" },
  RELIGIOUS: { label: "Prayer / Meditation", icon: "🙏" },
  STUDY_LEARNING: { label: "Study Time", icon: "📚" },
  OTHER: { label: "Custom Activity", icon: "✨" },
  // Legacy seeded aliases mapped cleanly to plain student labels
  MEALS: { label: "Meals", icon: "🍽️" },
  GYM_SPORTS: { label: "Gym & Fitness", icon: "🏋️" },
  COOKING_CHORES: { label: "Cooking & Chores", icon: "🏠" },
  PERSONAL: { label: "Personal Time", icon: "🪴" },
};

export function getFriendlyCategory(
  category: RoutineActivityCategory,
  customCategory?: string
): { label: string; icon: string } {
  if (category === "OTHER" && customCategory?.trim()) {
    return { label: customCategory.trim(), icon: "✨" };
  }
  return CATEGORY_FRIENDLY_MAP[category] ?? { label: "Activity", icon: "📌" };
}
