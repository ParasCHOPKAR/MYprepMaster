import { generateId } from "@/lib/auth/crypto";
import { addDaysIso, todayIsoDate } from "@/lib/utils/format";
import type {
  AvailabilitySlot,
  DatabaseSchema,
  DayKey,
  FeasibilityReport,
  FeasibilityStatus,
  PreparationTimeBreakdown,
  RoutineActivityCategory,
  StudentAvailability,
  StudentCommitment,
  Topic,
  UserGoal,
  WorkSituation,
} from "@/types/domain";

export const ALL_DAY_KEYS: DayKey[] = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
const JS_DAY_TO_KEY: DayKey[] = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

export const ROUTINE_CATEGORY_META: Array<{
  category: RoutineActivityCategory;
  label: string;
  defaultTitle: string;
  defaultStart: string;
  defaultEnd: string;
  defaultFlexibility: "FIXED" | "FLEXIBLE";
  colorClass: string;
}> = [
  { category: "SLEEP", label: "Sleep", defaultTitle: "Night Sleep", defaultStart: "23:00", defaultEnd: "06:00", defaultFlexibility: "FIXED", colorClass: "bg-indigo-100 text-indigo-900 border-indigo-200" },
  { category: "WAKE_UP", label: "Wake up", defaultTitle: "Wake Up & Hydration", defaultStart: "06:00", defaultEnd: "06:15", defaultFlexibility: "FIXED", colorClass: "bg-sky-100 text-sky-900 border-sky-200" },
  { category: "FRESH_BATH", label: "Brushing & Freshening Up", defaultTitle: "Brushing & Freshening Up", defaultStart: "06:15", defaultEnd: "06:35", defaultFlexibility: "FIXED", colorClass: "bg-cyan-100 text-cyan-900 border-cyan-200" },
  { category: "BATH_READY", label: "Bath & Getting Ready", defaultTitle: "Bath & Getting Ready", defaultStart: "06:35", defaultEnd: "07:00", defaultFlexibility: "FIXED", colorClass: "bg-teal-100 text-teal-900 border-teal-200" },
  { category: "BREAKFAST", label: "Breakfast", defaultTitle: "Breakfast", defaultStart: "08:30", defaultEnd: "09:00", defaultFlexibility: "FIXED", colorClass: "bg-amber-100 text-amber-900 border-amber-200" },
  { category: "LUNCH", label: "Lunch", defaultTitle: "Lunch Break", defaultStart: "13:00", defaultEnd: "13:45", defaultFlexibility: "FIXED", colorClass: "bg-amber-100 text-amber-900 border-amber-200" },
  { category: "DINNER", label: "Dinner", defaultTitle: "Dinner", defaultStart: "21:00", defaultEnd: "21:45", defaultFlexibility: "FIXED", colorClass: "bg-amber-100 text-amber-900 border-amber-200" },
  { category: "COOKING", label: "Cooking", defaultTitle: "Cooking & Meal Prep", defaultStart: "19:30", defaultEnd: "20:15", defaultFlexibility: "FIXED", colorClass: "bg-rose-100 text-rose-900 border-rose-200" },
  { category: "WORK", label: "Office & Working", defaultTitle: "Office / Working Hours", defaultStart: "09:30", defaultEnd: "18:00", defaultFlexibility: "FIXED", colorClass: "bg-slate-200 text-slate-900 border-slate-300" },
  { category: "COLLEGE", label: "College & Classes", defaultTitle: "College / Classes", defaultStart: "09:00", defaultEnd: "14:30", defaultFlexibility: "FIXED", colorClass: "bg-slate-200 text-slate-900 border-slate-300" },
  { category: "GYM", label: "Gym", defaultTitle: "Gym Workout", defaultStart: "18:00", defaultEnd: "19:00", defaultFlexibility: "FLEXIBLE", colorClass: "bg-lime-100 text-lime-900 border-lime-200" },
  { category: "EXERCISE", label: "Exercise", defaultTitle: "Morning / Evening Exercise", defaultStart: "07:00", defaultEnd: "07:30", defaultFlexibility: "FLEXIBLE", colorClass: "bg-lime-100 text-lime-900 border-lime-200" },
  { category: "SPORTS", label: "Sports", defaultTitle: "Outdoor Sports", defaultStart: "17:30", defaultEnd: "18:30", defaultFlexibility: "FLEXIBLE", colorClass: "bg-emerald-100 text-emerald-900 border-emerald-200" },
  { category: "COMMUTE", label: "Travelling", defaultTitle: "Daily Travelling / Commute", defaultStart: "09:00", defaultEnd: "09:30", defaultFlexibility: "FIXED", colorClass: "bg-orange-100 text-orange-900 border-orange-200" },
  { category: "HOUSEHOLD", label: "Household Work", defaultTitle: "Household Chores", defaultStart: "20:15", defaultEnd: "21:00", defaultFlexibility: "FLEXIBLE", colorClass: "bg-rose-100 text-rose-900 border-rose-200" },
  { category: "FAMILY_TIME", label: "Family Time", defaultTitle: "Family Time", defaultStart: "21:45", defaultEnd: "22:30", defaultFlexibility: "FLEXIBLE", colorClass: "bg-pink-100 text-pink-900 border-pink-200" },
  { category: "PERSONAL_TIME", label: "Personal Time", defaultTitle: "Personal Self-Care", defaultStart: "16:00", defaultEnd: "16:45", defaultFlexibility: "FLEXIBLE", colorClass: "bg-violet-100 text-violet-900 border-violet-200" },
  { category: "ENTERTAINMENT", label: "Entertainment", defaultTitle: "Leisure / Entertainment", defaultStart: "22:00", defaultEnd: "22:45", defaultFlexibility: "FLEXIBLE", colorClass: "bg-fuchsia-100 text-fuchsia-900 border-fuchsia-200" },
  { category: "SOCIAL", label: "Social Activities", defaultTitle: "Social / Friends", defaultStart: "19:00", defaultEnd: "20:00", defaultFlexibility: "FLEXIBLE", colorClass: "bg-yellow-100 text-yellow-900 border-yellow-200" },
  { category: "RELIGIOUS", label: "Religious / Personal Commitments", defaultTitle: "Prayer / Meditation / Personal Commitment", defaultStart: "07:30", defaultEnd: "08:00", defaultFlexibility: "FIXED", colorClass: "bg-stone-100 text-stone-900 border-stone-300" },
  { category: "STUDY_LEARNING", label: "Study & Learning (Confirmed)", defaultTitle: "Confirmed Study & Learning Block", defaultStart: "07:00", defaultEnd: "09:00", defaultFlexibility: "FIXED", colorClass: "bg-emerald-100 text-emerald-950 border-emerald-300" },
  { category: "OTHER", label: "Other Custom Activities", defaultTitle: "Custom Activity", defaultStart: "16:00", defaultEnd: "17:00", defaultFlexibility: "FLEXIBLE", colorClass: "bg-purple-100 text-purple-900 border-purple-200" },
];

