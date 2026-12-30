import { generateId } from "@/lib/auth/crypto";
import { MPSC_SUBJECT_CHAPTER_CATALOG } from "@/lib/content/mpsc-chapters-catalog";
import { getIstDateKey, getIstDayKeyFromDateIso } from "@/lib/utils/ist-time";
import { computeFreeStudyWindowsFrom24h } from "@/services/availability.service";
import {
  pruneAutoTemplateSessionsInDraft,
  summarizeDailyStudyTaskBuckets,
} from "@/services/progress-metrics.service";
import type {
  CustomStudyChapter,
  CustomStudySubject,
  DailyPlanningMode,
  DailyStudyTask,
  DailyTaskPriority,
  DailyTaskStatus,
  DatabaseSchema,
  StudentCommitment,
  StudySessionWindow,
} from "@/types/domain";

export interface CatalogSubjectItem {
  id: string;
  nameEn: string;
  nameMr: string;
  slug: string;
  color: string;
  isCustom: boolean;
}

export interface CatalogChapterItem {
  id: string;
  subjectId: string;
  subjectName: string;
  titleEn: string;
  titleMr: string;
  suggestedMinutes: number;
  isCustom: boolean;
}

export interface DayCapacitySummary {
  studyDate: string;
  availableMinutes: number;
  availableHours: number;
  plannedMinutes: number;
  plannedHours: number;
  completedMinutes: number;
  completedHours: number;
  remainingAvailableMinutes: number;
  exceedsAvailable: boolean;
  excessMinutes: number;
  warningMessage: string | null;
}

export interface SubjectTaskProgressGroup {
  subjectId: string;
  subjectName: string;
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  pendingTasks: number;
  plannedMinutes: number;
  completedMinutes: number;
  completionPct: number;
  tasks: DailyStudyTask[];
}

export interface ChapterTaskProgressGroup {
  chapterId: string;
  chapterName: string;
  subjectId: string;
  subjectName: string;
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  pendingTasks: number;
  plannedMinutes: number;
  completionPct: number;
}

export interface DailyTaskProgressSummary {
  studyDate: string;
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  pendingTasks: number;
  remainingTasks: number;
  plannedMinutes: number;
  plannedHours: number;
  completedMinutes: number;
  completedHours: number;
  actualTrackedMinutes: number;
  actualTrackedHours: number;
  dailyCompletionPct: number;
  subjectProgress: SubjectTaskProgressGroup[];
  chapterProgress: ChapterTaskProgressGroup[];
  weeklyStats: {
    totalTasks: number;
    completedTasks: number;
    pendingTasks: number;
    completionPct: number;
    dailyBars: Array<{ date: string; label: string; total: number; completed: number; pct: number }>;
  };
  monthlyStats: {
    totalTasks: number;
    completedTasks: number;
    pendingTasks: number;
    completionPct: number;
  };
  overallStats: {
    totalTopicsAdded: number;
    totalTopicsCompleted: number;
    totalPendingTopics: number;
    overallCompletionPct: number;
    allSubjectsBreakdown: Array<{
      subjectId: string;
      subjectName: string;
      totalTasks: number;
      completedTasks: number;
      completionPct: number;
    }>;
  };
}

