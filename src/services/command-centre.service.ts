import { addDaysIso, todayIsoDate } from "@/lib/utils/format";
import { computeStudentAnalytics } from "./analytics.service";
import {
  ALL_DAY_KEYS,
  calculateFeasibilityReport,
  compute24hPieMetrics,
  estimatePreparationBreakdown,
  getOrBuildStudentAvailability,
  hmToMinutes,
  type Day24hBreakdownMetrics,
} from "./availability.service";
import { getMappedTopicsForGoal } from "./planner.service";
import { ROUTINE_TEMPLATES } from "./routine-templates";
import {
  buildUnifiedStudyHistoryAndPlanProgress,
  type UnifiedStudySummary,
} from "./study-sync.service";
import {
  canonicalizeSubjectId,
  getEffectiveStudySessionsForUser,
  summarizeCombinedTodayTasks,
} from "./progress-metrics.service";
import type {
  DatabaseSchema,
  DayKey,
  FeasibilityReport,
  PreparationTimeBreakdown,
  RoutineActivityCategory,
  TopicMasteryStatus,
} from "@/types/domain";

export type DailyTaskWorkflowStatus =
  | "NOT_STARTED"
  | "IN_PROGRESS"
  | "LEARNING_COMPLETED"
  | "PRACTICE_COMPLETED"
  | "MASTERED";

export interface TodayTaskItem {
  sessionId: string;
  timeSlotLabel: string;
  sessionType: "STUDY" | "REVISION" | "PRACTICE" | "MOCK";
  subjectId: string;
  subjectName: string;
  chapterName: string;
  topicId?: string;
  topicTitle: string;
  learningObjective: string;
  studyMaterial: string[];
  plannedMinutes: number;
  completedMinutes: number;
  practiceTargetMcqs: number;
  mcqsAttemptedToday: number;
  revisionNote: string;
  completionCriteria: string;
  performanceSummary: string;
  nextAction: string;
  nextHref: string;
  checklistSteps: string[];
  status: DailyTaskWorkflowStatus;
  priorityScore: number;
  priorityReason: string;
}

export interface GuidanceRuleAction {
  id: string;
  severity: "critical" | "high" | "info";
  trigger: string;
  title: string;
  description: string;
  actionLabel: string;
  href: string;
}

export interface StudentCommandCentrePayload {
  fiveQuestions: {
    targetExamLabel: string;
    targetPostLabel: string;
    targetYear: number;
    paceStatus: "On track" | "Needs focus" | "Recovery needed";
    preparationProgressPct: number;
    studyTimeTodayMinutes: number;
    studyPlannedTodayMinutes: number;
    tasksCompletedCount: number;
    tasksInProgressCount: number;
    tasksPendingCount: number;
    tasksTotalCount: number;
    tasksCompletionPct: number;
    practiceAccuracyPct: number;
    studyStreakDays: number;
    dueRevisionsCount: number;
    missedBacklogCount: number;
    dailyMcqTarget: number;
    mcqsTodayCount: number;
    nextTaskTitle: string;
    nextTaskSubject: string;
    nextTaskMinutes: number;
    nextTaskHref: string;
    nextWeeklyMilestone: string;
  };
  todayTasks: TodayTaskItem[];
  guidanceActions: GuidanceRuleAction[];
  planOverview: {
    planVersion: number;
    planStatus: string;
    planTitle?: string;
    startDate: string;
    targetExamDate: string;
    totalTopics: number;
    completedTopics: number;
    remainingTopics: number;
    currentPhase: string;
    nextMilestone: string;
    estimatedCompletionDate: string;
    estimatedRemainingHours: number;
    totalStudyHoursTillDate: number;
    planAdherencePct: number;
    assumptions: string[];
    subjectAllocations: Array<{
      subjectId: string;
      subjectName: string;
      weeklyHours: number;
      completionPct: number;
      topicsCount: number;
      loggedHoursTillDate: number;
    }>;
    chapterDeadlines: Array<{
      chapterId: string;
      chapterTitle: string;
      subjectName: string;
      plannedDate: string;
      status: string;
    }>;
  };
  studySummary: UnifiedStudySummary;
  examGuideMatrix: Array<{
    subjectId: string;
    subjectName: string;
    subjectNameMr: string;
    chaptersCount: number;
    topicsCount: number;
    completionPct: number;
    practiceQuestionsCount: number;
    pyqCount: number;
    revisionStatus: "Up to date" | "Revision due" | "Not started";
  }>;
  performanceDeepDive: {
    totalStudyHours: number;
    totalQuestionsAttempted: number;
    overallAccuracyPct: number;
    syllabusCoveragePct: number;
    avgSecondsPerQuestion: number;
    revisionEffectivenessPct: number;
    unresolvedMistakesCount: number;
    effortVsPerformanceNote: string;
    chapterPerformance: Array<{
      chapterId: string;
      chapterTitle: string;
      subjectName: string;
      completionPct: number;
      masteryLabel: string;
    }>;
  };
  availabilityOverview: {
    routineMode: "DETAILED_24H" | "QUICK_CURATED";
    selectedRoutineLabel: string;
    todayDayKey: DayKey;
    maxDailyHours: number;
    unallocatedUsagePct: number;
    weeklyHolidays: DayKey[];
    todayAvailableHours: number;
    nextAvailableSlot: string;
    availableHoursPerWeek: number;
    totalAvailableHours: number;
    estimatedRequiredHours: number;
    remainingHours: number;
    loggedHours: number;
    timeBreakdown: PreparationTimeBreakdown | null;
    feasibilityReport: FeasibilityReport | null;
    todayCommitments?: Array<{
      id: string;
      title: string;
      category: RoutineActivityCategory;
      startHm: string;
      endHm: string;
      flexibility: "FIXED" | "FLEXIBLE";
    }>;
    allDaysBreakdown?: Record<DayKey, Day24hBreakdownMetrics>;
  };
}