export function hmToMinutes(hm: string, fallback = 0): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hm.trim());
  if (!m) return fallback;
  const hh = Number(m[1]);
  const mm = Number(m[2]);
  if (hh === 24 && mm === 0) return 1440;
  if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return fallback;
  return hh * 60 + mm;
}

export function minutesToHm(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(1440, Math.round(totalMinutes)));
  if (clamped === 1440) return "23:59";
  const hh = Math.floor(clamped / 60);
  const mm = clamped % 60;
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

function minutesToSlotEndHm(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(1440, Math.round(totalMinutes)));
  if (clamped === 1440) return "24:00";
  return minutesToHm(clamped);
}

export function expandCommitmentToDayIntervals(startHm: string, endHm: string): Array<{ start: number; end: number }> {
  const s = hmToMinutes(startHm, 0);
  const e = hmToMinutes(endHm, 0);
  if (s === e) return [];
  if (e > s) return [{ start: s, end: e }];
  // Cross-midnight (e.g. Sleep 23:00 -> 06:00) splits cleanly inside 24h day [0..1440]
  return [
    { start: 0, end: e },
    { start: s, end: 1440 },
  ];
}

export function mergeIntervals(intervals: Array<{ start: number; end: number }>): Array<{ start: number; end: number }> {
  if (intervals.length === 0) return [];
  const sorted = [...intervals].sort((a, b) => a.start - b.start);
  const merged: Array<{ start: number; end: number }> = [{ ...sorted[0] }];
  for (let i = 1; i < sorted.length; i++) {
    const prev = merged[merged.length - 1];
    if (sorted[i].start <= prev.end) {
      prev.end = Math.max(prev.end, sorted[i].end);
    } else {
      merged.push({ ...sorted[i] });
    }
  }
  return merged;
}

/**
 * Given a day's activities across 24h (0..1440), distinguishes Fixed, Flexible, Confirmed Study,
 * and Unallocated time, converting Confirmed Study + student-approved unallocatedUsagePct% into study slots.
 */