function hmToMinutes(hm: string): number {
  const [h, m] = hm.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

function formatHm(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(24 * 60, Math.round(totalMinutes)));
  const hh = Math.floor(clamped / 60);
  const mm = clamped % 60;
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

function addDaysIso(dateIso: string, deltaDays: number): string {
  const base = new Date(`${dateIso}T00:00:00Z`);
  if (Number.isNaN(base.getTime())) return getIstDateKey();
  base.setUTCDate(base.getUTCDate() + deltaDays);
  return base.toISOString().slice(0, 10);
}

function classifyWindowName(startHm: string, index: number): string {
  const min = hmToMinutes(startHm);
  if (min < 12 * 60) return "Morning";
  if (min < 17 * 60) return "Afternoon";
  if (min < 20 * 60 + 30) return "Evening";
  if (min <= 24 * 60) return "Night";
  return `Session ${index + 1}`;
}

/**
 * Resolves the student's structured daily study sessions (Morning, Afternoon, Evening, Night)
 * respecting their saved 24-hour routine commitments, holidays, or active goal dailyHours.
 */
export function getStudentDailySessions(
  db: DatabaseSchema,
  userId: string,
  studyDate: string,
  routineCommitments?: StudentCommitment[]
): {
  sessions: StudySessionWindow[];
  availableMinutes: number;
  isWeeklyOffDay: boolean;
} {
  const activeGoal = db.userGoals.find((g) => g.userId === userId && g.isActive);
  const avail = (db.studentAvailabilities || []).find((a) => a.userId === userId);
  const commitments =
    routineCommitments ??
    (db.studentCommitments || []).filter((c) => c.userId === userId);
  const dayKey = getIstDayKeyFromDateIso(studyDate);

  const isHoliday = Boolean(avail?.weeklyHolidays?.includes(dayKey));
  const isUnavailableDate = Boolean(avail?.unavailableDates?.includes(studyDate));

  if (isHoliday || isUnavailableDate) {
    return {
      sessions: [],
      availableMinutes: 0,
      isWeeklyOffDay: true,
    };
  }

  // 1. Derive directly from 24-hour routine commitments when available
  if (commitments.length > 0 || avail) {
    const calc = computeFreeStudyWindowsFrom24h(
      dayKey,
      commitments,
      avail?.maxDailyHours ?? 24,
      avail?.unallocatedUsagePct ?? 70
    );
    const derived: StudySessionWindow[] = calc.freeSlots.map((slot, idx) => ({
      sessionName: slot.label && !slot.label.startsWith("Study Slot")
        ? slot.label
        : classifyWindowName(slot.startHm, idx),
      startTime: slot.startHm,
      endTime: slot.endHm,
      durationMinutes: Math.max(15, hmToMinutes(slot.endHm) - hmToMinutes(slot.startHm)),
    }));
    if (derived.length > 0) {
      // Deduplicate identical names cleanly ("Morning", "Morning (2)")
      const counts = new Map<string, number>();
      const labeled = derived.map((s) => {
        const seen = counts.get(s.sessionName) ?? 0;
        counts.set(s.sessionName, seen + 1);
        return seen === 0
          ? s
          : { ...s, sessionName: `${s.sessionName} ${seen + 1}` };
      });
      return {
        sessions: labeled,
        availableMinutes: Math.max(30, calc.cappedStudyMinutes),
        isWeeklyOffDay: false,
      };
    }
  }

  // 2. If goal has explicitly configured preferredStudySessions, use them
  if (activeGoal?.preferredStudySessions && activeGoal.preferredStudySessions.length > 0) {
    const total = activeGoal.preferredStudySessions.reduce(
      (sum, s) => sum + Math.max(15, s.durationMinutes),
      0
    );
    return {
      sessions: activeGoal.preferredStudySessions,
      availableMinutes: total,
      isWeeklyOffDay: false,
    };
  }

  // 3. Fallback: build crisp Morning / Afternoon / Evening / Night windows scaled to dailyHours
  const dailyHours = Math.max(1, Math.min(16, Number(activeGoal?.dailyHours ?? 6)));
  const totalTargetMins = Math.round(dailyHours * 60);

  if (totalTargetMins === 360) {
    return {
      sessions: [
        { sessionName: "Morning", startTime: "06:00", endTime: "08:00", durationMinutes: 120 },
        { sessionName: "Afternoon", startTime: "14:00", endTime: "15:00", durationMinutes: 60 },
        { sessionName: "Evening", startTime: "18:00", endTime: "20:00", durationMinutes: 120 },
        { sessionName: "Night", startTime: "21:00", endTime: "22:00", durationMinutes: 60 },
      ],
      availableMinutes: 360,
      isWeeklyOffDay: false,
    };
  }

  const morningMins = Math.max(30, Math.round(totalTargetMins * 0.34));
  const afternoonMins = totalTargetMins >= 180 ? Math.max(30, Math.round(totalTargetMins * 0.17)) : 0;
  const eveningMins = Math.max(30, Math.round(totalTargetMins * 0.32));
  const nightMins = Math.max(0, totalTargetMins - morningMins - afternoonMins - eveningMins);

  const windows: StudySessionWindow[] = [
    {
      sessionName: "Morning",
      startTime: "06:00",
      endTime: formatHm(6 * 60 + morningMins),
      durationMinutes: morningMins,
    },
  ];
  if (afternoonMins > 0) {
    windows.push({
      sessionName: "Afternoon",
      startTime: "14:00",
      endTime: formatHm(14 * 60 + afternoonMins),
      durationMinutes: afternoonMins,
    });
  }
  windows.push({
    sessionName: "Evening",
    startTime: "18:00",
    endTime: formatHm(18 * 60 + eveningMins),
    durationMinutes: eveningMins,
  });
  if (nightMins >= 30) {
    windows.push({
      sessionName: "Night",
      startTime: "21:00",
      endTime: formatHm(21 * 60 + nightMins),
      durationMinutes: nightMins,
    });
  }

  const sumMins = windows.reduce((s, w) => s + w.durationMinutes, 0);
  return {
    sessions: windows,
    availableMinutes: sumMins,
    isWeeklyOffDay: false,
  };
}

/**
 * Combines built-in 11 MPSC subjects + rich chapter catalog + user's own custom subjects & chapters.
 */
export function getSubjectAndChapterCatalogForUser(
  db: DatabaseSchema,
  userId: string
): {
  subjects: CatalogSubjectItem[];
  chaptersBySubject: Record<string, CatalogChapterItem[]>;
} {
  const builtinSubjects: CatalogSubjectItem[] = db.subjects
    .filter((s) => s.status === "PUBLISHED")
    .sort((a, b) => a.order - b.order)
    .map((s) => ({
      id: s.id,
      nameEn: s.nameEn,
      nameMr: s.nameMr,
      slug: s.slug,
      color: s.color || "#7a0d27",
      isCustom: false,
    }));

  const userCustomSubjects: CatalogSubjectItem[] = (db.customSubjects || [])
    .filter((s) => s.userId === userId)
    .map((s) => ({
      id: s.id,
      nameEn: s.nameEn,
      nameMr: s.nameMr || s.nameEn,
      slug: s.slug,
      color: s.color || "#7a0d27",
      isCustom: true,
    }));

  const subjects = [...builtinSubjects, ...userCustomSubjects];
  const chaptersBySubject: Record<string, CatalogChapterItem[]> = {};

  for (const sub of subjects) {
    const items: CatalogChapterItem[] = [];
    const seenTitles = new Set<string>();

    const curated = MPSC_SUBJECT_CHAPTER_CATALOG[sub.id] || [];
    for (const ch of curated) {
      const key = ch.titleEn.toLowerCase().trim();
      if (seenTitles.has(key)) continue;
      seenTitles.add(key);
      items.push({
        id: ch.id,
        subjectId: sub.id,
        subjectName: sub.nameEn,
        titleEn: ch.titleEn,
        titleMr: ch.titleMr,
        suggestedMinutes: ch.suggestedMinutes ?? 45,
        isCustom: false,
      });
    }

    const dbChaps = db.chapters
      .filter((c) => c.subjectId === sub.id && c.status === "PUBLISHED")
      .sort((a, b) => a.order - b.order);
    for (const c of dbChaps) {
      const key = c.titleEn.toLowerCase().trim();
      if (seenTitles.has(key)) continue;
      seenTitles.add(key);
      items.push({
        id: c.id,
        subjectId: sub.id,
        subjectName: sub.nameEn,
        titleEn: c.titleEn,
        titleMr: c.titleMr,
        suggestedMinutes: c.estimatedMinutes || 45,
        isCustom: false,
      });
    }

    const customChaps = (db.customChapters || []).filter(
      (c) => c.userId === userId && c.subjectId === sub.id
    );
    for (const cc of customChaps) {
      items.push({
        id: cc.id,
        subjectId: sub.id,
        subjectName: sub.nameEn,
        titleEn: cc.titleEn,
        titleMr: cc.titleMr || cc.titleEn,
        suggestedMinutes: 45,
        isCustom: true,
      });
    }

    chaptersBySubject[sub.id] = items;
  }

  return { subjects, chaptersBySubject };
}

export function createCustomSubjectForUser(
  db: DatabaseSchema,
  userId: string,
  input: { nameEn: string; nameMr?: string }
): CustomStudySubject {
  if (!db.customSubjects) db.customSubjects = [];
  const trimmed = input.nameEn.trim();
  const lower = trimmed.toLowerCase();

  const existingBuiltin = db.subjects.find(
    (s) => s.nameEn.toLowerCase().trim() === lower
  );
  if (existingBuiltin) {
    return {
      id: existingBuiltin.id,
      userId,
      nameEn: existingBuiltin.nameEn,
      nameMr: existingBuiltin.nameMr,
      slug: existingBuiltin.slug,
      color: existingBuiltin.color,
      createdAt: new Date().toISOString(),
    };
  }

  const existingCustom = db.customSubjects.find(
    (s) => s.userId === userId && s.nameEn.toLowerCase().trim() === lower
  );
  if (existingCustom) return existingCustom;

  const subject: CustomStudySubject = {
    id: generateId("csub"),
    userId,
    nameEn: trimmed,
    nameMr: input.nameMr?.trim() || trimmed,
    slug: lower.replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "custom-subject",
    color: "#7a0d27",
    createdAt: new Date().toISOString(),
  };
  db.customSubjects.push(subject);
  return subject;
}

export function createCustomChapterForUser(
  db: DatabaseSchema,
  userId: string,
  input: { subjectId: string; titleEn: string; titleMr?: string }
): CustomStudyChapter | null {
  if (!db.customChapters) db.customChapters = [];
  const { subjects } = getSubjectAndChapterCatalogForUser(db, userId);
  const sub = subjects.find((s) => s.id === input.subjectId);
  if (!sub) return null;

  const trimmed = input.titleEn.trim();
  const lower = trimmed.toLowerCase();

  const existingCustom = db.customChapters.find(
    (c) =>
      c.userId === userId &&
      c.subjectId === input.subjectId &&
      c.titleEn.toLowerCase().trim() === lower
  );
  if (existingCustom) return existingCustom;

  const chapter: CustomStudyChapter = {
    id: generateId("cch"),
    userId,
    subjectId: sub.id,
    subjectName: sub.nameEn,
    titleEn: trimmed,
    titleMr: input.titleMr?.trim() || trimmed,
    createdAt: new Date().toISOString(),
  };
  db.customChapters.push(chapter);
  return chapter;
}

export function computeDayCapacitySummary(
  db: DatabaseSchema,
  userId: string,
  studyDate: string,
  routineCommitments?: StudentCommitment[]
): DayCapacitySummary {
  const { availableMinutes } = getStudentDailySessions(
    db,
    userId,
    studyDate,
    routineCommitments
  );
  const tasks = (db.dailyStudyTasks || []).filter(
    (t) => t.userId === userId && t.studyDate === studyDate
  );
  const plannedMinutes = tasks.reduce((s, t) => s + t.durationMinutes, 0);
  const completedMinutes = tasks
    .filter((t) => t.status === "COMPLETED")
    .reduce((s, t) => s + t.durationMinutes, 0);
  const excessMinutes = Math.max(0, plannedMinutes - availableMinutes);
  const exceedsAvailable = availableMinutes > 0 ? plannedMinutes > availableMinutes : plannedMinutes > 0;

  return {
    studyDate,
    availableMinutes,
    availableHours: Number((availableMinutes / 60).toFixed(2)),
    plannedMinutes,
    plannedHours: Number((plannedMinutes / 60).toFixed(2)),
    completedMinutes,
    completedHours: Number((completedMinutes / 60).toFixed(2)),
    remainingAvailableMinutes: Math.max(0, availableMinutes - plannedMinutes),
    exceedsAvailable,
    excessMinutes,
    warningMessage: exceedsAvailable
      ? availableMinutes === 0
        ? `Note: ${studyDate} is marked as a rest/unavailable day, but ${Math.round(plannedMinutes)} min of tasks are planned.`
        : `Warning: Planned tasks (${(plannedMinutes / 60).toFixed(1)} hrs) exceed your available daily study time (${(availableMinutes / 60).toFixed(1)} hrs) by ${excessMinutes} min. Consider moving some topics to tomorrow or shortening durations.`
      : null,
  };
}

export function createDailyStudyTasksForUser(
  db: DatabaseSchema,
  userId: string,
  input: {
    examType?: string;
    studyDate: string;
    subjectId: string;
    subjectName?: string;
    chapterId: string;
    chapterName?: string;
    topicName?: string;
    topics?: Array<{
      topicName: string;
      durationMinutes?: number;
      priority?: DailyTaskPriority;
      notes?: string;
    }>;
    durationMinutes?: number;
    sessionName: string;
    sessionStartTime: string;
    sessionEndTime: string;
    priority?: DailyTaskPriority;
    status?: DailyTaskStatus;
    notes?: string;
    source?: "SELF_CREATED" | "MYPREPMASTER_SUGGESTED";
    idempotencyKey?: string;
  },
  routineCommitments?: StudentCommitment[]
): {
  createdTasks: DailyStudyTask[];
  capacity: DayCapacitySummary;
} {
  if (!db.dailyStudyTasks) db.dailyStudyTasks = [];

  // Prevent duplicate task creation on retried submission
  if (input.idempotencyKey) {
    const existing = db.dailyStudyTasks.filter(
      (t) =>
        t.userId === userId &&
        t.studyDate === input.studyDate &&
        t.idempotencyKey === input.idempotencyKey
    );
    if (existing.length > 0) {
      return {
        createdTasks: existing,
        capacity: computeDayCapacitySummary(db, userId, input.studyDate, routineCommitments),
      };
    }
  }

  const activeGoal = db.userGoals.find((g) => g.userId === userId && g.isActive);
  const { subjects, chaptersBySubject } = getSubjectAndChapterCatalogForUser(db, userId);

  const matchedSub = subjects.find((s) => s.id === input.subjectId);
  const subjectName = input.subjectName?.trim() || matchedSub?.nameEn || input.subjectId;
  const isCustomSubject = matchedSub ? matchedSub.isCustom : input.subjectId.startsWith("csub_");

  const subjectChapters = chaptersBySubject[input.subjectId] || [];
  const matchedChap = subjectChapters.find((c) => c.id === input.chapterId);
  const chapterName = input.chapterName?.trim() || matchedChap?.titleEn || input.chapterId;
  const isCustomChapter = matchedChap ? matchedChap.isCustom : input.chapterId.startsWith("cch_");

  const nowIso = new Date().toISOString();
  const topicRows =
    input.topics && input.topics.length > 0
      ? input.topics
      : input.topicName
      ? [
          {
            topicName: input.topicName,
            durationMinutes: input.durationMinutes ?? 45,
            priority: input.priority ?? "MEDIUM",
            notes: input.notes,
          },
        ]
      : [];

  const createdTasks: DailyStudyTask[] = [];

  for (const row of topicRows) {
    const cleanTopic = row.topicName.trim();
    if (!cleanTopic) continue;

    // Optional link to built-in syllabus topic for shared analytics synergy
    const matchedTopic = db.topics.find(
      (t) =>
        t.subjectId === input.subjectId &&
        t.titleEn.toLowerCase().includes(cleanTopic.toLowerCase().slice(0, 18))
    );

    const status = input.status ?? "PENDING";
    const task: DailyStudyTask = {
      id: generateId("dtk"),
      userId,
      examType: input.examType || activeGoal?.examGroup || "GROUP_B",
      studyDate: input.studyDate,
      subjectId: input.subjectId,
      subjectName,
      isCustomSubject,
      chapterId: input.chapterId,
      chapterName,
      isCustomChapter,
      topicName: cleanTopic,
      topicId: matchedTopic?.id,
      durationMinutes: Math.max(5, Math.min(600, Number(row.durationMinutes ?? input.durationMinutes ?? 45))),
      sessionName: input.sessionName.trim() || "Morning",
      sessionStartTime: input.sessionStartTime,
      sessionEndTime: input.sessionEndTime,
      priority: row.priority ?? input.priority ?? "MEDIUM",
      status,
      source: input.source ?? "SELF_CREATED",
      notes: (row.notes ?? input.notes)?.trim() || undefined,
      idempotencyKey: input.idempotencyKey || undefined,
      completedAt: status === "COMPLETED" ? nowIso : undefined,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    db.dailyStudyTasks.unshift(task);
    createdTasks.push(task);
  }

  return {
    createdTasks,
    capacity: computeDayCapacitySummary(db, userId, input.studyDate, routineCommitments),
  };
}

export function updateDailyStudyTaskForUser(
  db: DatabaseSchema,
  userId: string,
  taskId: string,
  patch: Partial<{
    studyDate: string;
    subjectId: string;
    subjectName: string;
    chapterId: string;
    chapterName: string;
    topicName: string;
    durationMinutes: number;
    sessionName: string;
    sessionStartTime: string;
    sessionEndTime: string;
    priority: DailyTaskPriority;
    status: DailyTaskStatus;
    notes: string;
  }>
): DailyStudyTask | null {
  if (!db.dailyStudyTasks) return null;
  const task = db.dailyStudyTasks.find((t) => t.id === taskId && t.userId === userId);
  if (!task) return null;

  const nowIso = new Date().toISOString();
  if (patch.studyDate !== undefined) task.studyDate = patch.studyDate;
  if (patch.subjectId !== undefined) task.subjectId = patch.subjectId;
  if (patch.subjectName !== undefined) task.subjectName = patch.subjectName.trim();
  if (patch.chapterId !== undefined) task.chapterId = patch.chapterId;
  if (patch.chapterName !== undefined) task.chapterName = patch.chapterName.trim();
  if (patch.topicName !== undefined && patch.topicName.trim()) {
    task.topicName = patch.topicName.trim();
  }
  if (typeof patch.durationMinutes === "number" && Number.isFinite(patch.durationMinutes)) {
    task.durationMinutes = Math.max(5, Math.min(600, Math.round(patch.durationMinutes)));
  }
  if (patch.sessionName !== undefined) task.sessionName = patch.sessionName.trim();
  if (patch.sessionStartTime !== undefined) task.sessionStartTime = patch.sessionStartTime;
  if (patch.sessionEndTime !== undefined) task.sessionEndTime = patch.sessionEndTime;
  if (patch.priority !== undefined) task.priority = patch.priority;
  if (patch.notes !== undefined) task.notes = patch.notes.trim() || undefined;

  // Explicit completion rule: ONLY mark completed when user explicitly marks it COMPLETED
  if (patch.status !== undefined) {
    task.status = patch.status;
    if (patch.status === "COMPLETED") {
      task.completedAt = task.completedAt || nowIso;
    } else {
      task.completedAt = undefined;
    }
  }

  task.updatedAt = nowIso;
  return task;
}

export function deleteDailyStudyTaskForUser(
  db: DatabaseSchema,
  userId: string,
  taskId: string
): boolean {
  if (!db.dailyStudyTasks) return false;
  const before = db.dailyStudyTasks.length;
  db.dailyStudyTasks = db.dailyStudyTasks.filter(
    (t) => !(t.id === taskId && t.userId === userId)
  );
  return db.dailyStudyTasks.length < before;
}

/**
 * Option B: Generates personalized MyPrepMaster suggested daily tasks across the student's
 * configured daily study sessions without overwriting or removing self-created tasks.
 */
export function generateSuggestedDailyTasksForDate(
  db: DatabaseSchema,
  userId: string,
  studyDate: string,
  routineCommitments?: StudentCommitment[]
): {
  createdTasks: DailyStudyTask[];
  capacity: DayCapacitySummary;
} {
  if (!db.dailyStudyTasks) db.dailyStudyTasks = [];

  const activeGoal = db.userGoals.find((g) => g.userId === userId && g.isActive);
  const { sessions, availableMinutes } = getStudentDailySessions(
    db,
    userId,
    studyDate,
    routineCommitments
  );
  const effectiveSessions: StudySessionWindow[] =
    sessions.length > 0
      ? sessions
      : [
          { sessionName: "Morning", startTime: "06:00", endTime: "08:00", durationMinutes: 120 },
          { sessionName: "Evening", startTime: "18:00", endTime: "20:00", durationMinutes: 120 },
        ];

  const existingDayTasks = db.dailyStudyTasks.filter(
    (t) => t.userId === userId && t.studyDate === studyDate
  );
  const existingTitlesLower = new Set(existingDayTasks.map((t) => t.topicName.toLowerCase()));
  const usedMinutes = existingDayTasks.reduce((s, t) => s + t.durationMinutes, 0);
  const targetMinutes = Math.max(120, availableMinutes || 240);
  let remainingBudget = Math.max(60, targetMinutes - usedMinutes);

  // Pull high-priority uncompleted MPSC topics + catalog chapters tailored to exam group & prep level
  const { subjects, chaptersBySubject } = getSubjectAndChapterCatalogForUser(db, userId);
  const completedTopicIds = new Set(
    db.topicProgress
      .filter(
        (tp) =>
          tp.userId === userId &&
          ["MASTERED", "PRACTICE_COMPLETED", "REVISED", "COMPLETED"].includes(tp.status)
      )
      .map((tp) => tp.topicId)
  );

  // Rank subjects by MPSC weightage + student weakness
  const priorityOrder = [
    "sub_polity",
    "sub_economics",
    "sub_maths",
    "sub_reasoning",
    "sub_history",
    "sub_science",
    "sub_geography",
    "sub_ca",
    "sub_marathi",
    "sub_english",
    "sub_environment",
  ];

  const candidates: Array<{
    subjectId: string;
    subjectName: string;
    chapterId: string;
    chapterName: string;
    topicName: string;
    topicId?: string;
    durationMinutes: number;
    priority: DailyTaskPriority;
  }> = [];

  for (const subId of priorityOrder) {
    const sub = subjects.find((s) => s.id === subId);
    if (!sub) continue;

    // Prefer real DB topics not yet mastered first
    const dbTopics = db.topics.filter(
      (t) => t.subjectId === subId && t.status === "PUBLISHED" && !completedTopicIds.has(t.id)
    );
    for (const top of dbTopics.slice(0, 2)) {
      const chap = db.chapters.find((c) => c.id === top.chapterId);
      const rating = activeGoal?.subjectRatings?.[subId];
      candidates.push({
        subjectId: sub.id,
        subjectName: sub.nameEn,
        chapterId: chap?.id || top.chapterId,
        chapterName: chap?.titleEn || sub.nameEn,
        topicName: top.titleEn,
        topicId: top.id,
        durationMinutes: activeGoal?.preparationLevel === "BEGINNER" ? 60 : 45,
        priority: rating === "WEAK" || subId === "sub_polity" || subId === "sub_economics" ? "HIGH" : "MEDIUM",
      });
    }

    // Also include rich catalog chapters for broad coverage
    const chList = chaptersBySubject[subId] || [];
    if (chList.length > 0 && dbTopics.length === 0) {
      const firstCh = chList[0];
      candidates.push({
        subjectId: sub.id,
        subjectName: sub.nameEn,
        chapterId: firstCh.id,
        chapterName: firstCh.titleEn,
        topicName: `${firstCh.titleEn} — Core Concepts & PYQs`,
        durationMinutes: firstCh.suggestedMinutes || 45,
        priority: "MEDIUM",
      });
    }
  }

  const createdTasks: DailyStudyTask[] = [];
  const nowIso = new Date().toISOString();
  let sessionIdx = 0;

  for (const cand of candidates) {
    if (remainingBudget < 30 || createdTasks.length >= 6) break;
    if (existingTitlesLower.has(cand.topicName.toLowerCase())) continue;

    const slot = effectiveSessions[sessionIdx % effectiveSessions.length];
    sessionIdx += 1;
    const duration = Math.min(cand.durationMinutes, Math.max(30, remainingBudget));
    remainingBudget -= duration;
    existingTitlesLower.add(cand.topicName.toLowerCase());

    const task: DailyStudyTask = {
      id: generateId("dtk"),
      userId,
      examType: activeGoal?.examGroup || "GROUP_B",
      studyDate,
      subjectId: cand.subjectId,
      subjectName: cand.subjectName,
      isCustomSubject: false,
      chapterId: cand.chapterId,
      chapterName: cand.chapterName,
      isCustomChapter: false,
      topicName: cand.topicName,
      topicId: cand.topicId,
      durationMinutes: duration,
      sessionName: slot.sessionName,
      sessionStartTime: slot.startTime,
      sessionEndTime: slot.endTime,
      priority: cand.priority,
      status: "PENDING",
      source: "MYPREPMASTER_SUGGESTED",
      notes: `Suggested by MyPrepMaster for ${activeGoal?.examGroup || "MPSC"} (${activeGoal?.preparationLevel || "INTERMEDIATE"} level)`,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    db.dailyStudyTasks.unshift(task);
    createdTasks.push(task);
  }

  return {
    createdTasks,
    capacity: computeDayCapacitySummary(db, userId, studyDate, routineCommitments),
  };
}

export function setDailyPlanningModeForUser(
  db: DatabaseSchema,
  userId: string,
  mode: DailyPlanningMode
): void {
  const activeGoal = db.userGoals.find((g) => g.userId === userId && g.isActive);
  if (activeGoal) {
    activeGoal.dailyPlanningMode = mode;
    activeGoal.updatedAt = new Date().toISOString();
  }
  if (mode === "CUSTOM_SELF") {
    pruneAutoTemplateSessionsInDraft(db, userId);
  }
}

export function computeDailyTaskProgress(
  db: DatabaseSchema,
  userId: string,
  studyDate: string,
  routineCommitments?: StudentCommitment[]
): DailyTaskProgressSummary {
  const allUserTasks = (db.dailyStudyTasks || []).filter((t) => t.userId === userId);
  const dayTasks = allUserTasks.filter((t) => t.studyDate === studyDate);

  const dayBuckets = summarizeDailyStudyTaskBuckets(dayTasks);
  const totalTasks = dayBuckets.total;
  const completedTasks = dayBuckets.completed;
  const inProgressTasks = dayBuckets.inProgress;
  const pendingTasks = dayBuckets.pending;
  const remainingTasks = dayBuckets.remaining;

  const capacity = computeDayCapacitySummary(db, userId, studyDate, routineCommitments);
  const dailyCompletionPct = dayBuckets.completionPct;

  // Actual study time tracked on Daily Timesheet OR Calendar Sessions for studyDate (deduplicated)
  const timesheetStudyEntries = (db.dailyTimeEntries || []).filter(
    (e) =>
      e.userId === userId &&
      e.date === studyDate &&
      e.status === "COMPLETED" &&
      e.category === "STUDY_LEARNING"
  );
  const actualTrackedSeconds = timesheetStudyEntries.reduce(
    (sum, e) => sum + Math.max(0, e.durationSeconds),
    0
  );
  const extraCalendarMinutes = db.studySessions
    .filter(
      (s) =>
        s.userId === userId &&
        s.date === studyDate &&
        s.status === "COMPLETED" &&
        Boolean(s.dailyTaskId) &&
        !s.clientSessionToken?.startsWith("dte_")
    )
    .reduce((sum, s) => sum + Math.max(0, s.actualMinutes || 0), 0);
  const actualTrackedMinutes = Math.round(actualTrackedSeconds / 60) + extraCalendarMinutes;

  // Subject-wise breakdown for selected studyDate
  const subjectMap = new Map<string, SubjectTaskProgressGroup>();
  for (const t of dayTasks) {
    const existing = subjectMap.get(t.subjectId) || {
      subjectId: t.subjectId,
      subjectName: t.subjectName,
      totalTasks: 0,
      completedTasks: 0,
      inProgressTasks: 0,
      pendingTasks: 0,
      plannedMinutes: 0,
      completedMinutes: 0,
      completionPct: 0,
      tasks: [],
    };
    existing.totalTasks += 1;
    if (t.status === "COMPLETED") {
      existing.completedTasks += 1;
      existing.completedMinutes += t.durationMinutes;
    } else if (t.status === "IN_PROGRESS") {
      existing.inProgressTasks += 1;
    } else {
      existing.pendingTasks += 1;
    }
    existing.plannedMinutes += t.durationMinutes;
    existing.tasks.push(t);
    subjectMap.set(t.subjectId, existing);
  }
  const subjectProgress = Array.from(subjectMap.values()).map((g) => ({
    ...g,
    completionPct: g.totalTasks > 0 ? Math.round((g.completedTasks / g.totalTasks) * 1000) / 10 : 0,
  }));

  // Chapter-wise breakdown for selected studyDate
  const chapterMap = new Map<string, ChapterTaskProgressGroup>();
  for (const t of dayTasks) {
    const key = `${t.subjectId}::${t.chapterId}`;
    const existing = chapterMap.get(key) || {
      chapterId: t.chapterId,
      chapterName: t.chapterName,
      subjectId: t.subjectId,
      subjectName: t.subjectName,
      totalTasks: 0,
      completedTasks: 0,
      inProgressTasks: 0,
      pendingTasks: 0,
      plannedMinutes: 0,
      completionPct: 0,
    };
    existing.totalTasks += 1;
    if (t.status === "COMPLETED") existing.completedTasks += 1;
    else if (t.status === "IN_PROGRESS") existing.inProgressTasks += 1;
    else existing.pendingTasks += 1;
    existing.plannedMinutes += t.durationMinutes;
    chapterMap.set(key, existing);
  }
  const chapterProgress = Array.from(chapterMap.values()).map((c) => ({
    ...c,
    completionPct: c.totalTasks > 0 ? Math.round((c.completedTasks / c.totalTasks) * 1000) / 10 : 0,
  }));

  // Weekly stats (last 7 days ending studyDate)
  const weekDates: string[] = [];
  for (let offset = -6; offset <= 0; offset++) {
    weekDates.push(addDaysIso(studyDate, offset));
  }
  const weekSet = new Set(weekDates);
  const weekTasks = allUserTasks.filter((t) => weekSet.has(t.studyDate));
  const weekCompleted = weekTasks.filter((t) => t.status === "COMPLETED").length;

  const dailyBars = weekDates.map((dt) => {
    const dtTasks = weekTasks.filter((t) => t.studyDate === dt);
    const done = dtTasks.filter((t) => t.status === "COMPLETED").length;
    const labelDate = new Date(`${dt}T00:00:00Z`);
    const label = Number.isNaN(labelDate.getTime())
      ? dt.slice(5)
      : labelDate.toLocaleDateString("en-IN", { weekday: "short", timeZone: "UTC" });
    return {
      date: dt,
      label,
      total: dtTasks.length,
      completed: done,
      pct: dtTasks.length > 0 ? Math.round((done / dtTasks.length) * 100) : 0,
    };
  });

  // Monthly stats (30 days ending studyDate)
  const monthStart = addDaysIso(studyDate, -29);
  const monthTasks = allUserTasks.filter(
    (t) => t.studyDate >= monthStart && t.studyDate <= studyDate
  );
  const monthCompleted = monthTasks.filter((t) => t.status === "COMPLETED").length;

  // Overall cumulative topic counts across all user daily tasks
  const totalTopicsAdded = allUserTasks.length;
  const totalTopicsCompleted = allUserTasks.filter((t) => t.status === "COMPLETED").length;
  const allSubjectAgg = new Map<
    string,
    { subjectId: string; subjectName: string; totalTasks: number; completedTasks: number }
  >();
  for (const t of allUserTasks) {
    const entry = allSubjectAgg.get(t.subjectId) || {
      subjectId: t.subjectId,
      subjectName: t.subjectName,
      totalTasks: 0,
      completedTasks: 0,
    };
    entry.totalTasks += 1;
    if (t.status === "COMPLETED") entry.completedTasks += 1;
    allSubjectAgg.set(t.subjectId, entry);
  }

  return {
    studyDate,
    totalTasks,
    completedTasks,
    inProgressTasks,
    pendingTasks,
    remainingTasks,
    plannedMinutes: capacity.plannedMinutes,
    plannedHours: capacity.plannedHours,
    completedMinutes: capacity.completedMinutes,
    completedHours: capacity.completedHours,
    actualTrackedMinutes,
    actualTrackedHours: Number((actualTrackedMinutes / 60).toFixed(2)),
    dailyCompletionPct,
    subjectProgress,
    chapterProgress,
    weeklyStats: {
      totalTasks: weekTasks.length,
      completedTasks: weekCompleted,
      pendingTasks: weekTasks.length - weekCompleted,
      completionPct:
        weekTasks.length > 0 ? Math.round((weekCompleted / weekTasks.length) * 1000) / 10 : 0,
      dailyBars,
    },
    monthlyStats: {
      totalTasks: monthTasks.length,
      completedTasks: monthCompleted,
      pendingTasks: monthTasks.length - monthCompleted,
      completionPct:
        monthTasks.length > 0 ? Math.round((monthCompleted / monthTasks.length) * 1000) / 10 : 0,
    },
    overallStats: {
      totalTopicsAdded,
      totalTopicsCompleted,
      totalPendingTopics: totalTopicsAdded - totalTopicsCompleted,
      overallCompletionPct:
        totalTopicsAdded > 0
          ? Math.round((totalTopicsCompleted / totalTopicsAdded) * 1000) / 10
          : 0,
      allSubjectsBreakdown: Array.from(allSubjectAgg.values()).map((s) => ({
        ...s,
        completionPct:
          s.totalTasks > 0 ? Math.round((s.completedTasks / s.totalTasks) * 1000) / 10 : 0,
      })),
    },
  };
}
