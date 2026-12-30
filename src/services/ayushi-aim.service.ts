import { generateId } from "@/lib/auth/crypto";
import { createSeedAyushiData } from "@/lib/db/ayushi-seed";
import { getIstDateKey } from "@/lib/utils/ist-time";
import { recordAuditLog } from "@/services/audit.service";
import type {
  AyushiChapter,
  AyushiExam,
  AyushiExamVariant,
  AyushiStudyMethod,
  AyushiStudyRecord,
  AyushiStudySessionLog,
  AyushiSubject,
  AyushiTopic,
  AyushiTopicProgress,
  AyushiTopicStatus,
  AyushiUserExam,
  DatabaseSchema,
  DifficultyLevel,
  User,
} from "@/types/domain";

export const AYUSHI_STUDY_METHODS: Array<{ value: AyushiStudyMethod; label: string }> = [
  { value: "CONCEPT_STUDY", label: "Concept Study" },
  { value: "REVISION", label: "Revision" },
  { value: "MCQ_PRACTICE", label: "MCQ Practice" },
  { value: "MOCK_TEST", label: "Mock Test" },
  { value: "PYQ", label: "Previous Year Questions" },
  { value: "NOTES_MAKING", label: "Notes Making" },
  { value: "OTHER", label: "Other" },
];

export const AYUSHI_TOPIC_STATUSES: Array<{ value: AyushiTopicStatus; label: string }> = [
  { value: "NOT_STARTED", label: "Not Started" },
  { value: "PLANNED", label: "Planned" },
  { value: "IN_PROGRESS", label: "In Progress" },
  { value: "STUDIED", label: "Studied" },
  { value: "REVISED", label: "Revised" },
  { value: "COMPLETED", label: "Completed" },
];

/**
 * Ensures Ayushi Aim arrays exist even when hydrating older database snapshots.
 */
export function ensureAyushiCollections(db: DatabaseSchema): void {
  const defaults = createSeedAyushiData();
  if (!Array.isArray(db.ayushiExams) || db.ayushiExams.length === 0) {
    db.ayushiExams = defaults.ayushiExams;
  }
  if (!Array.isArray(db.ayushiExamVariants)) {
    db.ayushiExamVariants = defaults.ayushiExamVariants;
  } else if (db.ayushiExamVariants.length === 0) {
    db.ayushiExamVariants = defaults.ayushiExamVariants;
  }
  if (!Array.isArray(db.ayushiSubjects)) db.ayushiSubjects = [];
  if (!Array.isArray(db.ayushiChapters)) db.ayushiChapters = [];
  if (!Array.isArray(db.ayushiTopics)) db.ayushiTopics = [];
  if (!Array.isArray(db.ayushiUserExams)) db.ayushiUserExams = [];
  if (!Array.isArray(db.ayushiStudyRecords)) db.ayushiStudyRecords = [];
  if (!Array.isArray(db.ayushiStudySessionLogs)) db.ayushiStudySessionLogs = [];
  if (!Array.isArray(db.ayushiTopicProgress)) db.ayushiTopicProgress = [];
}

function parseHmToMinutes(hm?: string): number | null {
  if (!hm) return null;
  if (hm === "24:00") return 1440;
  const parts = hm.split(":");
  if (parts.length !== 2) return null;
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  if (!Number.isInteger(h) || !Number.isInteger(m) || h < 0 || h > 23 || m < 0 || m > 59) {
    return null;
  }
  return h * 60 + m;
}

/**
 * Computes planned study minutes from HH:MM start/end values, supporting midnight rollovers.
 */
export function calculatePlannedMinutesFromHm(startHm?: string, endHm?: string): number | null {
  const s = parseHmToMinutes(startHm);
  const e = parseHmToMinutes(endHm);
  if (s === null || e === null) return null;
  if (e === s) return null;
  return e > s ? e - s : 1440 - s + e;
}

/**
 * Computes exact elapsed active seconds for a timer log while strictly excluding paused idle spans.
 */
export function computeSessionActiveSeconds(
  log: Pick<AyushiStudySessionLog, "status" | "accumulatedSeconds" | "lastResumedAt">,
  nowMs = Date.now()
): number {
  const base = Math.max(0, Math.round(log.accumulatedSeconds || 0));
  if (log.status !== "RUNNING" || !log.lastResumedAt) {
    return base;
  }
  const resumedMs = Date.parse(log.lastResumedAt);
  if (Number.isNaN(resumedMs)) return base;
  return base + Math.max(0, Math.floor((nowMs - resumedMs) / 1000));
}

function matchesVariantScope(entryVariantId: string | null | undefined, selectedVariantId?: string | null): boolean {
  if (!selectedVariantId) return true;
  return !entryVariantId || entryVariantId === selectedVariantId;
}

function filterVisibleForUser<T extends { userId?: string | null; isActive: boolean }>(
  list: T[],
  userId: string
): T[] {
  return list.filter((item) => item.isActive && (!item.userId || item.userId === userId));
}

/**
 * Returns active exams, variants, student's selected exams, and record counts per exam.
 */
export function getStudentAyushiExamsState(db: DatabaseSchema, userId: string) {
  ensureAyushiCollections(db);
  const exams = db.ayushiExams
    .filter((e) => e.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder);
  const variants = db.ayushiExamVariants
    .filter((v) => v.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder);
  const userExams = db.ayushiUserExams.filter((ue) => ue.userId === userId && ue.isActive);

  const recordsByExam: Record<string, number> = {};
  for (const r of db.ayushiStudyRecords) {
    if (r.userId === userId) {
      recordsByExam[r.examId] = (recordsByExam[r.examId] || 0) + 1;
    }
  }

  return {
    exams,
    variants,
    selectedExams: userExams,
    recordsByExam,
    hasCompletedOnboarding: userExams.length > 0,
  };
}

/**
 * Updates student's selected Ayushi Aim exams and variants without deleting any study history.
 */