export function computeFreeStudyWindowsFrom24h(
  dayKey: DayKey,
  commitments: StudentCommitment[],
  maxDailyHours: number,
  unallocatedUsagePct = 70
): {
  freeSlots: AvailabilitySlot[];
  blockedMinutes: number;
  fixedMinutes: number;
  flexibleMinutes: number;
  confirmedStudyMinutes: number;
  unallocatedMinutes: number;
  freeStudyMinutes: number;
  cappedStudyMinutes: number;
  coveragePct: number;
} {
  const allOccupiedIntervals: Array<{ start: number; end: number }> = [];
  const studyConfirmedIntervals: Array<{ start: number; end: number }> = [];
  const nonStudyBlocked: Array<{ start: number; end: number }> = [];

  let fixedMinutes = 0;
  let flexibleMinutes = 0;
  let confirmedStudyMinutes = 0;

  for (const c of commitments) {
    if (!c.days.includes(dayKey)) continue;
    const expanded = expandCommitmentToDayIntervals(c.startHm, c.endHm);
    const dur = expanded.reduce((acc, iv) => acc + (iv.end - iv.start), 0);
    allOccupiedIntervals.push(...expanded);

    if (c.category === "STUDY_LEARNING") {
      confirmedStudyMinutes += dur;
      studyConfirmedIntervals.push(...expanded);
    } else {
      nonStudyBlocked.push(...expanded);
      if (c.flexibility === "FLEXIBLE") flexibleMinutes += dur;
      else fixedMinutes += dur;
    }
  }

  const mergedOccupied = mergeIntervals(allOccupiedIntervals);
  const totalAssignedMinutes = mergedOccupied.reduce((acc, b) => acc + (b.end - b.start), 0);
  const blockedMinutes = mergeIntervals(nonStudyBlocked).reduce((acc, b) => acc + (b.end - b.start), 0);
  const unallocatedMinutes = Math.max(0, 1440 - totalAssignedMinutes);
  const coveragePct = Math.min(100, Math.round((totalAssignedMinutes / 1440) * 100));

  // Unassigned / unallocated intervals (>= 25m)
  const unassignedGaps: Array<{ start: number; end: number }> = [];
  let cursor = 0;
  for (const b of mergedOccupied) {
    if (b.start - cursor >= 25) {
      unassignedGaps.push({ start: cursor, end: b.start });
    }
    cursor = Math.max(cursor, b.end);
  }
  if (1440 - cursor >= 25) {
    unassignedGaps.push({ start: cursor, end: 1440 });
  }

  // Only count student-approved % of unallocated time (default 70%, never blindly 100%)
  const pct = Math.max(0, Math.min(100, unallocatedUsagePct)) / 100;
  const approvedFromUnallocated = Math.round(
    unassignedGaps.reduce((acc, g) => acc + (g.end - g.start), 0) * pct
  );
  const freeStudyMinutes = confirmedStudyMinutes + approvedFromUnallocated;

  const maxAllowedMins = Math.max(60, Math.round(maxDailyHours * 60));
  let remainingCap = maxAllowedMins;
  let remainingUnallocBudget = approvedFromUnallocated;
  const freeSlots: AvailabilitySlot[] = [];

  // 1. Always place explicitly confirmed STUDY_LEARNING blocks first
  const mergedStudy = mergeIntervals(studyConfirmedIntervals);
  mergedStudy.forEach((win, idx) => {
    if (remainingCap < 25) return;
    const alloc = Math.min(win.end - win.start, remainingCap);
    freeSlots.push({
      id: `slot_${dayKey}_c_${idx + 1}`,
      startHm: minutesToHm(win.start),
      endHm: minutesToSlotEndHm(win.start + alloc),
      label: "Confirmed Study Block",
    });
    remainingCap -= alloc;
  });

  // 2. Supplement up to approved unallocated budget within daily cap
  unassignedGaps.forEach((win, idx) => {
    if (remainingCap < 25 || remainingUnallocBudget < 25) return;
    const alloc = Math.min(win.end - win.start, remainingCap, remainingUnallocBudget);
    if (alloc >= 25) {
      freeSlots.push({
        id: `slot_${dayKey}_u_${idx + 1}`,
        startHm: minutesToHm(win.start),
        endHm: minutesToSlotEndHm(win.start + alloc),
        label:
          win.start < 720
            ? "Morning Unallocated → Study"
            : win.start < 1050
            ? "Afternoon Unallocated → Study"
            : "Evening Unallocated → Study",
      });
      remainingCap -= alloc;
      remainingUnallocBudget -= alloc;
    }
  });

  freeSlots.sort((a, b) => hmToMinutes(a.startHm) - hmToMinutes(b.startHm));

  return {
    freeSlots,
    blockedMinutes,
    fixedMinutes,
    flexibleMinutes,
    confirmedStudyMinutes,
    unallocatedMinutes,
    freeStudyMinutes,
    cappedStudyMinutes: freeSlots.reduce(
      (acc, s) => acc + Math.max(0, hmToMinutes(s.endHm) - hmToMinutes(s.startHm)),
      0
    ),
    coveragePct,
  };
}

export function validateAvailabilityConflicts(params: {
  commitments: StudentCommitment[];
  weeklySlots?: Record<DayKey, AvailabilitySlot[]>;
}): string | null {
  const { commitments, weeklySlots } = params;
  for (const c of commitments) {
    if (hmToMinutes(c.startHm, -1) === hmToMinutes(c.endHm, -2)) {
      return `"${c.title}": Start time (${c.startHm}) and end time (${c.endHm}) cannot be the same.`;
    }
  }
  for (const day of ALL_DAY_KEYS) {
    const dayItems: Array<{ title: string; start: number; end: number; isStudy: boolean }> = [];
    for (const c of commitments) {
      if (!c.days.includes(day)) continue;
      for (const iv of expandCommitmentToDayIntervals(c.startHm, c.endHm)) {
        dayItems.push({ title: c.title, isStudy: c.category === "STUDY_LEARNING", ...iv });
      }
    }
    dayItems.sort((a, b) => a.start - b.start);
    for (let i = 1; i < dayItems.length; i++) {
      if (dayItems[i].start < dayItems[i - 1].end) {
        return `${day.toUpperCase()}: "${dayItems[i - 1].title}" (${minutesToHm(dayItems[i - 1].start)}–${minutesToHm(dayItems[i - 1].end)}) overlaps with "${dayItems[i].title}" (${minutesToHm(dayItems[i].start)}–${minutesToHm(dayItems[i].end)}).`;
      }
    }

    if (weeklySlots && weeklySlots[day]) {
      const slots = [...weeklySlots[day]]
        .map((s) => ({
          label: s.label || "Study Slot",
          start: hmToMinutes(s.startHm),
          end: hmToMinutes(s.endHm),
        }))
        .sort((a, b) => a.start - b.start);

      for (let i = 0; i < slots.length; i++) {
        if (slots[i].end <= slots[i].start) {
          return `${day.toUpperCase()}: Study slot end time must be after start time.`;
        }
        if (i > 0 && slots[i].start < slots[i - 1].end) {
          return `${day.toUpperCase()}: Two study slots overlap around ${minutesToHm(slots[i].start)}.`;
        }
        for (const blk of dayItems) {
          if (!blk.isStudy && slots[i].start < blk.end && blk.start < slots[i].end) {
            return `${day.toUpperCase()}: Study slot (${minutesToHm(slots[i].start)}–${minutesToHm(slots[i].end)}) conflicts with routine activity "${blk.title}".`;
          }
        }
      }
    }
  }
  return null;
}