export function isTopicCompletedOrMastered(status?: TopicMasteryStatus | string): boolean {
  return (
    status === "COMPLETED" ||
    status === "PRACTICE_COMPLETED" ||
    status === "REVISED" ||
    status === "MASTERED"
  );
}

export function mapProgressToTaskStatus(
  sessionStatus: "PENDING" | "COMPLETED" | "MISSED",
  sessionTaskStatus?: DailyTaskWorkflowStatus,
  topicStatus?: TopicMasteryStatus
): DailyTaskWorkflowStatus {
  if (sessionTaskStatus) return sessionTaskStatus;
  if (topicStatus === "MASTERED") return "MASTERED";
  if (topicStatus === "PRACTICE_COMPLETED" || topicStatus === "COMPLETED") {
    return sessionStatus === "COMPLETED" ? "PRACTICE_COMPLETED" : "LEARNING_COMPLETED";
  }
  if (topicStatus === "LEARNING_COMPLETED") return "LEARNING_COMPLETED";
  if (topicStatus === "IN_PROGRESS") return "IN_PROGRESS";
  return sessionStatus === "COMPLETED" ? "PRACTICE_COMPLETED" : "NOT_STARTED";
}

export function getStudentCommandCentre(
  db: DatabaseSchema,
  userId: string
): StudentCommandCentrePayload {
  const today = todayIsoDate();
  const analytics = computeStudentAnalytics(db, userId);
  const activeGoal = db.userGoals.find((g) => g.userId === userId && g.isActive);
  const activePlan = db.studyPlans.find((p) => p.userId === userId && p.status === "ACTIVE");
  const arch = activeGoal?.architectProfile;

  const subjectMap = new Map(db.subjects.map((s) => [s.id, s]));
  const chapterMap = new Map(db.chapters.map((c) => [c.id, c]));
  const topicMap = new Map(db.topics.map((t) => [t.id, t]));
  const progressByTopic = new Map(
    db.topicProgress.filter((tp) => tp.userId === userId).map((tp) => [tp.topicId, tp])
  );
  const revByTopic = new Map(
    db.revisionSchedules.filter((r) => r.userId === userId).map((r) => [r.topicId, r])
  );

  // Selected Exam Label
  const selectedPosts = db.posts.filter((p) => activeGoal?.targetPostIds?.includes(p.id));
  const primaryPost = selectedPosts[0];
  const targetExamLabel =
    selectedPosts.length > 0
      ? selectedPosts.map((p) => `MPSC ${p.code}`).join(" + ")
      : activeGoal
      ? activeGoal.examGroup === "GROUP_C"
        ? "MPSC Group C"
        : activeGoal.examGroup === "BOTH"
        ? "MPSC Group B & C"
        : "MPSC STI (Group B)"
      : "No Exam Goal Set";
  const targetPostLabel = primaryPost
    ? `${primaryPost.name} • ${primaryPost.examGroup === "GROUP_B" ? "Group B" : "Group C"}`
    : activeGoal
    ? "Target Exam Configured"
    : "Complete onboarding to choose your target post";
  const targetYear = arch?.targetYear ?? new Date().getFullYear();

  const effectiveUserSessions = getEffectiveStudySessionsForUser(db, userId);

  // Today's sessions & fallback tasks if none generated yet
  const dailyTemplate = activePlan?.architectReport?.plan5DailyTemplate ?? [];
  const todaySessions = effectiveUserSessions
    .filter(
      (s) =>
        s.date === today &&
        !s.clientSessionToken?.startsWith("dte_") &&
        !s.clientSessionToken?.startsWith("dtk_done_")
    )
    .sort((a, b) => (b.priorityScore ?? 50) - (a.priorityScore ?? 50));

  const customResNote = arch?.customResources?.length
    ? arch.customResources.map((r) => `${r.title} [Student-Added Unverified]`)
    : [];

  const todayTasks: TodayTaskItem[] = todaySessions.map((ses, idx) => {
    const topic = ses.topicId ? topicMap.get(ses.topicId) : undefined;
    const subject =
      (ses.subjectId ? subjectMap.get(ses.subjectId) : undefined) ||
      (topic ? subjectMap.get(topic.subjectId) : undefined);
    const chapter = topic ? chapterMap.get(topic.chapterId) : undefined;
    const prog = topic ? progressByTopic.get(topic.id) : undefined;
    const rev = topic ? revByTopic.get(topic.id) : undefined;
    const relatedResources = db.resources
      .filter((r) => (topic && r.topicId === topic.id) || (subject && r.subjectId === subject.id))
      .slice(0, 3)
      .map((r) => r.title);

    const status = mapProgressToTaskStatus(ses.status, ses.taskStatus, prog?.status);
    const practiceTarget = ses.targetMcqs ?? (ses.sessionType === "REVISION" ? 10 : arch?.dailyMcqTarget ? Math.max(15, Math.round(arch.dailyMcqTarget / 2)) : 15);
    const slotLabel =
      ses.plannedTimeSlot ||
      dailyTemplate[idx]?.timeSlot ||
      ["06:00 AM", "08:30 AM", "11:00 AM", "04:00 PM", "08:00 PM"][idx % 5];

    const checklistSteps: string[] = [];
    if (topic) {
      checklistSteps.push(`Read concept notes & summary: ${topic.titleEn}`);
      if (topic.objectivesEn[0]) checklistSteps.push(`Understand: ${topic.objectivesEn[0]}`);
      if (topic.importantFactsEn[0]) checklistSteps.push(`Review key fact: ${topic.importantFactsEn[0]}`);
      checklistSteps.push(`Solve ${practiceTarget} topic-wise MCQs & review wrong answers`);
    } else if (ses.sessionType === "REVISION") {
      checklistSteps.push("Recall previously studied high-weightage concepts without notes");
      checklistSteps.push("Review unresolved mistake notebook items");
    } else {
      checklistSteps.push(`Complete ${practiceTarget} timed MCQs with negative-marking awareness`);
      checklistSteps.push("Log accuracy and weak areas in Mistake Notebook");
    }

    const perfSummary =
      ses.questionsAttempted && ses.questionsAttempted > 0
        ? `Accuracy: ${Math.round(((ses.correctAnswers ?? 0) / ses.questionsAttempted) * 100)}% • Understanding: ${ses.understandingRating ?? 4}/5`
        : prog?.practiceAccuracyPct !== undefined
        ? `Recent Topic Accuracy: ${prog.practiceAccuracyPct}%`
        : "Not attempted yet — start focus timer & solve MCQs";

    const nextAction =
      status === "MASTERED"
        ? "Mastered — continue to next priority topic"
        : status === "PRACTICE_COMPLETED"
        ? "Schedule spaced recall & mark Mastered"
        : status === "LEARNING_COMPLETED"
        ? `Solve ${practiceTarget} MCQs to complete practice criteria`
        : status === "IN_PROGRESS"
        ? "Resume lesson & complete concept objectives"
        : "Start this study task";

    const nextHref =
      status === "LEARNING_COMPLETED" && topic
        ? `/practice?topicId=${topic.id}`
        : topic
        ? `/study/${topic.id}`
        : ses.sessionType === "MOCK"
        ? "/tests"
        : "/practice";

    return {
      sessionId: ses.id,
      timeSlotLabel: slotLabel,
      sessionType: ses.sessionType,
      subjectId: subject?.id || ses.subjectId || "sub_pol",
      subjectName: subject?.nameEn || ses.chapterLabel || "General Studies",
      chapterName: chapter?.titleEn || ses.chapterLabel || "Core Module",
      topicId: topic?.id,
      topicTitle: topic?.titleEn || ses.title,
      learningObjective:
        topic?.objectivesEn?.[0] ||
        topic?.summaryEn ||
        "Build clear conceptual accuracy and apply in MPSC MCQs.",
      studyMaterial: [...relatedResources, ...customResNote].slice(0, 4),
      plannedMinutes: ses.scheduledMinutes,
      completedMinutes: ses.actualMinutes,
      practiceTargetMcqs: practiceTarget,
      mcqsAttemptedToday: ses.questionsAttempted ?? 0,
      revisionNote:
        rev && rev.nextDueDate <= today
          ? `Revision due today (Stage ${rev.stageIndex + 1})`
          : "Spaced recall protects retention",
      completionCriteria: "Lesson objectives reviewed + practice MCQs completed",
      performanceSummary: perfSummary,
      nextAction,
      nextHref,
      checklistSteps,
      status,
      priorityScore: ses.priorityScore ?? 75,
      priorityReason: ses.priorityReason || "Aligned with syllabus priority",
    };
  });

  const todayDailyTasks = (db.dailyStudyTasks || []).filter(
    (t) => t.userId === userId && t.studyDate === today
  );
  const combinedToday = summarizeCombinedTodayTasks(todayDailyTasks, todayTasks);
  const tasksCompletedCount = combinedToday.completed;
  const tasksInProgressCount = combinedToday.inProgress;
  const tasksPendingCount = combinedToday.pending;
  const tasksTotalCombinedCount = combinedToday.total;
  const tasksCompletionPct = combinedToday.completionPct;

  const activeDailyTask =
    todayDailyTasks.find((t) => t.status === "IN_PROGRESS") ||
    todayDailyTasks.find((t) => t.status === "PENDING");
  const nextTask =
    todayTasks.find((t) => t.status === "NOT_STARTED" || t.status === "IN_PROGRESS") ||
    todayTasks.find((t) => t.status === "LEARNING_COMPLETED") ||
    todayTasks[0];

  const studyTimeTodayMinutes = analytics.dailySummary.actualMinutes;
  const studyPlannedTodayMinutes = analytics.dailySummary.plannedMinutes;
  const dueRevisionsCount = analytics.revisions.dueTodayCount;
  const missedBacklogCount = analytics.dailySummary.missedSessionsCount;
  const unresolvedMistakes = (db.mistakeLogs || []).filter(
    (m) => m.userId === userId && !m.resolved
  );

  const paceStatus: "On track" | "Needs focus" | "Recovery needed" =
    missedBacklogCount >= 3
      ? "Recovery needed"
      : analytics.tests.averageAccuracy > 0 && analytics.tests.averageAccuracy < 50
      ? "Needs focus"
      : "On track";

  // 11-Scenario Automatic Guidance Rule Engine
  const guidanceActions: GuidanceRuleAction[] = [];
  if (dueRevisionsCount > 0) {
    guidanceActions.push({
      id: "guid_rev",
      severity: "critical",
      trigger: "Revision due today",
      title: `${dueRevisionsCount} Spaced Revision item(s) due today`,
      description: "Complete due recalls before starting new chapters to lock long-term retention.",
      actionLabel: "Open Revision Centre",
      href: "/revision",
    });
  }
  if (nextTask) {
    guidanceActions.push({
      id: "guid_next",
      severity: "critical",
      trigger: "Unfinished task today",
      title: `Next Task: ${nextTask.subjectName} — ${nextTask.topicTitle}`,
      description: `${nextTask.nextAction} (${nextTask.plannedMinutes} min planned).`,
      actionLabel: nextTask.status === "LEARNING_COMPLETED" ? "Practise Topic MCQs" : "Open Today's Study",
      href: nextTask.status === "LEARNING_COMPLETED" ? nextTask.nextHref : "/today",
    });
  }
  if (missedBacklogCount > 0) {
    guidanceActions.push({
      id: "guid_missed",
      severity: "high",
      trigger: "Missed session detected",
      title: `${missedBacklogCount} missed session(s) in backlog`,
      description: "Recalculate upcoming spare slots safely without losing revisions or mocks.",
      actionLabel: "Open Backlog Recovery",
      href: "/my-plan",
    });
  }
  if (unresolvedMistakes.length > 0) {
    guidanceActions.push({
      id: "guid_mistakes",
      severity: "high",
      trigger: "Repeated mistakes",
      title: `${unresolvedMistakes.length} unresolved mistake(s) logged`,
      description: "Review your Personal Mistake Notebook and clear repeated errors.",
      actionLabel: "Review Mistake Notebook",
      href: "/mistakes",
    });
  }
  if (analytics.tests.averageAccuracy > 0 && analytics.tests.averageAccuracy < 55) {
    guidanceActions.push({
      id: "guid_low_acc",
      severity: "high",
      trigger: "Low measured accuracy",
      title: `Measured accuracy is ${analytics.tests.averageAccuracy}%`,
      description: "Revisit weak concept notes before attempting timed full mocks.",
      actionLabel: "Revise Weak Topics",
      href: "/performance",
    });
  } else if (analytics.tests.averageAccuracy >= 80 && analytics.tests.totalTests >= 2) {
    guidanceActions.push({
      id: "guid_level_up",
      severity: "info",
      trigger: "Consistent high accuracy",
      title: `Strong accuracy (${analytics.tests.averageAccuracy}%)`,
      description: "Ready to progress to Hard PYQ drills & full-length timed mock tests.",
      actionLabel: "Attempt Timed Mock",
      href: "/tests",
    });
  }

  // Plan Overview + Subject Allocations + Chapter Deadlines
  const mappedTopics = activeGoal
    ? getMappedTopicsForGoal(db, activeGoal)
    : db.topics.filter((t) => t.status === "PUBLISHED");
  const completedMappedCount = mappedTopics.filter((t) =>
    isTopicCompletedOrMastered(progressByTopic.get(t.id)?.status)
  ).length;
  const roadmap = activePlan?.architectReport?.plan1CourseRoadmap;
  const phases = roadmap?.phases ?? [];
  const pct = mappedTopics.length > 0 ? completedMappedCount / mappedTopics.length : 0;
  const currentPhase =
    phases[Math.min(phases.length - 1, Math.floor(pct * phases.length))]?.title ||
    "Phase 1 – Exam Pattern & Foundation";

  const studySummary = buildUnifiedStudyHistoryAndPlanProgress(db, userId);
  const subjectLoggedMap = new Map<string, { subjectName: string; hours: number }>();
  for (const sh of studySummary.subjectHoursTillDate) {
    const cid = canonicalizeSubjectId(sh.subjectId);
    const prev = subjectLoggedMap.get(cid);
    const nextHours = Number(((prev?.hours ?? 0) + sh.totalHours).toFixed(1));
    subjectLoggedMap.set(cid, {
      subjectName: subjectMap.get(cid)?.nameEn || sh.subjectName,
      hours: nextHours,
    });
  }

  const allUserDailyTasks = (db.dailyStudyTasks || []).filter((t) => t.userId === userId);
  const weekStartDate = addDaysIso(today, -6);
  const weekEndDate = addDaysIso(today, 6);
  const isCustomSelfMode = activeGoal?.dailyPlanningMode === "CUSTOM_SELF";

  const plannedWeeklyBySubject = new Map<string, { name: string; minutes: number }>();
  for (const dt of allUserDailyTasks) {
    if (dt.studyDate >= weekStartDate && dt.studyDate <= weekEndDate) {
      const cid = canonicalizeSubjectId(dt.subjectId);
      const prev = plannedWeeklyBySubject.get(cid);
      plannedWeeklyBySubject.set(cid, {
        name: subjectMap.get(cid)?.nameEn || dt.subjectName,
        minutes: (prev?.minutes ?? 0) + (dt.durationMinutes || 0),
      });
    }
  }
  for (const ses of effectiveUserSessions) {
    if (!ses.dailyTaskId && ses.date >= today && ses.date <= weekEndDate) {
      const topic = ses.topicId ? topicMap.get(ses.topicId) : undefined;
      const cid = canonicalizeSubjectId(ses.subjectId || topic?.subjectId || "sub_general");
      const prev = plannedWeeklyBySubject.get(cid);
      plannedWeeklyBySubject.set(cid, {
        name: subjectMap.get(cid)?.nameEn || ses.chapterLabel || "General Studies",
        minutes: (prev?.minutes ?? 0) + (ses.scheduledMinutes || 0),
      });
    }
  }

  const weeklyHrsTotal = activePlan?.weeklyHours ?? (activeGoal?.dailyHours ?? 0) * 7;
  const subjectAllocations = (() => {
    if (isCustomSelfMode) {
      const mergedIds = new Set<string>([
        ...plannedWeeklyBySubject.keys(),
        ...subjectLoggedMap.keys(),
      ]);
      const rows = Array.from(mergedIds).map((subId) => {
        const sp = analytics.syllabus.subjectProgress.find((s) => s.subjectId === subId);
        const planned = plannedWeeklyBySubject.get(subId);
        const logged = subjectLoggedMap.get(subId);
        return {
          subjectId: subId,
          subjectName: sp?.nameEn || planned?.name || logged?.subjectName || "Focused Study",
          weeklyHours: Number(((planned?.minutes ?? 0) / 60).toFixed(1)),
          completionPct: sp?.progressPct ?? 0,
          topicsCount: sp?.totalTopics ?? 0,
          loggedHoursTillDate: logged?.hours ?? 0,
        };
      });
      return rows.sort(
        (a, b) => b.loggedHoursTillDate - a.loggedHoursTillDate || b.weeklyHours - a.weeklyHours
      );
    }
    return analytics.syllabus.subjectProgress.map((sp) => {
      const share = sp.totalTopics / Math.max(1, mappedTopics.length);
      const planned = plannedWeeklyBySubject.get(sp.subjectId);
      const logged = subjectLoggedMap.get(sp.subjectId);
      return {
        subjectId: sp.subjectId,
        subjectName: sp.nameEn,
        weeklyHours: planned
          ? Number((planned.minutes / 60).toFixed(1))
          : activePlan
          ? Number((weeklyHrsTotal * share).toFixed(1))
          : 0,
        completionPct: sp.progressPct,
        topicsCount: sp.totalTopics,
        loggedHoursTillDate: logged?.hours ?? 0,
      };
    });
  })();

  // Genuine chapter targets built strictly from real student tasks, sessions, and topic progress
  const chapterMapAgg = new Map<
    string,
    {
      chapterId: string;
      chapterTitle: string;
      subjectName: string;
      plannedDate: string;
      totalCount: number;
      doneCount: number;
      inProgressCount: number;
      hasMastered: boolean;
    }
  >();

  const bumpChapter = (params: {
    chapterId: string;
    chapterTitle: string;
    subjectName: string;
    dateStr: string;
    isDone: boolean;
    isInProgress: boolean;
    isMastered?: boolean;
  }) => {
    if (!params.dateStr) return;
    const prev = chapterMapAgg.get(params.chapterId);
    if (!prev) {
      chapterMapAgg.set(params.chapterId, {
        chapterId: params.chapterId,
        chapterTitle: params.chapterTitle,
        subjectName: params.subjectName,
        plannedDate: params.dateStr,
        totalCount: 1,
        doneCount: params.isDone ? 1 : 0,
        inProgressCount: params.isInProgress ? 1 : 0,
        hasMastered: Boolean(params.isMastered),
      });
      return;
    }
    prev.totalCount += 1;
    if (params.isDone) prev.doneCount += 1;
    if (params.isInProgress) prev.inProgressCount += 1;
    if (params.isMastered) prev.hasMastered = true;
    if (params.dateStr < prev.plannedDate && params.dateStr >= today) {
      prev.plannedDate = params.dateStr;
    } else if (prev.plannedDate < today && params.dateStr > prev.plannedDate) {
      prev.plannedDate = params.dateStr;
    }
  };

  for (const dt of allUserDailyTasks) {
    bumpChapter({
      chapterId: dt.chapterId || `cch_${dt.chapterName}`,
      chapterTitle: dt.chapterName,
      subjectName: dt.subjectName,
      dateStr: dt.studyDate,
      isDone: dt.status === "COMPLETED",
      isInProgress: dt.status === "IN_PROGRESS",
    });
  }
  for (const ses of effectiveUserSessions) {
    if (ses.dailyTaskId || ses.clientSessionToken?.startsWith("dte_")) continue;
    const topic = ses.topicId ? topicMap.get(ses.topicId) : undefined;
    const ch = topic ? chapterMap.get(topic.chapterId) : undefined;
    if (!ch && !ses.chapterLabel) continue;
    const subId = canonicalizeSubjectId(ses.subjectId || topic?.subjectId || "");
    bumpChapter({
      chapterId: ch?.id || `sch_${ses.chapterLabel}`,
      chapterTitle: ch?.titleEn || ses.chapterLabel || ses.title,
      subjectName: subjectMap.get(subId)?.nameEn || "General Studies",
      dateStr: ses.date,
      isDone: ses.status === "COMPLETED",
      isInProgress: ses.taskStatus === "IN_PROGRESS" || ses.taskStatus === "LEARNING_COMPLETED",
      isMastered: ses.taskStatus === "MASTERED",
    });
  }
  for (const tp of db.topicProgress) {
    if (tp.userId !== userId) continue;
    const topic = topicMap.get(tp.topicId);
    const ch = topic ? chapterMap.get(topic.chapterId) : undefined;
    if (!ch) continue;
    const isDone = isTopicCompletedOrMastered(tp.status);
    const isInProgress = tp.status === "IN_PROGRESS" || tp.status === "LEARNING_COMPLETED";
    if (!isDone && !isInProgress) continue;
    bumpChapter({
      chapterId: ch.id,
      chapterTitle: ch.titleEn,
      subjectName: subjectMap.get(ch.subjectId)?.nameEn || "General Studies",
      dateStr: (tp.completedAt || tp.lastActivityAt || today).slice(0, 10),
      isDone,
      isInProgress,
      isMastered: tp.status === "MASTERED",
    });
  }

  const chapterDeadlines = Array.from(chapterMapAgg.values())
    .sort((a, b) => a.plannedDate.localeCompare(b.plannedDate))
    .slice(0, 10)
    .map((c) => ({
      chapterId: c.chapterId,
      chapterTitle: c.chapterTitle,
      subjectName: c.subjectName,
      plannedDate: c.plannedDate,
      status:
        c.doneCount === c.totalCount
          ? c.hasMastered
            ? "Mastered"
            : "Completed"
          : c.doneCount > 0 || c.inProgressCount > 0
          ? "In Progress"
          : "Scheduled",
    }));

  // Exam Guide Matrix
  const examGuideMatrix = db.subjects
    .filter((s) => s.status === "PUBLISHED")
    .map((sub) => {
      const subTopics = db.topics.filter((t) => t.subjectId === sub.id && t.status === "PUBLISHED");
      const subDone = subTopics.filter((t) => isTopicCompletedOrMastered(progressByTopic.get(t.id)?.status)).length;
      const subQs = db.questions.filter((q) => q.subjectId === sub.id && q.publicationStatus === "PUBLISHED");
      const pyqCount = subQs.filter((q) => q.sourceType === "OFFICIAL_PYQ").length;
      const subDue = db.revisionSchedules.some(
        (r) =>
          r.userId === userId &&
          topicMap.get(r.topicId)?.subjectId === sub.id &&
          r.nextDueDate <= today &&
          r.status !== "COMPLETED"
      );
      return {
        subjectId: sub.id,
        subjectName: sub.nameEn,
        subjectNameMr: sub.nameMr,
        chaptersCount: db.chapters.filter((c) => c.subjectId === sub.id).length,
        topicsCount: subTopics.length,
        completionPct: subTopics.length > 0 ? Math.round((subDone / subTopics.length) * 100) : 0,
        practiceQuestionsCount: subQs.length,
        pyqCount,
        revisionStatus: (subDone === 0 ? "Not started" : subDue ? "Revision due" : "Up to date") as
          | "Not started"
          | "Revision due"
          | "Up to date",
      };
    });

  // Performance Deep Dive
  const attempts = db.testAttempts.filter((a) => a.userId === userId && a.status !== "IN_PROGRESS");
  const totalTimeSec = attempts.reduce((acc, a) => {
    const ansSum = a.answers.reduce((s, ans) => s + (ans.timeSpentSec || 0), 0);
    if (ansSum > 0) return acc + ansSum;
    if (a.submittedAt && a.startedAt) {
      return acc + Math.max(0, Math.round((new Date(a.submittedAt).getTime() - new Date(a.startedAt).getTime()) / 1000));
    }
    return acc;
  }, 0);
  const totalAttemptedQs = analytics.tests.totalQuestionAttempts;
  const avgSecondsPerQuestion =
    totalAttemptedQs > 0 && totalTimeSec > 0 ? Math.round(totalTimeSec / totalAttemptedQs) : 0;

  const chapterPerformance = db.chapters
    .filter((c) => c.status === "PUBLISHED")
    .slice(0, 12)
    .map((ch) => {
      const chTopics = db.topics.filter((t) => t.chapterId === ch.id && t.status === "PUBLISHED");
      const mastered = chTopics.filter((t) => progressByTopic.get(t.id)?.status === "MASTERED" || progressByTopic.get(t.id)?.status === "COMPLETED").length;
      const practiced = chTopics.filter((t) => progressByTopic.get(t.id)?.status === "PRACTICE_COMPLETED" || progressByTopic.get(t.id)?.status === "REVISED").length;
      const learned = chTopics.filter((t) => progressByTopic.get(t.id)?.status === "LEARNING_COMPLETED").length;
      const pctCh = chTopics.length > 0 ? Math.round(((mastered + practiced) / chTopics.length) * 100) : 0;
      const masteryLabel =
        chTopics.length > 0 && mastered === chTopics.length
          ? "Mastered"
          : practiced > 0
          ? "Practised"
          : learned > 0
          ? "Learned (Needs Practice)"
          : "Not started";
      return {
        chapterId: ch.id,
        chapterTitle: ch.titleEn,
        subjectName: subjectMap.get(ch.subjectId)?.nameEn || "GS",
        completionPct: pctCh,
        masteryLabel,
      };
    });

  return {
    fiveQuestions: {
      targetExamLabel,
      targetPostLabel,
      targetYear,
      paceStatus,
      preparationProgressPct: analytics.syllabus.coveragePct,
      studyTimeTodayMinutes,
      studyPlannedTodayMinutes,
      tasksCompletedCount,
      tasksInProgressCount,
      tasksPendingCount,
      tasksTotalCount: tasksTotalCombinedCount,
      tasksCompletionPct,
      practiceAccuracyPct: analytics.tests.averageAccuracy,
      studyStreakDays: analytics.study.streakDays,
      dueRevisionsCount,
      missedBacklogCount,
      dailyMcqTarget: analytics.dailySummary.targetMcqs ?? 0,
      mcqsTodayCount: analytics.dailySummary.mcqsAttempted,
      nextTaskTitle:
        activeDailyTask && (activeDailyTask.status === "IN_PROGRESS" || !nextTask || activeGoal?.dailyPlanningMode === "CUSTOM_SELF")
          ? activeDailyTask.topicName
          : nextTask?.topicTitle || activeDailyTask?.topicName || "No task scheduled yet",
      nextTaskSubject:
        activeDailyTask && (activeDailyTask.status === "IN_PROGRESS" || !nextTask || activeGoal?.dailyPlanningMode === "CUSTOM_SELF")
          ? activeDailyTask.subjectName
          : nextTask?.subjectName || activeDailyTask?.subjectName || "Today's Study",
      nextTaskMinutes:
        activeDailyTask && (activeDailyTask.status === "IN_PROGRESS" || !nextTask || activeGoal?.dailyPlanningMode === "CUSTOM_SELF")
          ? activeDailyTask.durationMinutes
          : nextTask?.plannedMinutes || activeDailyTask?.durationMinutes || 0,
      nextTaskHref: activeDailyTask ? "/today" : nextTask?.nextHref || "/today",
      nextWeeklyMilestone:
        activePlan?.architectReport?.plan2ExamRoadmap?.[0]?.milestone ||
        (activePlan
          ? "Complete active study blocks and revision milestones"
          : "Create a study plan to set weekly milestones"),
    },
    todayTasks,
    guidanceActions,
    planOverview: {
      planVersion: activePlan?.version ?? 0,
      planStatus: activePlan?.status ?? "NOT_CONFIGURED",
      planTitle: activePlan?.planTitle || "No Active Plan",
      startDate: activePlan?.startDate || studySummary.planStartDate || today,
      targetExamDate: activeGoal?.targetExamDate || roadmap?.estimatedCompletionDate || "",
      totalTopics: mappedTopics.length,
      completedTopics: completedMappedCount,
      remainingTopics: Math.max(0, mappedTopics.length - completedMappedCount),
      currentPhase: activePlan ? currentPhase : "No active plan configured",
      nextMilestone:
        activePlan?.architectReport?.plan3MonthlyTargets?.[0]?.label
          ? `${activePlan.architectReport.plan3MonthlyTargets[0].label}: ${activePlan.architectReport.plan3MonthlyTargets[0].targetChapters} chapters + ${activePlan.architectReport.plan3MonthlyTargets[0].mockCount} mocks`
          : activePlan
          ? "Follow your scheduled plan blocks & weekly revision"
          : "Select or create a study plan",
      estimatedCompletionDate: roadmap?.estimatedCompletionDate || (activePlan ? "" : "Not scheduled"),
      estimatedRemainingHours: studySummary.planStats.remainingHoursTillTarget,
      totalStudyHoursTillDate: studySummary.totalStudyHoursTillDate,
      planAdherencePct: studySummary.planStats.planAdherencePct,
      assumptions: activePlan?.assumptions ?? [],
      subjectAllocations: activePlan ? subjectAllocations : [],
      chapterDeadlines: activePlan ? chapterDeadlines : [],
    },
    studySummary,
    examGuideMatrix,
    performanceDeepDive: {
      totalStudyHours: analytics.study.totalStudyHours,
      totalQuestionsAttempted: totalAttemptedQs,
      overallAccuracyPct: analytics.tests.averageAccuracy,
      syllabusCoveragePct: analytics.syllabus.coveragePct,
      avgSecondsPerQuestion,
      revisionEffectivenessPct: analytics.revisions.consistencyPct,
      unresolvedMistakesCount: unresolvedMistakes.length,
      effortVsPerformanceNote:
        analytics.study.totalStudyHours > 0 && analytics.tests.averageAccuracy < 60
          ? `Study hours logged (${analytics.study.totalStudyHours}h) show strong effort, while measured MCQ accuracy (${analytics.tests.averageAccuracy}%) indicates reading needs to pair with active recall & mistake analysis.`
          : `Study effort (${analytics.study.totalStudyHours}h) and test accuracy (${analytics.tests.averageAccuracy}%) are tracked separately so passive reading is never mistaken for mastery.`,
      chapterPerformance,
    },
    availabilityOverview: (() => {
      const jsDowFallback = new Date(`${today}T00:00:00.000Z`).getUTCDay();
      const todayDayKeyFallback = (["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const)[jsDowFallback];
      const savedCommitments = (db.studentCommitments || []).filter((c) => c.userId === userId);
      const hasSavedAvailability = Boolean(
        (db.studentAvailabilities || []).some((a) => a.userId === userId) ||
          savedCommitments.length > 0
      );
      const { availability } = getOrBuildStudentAvailability(db, userId);
      const realCommitments = hasSavedAvailability ? savedCommitments : [];
      const unallocPct = availability.unallocatedUsagePct ?? 70;
      const holidays = availability.weeklyHolidays || [];
      const allDaysBreakdown = {} as Record<DayKey, Day24hBreakdownMetrics>;
      if (hasSavedAvailability) {
        for (const dk of ALL_DAY_KEYS) {
          allDaysBreakdown[dk] = compute24hPieMetrics({
            dayKey: dk,
            commitments: realCommitments,
            maxDailyHours: availability.maxDailyHours,
            unallocatedUsagePct: unallocPct,
            isHoliday: holidays.includes(dk),
          });
        }
      }
      const todayCommitments = realCommitments
        .filter((c) => c.days.includes(todayDayKeyFallback))
        .sort((a, b) => hmToMinutes(a.startHm) - hmToMinutes(b.startHm))
        .map((c) => ({
          id: c.id,
          title: c.title,
          category: c.category,
          startHm: c.startHm,
          endHm: c.endHm,
          flexibility: (c.flexibility ?? "FIXED") as "FIXED" | "FLEXIBLE",
        }));

      if (!activeGoal) {
        return {
          routineMode: availability.routineMode ?? ("DETAILED_24H" as const),
          selectedRoutineLabel: hasSavedAvailability ? "Custom 24-Hour Routine" : "Not Configured",
          todayDayKey: todayDayKeyFallback,
          maxDailyHours: availability.maxDailyHours,
          unallocatedUsagePct: unallocPct,
          weeklyHolidays: holidays,
          todayAvailableHours: hasSavedAvailability
            ? Number(((allDaysBreakdown[todayDayKeyFallback]?.studyTotalMinutes ?? 0) / 60).toFixed(1))
            : 0,
          nextAvailableSlot:
            hasSavedAvailability && allDaysBreakdown[todayDayKeyFallback]?.freeSlots?.[0]
              ? `${allDaysBreakdown[todayDayKeyFallback].freeSlots[0].startHm} – ${allDaysBreakdown[todayDayKeyFallback].freeSlots[0].endHm}`
              : "Configure your 24h routine",
          availableHoursPerWeek: hasSavedAvailability
            ? Number(
                (
                  Object.values(allDaysBreakdown).reduce((s, d) => s + d.studyTotalMinutes, 0) / 60
                ).toFixed(1)
              )
            : 0,
          totalAvailableHours: 0,
          estimatedRequiredHours: 0,
          remainingHours: 0,
          loggedHours: analytics.study.totalStudyHours,
          timeBreakdown: null,
          feasibilityReport: null,
          todayCommitments,
          allDaysBreakdown: hasSavedAvailability ? allDaysBreakdown : undefined,
        };
      }
      const timeBreakdown =
        activePlan?.timeBreakdown ??
        estimatePreparationBreakdown(db, userId, activeGoal, mappedTopics);
      const feasibilityReport =
        activePlan?.feasibilityReport ??
        calculateFeasibilityReport(db, userId, activeGoal, availability, timeBreakdown, mappedTopics);
      const availWeeklyMins = hasSavedAvailability
        ? Object.values(availability.weeklySlots).reduce(
            (sum, arr) =>
              sum + arr.reduce((a, s) => a + Math.max(0, hmToMinutes(s.endHm) - hmToMinutes(s.startHm)), 0),
            0
          )
        : 0;
      const todaySlots = hasSavedAvailability ? availability.weeklySlots[todayDayKeyFallback] || [] : [];
      const todayAvailMins = todaySlots.reduce(
        (a, s) => a + Math.max(0, hmToMinutes(s.endHm) - hmToMinutes(s.startHm)),
        0
      );
      const nextAvailableSlot = !hasSavedAvailability
        ? "Configure your 24h routine"
        : todaySlots[0]
        ? `${todaySlots[0].startHm} – ${todaySlots[0].endHm}`
        : "Rest / Holiday Day";
      const selectedRoutineLabel = !hasSavedAvailability
        ? "Not Configured"
        : availability.selectedTemplateId
        ? ROUTINE_TEMPLATES.find((t) => t.id === availability.selectedTemplateId)?.name ??
          `${availability.selectedTemplateId.replace(/_/g, " ")} Template`
        : availability.routineMode === "QUICK_CURATED"
        ? "Curated Template Routine"
        : "Custom 24-Hour Routine";
      const loggedHours = analytics.study.totalStudyHours;
      return {
        routineMode: availability.routineMode ?? activeGoal.routineMode ?? "DETAILED_24H",
        selectedRoutineLabel,
        todayDayKey: todayDayKeyFallback,
        maxDailyHours: availability.maxDailyHours,
        unallocatedUsagePct: unallocPct,
        weeklyHolidays: holidays,
        todayAvailableHours: Number((todayAvailMins / 60).toFixed(1)),
        nextAvailableSlot,
        availableHoursPerWeek: Number((availWeeklyMins / 60).toFixed(1)),
        totalAvailableHours: feasibilityReport.totalAvailableHours,
        estimatedRequiredHours: timeBreakdown.totalEstimatedHours,
        remainingHours: Math.max(0, Math.round(timeBreakdown.totalEstimatedHours - loggedHours)),
        loggedHours,
        timeBreakdown,
        feasibilityReport,
        todayCommitments,
        allDaysBreakdown: hasSavedAvailability ? allDaysBreakdown : undefined,
      };
    })(),
  };
}