export function saveStudentAyushiExams(
  db: DatabaseSchema,
  userId: string,
  selections: Array<{
    examId: string;
    variantId?: string | null;
    isPrimary?: boolean;
    targetExamDate?: string;
  }>
): { ok: true; selectedExams: AyushiUserExam[] } | { error: string; status: number } {
  ensureAyushiCollections(db);
  const nowIso = new Date().toISOString();

  // Deduplicate by examId while verifying existence and variant ownership
  const normalizedMap = new Map<
    string,
    { examId: string; variantId: string | null; isPrimary: boolean; targetExamDate?: string }
  >();

  for (const item of selections) {
    const exam = db.ayushiExams.find((e) => e.id === item.examId && e.isActive);
    if (!exam) {
      return { error: `Selected examination "${item.examId}" is not available`, status: 400 };
    }
    let resolvedVariantId: string | null = item.variantId ?? null;
    if (exam.hasVariants) {
      const validVariants = db.ayushiExamVariants.filter((v) => v.examId === exam.id && v.isActive);
      if (validVariants.length > 0 && resolvedVariantId) {
        const match = validVariants.find((v) => v.id === resolvedVariantId);
        if (!match) {
          return { error: `Invalid recruitment variant for ${exam.code}`, status: 400 };
        }
      }
      if (validVariants.length > 0 && !resolvedVariantId) {
        resolvedVariantId = validVariants[0].id;
      }
    } else {
      resolvedVariantId = null;
    }

    normalizedMap.set(exam.id, {
      examId: exam.id,
      variantId: resolvedVariantId,
      isPrimary: Boolean(item.isPrimary),
      targetExamDate: item.targetExamDate?.trim() || undefined,
    });
  }

  const chosen = Array.from(normalizedMap.values());
  if (chosen.length === 0) {
    return { error: "Select at least one examination", status: 400 };
  }
  if (!chosen.some((c) => c.isPrimary)) {
    chosen[0].isPrimary = true;
  }

  // Deactivate deselected rows only — preserve study records and topic progress
  for (const existing of db.ayushiUserExams) {
    if (existing.userId !== userId) continue;
    if (!normalizedMap.has(existing.examId)) {
      existing.isActive = false;
      existing.isPrimary = false;
      existing.updatedAt = nowIso;
    }
  }

  for (const sel of chosen) {
    const existing = db.ayushiUserExams.find(
      (ue) => ue.userId === userId && ue.examId === sel.examId
    );
    if (existing) {
      existing.variantId = sel.variantId;
      existing.isPrimary = sel.isPrimary;
      existing.isActive = true;
      existing.targetExamDate = sel.targetExamDate;
      existing.updatedAt = nowIso;
    } else {
      db.ayushiUserExams.push({
        id: generateId("ayue"),
        userId,
        examId: sel.examId,
        variantId: sel.variantId,
        isPrimary: sel.isPrimary,
        isActive: true,
        targetExamDate: sel.targetExamDate,
        selectedAt: nowIso,
        updatedAt: nowIso,
      });
    }
  }

  return {
    ok: true,
    selectedExams: db.ayushiUserExams.filter((ue) => ue.userId === userId && ue.isActive),
  };
}

/**
 * Recomputes a study record's actual durations and its topic's aggregated metrics from session logs.
 */
export function recomputeRecordAndTopicActuals(
  db: DatabaseSchema,
  userId: string,
  recordId: string
): void {
  const record = db.ayushiStudyRecords.find((r) => r.id === recordId && r.userId === userId);
  if (!record) return;

  const completedLogsForRecord = db.ayushiStudySessionLogs.filter(
    (l) => l.userId === userId && l.recordId === record.id && l.status === "COMPLETED"
  );
  const recordSeconds = completedLogsForRecord.reduce((sum, l) => sum + (l.durationSeconds || 0), 0);
  record.actualSeconds = recordSeconds;
  record.actualMinutes = Math.round((recordSeconds / 60) * 10) / 10;
  record.updatedAt = new Date().toISOString();

  if (record.topicId) {
    recomputeTopicProgressFromLogs(db, userId, record.examId, record.topicId);
  }
}

function recomputeTopicProgressFromLogs(
  db: DatabaseSchema,
  userId: string,
  examId: string,
  topicId: string
): void {
  const tp = db.ayushiTopicProgress.find(
    (p) => p.userId === userId && p.examId === examId && p.topicId === topicId
  );
  if (!tp) return;

  const logs = db.ayushiStudySessionLogs.filter(
    (l) => l.userId === userId && l.examId === examId && l.topicId === topicId && l.status === "COMPLETED"
  );
  tp.totalActualSeconds = logs.reduce((s, l) => s + (l.durationSeconds || 0), 0);
  tp.sessionsCount = logs.length;
  const sortedDates = logs
    .map((l) => l.endedAt || l.startedAt)
    .filter(Boolean)
    .sort();
  tp.lastStudiedAt = sortedDates.length > 0 ? sortedDates[sortedDates.length - 1] : undefined;
  tp.updatedAt = new Date().toISOString();
}

function ensureTopicProgressRecord(
  db: DatabaseSchema,
  userId: string,
  params: {
    examId: string;
    variantId?: string | null;
    subjectId: string;
    chapterId: string;
    topicId: string;
    topicName: string;
  }
): AyushiTopicProgress {
  let existing = db.ayushiTopicProgress.find(
    (p) => p.userId === userId && p.examId === params.examId && p.topicId === params.topicId
  );
  const nowIso = new Date().toISOString();
  if (!existing) {
    existing = {
      id: generateId("aytp"),
      userId,
      examId: params.examId,
      variantId: params.variantId ?? null,
      subjectId: params.subjectId,
      chapterId: params.chapterId,
      topicId: params.topicId,
      topicName: params.topicName,
      status: "PLANNED",
      totalActualSeconds: 0,
      sessionsCount: 0,
      updatedAt: nowIso,
    };
    db.ayushiTopicProgress.push(existing);
  }
  return existing;
}

/**
 * Fetches student-visible subjects, chapters, topics and progress for the requested exam/variant.
 */
export function getStudentAyushiSyllabus(
  db: DatabaseSchema,
  userId: string,
  examId?: string | null,
  variantId?: string | null
) {
  ensureAyushiCollections(db);
  const exam = examId
    ? db.ayushiExams.find((e) => e.id === examId && e.isActive)
    : db.ayushiExams.find((e) => e.isActive);

  if (!exam) {
    return {
      exam: null,
      variants: [],
      subjects: [],
      chapters: [],
      topics: [],
      topicProgress: [],
      stats: { totalTopics: 0, completedTopics: 0, pendingTopics: 0, completionPct: 0 },
    };
  }

  const variants = db.ayushiExamVariants
    .filter((v) => v.examId === exam.id && v.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const effectiveVariantId = variantId ?? null;

  const subjects = filterVisibleForUser(db.ayushiSubjects, userId)
    .filter((s) => s.examId === exam.id && matchesVariantScope(s.variantId, effectiveVariantId))
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));

  const subjectSet = new Set(subjects.map((s) => s.id));
  const chapters = filterVisibleForUser(db.ayushiChapters, userId)
    .filter((c) => c.examId === exam.id && subjectSet.has(c.subjectId))
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));

  const chapterSet = new Set(chapters.map((c) => c.id));
  const topics = filterVisibleForUser(db.ayushiTopics, userId)
    .filter((t) => t.examId === exam.id && chapterSet.has(t.chapterId))
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));

  const topicProgress = db.ayushiTopicProgress.filter(
    (tp) => tp.userId === userId && tp.examId === exam.id
  );
  const progressByTopic = new Map(topicProgress.map((tp) => [tp.topicId, tp]));

  const completedTopics = topics.filter(
    (t) => progressByTopic.get(t.id)?.status === "COMPLETED"
  ).length;
  const totalTopics = topics.length;
  const pendingTopics = Math.max(0, totalTopics - completedTopics);
  const completionPct =
    totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 1000) / 10 : 0;

  return {
    exam,
    variants,
    subjects,
    chapters,
    topics,
    topicProgress,
    stats: {
      totalTopics,
      completedTopics,
      pendingTopics,
      completionPct,
    },
  };
}

/**
 * Handles student creation of custom subjects/chapters/topics and explicit topic completion status updates.
 */