export interface CommitmentOverlapInfo {
  day: DayKey;
  conflictId: string;
  conflictTitle: string;
  conflictStartHm: string;
  conflictEndHm: string;
  suggestedStartHm: string;
  suggestedEndHm: string;
}

function getDurationMinutesBetween(startHm: string, endHm: string): number {
  const s = hmToMinutes(startHm, 0);
  const e = hmToMinutes(endHm, 0);
  if (e === s) return 0;
  return e > s ? e - s : 1440 - s + e;
}

/**
 * Inspects whether a candidate activity overlaps any other commitment on any of its days,
 * and computes clean suggested shifted start/end times for each overlapping block.
 */
export function findCommitmentOverlaps(
  commitments: StudentCommitment[],
  candidate: StudentCommitment,
  editingId?: string | null
): CommitmentOverlapInfo[] {
  const candidateIntervals = expandCommitmentToDayIntervals(candidate.startHm, candidate.endHm);
  if (candidateIntervals.length === 0) return [];

  const overlaps: CommitmentOverlapInfo[] = [];
  for (const day of candidate.days) {
    const others = commitments.filter((c) => c.id !== editingId && c.days.includes(day));
    for (const other of others) {
      const otherIntervals = expandCommitmentToDayIntervals(other.startHm, other.endHm);
      const hasOverlap = candidateIntervals.some((ca) =>
        otherIntervals.some((ot) => ca.start < ot.end && ot.start < ca.end)
      );
      if (!hasOverlap) continue;

      const dur = getDurationMinutesBetween(other.startHm, other.endHm);
      const candEndMin = hmToMinutes(candidate.endHm, 0);
      const suggestedStartMin = candEndMin % 1440;
      const suggestedEndMin = Math.min(1440, suggestedStartMin + dur);

      overlaps.push({
        day,
        conflictId: other.id,
        conflictTitle: other.title,
        conflictStartHm: other.startHm,
        conflictEndHm: other.endHm,
        suggestedStartHm: minutesToHm(suggestedStartMin),
        suggestedEndHm: minutesToHm(suggestedEndMin === 1440 ? 0 : suggestedEndMin),
      });
    }
  }
  return overlaps;
}

/**
 * Applies an added/edited commitment cleanly. If it overlaps existing activities on any day,
 * automatically shifts overlapping blocks forward immediately after the new block's end time
 * (splitting multi-day blocks only on affected days when needed) and validates all 7 days.
 */