export function executeStudentSyllabusAction(
  db: DatabaseSchema,
  userId: string,
  payload: {
    action: "create-subject" | "create-chapter" | "create-topic" | "update-topic-status";
    examId?: string;
    variantId?: string | null;
    subjectId?: string;
    chapterId?: string;
    topicId?: string;
    name?: string;
    difficulty?: DifficultyLevel;
    status?: AyushiTopicStatus;
    notes?: string;
  }
) {
  ensureAyushiCollections(db);
  const nowIso = new Date().toISOString();

  if (payload.action === "create-subject") {
    const exam = db.ayushiExams.find((e) => e.id === payload.examId && e.isActive);
    const name = payload.name?.trim();
    if (!exam || !name) return { error: "Exam and subject name are required", status: 400 };
    const existing = filterVisibleForUser(db.ayushiSubjects, userId).find(
      (s) =>
        s.examId === exam.id &&
        s.name.toLowerCase() === name.toLowerCase() &&
        matchesVariantScope(s.variantId, payload.variantId)
    );
    if (existing) return { subject: existing };

    const created: AyushiSubject = {
      id: generateId("aysub"),
      examId: exam.id,
      variantId: payload.variantId ?? null,
      userId,
      name,
      isCustom: true,
      isActive: true,
      sortOrder: 900 + db.ayushiSubjects.length,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    db.ayushiSubjects.push(created);
    return { subject: created };
  }

  if (payload.action === "create-chapter") {
    const subject = filterVisibleForUser(db.ayushiSubjects, userId).find(
      (s) => s.id === payload.subjectId
    );
    const name = payload.name?.trim();
    if (!subject || !name) return { error: "Subject and chapter name are required", status: 400 };
    const existing = filterVisibleForUser(db.ayushiChapters, userId).find(
      (c) => c.subjectId === subject.id && c.name.toLowerCase() === name.toLowerCase()
    );
    if (existing) return { chapter: existing };

    const created: AyushiChapter = {
      id: generateId("aychp"),
      examId: subject.examId,
      variantId: subject.variantId ?? payload.variantId ?? null,
      subjectId: subject.id,
      userId,
      name,
      isCustom: true,
      isActive: true,
      sortOrder: 900 + db.ayushiChapters.length,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    db.ayushiChapters.push(created);
    return { chapter: created };
  }

  if (payload.action === "create-topic") {
    const chapter = filterVisibleForUser(db.ayushiChapters, userId).find(
      (c) => c.id === payload.chapterId
    );
    const name = payload.name?.trim();
    if (!chapter || !name) return { error: "Chapter and topic name are required", status: 400 };
    const existing = filterVisibleForUser(db.ayushiTopics, userId).find(
      (t) => t.chapterId === chapter.id && t.name.toLowerCase() === name.toLowerCase()
    );
    if (existing) return { topic: existing };

    const created: AyushiTopic = {
      id: generateId("aytop"),
      examId: chapter.examId,
      variantId: chapter.variantId ?? null,
      subjectId: chapter.subjectId,
      chapterId: chapter.id,
      userId,
      name,
      difficulty: payload.difficulty ?? "MEDIUM",
      isCustom: true,
      isActive: true,
      sortOrder: 900 + db.ayushiTopics.length,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    db.ayushiTopics.push(created);
    return { topic: created };
  }

  if (payload.action === "update-topic-status") {
    const topic = filterVisibleForUser(db.ayushiTopics, userId).find(
      (t) => t.id === payload.topicId
    );
    if (!topic || !payload.status) {
      return { error: "Topic and valid status are required", status: 400 };
    }
    const tp = ensureTopicProgressRecord(db, userId, {
      examId: topic.examId,
      variantId: topic.variantId ?? null,
      subjectId: topic.subjectId,
      chapterId: topic.chapterId,
      topicId: topic.id,
      topicName: topic.name,
    });
    tp.status = payload.status;
    tp.completedAt = payload.status === "COMPLETED" ? nowIso : undefined;
    if (payload.notes !== undefined) tp.notes = payload.notes;
    tp.updatedAt = nowIso;
    recomputeTopicProgressFromLogs(db, userId, topic.examId, topic.id);

    // Sync any non-RUNNING records linked to the same topic if explicitly completed/revised
    for (const r of db.ayushiStudyRecords) {
      if (r.userId === userId && r.topicId === topic.id && payload.status !== "NOT_STARTED") {
        r.completionStatus = payload.status;
        r.updatedAt = nowIso;
      }
    }

    return { progress: tp };
  }

  return { error: "Unsupported syllabus action", status: 400 };
}

function resolveHierarchyForRecord(
  db: DatabaseSchema,
  userId: string,
  input: {
    examId: string;
    variantId?: string | null;
    subjectId?: string;
    customSubjectName?: string;
    chapterId?: string;
    customChapterName?: string;
    topicId?: string | null;
    topicName?: string;
  }
):
  | {
      exam: AyushiExam;
      variant: AyushiExamVariant | null;
      subject: AyushiSubject;
      chapter: AyushiChapter;
      topic: AyushiTopic;
      isCustomTopic: boolean;
    }
  | { error: string; status: number } {
  const nowIso = new Date().toISOString();
  const exam = db.ayushiExams.find((e) => e.id === input.examId && e.isActive);
  if (!exam) return { error: "Examination not found or inactive", status: 404 };

  const variant = input.variantId
    ? db.ayushiExamVariants.find((v) => v.id === input.variantId && v.examId === exam.id && v.isActive) || null
    : null;
  if (input.variantId && !variant) {
    return { error: "Recruitment variant does not belong to selected exam", status: 400 };
  }

  // Resolve Subject
  let subject = input.subjectId
    ? filterVisibleForUser(db.ayushiSubjects, userId).find(
        (s) => s.id === input.subjectId && s.examId === exam.id
      )
    : undefined;

  if (!subject) {
    const customSubName = input.customSubjectName?.trim();
    if (!customSubName) {
      return { error: "Select a subject or enter a custom subject name", status: 400 };
    }
    subject = filterVisibleForUser(db.ayushiSubjects, userId).find(
      (s) => s.examId === exam.id && s.name.toLowerCase() === customSubName.toLowerCase()
    );
    if (!subject) {
      subject = {
        id: generateId("aysub"),
        examId: exam.id,
        variantId: variant?.id ?? null,
        userId,
        name: customSubName,
        isCustom: true,
        isActive: true,
        sortOrder: 900 + db.ayushiSubjects.length,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      db.ayushiSubjects.push(subject);
    }
  }

  // Resolve Chapter
  let chapter = input.chapterId
    ? filterVisibleForUser(db.ayushiChapters, userId).find(
        (c) => c.id === input.chapterId && c.subjectId === subject!.id
      )
    : undefined;

  if (!chapter) {
    const customChapName = input.customChapterName?.trim();
    if (!customChapName) {
      return { error: "Select a chapter or enter a custom chapter name", status: 400 };
    }
    chapter = filterVisibleForUser(db.ayushiChapters, userId).find(
      (c) => c.subjectId === subject!.id && c.name.toLowerCase() === customChapName.toLowerCase()
    );
    if (!chapter) {
      chapter = {
        id: generateId("aychp"),
        examId: exam.id,
        variantId: variant?.id ?? null,
        subjectId: subject.id,
        userId,
        name: customChapName,
        isCustom: true,
        isActive: true,
        sortOrder: 900 + db.ayushiChapters.length,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      db.ayushiChapters.push(chapter);
    }
  }

  // Resolve Topic
  let topic = input.topicId
    ? filterVisibleForUser(db.ayushiTopics, userId).find(
        (t) => t.id === input.topicId && t.chapterId === chapter!.id
      )
    : undefined;

  if (!topic) {
    const tName = input.topicName?.trim();
    if (!tName) {
      return { error: "Select a syllabus topic or enter a custom topic name", status: 400 };
    }
    topic = filterVisibleForUser(db.ayushiTopics, userId).find(
      (t) => t.chapterId === chapter!.id && t.name.toLowerCase() === tName.toLowerCase()
    );
    if (!topic) {
      topic = {
        id: generateId("aytop"),
        examId: exam.id,
        variantId: variant?.id ?? null,
        subjectId: subject.id,
        chapterId: chapter.id,
        userId,
        name: tName,
        difficulty: "MEDIUM",
        isCustom: true,
        isActive: true,
        sortOrder: 900 + db.ayushiTopics.length,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      db.ayushiTopics.push(topic);
    }
  }

  return {
    exam,
    variant,
    subject,
    chapter,
    topic,
    isCustomTopic: Boolean(topic.isCustom),
  };
}

/**
 * Creates a planned daily timesheet entry before studying begins.
 */
export function createAyushiStudyRecord(
  db: DatabaseSchema,
  userId: string,
  input: {
    studyDate: string;
    examId: string;
    variantId?: string | null;
    subjectId?: string;
    customSubjectName?: string;
    chapterId?: string;
    customChapterName?: string;
    topicId?: string | null;
    topicName?: string;
    plannedStartHm?: string;
    plannedEndHm?: string;
    plannedMinutes?: number;
    studyMethod: AyushiStudyMethod;
    notes?: string;
    clientRequestToken?: string;
  }
): { record: AyushiStudyRecord; idempotent?: boolean } | { error: string; status: number } {
  ensureAyushiCollections(db);

  if (input.clientRequestToken) {
    const dup = db.ayushiStudyRecords.find(
      (r) => r.userId === userId && r.clientRequestToken === input.clientRequestToken
    );
    if (dup) return { record: dup, idempotent: true };
  }

  const resolved = resolveHierarchyForRecord(db, userId, input);
  if ("error" in resolved) return resolved;

  const computedMinutes = calculatePlannedMinutesFromHm(input.plannedStartHm, input.plannedEndHm);
  const plannedMinutes =
    input.plannedMinutes !== undefined && input.plannedMinutes > 0
      ? Math.round(input.plannedMinutes)
      : computedMinutes ?? 45;

  if (plannedMinutes < 1 || plannedMinutes > 1440) {
    return { error: "Planned duration must be between 1 and 1440 minutes", status: 400 };
  }

  const nowIso = new Date().toISOString();
  const record: AyushiStudyRecord = {
    id: generateId("ayrec"),
    userId,
    studyDate: input.studyDate,
    examId: resolved.exam.id,
    examName: resolved.exam.code,
    variantId: resolved.variant?.id ?? null,
    variantName: resolved.variant?.name ?? null,
    subjectId: resolved.subject.id,
    subjectName: resolved.subject.name,
    chapterId: resolved.chapter.id,
    chapterName: resolved.chapter.name,
    topicId: resolved.topic.id,
    topicName: resolved.topic.name,
    isCustomTopic: resolved.isCustomTopic,
    plannedStartHm: input.plannedStartHm,
    plannedEndHm: input.plannedEndHm,
    plannedMinutes,
    actualSeconds: 0,
    actualMinutes: 0,
    studyMethod: input.studyMethod,
    timerStatus: "IDLE",
    activeSessionId: null,
    completionStatus: "PLANNED",
    notes: input.notes?.trim() || undefined,
    clientRequestToken: input.clientRequestToken,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  db.ayushiStudyRecords.unshift(record);
  ensureTopicProgressRecord(db, userId, {
    examId: resolved.exam.id,
    variantId: resolved.variant?.id ?? null,
    subjectId: resolved.subject.id,
    chapterId: resolved.chapter.id,
    topicId: resolved.topic.id,
    topicName: resolved.topic.name,
  });

  return { record };
}

/**
 * Updates an existing planned study record (verifies ownership).
 */
export function updateAyushiStudyRecord(
  db: DatabaseSchema,
  userId: string,
  recordId: string,
  patch: {
    studyDate?: string;
    examId?: string;
    variantId?: string | null;
    subjectId?: string;
    subjectName?: string;
    chapterId?: string;
    chapterName?: string;
    topicId?: string | null;
    topicName?: string;
    plannedStartHm?: string;
    plannedEndHm?: string;
    plannedMinutes?: number;
    actualMinutes?: number;
    studyMethod?: AyushiStudyMethod;
    completionStatus?: Exclude<AyushiTopicStatus, "NOT_STARTED">;
    notes?: string;
  }
): { record: AyushiStudyRecord } | { error: string; status: number } {
  ensureAyushiCollections(db);
  const record = db.ayushiStudyRecords.find((r) => r.id === recordId && r.userId === userId);
  if (!record) return { error: "Study record not found", status: 404 };

  const nowIso = new Date().toISOString();
  if (patch.studyDate) record.studyDate = patch.studyDate;
  if (patch.studyMethod) record.studyMethod = patch.studyMethod;
  if (patch.notes !== undefined) record.notes = patch.notes.trim() || undefined;
  if (patch.plannedStartHm !== undefined) record.plannedStartHm = patch.plannedStartHm;
  if (patch.plannedEndHm !== undefined) record.plannedEndHm = patch.plannedEndHm;

  if (patch.plannedMinutes !== undefined) {
    record.plannedMinutes = Math.round(patch.plannedMinutes);
  } else if (patch.plannedStartHm !== undefined || patch.plannedEndHm !== undefined) {
    const recomputed = calculatePlannedMinutesFromHm(record.plannedStartHm, record.plannedEndHm);
    if (recomputed !== null) record.plannedMinutes = recomputed;
  }

  if (patch.topicName) {
    record.topicName = patch.topicName.trim();
  }
  if (patch.subjectName) {
    record.subjectName = patch.subjectName.trim();
  }
  if (patch.chapterName) {
    record.chapterName = patch.chapterName.trim();
  }

  if (patch.completionStatus) {
    record.completionStatus = patch.completionStatus;
    if (record.topicId) {
      const tp = ensureTopicProgressRecord(db, userId, {
        examId: record.examId,
        variantId: record.variantId ?? null,
        subjectId: record.subjectId,
        chapterId: record.chapterId,
        topicId: record.topicId,
        topicName: record.topicName,
      });
      tp.status = patch.completionStatus;
      tp.completedAt = patch.completionStatus === "COMPLETED" ? nowIso : undefined;
      tp.updatedAt = nowIso;
    }
  }

  if (patch.actualMinutes !== undefined) {
    const targetSec = Math.round(patch.actualMinutes * 60);
    // Replace or create a single manual adjustment log if user edits manual actual minutes directly
    const existingManual = db.ayushiStudySessionLogs.filter(
      (l) => l.userId === userId && l.recordId === record.id && l.entryType === "MANUAL"
    );
    const timerSec = db.ayushiStudySessionLogs
      .filter((l) => l.userId === userId && l.recordId === record.id && l.entryType === "TIMER" && l.status === "COMPLETED")
      .reduce((s, l) => s + l.durationSeconds, 0);
    const delta = Math.max(0, targetSec - timerSec);
    // Remove previous manual logs and store unified manual duration if needed
    db.ayushiStudySessionLogs = db.ayushiStudySessionLogs.filter(
      (l) => !(l.userId === userId && l.recordId === record.id && l.entryType === "MANUAL")
    );
    if (delta > 0) {
      db.ayushiStudySessionLogs.unshift({
        id: existingManual[0]?.id || generateId("aylog"),
        userId,
        recordId: record.id,
        examId: record.examId,
        variantId: record.variantId ?? null,
        subjectId: record.subjectId,
        chapterId: record.chapterId,
        topicId: record.topicId ?? null,
        topicName: record.topicName,
        studyDate: record.studyDate,
        studyMethod: record.studyMethod,
        entryType: "MANUAL",
        status: "COMPLETED",
        startedAt: nowIso,
        endedAt: nowIso,
        accumulatedSeconds: delta,
        durationSeconds: delta,
        durationMinutes: Math.round((delta / 60) * 10) / 10,
        notes: "Updated study duration",
        createdAt: nowIso,
        updatedAt: nowIso,
      });
    }
    recomputeRecordAndTopicActuals(db, userId, record.id);
  } else {
    record.updatedAt = nowIso;
  }

  return { record };
}

/**
 * Deletes a user's study record and its session logs safely while recalculating topic metrics.
 */
export function deleteAyushiStudyRecord(
  db: DatabaseSchema,
  userId: string,
  recordId: string
): { deletedId: string } | { error: string; status: number } {
  ensureAyushiCollections(db);
  const idx = db.ayushiStudyRecords.findIndex((r) => r.id === recordId && r.userId === userId);
  if (idx === -1) return { error: "Study record not found", status: 404 };

  const record = db.ayushiStudyRecords[idx];
  if (record.timerStatus === "RUNNING") {
    return { error: "Stop or pause the active timer before deleting this record", status: 409 };
  }

  db.ayushiStudyRecords.splice(idx, 1);
  db.ayushiStudySessionLogs = db.ayushiStudySessionLogs.filter(
    (l) => !(l.userId === userId && l.recordId === recordId)
  );
  if (record.topicId) {
    recomputeTopicProgressFromLogs(db, userId, record.examId, record.topicId);
  }
  return { deletedId: recordId };
}

/**
 * Returns the active (RUNNING) or paused (PAUSED) Ayushi Aim timer session for persistence across reloads.
 */
export function getActiveAyushiTimerForUser(db: DatabaseSchema, userId: string, nowMs = Date.now()) {
  ensureAyushiCollections(db);
  const activeLog =
    db.ayushiStudySessionLogs.find((l) => l.userId === userId && l.status === "RUNNING") ||
    db.ayushiStudySessionLogs.find((l) => l.userId === userId && l.status === "PAUSED") ||
    null;

  if (!activeLog) return null;
  const record = db.ayushiStudyRecords.find(
    (r) => r.id === activeLog.recordId && r.userId === userId
  );
  if (!record) return null;

  return {
    log: activeLog,
    record,
    elapsedSeconds: computeSessionActiveSeconds(activeLog, nowMs),
  };
}

/**
 * Executes Live Study Tracking actions (`start`, `pause`, `resume`, `stop`, `manual`) with duplicate
 * timer protection, strict exclusion of pause duration, and separation from topic completion.
 */
export function executeAyushiTimerAction(
  db: DatabaseSchema,
  userId: string,
  payload:
    | { action: "start"; recordId: string; clientSessionToken?: string }
    | { action: "pause"; recordId?: string }
    | { action: "resume"; recordId?: string }
    | {
        action: "stop";
        recordId?: string;
        notes?: string;
        completionStatus?: Exclude<AyushiTopicStatus, "NOT_STARTED">;
      }
    | {
        action: "manual";
        recordId: string;
        actualMinutes: number;
        notes?: string;
        completionStatus?: Exclude<AyushiTopicStatus, "NOT_STARTED">;
        clientSessionToken?: string;
      },
  nowMs = Date.now()
) {
  ensureAyushiCollections(db);
  const nowIso = new Date(nowMs).toISOString();

  if (payload.action === "start") {
    const record = db.ayushiStudyRecords.find(
      (r) => r.id === payload.recordId && r.userId === userId
    );
    if (!record) return { error: "Study record not found", status: 404 };

    if (payload.clientSessionToken) {
      const existingByToken = db.ayushiStudySessionLogs.find(
        (l) => l.userId === userId && l.clientSessionToken === payload.clientSessionToken
      );
      if (existingByToken) {
        return {
          record,
          session: existingByToken,
          elapsedSeconds: computeSessionActiveSeconds(existingByToken, nowMs),
          idempotent: true,
        };
      }
    }

    const existingRunning = db.ayushiStudySessionLogs.find(
      (l) => l.userId === userId && l.status === "RUNNING"
    );
    if (existingRunning) {
      if (existingRunning.recordId === record.id) {
        return {
          record,
          session: existingRunning,
          elapsedSeconds: computeSessionActiveSeconds(existingRunning, nowMs),
          idempotent: true,
        };
      }
      const other = db.ayushiStudyRecords.find((r) => r.id === existingRunning.recordId);
      return {
        error: `Another timer is already running (${other?.topicName || "active session"}). Pause or stop it first.`,
        status: 409,
      };
    }

    // If this record already has a PAUSED session, resume it instead of spawning duplicate logs
    const existingPaused = db.ayushiStudySessionLogs.find(
      (l) => l.userId === userId && l.recordId === record.id && l.status === "PAUSED"
    );
    if (existingPaused) {
      existingPaused.status = "RUNNING";
      existingPaused.lastResumedAt = nowIso;
      existingPaused.pausedAt = null;
      existingPaused.updatedAt = nowIso;
      record.timerStatus = "RUNNING";
      record.activeSessionId = existingPaused.id;
      record.updatedAt = nowIso;
      return {
        record,
        session: existingPaused,
        elapsedSeconds: computeSessionActiveSeconds(existingPaused, nowMs),
      };
    }

    const session: AyushiStudySessionLog = {
      id: generateId("aylog"),
      userId,
      recordId: record.id,
      examId: record.examId,
      variantId: record.variantId ?? null,
      subjectId: record.subjectId,
      chapterId: record.chapterId,
      topicId: record.topicId ?? null,
      topicName: record.topicName,
      studyDate: record.studyDate || getIstDateKey(nowMs),
      studyMethod: record.studyMethod,
      entryType: "TIMER",
      status: "RUNNING",
      startedAt: nowIso,
      lastResumedAt: nowIso,
      pausedAt: null,
      endedAt: null,
      accumulatedSeconds: 0,
      durationSeconds: 0,
      durationMinutes: 0,
      clientSessionToken: payload.clientSessionToken,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    db.ayushiStudySessionLogs.unshift(session);
    record.timerStatus = "RUNNING";
    record.activeSessionId = session.id;
    if (record.completionStatus === "PLANNED") {
      record.completionStatus = "IN_PROGRESS";
    }
    record.updatedAt = nowIso;

    if (record.topicId) {
      const tp = ensureTopicProgressRecord(db, userId, {
        examId: record.examId,
        variantId: record.variantId ?? null,
        subjectId: record.subjectId,
        chapterId: record.chapterId,
        topicId: record.topicId,
        topicName: record.topicName,
      });
      if (tp.status === "NOT_STARTED" || tp.status === "PLANNED") {
        tp.status = "IN_PROGRESS";
        tp.updatedAt = nowIso;
      }
    }

    return { record, session, elapsedSeconds: 0 };
  }

  if (payload.action === "pause") {
    const running = db.ayushiStudySessionLogs.find(
      (l) =>
        l.userId === userId &&
        l.status === "RUNNING" &&
        (!payload.recordId || l.recordId === payload.recordId)
    );
    if (!running) return { error: "No running timer session found", status: 404 };

    running.accumulatedSeconds = computeSessionActiveSeconds(running, nowMs);
    running.status = "PAUSED";
    running.pausedAt = nowIso;
    running.lastResumedAt = null;
    running.updatedAt = nowIso;

    const record = db.ayushiStudyRecords.find((r) => r.id === running.recordId && r.userId === userId);
    if (record) {
      record.timerStatus = "PAUSED";
      record.updatedAt = nowIso;
    }

    return { record, session: running, elapsedSeconds: running.accumulatedSeconds };
  }

  if (payload.action === "resume") {
    const paused = db.ayushiStudySessionLogs.find(
      (l) =>
        l.userId === userId &&
        l.status === "PAUSED" &&
        (!payload.recordId || l.recordId === payload.recordId)
    );
    if (!paused) return { error: "No paused timer session found", status: 404 };

    // Ensure no other session is concurrently RUNNING
    const otherRunning = db.ayushiStudySessionLogs.find(
      (l) => l.userId === userId && l.status === "RUNNING" && l.id !== paused.id
    );
    if (otherRunning) {
      return {
        error: "Another study timer is currently running. Pause or stop it first.",
        status: 409,
      };
    }

    paused.status = "RUNNING";
    paused.lastResumedAt = nowIso;
    paused.pausedAt = null;
    paused.updatedAt = nowIso;

    const record = db.ayushiStudyRecords.find((r) => r.id === paused.recordId && r.userId === userId);
    if (record) {
      record.timerStatus = "RUNNING";
      record.activeSessionId = paused.id;
      record.updatedAt = nowIso;
    }

    return { record, session: paused, elapsedSeconds: paused.accumulatedSeconds };
  }

  if (payload.action === "stop") {
    const active = db.ayushiStudySessionLogs.find(
      (l) =>
        l.userId === userId &&
        (l.status === "RUNNING" || l.status === "PAUSED") &&
        (!payload.recordId || l.recordId === payload.recordId)
    );
    if (!active) return { error: "No active timer session to stop", status: 404 };

    const totalSec = computeSessionActiveSeconds(active, nowMs);
    active.accumulatedSeconds = totalSec;
    active.durationSeconds = totalSec;
    active.durationMinutes = Math.round((totalSec / 60) * 10) / 10;
    active.status = "COMPLETED";
    active.endedAt = nowIso;
    active.lastResumedAt = null;
    if (payload.notes !== undefined) active.notes = payload.notes.trim() || undefined;
    active.updatedAt = nowIso;

    const record = db.ayushiStudyRecords.find((r) => r.id === active.recordId && r.userId === userId);
    if (record) {
      record.timerStatus = "IDLE";
      record.activeSessionId = null;
      if (payload.completionStatus) {
        // Explicit user-chosen status only (timer elapsed never auto-marks COMPLETED)
        record.completionStatus = payload.completionStatus;
      }
      if (record.topicId && payload.completionStatus) {
        const tp = ensureTopicProgressRecord(db, userId, {
          examId: record.examId,
          variantId: record.variantId ?? null,
          subjectId: record.subjectId,
          chapterId: record.chapterId,
          topicId: record.topicId,
          topicName: record.topicName,
        });
        tp.status = payload.completionStatus;
        tp.completedAt = payload.completionStatus === "COMPLETED" ? nowIso : undefined;
      }
      recomputeRecordAndTopicActuals(db, userId, record.id);
    }

    return { record, session: active, elapsedSeconds: totalSec };
  }

  // action === "manual"
  const record = db.ayushiStudyRecords.find(
    (r) => r.id === payload.recordId && r.userId === userId
  );
  if (!record) return { error: "Study record not found", status: 404 };

  if (payload.clientSessionToken) {
    const dup = db.ayushiStudySessionLogs.find(
      (l) => l.userId === userId && l.clientSessionToken === payload.clientSessionToken
    );
    if (dup) {
      return { record, session: dup, elapsedSeconds: dup.durationSeconds, idempotent: true };
    }
  }

  const secs = Math.round(payload.actualMinutes * 60);
  const manualLog: AyushiStudySessionLog = {
    id: generateId("aylog"),
    userId,
    recordId: record.id,
    examId: record.examId,
    variantId: record.variantId ?? null,
    subjectId: record.subjectId,
    chapterId: record.chapterId,
    topicId: record.topicId ?? null,
    topicName: record.topicName,
    studyDate: record.studyDate || getIstDateKey(nowMs),
    studyMethod: record.studyMethod,
    entryType: "MANUAL",
    status: "COMPLETED",
    startedAt: nowIso,
    endedAt: nowIso,
    accumulatedSeconds: secs,
    durationSeconds: secs,
    durationMinutes: Math.round(payload.actualMinutes * 10) / 10,
    notes: payload.notes?.trim() || undefined,
    clientSessionToken: payload.clientSessionToken,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  db.ayushiStudySessionLogs.unshift(manualLog);
  if (payload.completionStatus) {
    record.completionStatus = payload.completionStatus;
    if (record.topicId) {
      const tp = ensureTopicProgressRecord(db, userId, {
        examId: record.examId,
        variantId: record.variantId ?? null,
        subjectId: record.subjectId,
        chapterId: record.chapterId,
        topicId: record.topicId,
        topicName: record.topicName,
      });
      tp.status = payload.completionStatus;
      tp.completedAt = payload.completionStatus === "COMPLETED" ? nowIso : undefined;
    }
  } else if (record.completionStatus === "PLANNED") {
    record.completionStatus = "IN_PROGRESS";
  }

  recomputeRecordAndTopicActuals(db, userId, record.id);
  return { record, session: manualLog, elapsedSeconds: secs };
}

/**
 * Lists student study records with optional date/exam filters and active running timer hydration.
 */
export function listAyushiStudyRecords(
  db: DatabaseSchema,
  userId: string,
  filters?: { date?: string; examId?: string }
) {
  ensureAyushiCollections(db);
  const targetDate = filters?.date;
  const targetExam = filters?.examId && filters.examId !== "ALL" ? filters.examId : null;

  const records = db.ayushiStudyRecords
    .filter((r) => {
      if (r.userId !== userId) return false;
      if (targetDate && r.studyDate !== targetDate) return false;
      if (targetExam && r.examId !== targetExam) return false;
      return true;
    })
    .sort((a, b) => {
      if (a.studyDate !== b.studyDate) return b.studyDate.localeCompare(a.studyDate);
      return (a.plannedStartHm || "").localeCompare(b.plannedStartHm || "");
    });

  const activeTimer = getActiveAyushiTimerForUser(db, userId);

  return { records, activeTimer };
}

// ==================== ADMIN SYLLABUS MANAGEMENT ====================

export function getAdminAyushiPayload(db: DatabaseSchema) {
  ensureAyushiCollections(db);
  return {
    exams: [...db.ayushiExams].sort((a, b) => a.sortOrder - b.sortOrder),
    variants: [...db.ayushiExamVariants].sort((a, b) => a.sortOrder - b.sortOrder),
    subjects: db.ayushiSubjects.filter((s) => !s.userId),
    chapters: db.ayushiChapters.filter((c) => !c.userId),
    topics: db.ayushiTopics.filter((t) => !t.userId),
  };
}

export function executeAdminAyushiAction(
  db: DatabaseSchema,
  actor: User,
  payload: {
    action: string;
    entityType?: "EXAM" | "VARIANT" | "SUBJECT" | "CHAPTER" | "TOPIC";
    id?: string;
    isActive?: boolean;
    examId?: string;
    variantId?: string | null;
    subjectId?: string;
    chapterId?: string;
    code?: string;
    name?: string;
    shortDescription?: string;
    description?: string;
    hasVariants?: boolean;
    syllabusVersion?: string;
    difficulty?: DifficultyLevel;
    sortOrder?: number;
    items?: Array<{
      examCode: string;
      variantCode?: string;
      subjectName: string;
      chapterName: string;
      topicName: string;
      difficulty?: DifficultyLevel;
      description?: string;
    }>;
  }
) {
  ensureAyushiCollections(db);
  const nowIso = new Date().toISOString();

  if (payload.action === "upsert-exam") {
    const name = payload.name?.trim();
    const code = payload.code?.trim().toUpperCase();
    if (!name || !code) return { error: "Exam code and name are required", status: 400 };
    let exam = payload.id ? db.ayushiExams.find((e) => e.id === payload.id) : undefined;
    if (exam) {
      exam.code = code;
      exam.name = name;
      exam.shortDescription = payload.shortDescription?.trim() ?? exam.shortDescription;
      if (payload.hasVariants !== undefined) exam.hasVariants = payload.hasVariants;
      if (payload.syllabusVersion) exam.syllabusVersion = payload.syllabusVersion.trim();
      if (payload.isActive !== undefined) exam.isActive = payload.isActive;
      if (payload.sortOrder !== undefined) exam.sortOrder = payload.sortOrder;
      exam.updatedAt = nowIso;
    } else {
      if (db.ayushiExams.some((e) => e.code.toUpperCase() === code)) {
        return { error: `Exam code "${code}" already exists`, status: 409 };
      }
      exam = {
        id: generateId("ayex"),
        code,
        name,
        shortDescription: payload.shortDescription?.trim(),
        hasVariants: Boolean(payload.hasVariants),
        syllabusVersion: payload.syllabusVersion?.trim() || "v1.0",
        isActive: payload.isActive ?? true,
        sortOrder: payload.sortOrder ?? db.ayushiExams.length + 1,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      db.ayushiExams.push(exam);
    }
    recordAuditLog(db, actor, "AYUSHI_UPSERT_EXAM", "AyushiExam", exam.id, exam.code);
    return { exam };
  }

  if (payload.action === "upsert-variant") {
    const exam = db.ayushiExams.find((e) => e.id === payload.examId);
    const name = payload.name?.trim();
    const code = payload.code?.trim().toUpperCase();
    if (!exam || !name || !code) {
      return { error: "Exam, variant code and name are required", status: 400 };
    }
    exam.hasVariants = true;
    let variant = payload.id ? db.ayushiExamVariants.find((v) => v.id === payload.id) : undefined;
    if (variant) {
      variant.code = code;
      variant.name = name;
      variant.description = payload.description?.trim() ?? variant.description;
      if (payload.isActive !== undefined) variant.isActive = payload.isActive;
      variant.updatedAt = nowIso;
    } else {
      variant = {
        id: generateId("ayvar"),
        examId: exam.id,
        code,
        name,
        description: payload.description?.trim(),
        isActive: payload.isActive ?? true,
        sortOrder: payload.sortOrder ?? db.ayushiExamVariants.length + 1,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      db.ayushiExamVariants.push(variant);
    }
    recordAuditLog(db, actor, "AYUSHI_UPSERT_VARIANT", "AyushiExamVariant", variant.id, variant.code);
    return { variant };
  }

  if (payload.action === "upsert-subject") {
    const exam = db.ayushiExams.find((e) => e.id === payload.examId);
    const name = payload.name?.trim();
    if (!exam || !name) return { error: "Exam and subject name are required", status: 400 };
    let subject = payload.id ? db.ayushiSubjects.find((s) => s.id === payload.id) : undefined;
    if (subject) {
      subject.name = name;
      subject.variantId = payload.variantId ?? null;
      subject.code = payload.code?.trim() ?? subject.code;
      subject.description = payload.description?.trim() ?? subject.description;
      if (payload.isActive !== undefined) subject.isActive = payload.isActive;
      subject.updatedAt = nowIso;
    } else {
      subject = {
        id: generateId("aysub"),
        examId: exam.id,
        variantId: payload.variantId ?? null,
        userId: null,
        name,
        code: payload.code?.trim(),
        description: payload.description?.trim(),
        isCustom: false,
        isActive: payload.isActive ?? true,
        sortOrder: payload.sortOrder ?? db.ayushiSubjects.length + 1,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      db.ayushiSubjects.push(subject);
    }
    recordAuditLog(db, actor, "AYUSHI_UPSERT_SUBJECT", "AyushiSubject", subject.id, subject.name);
    return { subject };
  }

  if (payload.action === "upsert-chapter") {
    const subject = db.ayushiSubjects.find((s) => s.id === payload.subjectId && !s.userId);
    const name = payload.name?.trim();
    if (!subject || !name) return { error: "Subject and chapter name are required", status: 400 };
    let chapter = payload.id ? db.ayushiChapters.find((c) => c.id === payload.id) : undefined;
    if (chapter) {
      chapter.name = name;
      chapter.description = payload.description?.trim() ?? chapter.description;
      if (payload.isActive !== undefined) chapter.isActive = payload.isActive;
      chapter.updatedAt = nowIso;
    } else {
      chapter = {
        id: generateId("aychp"),
        examId: subject.examId,
        variantId: subject.variantId ?? null,
        subjectId: subject.id,
        userId: null,
        name,
        description: payload.description?.trim(),
        isCustom: false,
        isActive: payload.isActive ?? true,
        sortOrder: payload.sortOrder ?? db.ayushiChapters.length + 1,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      db.ayushiChapters.push(chapter);
    }
    recordAuditLog(db, actor, "AYUSHI_UPSERT_CHAPTER", "AyushiChapter", chapter.id, chapter.name);
    return { chapter };
  }

  if (payload.action === "upsert-topic") {
    const chapter = db.ayushiChapters.find((c) => c.id === payload.chapterId && !c.userId);
    const name = payload.name?.trim();
    if (!chapter || !name) return { error: "Chapter and topic name are required", status: 400 };
    let topic = payload.id ? db.ayushiTopics.find((t) => t.id === payload.id) : undefined;
    if (topic) {
      topic.name = name;
      topic.description = payload.description?.trim() ?? topic.description;
      if (payload.difficulty) topic.difficulty = payload.difficulty;
      if (payload.isActive !== undefined) topic.isActive = payload.isActive;
      topic.updatedAt = nowIso;
    } else {
      topic = {
        id: generateId("aytop"),
        examId: chapter.examId,
        variantId: chapter.variantId ?? null,
        subjectId: chapter.subjectId,
        chapterId: chapter.id,
        userId: null,
        name,
        description: payload.description?.trim(),
        difficulty: payload.difficulty ?? "MEDIUM",
        isCustom: false,
        isActive: payload.isActive ?? true,
        sortOrder: payload.sortOrder ?? db.ayushiTopics.length + 1,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      db.ayushiTopics.push(topic);
    }
    recordAuditLog(db, actor, "AYUSHI_UPSERT_TOPIC", "AyushiTopic", topic.id, topic.name);
    return { topic };
  }

  if (payload.action === "toggle-active" && payload.id && payload.entityType) {
    const collections = {
      EXAM: db.ayushiExams,
      VARIANT: db.ayushiExamVariants,
      SUBJECT: db.ayushiSubjects,
      CHAPTER: db.ayushiChapters,
      TOPIC: db.ayushiTopics,
    };
    const arr = collections[payload.entityType] as Array<{ id: string; isActive: boolean; updatedAt: string }>;
    const row = arr.find((r) => r.id === payload.id);
    if (!row) return { error: "Syllabus item not found", status: 404 };
    row.isActive = payload.isActive ?? !row.isActive;
    row.updatedAt = nowIso;
    recordAuditLog(db, actor, "AYUSHI_TOGGLE_ACTIVE", payload.entityType, row.id, String(row.isActive));
    return { updated: row };
  }

  if (payload.action === "update-version" && payload.examId && payload.syllabusVersion) {
    const exam = db.ayushiExams.find((e) => e.id === payload.examId);
    if (!exam) return { error: "Exam not found", status: 404 };
    exam.syllabusVersion = payload.syllabusVersion.trim();
    exam.updatedAt = nowIso;
    recordAuditLog(db, actor, "AYUSHI_VERSION", "AyushiExam", exam.id, exam.syllabusVersion);
    return { exam };
  }

  if (payload.action === "import-syllabus" && Array.isArray(payload.items)) {
    let subjectsAdded = 0;
    let chaptersAdded = 0;
    let topicsAdded = 0;

    for (const row of payload.items) {
      const exam = db.ayushiExams.find(
        (e) => e.code.toUpperCase() === row.examCode.trim().toUpperCase()
      );
      if (!exam) continue;

      const variant = row.variantCode
        ? db.ayushiExamVariants.find(
            (v) =>
              v.examId === exam.id &&
              v.code.toUpperCase() === row.variantCode!.trim().toUpperCase()
          ) ?? null
        : null;

      let subject = db.ayushiSubjects.find(
        (s) =>
          !s.userId &&
          s.examId === exam.id &&
          (s.variantId || null) === (variant?.id || null) &&
          s.name.toLowerCase() === row.subjectName.trim().toLowerCase()
      );
      if (!subject) {
        subject = {
          id: generateId("aysub"),
          examId: exam.id,
          variantId: variant?.id ?? null,
          userId: null,
          name: row.subjectName.trim(),
          isCustom: false,
          isActive: true,
          sortOrder: db.ayushiSubjects.length + 1,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        db.ayushiSubjects.push(subject);
        subjectsAdded += 1;
      }

      let chapter = db.ayushiChapters.find(
        (c) =>
          !c.userId &&
          c.subjectId === subject!.id &&
          c.name.toLowerCase() === row.chapterName.trim().toLowerCase()
      );
      if (!chapter) {
        chapter = {
          id: generateId("aychp"),
          examId: exam.id,
          variantId: variant?.id ?? null,
          subjectId: subject.id,
          userId: null,
          name: row.chapterName.trim(),
          isCustom: false,
          isActive: true,
          sortOrder: db.ayushiChapters.length + 1,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        db.ayushiChapters.push(chapter);
        chaptersAdded += 1;
      }

      const existingTopic = db.ayushiTopics.find(
        (t) =>
          !t.userId &&
          t.chapterId === chapter!.id &&
          t.name.toLowerCase() === row.topicName.trim().toLowerCase()
      );
      if (!existingTopic) {
        db.ayushiTopics.push({
          id: generateId("aytop"),
          examId: exam.id,
          variantId: variant?.id ?? null,
          subjectId: subject.id,
          chapterId: chapter.id,
          userId: null,
          name: row.topicName.trim(),
          description: row.description?.trim(),
          difficulty: row.difficulty ?? "MEDIUM",
          isCustom: false,
          isActive: true,
          sortOrder: db.ayushiTopics.length + 1,
          createdAt: nowIso,
          updatedAt: nowIso,
        });
        topicsAdded += 1;
      }

      if (payload.syllabusVersion) {
        exam.syllabusVersion = payload.syllabusVersion.trim();
        exam.updatedAt = nowIso;
      }
    }

    recordAuditLog(
      db,
      actor,
      "AYUSHI_IMPORT_SYLLABUS",
      "AyushiSyllabus",
      "bulk",
      `Imported +${subjectsAdded} subjects, +${chaptersAdded} chapters, +${topicsAdded} topics`
    );
    return { imported: { subjectsAdded, chaptersAdded, topicsAdded } };
  }

  if (payload.action === "delete-entity" && payload.id && payload.entityType) {
    if (payload.entityType === "SUBJECT") {
      db.ayushiSubjects = db.ayushiSubjects.filter((s) => s.id !== payload.id);
      db.ayushiChapters = db.ayushiChapters.filter((c) => c.subjectId !== payload.id);
      db.ayushiTopics = db.ayushiTopics.filter((t) => t.subjectId !== payload.id);
    } else if (payload.entityType === "CHAPTER") {
      db.ayushiChapters = db.ayushiChapters.filter((c) => c.id !== payload.id);
      db.ayushiTopics = db.ayushiTopics.filter((t) => t.chapterId !== payload.id);
    } else if (payload.entityType === "TOPIC") {
      db.ayushiTopics = db.ayushiTopics.filter((t) => t.id !== payload.id);
    } else {
      return { error: "Only subjects, chapters, and topics can be deleted here; deactivate exams/variants instead.", status: 400 };
    }
    recordAuditLog(db, actor, "AYUSHI_DELETE_ENTITY", payload.entityType, payload.id, "Removed syllabus item");
    return { deletedId: payload.id };
  }

  return { error: "Unsupported admin action", status: 400 };
}