export function applyCommitmentWithAutoShift(
  commitments: StudentCommitment[],
  candidate: StudentCommitment,
  editingId?: string | null
):
  | {
      ok: true;
      commitments: StudentCommitment[];
      shiftedSummary: string[];
    }
  | {
      ok: false;
      error: string;
    } {
  const baseList = editingId
    ? commitments.map((c) => (c.id === editingId ? candidate : c))
    : [...commitments, candidate];

  const directErr = validateAvailabilityConflicts({ commitments: baseList });
  if (!directErr) {
    return { ok: true, commitments: baseList, shiftedSummary: [] };
  }

  // Work cleanly with per-day slices on days where overlaps occur, preserving unaffected days
  let working = baseList.map((c) => ({ ...c, days: [...c.days] }));
  const adjustedLabels = new Set<string>();

  for (const day of candidate.days) {
    const dayBlocks = working
      .filter((c) => c.days.includes(day))
      .map((c) => ({
        cmt: c,
        isCandidate: c.id === candidate.id,
        intervals: expandCommitmentToDayIntervals(c.startHm, c.endHm),
      }));

    const candEntry = dayBlocks.find((b) => b.isCandidate);
    if (!candEntry) continue;

    // Order non-candidate daytime/evening tasks chronologically; resolve collisions sequentially
    const candEndMin = hmToMinutes(candidate.endHm, 0);
    const candStartMin = hmToMinutes(candidate.startHm, 0);
    const candIsOvernight = candEndMin < candStartMin;

    const sortedOthers = dayBlocks
      .filter((b) => !b.isCandidate)
      .sort((a, b) => hmToMinutes(a.cmt.startHm, 0) - hmToMinutes(b.cmt.startHm, 0));

    // Anchor blocked boundary sequentially as shifted tasks advance
    let activePushCursor = 0;
    const candEveningFloor = candIsOvernight ? candStartMin : 1440;

    for (const entry of sortedOthers) {
      const other = entry.cmt;
      const oStart = hmToMinutes(other.startHm, 0);
      const oEnd = hmToMinutes(other.endHm, 0);
      const oIsOvernight = oEnd < oStart;
      if (oIsOvernight) {
        continue;
      }

      const oDur = oEnd - oStart;
      const collidesWithCandidate = candEntry.intervals.some(
        (ci) => ci.start < oEnd && oStart < ci.end
      );
      const collidesWithCursor = oStart < activePushCursor;

      // Push forward ONLY if overlapping candidate OR bumped by a previously shifted item
      if (!collidesWithCandidate && !collidesWithCursor) {
        continue;
      }

      // If a daytime block collides with the evening portion of overnight sleep (e.g. 22:30-23:30 vs sleep 23:00-07:00),
      // shift it earlier to finish right when sleep starts if it fits.
      if (candIsOvernight && collidesWithCandidate && oEnd > candStartMin && oStart >= 1080) {
        const earlierEnd = candStartMin;
        const earlierStart = earlierEnd - oDur;
        if (earlierStart < activePushCursor) {
          return {
            ok: false,
            error: `${day.toUpperCase()}: "${other.title}" (${other.startHm}–${other.endHm}) overlaps bedtime (${candidate.startHm}). Adjust one of them manually.`,
          };
        }
        const newStartHm = minutesToHm(earlierStart);
        const newEndHm = minutesToHm(earlierEnd);
        if (other.days.every((d) => candidate.days.includes(d))) {
          other.startHm = newStartHm;
          other.endHm = newEndHm;
        } else {
          other.days = other.days.filter((d) => d !== day);
          working.push({
            ...other,
            id: `${other.id}_sh_${day}`,
            days: [day],
            startHm: newStartHm,
            endHm: newEndHm,
          });
        }
        adjustedLabels.add(`"${other.title}" -> ${newStartHm}–${newEndHm}`);
        continue;
      }

      const pushAfter = collidesWithCandidate ? candEndMin : activePushCursor;
      const targetStart = Math.max(oStart, pushAfter, activePushCursor);
      const targetEnd = targetStart + oDur;

      if (targetEnd > candEveningFloor) {
        return {
          ok: false,
          error: `${day.toUpperCase()}: Not enough remaining daytime room to automatically shift "${other.title}" (${oDur} min). Shorten an earlier activity or pick a different time.`,
        };
      }

      const newStartHm = minutesToHm(targetStart);
      const newEndHm = minutesToHm(targetEnd);
      activePushCursor = targetEnd;

      // Apply shift ONLY to affected day if other spans extra untouched days
      if (other.days.every((d) => candidate.days.includes(d))) {
        other.startHm = newStartHm;
        other.endHm = newEndHm;
      } else {
        other.days = other.days.filter((d) => d !== day);
        working.push({
          ...other,
          id: `${other.id}_sh_${day}`,
          days: [day],
          startHm: newStartHm,
          endHm: newEndHm,
        });
      }
      adjustedLabels.add(`"${other.title}" -> ${newStartHm}–${newEndHm}`);
    }
  }

  working = working.filter((c) => c.days.length > 0);
  const finalErr = validateAvailabilityConflicts({ commitments: working });
  if (finalErr) {
    return { ok: false, error: finalErr };
  }

  return {
    ok: true,
    commitments: working,
    shiftedSummary: Array.from(adjustedLabels),
  };
}

export function buildDefault24hRoutineForUser(
  userId: string,
  workSituation: WorkSituation = "FULL_TIME_PREP",
  goal?: UserGoal
): { availability: StudentAvailability; commitments: StudentCommitment[] } {
  const nowIso = new Date().toISOString();
  const wake = goal?.architectProfile?.wakeUpTime || "06:00";
  const sleep = goal?.architectProfile?.sleepTime || "23:00";
  const weekdays: DayKey[] = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
  const monToFri: DayKey[] = ["mon", "tue", "wed", "thu", "fri"];

  const commitments: StudentCommitment[] = [
    {
      id: generateId("cmt"),
      userId,
      title: "Night Sleep",
      category: "SLEEP",
      days: weekdays,
      startHm: sleep,
      endHm: wake,
      isRecurring: true,
      createdAt: nowIso,
    },
    {
      id: generateId("cmt"),
      userId,
      title: "Fresh, Toothbrush & Bath",
      category: "FRESH_BATH",
      days: weekdays,
      startHm: "06:00",
      endHm: "06:45",
      isRecurring: true,
      createdAt: nowIso,
    },
    {
      id: generateId("cmt"),
      userId,
      title: "Breakfast & Morning Tea",
      category: "MEALS",
      days: weekdays,
      startHm: "08:30",
      endHm: "09:00",
      isRecurring: true,
      createdAt: nowIso,
    },
    {
      id: generateId("cmt"),
      userId,
      title: "Lunch Break",
      category: "MEALS",
      days: weekdays,
      startHm: "13:00",
      endHm: "13:45",
      isRecurring: true,
      createdAt: nowIso,
    },
    {
      id: generateId("cmt"),
      userId,
      title: "Gym / Sports / Walk",
      category: "GYM_SPORTS",
      days: weekdays,
      startHm: "18:00",
      endHm: "18:45",
      isRecurring: true,
      createdAt: nowIso,
    },
    {
      id: generateId("cmt"),
      userId,
      title: "Cooking & Household Chores",
      category: "COOKING_CHORES",
      days: weekdays,
      startHm: "18:45",
      endHm: "19:30",
      isRecurring: true,
      createdAt: nowIso,
    },
    {
      id: generateId("cmt"),
      userId,
      title: "Dinner & Family Time",
      category: "MEALS",
      days: weekdays,
      startHm: "21:15",
      endHm: "22:00",
      isRecurring: true,
      createdAt: nowIso,
    },
  ];

  if (workSituation === "FULL_TIME_JOB" || workSituation === "PART_TIME_JOB") {
    commitments.push({
      id: generateId("cmt"),
      userId,
      title: workSituation === "FULL_TIME_JOB" ? "Office / Work Shift" : "Part-Time Job Shift",
      category: "WORK",
      days: monToFri,
      startHm: goal?.architectProfile?.workHoursStart || "09:30",
      endHm: workSituation === "FULL_TIME_JOB" ? (goal?.architectProfile?.workHoursEnd || "17:45") : "13:00",
      isRecurring: true,
      createdAt: nowIso,
    });
    if ((goal?.commuteMinutes ?? 30) > 0) {
      commitments.push({
        id: generateId("cmt"),
        userId,
        title: "Daily Commute / Transit",
        category: "COMMUTE",
        days: monToFri,
        startHm: "09:00",
        endHm: "09:30",
        isRecurring: true,
        createdAt: nowIso,
      });
    }
  } else if (workSituation === "FULL_TIME_STUDENT") {
    commitments.push({
      id: generateId("cmt"),
      userId,
      title: "College Lectures & Labs",
      category: "COLLEGE",
      days: monToFri,
      startHm: "09:30",
      endHm: "13:00",
      isRecurring: true,
      createdAt: nowIso,
    });
  }

  const maxDailyHours = Math.max(3, Math.min(10, goal?.dailyHours ?? (workSituation === "FULL_TIME_JOB" ? 4.5 : 7)));
  const weeklySlots = {} as Record<DayKey, AvailabilitySlot[]>;
  for (const day of ALL_DAY_KEYS) {
    weeklySlots[day] = computeFreeStudyWindowsFrom24h(day, commitments, maxDailyHours).freeSlots;
  }

  const availability: StudentAvailability = {
    id: generateId("avail"),
    userId,
    routineMode: goal?.routineMode ?? "DETAILED_24H",
    weeklySlots,
    weeklyHolidays: goal?.architectProfile?.weekendAvailability === "NO" ? ["sat", "sun"] : [],
    unavailableDates: goal?.unavailableDates ?? [],
    preferredSessionMinutes: goal?.preferredSessionMinutes ?? 45,
    breakMinutes: 10,
    maxDailyHours,
    preferredLanguage: goal?.preferredLanguage ?? "BOTH",
    updatedAt: nowIso,
  };

  return { availability, commitments };
}

export function getOrBuildStudentAvailability(
  db: DatabaseSchema,
  userId: string
): { availability: StudentAvailability; commitments: StudentCommitment[] } {
  const goal = db.userGoals.find((g) => g.userId === userId && g.isActive);
  const existing = (db.studentAvailabilities || []).find((a) => a.userId === userId);
  const existingCommitments = (db.studentCommitments || []).filter((c) => c.userId === userId);
  if (existing) {
    return { availability: existing, commitments: existingCommitments };
  }
  return buildDefault24hRoutineForUser(userId, goal?.workSituation ?? "FULL_TIME_PREP", goal);
}

/**
 * Deterministic 9-Category Preparation Time Estimation Engine.
 * Calculates hours dynamically based on mapped uncompleted syllabus topics, topic complexity/difficulty,
 * preparation level, resources, baseline/mock accuracy, and unresolved mistakes.
 */
export function estimatePreparationBreakdown(
  db: DatabaseSchema,
  userId: string,
  goal: UserGoal,
  mappedTopics: Topic[]
): PreparationTimeBreakdown {
  const completedIds = new Set(
    db.topicProgress
      .filter((tp) => tp.userId === userId && ["COMPLETED", "PRACTICE_COMPLETED", "REVISED", "MASTERED"].includes(tp.status))
      .map((tp) => tp.topicId)
  );
  const remainingTopics = mappedTopics.filter((t) => !completedIds.has(t.id));

  const levelFactor =
    goal.preparationLevel === "BEGINNER"
      ? 1.25
      : goal.preparationLevel === "ADVANCED"
      ? 0.78
      : 1.0;

  const atts = db.testAttempts.filter((a) => a.userId === userId && a.status !== "IN_PROGRESS");
  const measuredAccuracy =
    atts.length > 0
      ? Math.round(atts.reduce((acc, a) => acc + a.accuracy, 0) / atts.length)
      : goal.architectProfile?.averageMockScore ?? null;

  const accuracyMult =
    measuredAccuracy !== null && measuredAccuracy < 55
      ? 1.2
      : measuredAccuracy !== null && measuredAccuracy < 70
      ? 1.08
      : 0.95;

  const resourceKeysCount = goal.architectProfile?.resourcesChecklist
    ? Object.values(goal.architectProfile.resourcesChecklist).filter(Boolean).length
    : 5;
  const resourceFactor = resourceKeysCount >= 6 ? 0.95 : 1.05;

  let rawConceptMins = 0;
  let hardCount = 0;
  for (const t of remainingTopics) {
    const diffMult = t.difficulty === "HARD" ? 1.35 : t.difficulty === "MEDIUM" ? 1.0 : 0.78;
    if (t.difficulty === "HARD") hardCount++;
    rawConceptMins += Math.max(120, (t.estimatedMinutes || 60) * 3.5) * diffMult;
  }

  const weakSubjectsCount = goal.subjectRatings
    ? Object.values(goal.subjectRatings).filter((r) => r === "WEAK" || r === "NOT_STARTED").length
    : Object.values(goal.subjectConfidence || {}).filter((c) => c <= 2).length;
  const unresolvedMistakesCount = (db.mistakeLogs || []).filter(
    (m) => m.userId === userId && !m.resolved
  ).length;

  const goalScale =
    goal.goalFilter === "FAST_TRACK_REVISION"
      ? 0.65
      : goal.goalFilter === "SCORE_80_PLUS" || goal.goalFilter === "TOP_RANK_INTENSIVE"
      ? 1.15
      : 1.0;

  const conceptLearningHours = Math.max(10, Math.round((rawConceptMins / 60) * levelFactor * resourceFactor * goalScale));
  const chapterCompletionHours = Math.max(6, Math.round(conceptLearningHours * 0.28));
  const practiceQuestionsHours = Math.max(8, Math.round(remainingTopics.length * 1.4 * accuracyMult * goalScale));
  const previousYearQuestionsHours = Math.max(6, Math.round(remainingTopics.length * 0.95 * goalScale));
  const revisionHours = Math.max(8, Math.round((conceptLearningHours + chapterCompletionHours) * 0.34));
  const mockCountTarget = goal.goalFilter === "SCORE_80_PLUS" || goal.goalFilter === "TOP_RANK_INTENSIVE" ? 16 : 10;
  const mockTestsHours = mockCountTarget;
  const mockTestAnalysisHours = Math.round(mockCountTarget * 0.85);
  const weakTopicImprovementHours = Math.max(
    4,
    Math.round(weakSubjectsCount * 6 + hardCount * 1.2 + unresolvedMistakesCount * 0.5)
  );
  const subtotal =
    conceptLearningHours +
    chapterCompletionHours +
    practiceQuestionsHours +
    previousYearQuestionsHours +
    revisionHours +
    mockTestsHours +
    mockTestAnalysisHours +
    weakTopicImprovementHours;
  const bufferHours = Math.max(6, Math.round(subtotal * 0.1));
  const totalEstimatedHours = subtotal + bufferHours;

  return {
    conceptLearningHours,
    chapterCompletionHours,
    practiceQuestionsHours,
    previousYearQuestionsHours,
    revisionHours,
    mockTestsHours,
    mockTestAnalysisHours,
    weakTopicImprovementHours,
    bufferHours,
    totalEstimatedHours,
    remainingTopicsCount: remainingTopics.length,
    explanationNotes: [
      `Estimated for ${remainingTopics.length} remaining topic(s) at ${goal.preparationLevel.toLowerCase()} pace (${levelFactor}x depth multiplier).`,
      measuredAccuracy !== null
        ? `Mock/diagnostic accuracy (${measuredAccuracy}%) adjusts practice & weak-topic remediation by ${accuracyMult}x.`
        : "No baseline test recorded yet; default calibration allocates balanced MCQ + PYQ blocks.",
      `Includes 10% buffer (${bufferHours}h) plus ${mockCountTarget} full mock & error-analysis cycles.`,
    ],
  };
}

/**
 * Compares actual available study capacity between today and targetExamDate
 * against estimated total preparation requirements, returning a transparent 4-tier feasibility report.
 */
export function calculateFeasibilityReport(
  db: DatabaseSchema,
  userId: string,
  goal: UserGoal,
  availability: StudentAvailability,
  breakdown: PreparationTimeBreakdown,
  mappedTopics: Topic[]
): FeasibilityReport {
  const startDate = todayIsoDate();
  let totalDays = Math.max(14, goal.durationMonths * 30);
  let targetExamDate = goal.targetExamDate || addDaysIso(startDate, totalDays);
  if (goal.targetExamDate) {
    const diff = Math.ceil(
      (new Date(goal.targetExamDate).getTime() - new Date(startDate).getTime()) / 86400000
    );
    if (diff >= 7) {
      totalDays = diff;
      targetExamDate = goal.targetExamDate;
    }
  }

  const holidaySet = new Set(availability.weeklyHolidays || []);
  const unavailableSet = new Set([
    ...(availability.unavailableDates || []),
    ...(goal.unavailableDates || []),
  ]);

  let activeStudyDays = 0;
  let totalAvailableMinutes = 0;
  const effectiveCapHours = Math.max(1, Math.min(availability.maxDailyHours, goal.dailyHours));
  for (let d = 0; d < totalDays; d++) {
    const dateStr = addDaysIso(startDate, d);
    if (unavailableSet.has(dateStr)) continue;
    const dow = new Date(`${dateStr}T00:00:00.000Z`).getUTCDay();
    const dayKey = JS_DAY_TO_KEY[dow];
    if (holidaySet.has(dayKey)) continue;

    const slots = availability.weeklySlots[dayKey] || [];
    const slotMins = slots.reduce(
      (acc, s) => acc + Math.max(0, hmToMinutes(s.endHm) - hmToMinutes(s.startHm)),
      0
    );
    const maxMins = Math.round(effectiveCapHours * 60);
    const dayMins = slotMins > 0 ? Math.min(maxMins, slotMins) : Math.round((goal.weeklyAvailability?.[dayKey] ?? effectiveCapHours) * 60);
    if (dayMins > 0) {
      activeStudyDays++;
      totalAvailableMinutes += Math.min(maxMins, dayMins);
    }
  }

  const totalAvailableHours = Math.max(0, Math.round(totalAvailableMinutes / 60));
  const totalRequiredHours = breakdown.totalEstimatedHours;
  const ratio = totalRequiredHours > 0 ? totalAvailableHours / totalRequiredHours : 1;

  let status: FeasibilityStatus = "ACHIEVABLE";
  let label = "Achievable";
  if (ratio < 0.72) {
    status = "NOT_CURRENTLY_FEASIBLE";
    label = "Not currently feasible";
  } else if (ratio < 0.88) {
    status = "AT_RISK";
    label = "At risk";
  } else if (ratio < 1.05) {
    status = "ACHIEVABLE_WITH_ADJUSTMENTS";
    label = "Achievable with adjustments";
  }

  const timeDeficitHours = Math.max(0, totalRequiredHours - totalAvailableHours);
  const weeksLeft = Math.max(1, totalDays / 7);
  const additionalHoursNeededPerWeek =
    timeDeficitHours > 0 ? Number((timeDeficitHours / weeksLeft).toFixed(1)) : 0;

  const subjectLookup = new Map(db.subjects.map((s) => [s.id, s.nameEn]));
  const completedIds = new Set(
    db.topicProgress
      .filter((tp) => tp.userId === userId && ["COMPLETED", "PRACTICE_COMPLETED", "REVISED", "MASTERED"].includes(tp.status))
      .map((tp) => tp.topicId)
  );
  const priorityTopicsToFocus = mappedTopics
    .filter((t) => !completedIds.has(t.id))
    .slice(0, 6)
    .map((t) => ({
      topicId: t.id,
      title: t.titleEn,
      subjectName: subjectLookup.get(t.subjectId) || "Core GS",
      hoursNeeded: Number((Math.max(90, (t.estimatedMinutes || 60) * 3) / 60).toFixed(1)),
    }));

  const alternativeStrategies: string[] = [];
  if (timeDeficitHours > 0) {
    alternativeStrategies.push(
      `Add ${additionalHoursNeededPerWeek}h/week by opening an extra morning or weekend study slot.`
    );
    alternativeStrategies.push(
      "Switch to High-Weightage Shared Topics First + PYQ Pattern Blitz (Fast-Track Revision mode)."
    );
    alternativeStrategies.push(
      `Extend your preparation target window by ~${Math.max(2, Math.ceil(timeDeficitHours / Math.max(14, (totalAvailableHours / weeksLeft) || 14)))} week(s) for full conceptual completion.`
    );
  } else {
    alternativeStrategies.push(
      "Your current availability covers the full 9-part preparation estimate with built-in revision & buffer capacity."
    );
  }

  const honestSummary =
    status === "ACHIEVABLE"
      ? `Achievable: Your ${totalAvailableHours}h available capacity across ${activeStudyDays} active days cleanly covers the ${totalRequiredHours}h total estimate.`
      : `${label}: Total requirement is ${totalRequiredHours}h vs ${totalAvailableHours}h available (${timeDeficitHours}h deficit). Needs +${additionalHoursNeededPerWeek}h/week or priority-topic focusing — we do not pretend this fits silently.`;

  return {
    status,
    label,
    startDate,
    targetExamDate,
    totalDays,
    activeStudyDays,
    totalRequiredHours,
    totalAvailableHours,
    timeDeficitHours,
    additionalHoursNeededPerWeek,
    priorityTopicsToFocus,
    alternativeStrategies,
    honestSummary,
  };
}

export interface Day24hBreakdownMetrics {
  dayKey: DayKey;
  isHoliday: boolean;
  fixedMinutes: number;
  flexibleMinutes: number;
  confirmedStudyMinutes: number;
  adaptiveGapStudyMinutes: number;
  studyTotalMinutes: number;
  restBufferMinutes: number;
  unallocatedMinutes: number;
  routineTotalMinutes: number;
  freeSlots: Array<{ startHm: string; endHm: string }>;
}

/**
 * Reconciles all 1440 minutes (24 hours) of a single day across Fixed Commitments,
 * Flexible Tasks, Study Allocation, and Protected Rest Buffer for 24-hour Pie Chart visualizations.
 */
export function compute24hPieMetrics(params: {
  dayKey: DayKey;
  commitments: StudentCommitment[];
  maxDailyHours: number;
  unallocatedUsagePct?: number;
  isHoliday?: boolean;
}): Day24hBreakdownMetrics {
  const {
    dayKey,
    commitments,
    maxDailyHours,
    unallocatedUsagePct = 70,
    isHoliday = false,
  } = params;

  const calc = computeFreeStudyWindowsFrom24h(
    dayKey,
    commitments,
    maxDailyHours,
    unallocatedUsagePct
  );

  const studyTotalMinutes = isHoliday ? 0 : calc.cappedStudyMinutes;
  const confirmedStudyMinutes = isHoliday
    ? 0
    : Math.min(calc.confirmedStudyMinutes, studyTotalMinutes);
  const adaptiveGapStudyMinutes = Math.max(0, studyTotalMinutes - confirmedStudyMinutes);
  const routineTotalMinutes = calc.fixedMinutes + calc.flexibleMinutes;
  const restBufferMinutes = Math.max(0, 1440 - routineTotalMinutes - studyTotalMinutes);

  return {
    dayKey,
    isHoliday,
    fixedMinutes: calc.fixedMinutes,
    flexibleMinutes: calc.flexibleMinutes,
    confirmedStudyMinutes,
    adaptiveGapStudyMinutes,
    studyTotalMinutes,
    restBufferMinutes,
    unallocatedMinutes: calc.unallocatedMinutes,
    routineTotalMinutes,
    freeSlots: isHoliday ? [] : calc.freeSlots,
  };
}
