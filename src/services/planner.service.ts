import { generateId } from "@/lib/auth/crypto";
import { addDaysIso, todayIsoDate } from "@/lib/utils/format";
import {
  calculateFeasibilityReport,
  estimatePreparationBreakdown,
  getOrBuildStudentAvailability,
  hmToMinutes,
  minutesToHm,
} from "./availability.service";
import type {
  ArchitectDailyTimeSlot,
  ArchitectPlanReport,
  DatabaseSchema,
  GoalAnalysisSummary,
  GoalFilterType,
  GoalPlanOptionStrategy,
  PlanProposal,
  PlanProposalChange,
  RecommendedPlanOption,
  StudentAvailability,
  StudyPlan,
  StudySession,
  Topic,
  UserGoal,
  WeeklyAvailability,
} from "@/types/domain";

export interface GoalPlanOverride {
  optionKey?: GoalPlanOptionStrategy;
  planTitle?: string;
  goalFilter?: GoalFilterType;
  dailyHoursOverride?: number;
  durationMonthsOverride?: number;
  ratioLearn?: number;
  ratioRev?: number;
  ratioPrac?: number;
  dailyMcqOverride?: number;
  wantsWeeklyMockTests?: boolean;
  lighterWeekends?: boolean;
  wantsBufferDay?: boolean;
}

const DAY_KEYS: Array<keyof WeeklyAvailability> = [
  "sun",
  "mon",
  "tue",
  "wed",
  "thu",
  "fri",
  "sat",
];

export interface TopicApplicability {
  topicId: string;
  mappedPostIds: string[];
  mappedVersionIds: string[];
  examGroups: ("GROUP_B" | "GROUP_C")[];
  isShared: boolean;
  isUniqueToSinglePost: boolean;
  weightage: number;
}

export function getActiveVersionsForGoal(db: DatabaseSchema, goal: UserGoal) {
  return db.syllabusVersions.filter((sv) => {
    if (sv.publicationStatus !== "PUBLISHED") return false;
    if (goal.examGroup !== "BOTH" && sv.examGroup !== goal.examGroup) return false;
    if (goal.targetPostIds.length > 0) {
      return sv.postIds.some((pid) => goal.targetPostIds.includes(pid));
    }
    return true;
  });
}

export function getTopicApplicabilityMap(
  db: DatabaseSchema,
  goal?: UserGoal | null
): Map<string, TopicApplicability> {
  const versions = goal
    ? getActiveVersionsForGoal(db, goal)
    : db.syllabusVersions.filter((sv) => sv.publicationStatus === "PUBLISHED");

  const versionMap = new Map(versions.map((v) => [v.id, v]));
  const result = new Map<string, TopicApplicability>();

  for (const m of db.syllabusMappings) {
    const sv = versionMap.get(m.syllabusVersionId);
    if (!sv) continue;

    const prev = result.get(m.topicId) ?? {
      topicId: m.topicId,
      mappedPostIds: [],
      mappedVersionIds: [],
      examGroups: [],
      isShared: false,
      isUniqueToSinglePost: false,
      weightage: m.weightage,
    };

    if (!prev.mappedVersionIds.includes(sv.id)) {
      prev.mappedVersionIds.push(sv.id);
    }
    if (!prev.examGroups.includes(sv.examGroup)) {
      prev.examGroups.push(sv.examGroup);
    }

    const relevantPosts = m.postId
      ? [m.postId]
      : goal && goal.targetPostIds.length > 0
      ? sv.postIds.filter((pid) => goal.targetPostIds.includes(pid))
      : sv.postIds;

    for (const pid of relevantPosts) {
      if (!prev.mappedPostIds.includes(pid)) {
        prev.mappedPostIds.push(pid);
      }
    }
    prev.weightage = Math.max(prev.weightage, m.weightage);
    prev.isShared = prev.mappedPostIds.length > 1 || prev.mappedVersionIds.length > 1;
    prev.isUniqueToSinglePost = prev.mappedPostIds.length === 1;
    result.set(m.topicId, prev);
  }

  return result;
}

export function getMappedTopicsForGoal(db: DatabaseSchema, goal: UserGoal): Topic[] {
  const activeVersions = getActiveVersionsForGoal(db, goal);
  const versionIds = new Set(activeVersions.map((v) => v.id));
  const topicIds = new Set(
    db.syllabusMappings
      .filter((m) => versionIds.has(m.syllabusVersionId))
      .map((m) => m.topicId)
  );

  // Deduplicate by topicId so shared topics across Prelims/Mains/posts are counted once
  return db.topics.filter(
    (t) => t.status === "PUBLISHED" && (topicIds.size === 0 || topicIds.has(t.id))
  );
}

/**
 * Configurable 5-factor Topic Priority heuristic:
 * P = 0.30*W + 0.25*G + 0.20*D + 0.15*R + 0.10*U  (all normalized 0..100)
 * W = syllabus/exam weightage, G = knowledge gap (confidence + diagnostic/mock performance),
 * D = topic difficulty, R = revision urgency, U = unfinished/prerequisite urgency.
 * Note: Initial heuristic weighting — calibrated over time by actual test outcomes.
 */
export function scoreTopicPriority(
  db: DatabaseSchema,
  userId: string,
  topic: Topic,
  goal: UserGoal,
  applicabilityMap: Map<string, TopicApplicability>,
  totalDaysRemaining: number
): { score: number; reason: string } {
  const app = applicabilityMap.get(topic.id);
  const wScore = Math.min(100, Math.round((((app?.weightage ?? 1) + (app?.isShared ? 0.5 : 0)) / 2) * 100));

  const prog = db.topicProgress.find((p) => p.userId === userId && p.topicId === topic.id);
  const rev = db.revisionSchedules.find((r) => r.userId === userId && r.topicId === topic.id);
  const selfConf = goal.subjectConfidence?.[topic.subjectId] ?? 3; // 1..5
  const selfRating = goal.subjectRatings?.[topic.subjectId];
  const profile = goal.architectProfile;
  const problems = profile?.biggestProblems ?? [];
  const latestAssessment = (db.preparationAssessments || []).find(
    (a) => a.id === goal.latestAssessmentId || a.userId === userId
  );
  const diagSub = latestAssessment?.subjectBreakdown.find((s) => s.subjectId === topic.subjectId);

  let wBoost = 0;
  if (profile?.targetStages?.includes("MAINS_1") && /mar|eng|lang/i.test(topic.subjectId)) {
    wBoost = 12;
  } else if (profile?.targetStages?.includes("MAINS_2") && !/csat/i.test(topic.subjectId)) {
    wBoost = 5;
  }
  const adjustedWScore = Math.min(100, wScore + wBoost);

  let gap = ((5 - selfConf) / 4) * 100;
  if (selfRating === "WEAK" || selfRating === "NOT_STARTED") gap = Math.max(gap, 80);
  if (diagSub && diagSub.accuracyPct < 60) gap = Math.max(gap, 100 - diagSub.accuracyPct);
  if (
    problems.some((p) => /math|reasoning/i.test(p)) &&
    /csat|math|reason/i.test(`${topic.subjectId} ${topic.titleEn}`)
  ) {
    gap = Math.max(gap, 86);
  }
  if (
    problems.some((p) => /language/i.test(p)) &&
    /mar|eng|lang/i.test(`${topic.subjectId} ${topic.titleEn}`)
  ) {
    gap = Math.max(gap, 86);
  }
  if (
    typeof profile?.averageMockScore === "number" &&
    profile.averageMockScore < 55 &&
    selfRating !== "GOOD"
  ) {
    gap = Math.max(gap, 82);
  }
  if (prog?.status === "NEEDS_REVISION") gap = Math.max(gap, 90);
  if (rev?.lastAccuracy !== undefined && rev.lastAccuracy < 60) {
    gap = Math.max(gap, 100 - rev.lastAccuracy);
  }
  const gScore = Math.min(100, Math.round(gap));

  const dScore = topic.difficulty === "HARD" ? 90 : topic.difficulty === "MEDIUM" ? 60 : 35;

  const today = todayIsoDate();
  let rScore =
    rev && rev.nextDueDate <= today && rev.status !== "COMPLETED"
      ? 100
      : prog?.status === "COMPLETED"
      ? 30
      : 45;
  if (
    problems.some((p) => /revision|memory/i.test(p)) &&
    rScore < 85
  ) {
    rScore = 75;
  }

  const isPrereqForOthers = db.topics.some((other) => other.prerequisites?.includes(topic.id));
  const unfinishedFactor = prog?.status === "COMPLETED" ? 20 : 80;
  const horizonBoost = totalDaysRemaining <= 45 ? 100 : totalDaysRemaining <= 90 ? 80 : 55;
  const uScore = Math.round((unfinishedFactor + (isPrereqForOthers ? 100 : horizonBoost)) / 2);

  const raw = 0.3 * adjustedWScore + 0.25 * gScore + 0.2 * dScore + 0.15 * rScore + 0.1 * uScore;
  const score = Number(Math.min(100, Math.max(10, raw)).toFixed(1));

  const reasons: string[] = [];
  if (app?.isShared) reasons.push("high-weightage shared topic");
  if (gScore >= 65) reasons.push("knowledge gap / bottleneck prioritised");
  if (rScore >= 75) reasons.push("revision emphasis");
  if (isPrereqForOthers) reasons.push("foundational prerequisite");
  if (reasons.length === 0) reasons.push("balanced progression");

  return {
    score,
    reason: `P=${score}/100 (W:${adjustedWScore}, G:${gScore}, D:${dScore}, R:${rScore}, U:${uScore} — ${reasons.join(", ")})`,
  };
}

function parseHmToMins(hm: string | undefined, fallback: number): number {
  if (!hm || !/^\d{1,2}:\d{2}$/.test(hm)) return fallback;
  const [h, m] = hm.split(":").map(Number);
  return h * 60 + m;
}

function formatMinsToClock(mins: number): string {
  const m = ((mins % 1440) + 1440) % 1440;
  const h24 = Math.floor(m / 60);
  const min = m % 60;
  const period = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(min).padStart(2, "0")} ${period}`;
}

/**
 * Builds conflict-free daily study slots that respect wake/sleep times, working hours,
 * and commute minutes while matching dailyHours capacity cleanly.
 */
function buildConflictFreeDailyTemplate(
  goal: UserGoal,
  dailyMinutes: number,
  prefersPracticeHeavy: boolean,
  dailyMcqOverride?: number,
  ratios?: { learn: number; rev: number; prac: number },
  availability?: StudentAvailability,
  hasWorkCommitment = false
): ArchitectDailyTimeSlot[] {
  const profile = goal.architectProfile;
  const wakeMin = parseHmToMins(profile?.wakeUpTime, 6 * 60); // 6:00 AM default
  let sleepMin = parseHmToMins(profile?.sleepTime, 22 * 60 + 30); // 10:30 PM default
  if (sleepMin <= wakeMin) sleepMin += 24 * 60;

  const isWorking =
    profile?.currentlyWorking ??
    (goal.workSituation === "FULL_TIME_JOB" || goal.workSituation === "PART_TIME_JOB");
  const workStart = isWorking ? parseHmToMins(profile?.workHoursStart, 9 * 60) : -1;
  const workEnd = isWorking ? parseHmToMins(profile?.workHoursEnd, 18 * 60) : -1;
  const commute = Math.min(180, goal.commuteMinutes ?? (isWorking ? 45 : 15));

  // Blocked busy windows in minutes of day (respecting work, commute, and household duties)
  const blockedStart = isWorking ? Math.max(wakeMin, workStart - Math.ceil(commute / 2)) : -1;
  const blockedEnd = isWorking ? Math.min(sleepMin, workEnd + Math.floor(commute / 2)) : -1;
  const householdBuffer = Math.min(150, profile?.householdMinutes ?? 30);
  const breaksCount = Math.max(1, Math.min(6, profile?.preferredBreaksCount ?? 3));
  const gapBetweenSlots = Math.max(
    10,
    Math.min(25, availability?.breakMinutes ?? Math.round(breaksCount * 5))
  );
  const learnModeHint =
    profile?.learningStyle === "VIDEOS"
      ? "Video lecture + concise notes"
      : profile?.learningStyle === "PRACTICE"
      ? "Problem-first concept mastery"
      : profile?.learningStyle === "READING"
      ? "Standard textbook reading + highlights"
      : "Balanced textbook + MCQ synthesis";
  const dailyMcq = dailyMcqOverride ?? profile?.dailyMcqTarget ?? 30;
  const capBlock = Math.max(25, Math.min(90, goal.preferredSessionMinutes ?? 45));
  const learnPct = ratios?.learn ?? (prefersPracticeHeavy ? 0.35 : 0.6);
  const revPct = ratios?.rev ?? 0.2;
  const pracPct = ratios?.prac ?? Math.max(0.15, 1 - learnPct - revPct);

  // Use actual conflict-free 24h routine slots when available (except if work shift was configured solely in profile without work commitments)
  const candidateWindows: Array<{ start: number; end: number }> = [];
  if (availability?.weeklySlots && (!isWorking || hasWorkCommitment)) {
    const sampleDays: Array<keyof WeeklyAvailability> = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
    const firstActiveDay = sampleDays.find(
      (d) =>
        !(availability.weeklyHolidays || []).includes(d) &&
        (availability.weeklySlots[d] || []).length > 0
    );
    if (firstActiveDay) {
      for (const sl of availability.weeklySlots[firstActiveDay]) {
        const st = hmToMinutes(sl.startHm, 6 * 60);
        const en = hmToMinutes(sl.endHm, 12 * 60);
        if (en - st >= 25) {
          candidateWindows.push({ start: st, end: en });
        }
      }
    }
  }
  if (candidateWindows.length === 0) {
    if (isWorking && blockedStart > wakeMin + 45) {
      candidateWindows.push({ start: wakeMin + 15, end: blockedStart - 10 });
    }
    if (isWorking && sleepMin - 20 > blockedEnd + 45) {
      candidateWindows.push({
        start: blockedEnd + 15 + Math.round(householdBuffer * 0.5),
        end: sleepMin - 15,
      });
    }
    if (!isWorking) {
      candidateWindows.push({ start: wakeMin + 15, end: 13 * 60 });
      candidateWindows.push({
        start: 14 * 60 + 15 + Math.round(householdBuffer * 0.5),
        end: 18 * 60 + 30,
      });
      candidateWindows.push({ start: 19 * 60 + 30, end: sleepMin - 15 });
    }
  }

  const slotsNeeded: Array<{
    title: string;
    sessionType: "STUDY" | "REVISION" | "PRACTICE" | "REVIEW";
    minutes: number;
    purpose: string;
  }> = [
    {
      title: "Core Subject (High Priority Topic)",
      sessionType: "STUDY",
      minutes: Math.min(capBlock + 35, Math.max(35, Math.round(dailyMinutes * (learnPct * 0.65)))),
      purpose: `${learnModeHint} during high-focus hours`,
    },
    {
      title: prefersPracticeHeavy ? "MCQ Drill & Weak-Area Remediation" : "Second Subject / Aptitude & Language",
      sessionType: prefersPracticeHeavy ? "PRACTICE" : "STUDY",
      minutes: Math.min(capBlock + 25, Math.max(30, Math.round(dailyMinutes * Math.max(0.2, learnPct * 0.35 + 0.05)))),
      purpose: "Cross-subject alternation to protect retention",
    },
    {
      title: `Topic Practice & PYQ Solving (${dailyMcq} MCQ Target)`,
      sessionType: "PRACTICE",
      minutes: Math.min(75, Math.max(25, Math.round(dailyMinutes * pracPct))),
      purpose: "Evidence-based MCQ accuracy & speed drill",
    },
    {
      title: "Spaced Revision + Daily Error Review",
      sessionType: "REVISION",
      minutes: Math.max(20, Math.round(dailyMinutes * revPct)),
      purpose: profile?.maintainsHandwrittenNotes
        ? "Active recall + update handwritten error notebook"
        : "Active recall + log weak areas for next day",
    },
  ];

  const placedSlots: ArchitectDailyTimeSlot[] = [];
  let winIdx = 0;
  let cursor = candidateWindows[0]?.start ?? wakeMin + 15;

  for (const s of slotsNeeded) {
    while (winIdx < candidateWindows.length && cursor + s.minutes > candidateWindows[winIdx].end) {
      winIdx++;
      if (winIdx < candidateWindows.length) {
        cursor = candidateWindows[winIdx].start;
      }
    }
    const slotStart = cursor;
    const slotEnd = slotStart + s.minutes;
    placedSlots.push({
      timeSlot: `${formatMinsToClock(slotStart)} – ${formatMinsToClock(slotEnd)}`,
      blockTitle: s.title,
      sessionType: s.sessionType,
      minutes: s.minutes,
      purpose: s.purpose,
    });
    cursor = slotEnd + gapBetweenSlots;
  }

  return placedSlots;
}

function generateArchitectReport(
  db: DatabaseSchema,
  userId: string,
  goal: UserGoal,
  topics: Topic[],
  rankedQueue: Array<{ topic: Topic; score: number; reason: string }>,
  weeklyHours: number,
  totalDays: number,
  override?: GoalPlanOverride,
  availability?: StudentAvailability,
  hasWorkCommitment = false
): ArchitectPlanReport {
  const completedCount = topics.length - rankedQueue.length;
  const remainingCount = rankedQueue.length;
  const levelMultiplier =
    goal.preparationLevel === "BEGINNER" ? 1.25 : goal.preparationLevel === "ADVANCED" ? 0.85 : 1.0;

  const estimatedRemainingHours = Math.max(
    12,
    Math.round(
      (rankedQueue.reduce(
        (acc, item) => acc + Math.max(480, (item.topic.estimatedMinutes || 60) * 6),
        0
      ) /
        60) *
        levelMultiplier *
        1.45 // textbook mastery + PYQs + revision + mocks overhead
    )
  );
  const weeksNeeded = Math.max(2, Math.ceil(estimatedRemainingHours / Math.max(6, weeklyHours)));
  const estimatedDaysNeeded = weeksNeeded * 7;
  const isFeasibleWithinWindow = estimatedDaysNeeded <= totalDays + 7;
  const estimatedCompletionDate = addDaysIso(todayIsoDate(), estimatedDaysNeeded);

  const avgRecentMock = (() => {
    const atts = db.testAttempts.filter((a) => a.userId === userId && a.status !== "IN_PROGRESS");
    if (atts.length === 0) return goal.architectProfile?.averageMockScore ?? null;
    return Math.round(atts.reduce((a, b) => a + b.accuracy, 0) / atts.length);
  })();
  const prefersPracticeHeavy =
    (override?.ratioPrac !== undefined && override.ratioPrac >= 0.35) ||
    goal.goalFilter === "SCORE_80_PLUS" ||
    goal.goalFilter === "TOP_RANK_INTENSIVE" ||
    (avgRecentMock !== null && avgRecentMock < 60) ||
    (goal.architectProfile?.mainPreparationGoal === "MOCK_TESTS" ||
      goal.architectProfile?.mainPreparationGoal === "IMPROVE_SCORE");

  const effectiveDailyHours = override?.dailyHoursOverride ?? goal.dailyHours;
  const dailyMinutes = Math.max(60, Math.round(effectiveDailyHours * 60));
  const ratios =
    override?.ratioLearn !== undefined
      ? {
          learn: override.ratioLearn,
          rev: override.ratioRev ?? 0.25,
          prac: override.ratioPrac ?? Math.max(0.15, 1 - override.ratioLearn - (override.ratioRev ?? 0.25)),
        }
      : undefined;
  const dailyTemplate = buildConflictFreeDailyTemplate(
    goal,
    dailyMinutes,
    prefersPracticeHeavy,
    override?.dailyMcqOverride,
    ratios,
    availability,
    hasWorkCommitment
  );

  const riskTopicsCount = !isFeasibleWithinWindow
    ? Math.max(1, Math.round(remainingCount * Math.min(0.65, (estimatedDaysNeeded - totalDays) / estimatedDaysNeeded)))
    : 0;

  const feasibilityNote = !goal.isConfirmedOfficialDate && !goal.targetExamDate
    ? `Official exam date is not yet set; using a provisional ${goal.durationMonths}-month preparation horizon (${weeksNeeded} weeks estimated at ${weeklyHours.toFixed(1)}h/week).`
    : isFeasibleWithinWindow
    ? `At ${weeklyHours.toFixed(1)}h/week, completing all ${remainingCount} remaining priority topics + revision cycles takes ~${weeksNeeded} weeks, fitting comfortably inside your ${totalDays}-day window.`
    : `Honest Feasibility Alert: With ${weeklyHours.toFixed(1)}h/week (${totalDays} days remaining), covering every remaining topic thoroughly needs ~${weeksNeeded} weeks (~${estimatedRemainingHours}h). Focus on the top priority queue first; ${riskTopicsCount} lower-weightage topic(s) carry schedule risk without extra buffer hours.`;

  const basePhaseDays = Math.max(7, Math.round(estimatedDaysNeeded / 8));
  const phases = [
    { phaseNo: 1, title: "Phase 1 – Exam Pattern & Foundation", objective: "Understand selected exam scheme, previous papers & NCERT/State Board basics", estimatedDays: basePhaseDays },
    { phaseNo: 2, title: "Phase 2 – High-Priority Core Subjects", objective: "Polity, History, Geography & Economy core concept mastery", estimatedDays: basePhaseDays * 2 },
    { phaseNo: 3, title: "Phase 3 – Remaining Syllabus & Languages", objective: "Complete Science, Environment, Maths/Reasoning & Marathi/English modules", estimatedDays: basePhaseDays * 2 },
    { phaseNo: 4, title: "Phase 4 – Previous-Year Question Mapping", objective: "Solve topic-mapped Group B & C PYQs and check recurring patterns", estimatedDays: basePhaseDays },
    { phaseNo: 5, title: "Phase 5 – First Comprehensive Revision", objective: "Spaced repetition pass + formula sheets + short notes", estimatedDays: basePhaseDays },
    { phaseNo: 6, title: "Phase 6 – Sectional & Full-Length Mocks", objective: "Timed simulations with negative-marking discipline", estimatedDays: basePhaseDays },
    { phaseNo: 7, title: "Phase 7 – Mistake Analysis & Remediation", objective: "Target low-accuracy subjects & recurring weak chapters", estimatedDays: Math.max(5, Math.round(basePhaseDays * 0.8)) },
    { phaseNo: 8, title: "Phase 8 – Final Revision & Exam Readiness", objective: "Light high-yield revision, current affairs & stamina check", estimatedDays: Math.max(5, Math.round(basePhaseDays * 0.7)) },
  ];

  const subjectLookup = new Map(db.subjects.map((s) => [s.id, s.nameEn]));
  const orderedSubs = Array.from(
    new Set(rankedQueue.map((r) => subjectLookup.get(r.topic.subjectId) || "Core GS"))
  );
  const numMonths = Math.max(1, Math.min(6, Math.ceil(totalDays / 30)));
  const dailyMcq =
    override?.dailyMcqOverride ?? goal.architectProfile?.dailyMcqTarget ?? (prefersPracticeHeavy ? 40 : 25);

  const plan3MonthlyTargets = Array.from({ length: numMonths }, (_, mIdx) => {
    const startIdx = (mIdx * 2) % Math.max(1, orderedSubs.length);
    const sliceSubs =
      orderedSubs.length > 0
        ? [orderedSubs[startIdx], orderedSubs[(startIdx + 1) % orderedSubs.length], "Current Affairs & Revision"]
        : ["Polity & History", "Geography & Economy", "Revision"];
    return {
      monthNo: mIdx + 1,
      label: `Month ${mIdx + 1}`,
      subjects: Array.from(new Set(sliceSubs)),
      targetChapters: Math.max(4, Math.round((weeklyHours * 4) / 6)),
      targetSessions: Math.max(20, (goal.architectProfile?.consistentDaysPerWeek ?? 6) * 4),
      targetMcqs: dailyMcq * 25,
      revisionBlocks: 12,
      mockCount: mIdx === numMonths - 1 ? 4 : 2,
      backlogBufferHours: (override?.wantsBufferDay ?? goal.architectProfile?.wantsBufferDay) === false ? 2 : 5,
    };
  });

  const weekDays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  const weeklyPairs = [
    ["History", "English Grammar"],
    ["Indian Polity", "Mathematics"],
    ["Geography", "Marathi Grammar"],
    ["Economy & Planning", "Logical Reasoning"],
    ["General Science", "Environment"],
    ["Current Affairs", "Weak Topic Remediation"],
    ["Weekly Revision", "Full Mock Test & Analysis"],
  ];
  const dayKeysMonSun: Array<keyof WeeklyAvailability> = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

  const plan4WeeklyTimetable = weekDays.map((day, i) => {
    const baseHrs =
      override?.dailyHoursOverride ??
      (goal.weeklyAvailability ? goal.weeklyAvailability[dayKeysMonSun[i]] : goal.dailyHours);
    const isLighter = Boolean(
      (override?.lighterWeekends ?? goal.architectProfile?.lighterWeekends) && (i === 5 || i === 6)
    );
    const effHrs = isLighter ? Number((baseHrs * 0.75).toFixed(1)) : Number(baseHrs.toFixed(1));
    return {
      day,
      mainSubject: weeklyPairs[i][0],
      secondarySubject: weeklyPairs[i][1],
      practiceType: i === 6 ? "Timed Mock + Error Log" : i === 5 ? "Sectional Quiz + Buffer" : "Topic MCQs + Recall",
      plannedHours: effHrs,
      slotSummary: dailyTemplate.slice(0, 2).map((d) => d.timeSlot).join(" | "),
    };
  });

  const postNames = db.posts
    .filter((p) => goal.targetPostIds.includes(p.id))
    .map((p) => p.code)
    .join(", ");

  const plan2ExamRoadmap = [
    {
      stage: "Stage 1 – Prelims Readiness",
      windowLabel: `Weeks 1–${Math.max(4, Math.round(weeksNeeded * 0.55))}`,
      milestone: `High-accuracy objective speed across Prelims GS & Aptitude for ${postNames || goal.examGroup}`,
      isTentative: !goal.isConfirmedOfficialDate,
    },
    {
      stage: "Stage 2 – Mains Paper 1 (Marathi + English)",
      windowLabel: `Weeks ${Math.max(2, Math.round(weeksNeeded * 0.35))}–${weeksNeeded}`,
      milestone: "Daily bilingual grammar, idioms, vocabulary & passage comprehension drills (200 marks)",
      isTentative: !goal.isConfirmedOfficialDate,
    },
    {
      stage: "Stage 3 – Mains Paper 2 + Post-Specific Cadre Syllabus",
      windowLabel: `Weeks ${Math.max(3, Math.round(weeksNeeded * 0.45))}–${weeksNeeded}`,
      milestone: `Applied GS, RTI/RTS & cadre modules (${postNames || "STI / PSI / ASO / Group C"})`,
      isTentative: !goal.isConfirmedOfficialDate,
    },
  ];

  const honestFeedbackSummary = prefersPracticeHeavy
    ? `Diagnostic/mock indicators show an opportunity to lift MCQ accuracy. This plan shifts extra daily slots to targeted MCQ drills and error review rather than passive reading alone.`
    : `Plan calibrated to ${weeklyHours.toFixed(1)}h/week (${goal.preparationLevel.toLowerCase()} level) with ${completedCount} completed and ${remainingCount} remaining syllabus topics. Estimates adjust automatically as you log actual sessions and mocks — never a guaranteed exam outcome.`;

  return {
    plan1CourseRoadmap: {
      totalMappedTopics: topics.length,
      completedTopics: completedCount,
      remainingTopics: remainingCount,
      estimatedRemainingHours,
      estimatedCompletionDate,
      isFeasibleWithinWindow,
      riskTopicsCount,
      feasibilityNote,
      phases,
    },
    plan2ExamRoadmap,
    plan3MonthlyTargets,
    plan4WeeklyTimetable,
    plan5DailyTemplate: dailyTemplate,
    priorityFormulaNote:
      "Configurable initial priority heuristic: P = 0.30W + 0.25G + 0.20D + 0.15R + 0.10U (0–100 normalized). Not a predictive guarantee.",
    honestFeedbackSummary,
    distinctions: {
      confirmedOfficial: [
        `Syllabus mapped to ${goal.examGroup} (${postNames || "selected posts"}) approved curriculum versions.`,
        goal.isConfirmedOfficialDate && goal.targetExamDate
          ? `Exam date ${goal.targetExamDate} marked as confirmed by notification.`
          : "Exam dates should always be verified directly on mpsc.gov.in.",
      ],
      studentReported: [
        `Target Year ${goal.architectProfile?.targetYear ?? new Date().getFullYear()} • Attempt: ${goal.architectProfile?.attemptNumber ?? "FIRST"} • Budget: ${weeklyHours.toFixed(1)}h/week (${goal.workSituation.replace(/_/g, " ")}).`,
        `Self-assessed level: ${goal.preparationLevel} • Target benchmark: ${goal.architectProfile?.targetScoreBenchmark ?? 65}% • Daily MCQ target: ${dailyMcq} Qs • Rest/Buffer: ${goal.architectProfile?.preferredRestDay || "Sunday Evening"}.`,
        goal.architectProfile?.biggestProblems?.length
          ? `Reported bottlenecks: ${goal.architectProfile.biggestProblems.join(", ")} (blocker: ${goal.architectProfile.missSessionCause || "none"}).`
          : "No bottlenecks reported.",
        goal.architectProfile?.customResources?.length
          ? `Student-added unverified resources: ${goal.architectProfile.customResources.map((r) => `${r.title} [Unverified]`).join(", ")}.`
          : "Using verified textbooks, PYQs & MyPrepMaster material.",
      ],
      measuredEvidence: [
        `${completedCount} syllabus topics evidenced complete; recent test accuracy: ${avgRecentMock ?? "pending baseline"}%.`,
      ],
      aiEstimates: [
        `Estimated syllabus completion: ~${weeksNeeded} weeks (${estimatedCompletionDate}).`,
        "Topic priority scores and daily blocks adapt automatically from actual session logs.",
      ],
    },
  };
}

function buildPlanArtifacts(
  db: DatabaseSchema,
  userId: string,
  goal: UserGoal,
  version: number,
  unavailableDatesOverride: string[] = [],
  override?: GoalPlanOverride
): { plan: StudyPlan; sessions: StudySession[] } {
  const effectiveDailyHours = override?.dailyHoursOverride ?? goal.dailyHours;
  const effectiveDurationMonths = override?.durationMonthsOverride ?? goal.durationMonths;
  const today = todayIsoDate();
  let totalDays = Math.max(30, effectiveDurationMonths * 30);
  if (goal.targetExamDate) {
    const diff = Math.ceil(
      (new Date(goal.targetExamDate).getTime() - new Date(today).getTime()) /
        (1000 * 60 * 60 * 24)
    );
    if (diff >= 14) {
      totalDays = Math.min(totalDays, diff);
    }
  }

  const endDate = addDaysIso(today, totalDays);
  const dailyTargetMinutes = Math.max(60, Math.round(effectiveDailyHours * 60));

  const weeklyHours =
    override?.dailyHoursOverride !== undefined
      ? Number(
          (
            effectiveDailyHours *
            (override.lighterWeekends ? 6.5 : 7)
          ).toFixed(1)
        )
      : goal.weeklyAvailability
      ? Object.values(goal.weeklyAvailability).reduce((a, b) => a + b, 0)
      : Number((effectiveDailyHours * 7).toFixed(1));

  const activeVersions = getActiveVersionsForGoal(db, goal);
  const applicabilityMap = getTopicApplicabilityMap(db, goal);
  const topics = getMappedTopicsForGoal(db, goal);

  const sharedTopicsCount = topics.filter(
    (t) => applicabilityMap.get(t.id)?.isShared
  ).length;
  const uniqueTopicsCount = Math.max(0, topics.length - sharedTopicsCount);

  const completedTopicIds = new Set(
    db.topicProgress
      .filter((tp) => tp.userId === userId && tp.status === "COMPLETED")
      .map((tp) => tp.topicId)
  );

  const rankedQueue = topics
    .filter((t) => !completedTopicIds.has(t.id))
    .map((t) => ({
      topic: t,
      ...scoreTopicPriority(db, userId, t, goal, applicabilityMap, totalDays),
    }))
    .sort((a, b) => b.score - a.score);

  const fallbackQueue =
    rankedQueue.length > 0
      ? rankedQueue
      : topics.map((t) => ({
          topic: t,
          ...scoreTopicPriority(db, userId, t, goal, applicabilityMap, totalDays),
        }));

  const levelMultiplier =
    goal.preparationLevel === "BEGINNER"
      ? 1.25
      : goal.preparationLevel === "ADVANCED"
      ? 0.8
      : 1.0;

  const preferredBlock = Math.max(30, goal.preferredSessionMinutes ?? 60);
  const windowLabel = goal.preferredWindows?.[0] || "MORNING";
  const unavailableSet = new Set([
    ...(goal.unavailableDates || []),
    ...unavailableDatesOverride,
  ]);

  const assumptions = [
    `Weekly study capacity: ${weeklyHours.toFixed(1)}h across ${goal.workSituation.replace(/_/g, " ").toLowerCase()} schedule.`,
    `Allocation split: ~60% new learning, ~20% spaced revision, ~20% practice/Sunday mock.`,
    `Shared topics (${sharedTopicsCount}) deduplicated; post-specific topics (${uniqueTopicsCount}) mapped cleanly.`,
    goal.commuteMinutes
      ? `Accounts for ${goal.commuteMinutes}m/day commute; keeps ${preferredBlock}m focus blocks.`
      : `Uses ${preferredBlock}m preferred focus block duration.`,
  ];

  const tradeOffs: string[] = [];
  if (weeklyHours < 18) {
    tradeOffs.push(
      "Compact schedule (<18h/week): prioritises high-weightage shared topics first; lower-priority items spread over longer horizon."
    );
  }
  if (goal.preparationLevel === "BEGINNER") {
    tradeOffs.push(
      "Beginner pacing applies a 1.25x depth buffer per topic for stronger conceptual grounding."
    );
  }
  if (!goal.isConfirmedOfficialDate && goal.targetExamDate) {
    tradeOffs.push(
      "Target date is tentative — update when MPSC publishes the official exam calendar."
    );
  }

  const { availability, commitments } = getOrBuildStudentAvailability(db, userId);
  const hasWorkCommitment = commitments.some(
    (c) => c.category === "WORK" || c.category === "COLLEGE"
  );

  const architectReport = generateArchitectReport(
    db,
    userId,
    goal,
    topics,
    rankedQueue,
    weeklyHours,
    totalDays,
    override,
    availability,
    hasWorkCommitment
  );
  const effectiveGoal: UserGoal = {
    ...goal,
    dailyHours: effectiveDailyHours,
    durationMonths: effectiveDurationMonths,
  };
  const timeBreakdown = estimatePreparationBreakdown(db, userId, effectiveGoal, topics);
  const feasibilityReport = calculateFeasibilityReport(
    db,
    userId,
    effectiveGoal,
    availability,
    timeBreakdown,
    topics
  );

  const planId = generateId("plan");
  const plan: StudyPlan = {
    id: planId,
    userId,
    goalId: goal.id,
    version,
    planOptionKey: override?.optionKey ?? goal.selectedPlanOptionKey ?? "RECOMMENDED_OPTIMAL",
    planTitle: override?.planTitle,
    goalFilter: override?.goalFilter ?? goal.goalFilter ?? "BALANCED_EXAM_READY",
    syllabusVersionIds: activeVersions.map((v) => v.id),
    startDate: today,
    endDate,
    totalDays,
    dailyTargetMinutes,
    weeklyHours: Number(weeklyHours.toFixed(1)),
    sharedTopicsCount,
    uniqueTopicsCount,
    assumptions,
    tradeOffs,
    timeBreakdown,
    feasibilityReport,
    architectReport,
    status: "ACTIVE",
    createdAt: new Date().toISOString(),
  };

  const profile = goal.architectProfile;
  const nearExam = totalDays <= 30;
  const revFocused =
    nearExam ||
    profile?.priorityFocus === "REVISION" ||
    profile?.mainPreparationGoal === "REVISION" ||
    profile?.syllabusCompletedBefore === "YES" ||
    goal.goalFilter === "FAST_TRACK_REVISION";
  const pracFocused =
    goal.goalFilter === "SCORE_80_PLUS" ||
    goal.goalFilter === "TOP_RANK_INTENSIVE" ||
    profile?.mainPreparationGoal === "MOCK_TESTS" ||
    profile?.mainPreparationGoal === "IMPROVE_SCORE" ||
    (typeof profile?.averageMockScore === "number" && profile.averageMockScore < 55);
  const ratioLearn = override?.ratioLearn ?? (revFocused ? 0.35 : pracFocused ? 0.35 : 0.6);
  const ratioRev = override?.ratioRev ?? (revFocused ? 0.4 : pracFocused ? 0.25 : 0.2);
  const dailyMcqTarget = override?.dailyMcqOverride ?? profile?.dailyMcqTarget ?? 30;

  const holidaySet = new Set(availability.weeklyHolidays || []);
  const fullUnavailableSet = new Set([
    ...unavailableSet,
    ...(availability.unavailableDates || []),
  ]);
  const breakMins = Math.max(5, availability.breakMinutes || 10);

  const horizonDays = Math.min(21, totalDays);
  const newSessions: StudySession[] = [];
  let topicCursor = 0;

  for (let d = 0; d < horizonDays; d++) {
    const dateStr = addDaysIso(today, d);
    if (fullUnavailableSet.has(dateStr)) continue;

    const dayIdx = new Date(`${dateStr}T00:00:00.000Z`).getUTCDay();
    const dayKey = DAY_KEYS[dayIdx];
    if (holidaySet.has(dayKey)) continue;
    if (profile?.weekendAvailability === "NO" && (dayIdx === 0 || dayIdx === 6)) continue;

    const rawDaySlots = availability.weeklySlots?.[dayKey] || [];
    const daySlotsTotalMins = rawDaySlots.reduce(
      (sum, sl) => sum + Math.max(0, hmToMinutes(sl.endHm) - hmToMinutes(sl.startHm)),
      0
    );
    const daySlotCapHours = daySlotsTotalMins > 0 ? Number((daySlotsTotalMins / 60).toFixed(1)) : 0;

    let dayHours =
      override?.dailyHoursOverride !== undefined
        ? daySlotCapHours > 0
          ? Math.min(daySlotCapHours, override.dailyHoursOverride)
          : override.dailyHoursOverride
        : daySlotCapHours > 0
        ? daySlotCapHours
        : goal.weeklyAvailability
        ? goal.weeklyAvailability[dayKey]
        : goal.dailyHours;

    if (override?.optionKey === "WEEKEND_BOOSTER" && (dayIdx === 0 || dayIdx === 6)) {
      dayHours = Number(
        Math.min(daySlotCapHours > 0 ? daySlotCapHours : 14, dayHours * 1.45).toFixed(1)
      );
    }

    if (
      (profile?.weekendAvailability === "PARTIALLY" ||
        profile?.lighterWeekends ||
        override?.lighterWeekends) &&
      (dayIdx === 0 || dayIdx === 6)
    ) {
      dayHours = Number((dayHours * 0.7).toFixed(1));
    }

    if (dayHours <= 0) continue;

    const dayMinutes = Math.max(45, Math.round(dayHours * 60));
    const learnBudget = Math.round(dayMinutes * ratioLearn);
    const revBudget = Math.round(dayMinutes * ratioRev);
    const pracBudget = Math.max(25, dayMinutes - learnBudget - revBudget);

    // Deterministic slot-allocator across the student's actual conflict-free 24h free windows
    const daySlots = rawDaySlots.map((sl) => ({
      start: hmToMinutes(sl.startHm, 6 * 60),
      end: hmToMinutes(sl.endHm, 12 * 60),
      cursor: hmToMinutes(sl.startHm, 6 * 60),
    }));
    let sIdx = 0;
    const allocateClockSlot = (mins: number): string => {
      while (sIdx < daySlots.length && daySlots[sIdx].cursor + Math.min(25, mins) > daySlots[sIdx].end) {
        sIdx++;
      }
      if (sIdx < daySlots.length) {
        const st = daySlots[sIdx].cursor;
        const en = Math.min(daySlots[sIdx].end, st + mins);
        daySlots[sIdx].cursor = en + breakMins;
        return `${minutesToHm(st)} – ${minutesToHm(en)}`;
      }
      return windowLabel;
    };

    let remainingLearn = learnBudget;
    let studyBlocksToday = 0;
    const maxStudyBlocks = Math.max(2, Math.min(6, Math.ceil(learnBudget / 70)));
    let consecutiveHardCount = 0;
    let lastStudiedTopic = fallbackQueue[0]?.topic;

    while (remainingLearn >= 35 && fallbackQueue.length > 0 && studyBlocksToday < maxStudyBlocks) {
      let picked = fallbackQueue[topicCursor % fallbackQueue.length];
      if (consecutiveHardCount >= 1 && picked.topic.difficulty === "HARD" && fallbackQueue.length > 1) {
        const alt = fallbackQueue.find((q) => q.topic.difficulty !== "HARD");
        if (alt) picked = alt;
      }
      topicCursor++;
      if (picked.topic.difficulty === "HARD") consecutiveHardCount++;
      else consecutiveHardCount = 0;
      lastStudiedTopic = picked.topic;

      const slotMin = Math.min(
        remainingLearn,
        Math.max(30, Math.min(preferredBlock + 30, Math.round(picked.topic.estimatedMinutes * levelMultiplier)))
      );
      const clockRange = allocateClockSlot(slotMin);
      newSessions.push({
        id: generateId("ses"),
        planId,
        userId,
        date: dateStr,
        topicId: picked.topic.id,
        subjectId: picked.topic.subjectId,
        title: `Study: ${picked.topic.titleEn}`,
        sessionType: "STUDY",
        scheduledMinutes: slotMin,
        actualMinutes: 0,
        scheduledWindow: windowLabel,
        plannedTimeSlot: clockRange,
        priorityScore: picked.score,
        priorityReason: `${picked.reason} • Placed inside free 24h slot (${clockRange})`,
        status: "PENDING",
      });
      remainingLearn -= slotMin;
      studyBlocksToday++;
    }

    const revPicked =
      lastStudiedTopic ??
      fallbackQueue[Math.max(0, topicCursor - 1) % Math.max(1, fallbackQueue.length)]?.topic;
    const revSlot = allocateClockSlot(Math.max(20, revBudget));
    newSessions.push({
      id: generateId("ses"),
      planId,
      userId,
      date: dateStr,
      topicId: revPicked?.id,
      subjectId: revPicked?.subjectId,
      title: revPicked
        ? `Spaced Revision: ${revPicked.titleEn}`
        : "Daily Spaced Revision",
      sessionType: "REVISION",
      scheduledMinutes: Math.max(20, revBudget),
      actualMinutes: 0,
      scheduledWindow: windowLabel,
      plannedTimeSlot: revSlot,
      priorityScore: 90,
      priorityReason: `Protected spaced-repetition block (${profile?.revisionFrequency ?? "ADAPTIVE"} cadence • ${revSlot})`,
      status: "PENDING",
    });

    const wantsMock = override?.wantsWeeklyMockTests ?? profile?.wantsWeeklyMockTests !== false;
    if (dayIdx === 0 && wantsMock) {
      const mockMins = Math.max(60, pracBudget);
      const mockSlot = allocateClockSlot(mockMins);
      newSessions.push({
        id: generateId("ses"),
        planId,
        userId,
        date: dateStr,
        title: "Weekly Full-Length Mock Test & Mistake Review",
        sessionType: "MOCK",
        scheduledMinutes: mockMins,
        actualMinutes: 0,
        scheduledWindow: "MORNING",
        plannedTimeSlot: mockSlot,
        priorityScore: 95,
        priorityReason: `Protected weekly timed mock (${mockSlot} • Benchmark: ${goal.targetAccuracyPct ?? profile?.targetScoreBenchmark ?? 75}%)`,
        status: "PENDING",
      });
    } else if (profile?.wantsDailyQuizzes !== false) {
      const pracMins = Math.max(25, pracBudget);
      const pracSlot = allocateClockSlot(pracMins);
      newSessions.push({
        id: generateId("ses"),
        planId,
        userId,
        date: dateStr,
        topicId: revPicked?.id,
        subjectId: revPicked?.subjectId,
        title:
          profile?.pyqFrequency === "NEVER" || profile?.pyqFrequency === "SOMETIMES"
            ? `Daily PYQ Archive + ${dailyMcqTarget} MCQ Recall`
            : `Daily Practice Quiz (${dailyMcqTarget} MCQs) & Recall`,
        sessionType: "PRACTICE",
        scheduledMinutes: pracMins,
        actualMinutes: 0,
        scheduledWindow: windowLabel,
        plannedTimeSlot: pracSlot,
        priorityScore: 80,
        priorityReason: `Scheduled after learning (${pracSlot}) toward ${dailyMcqTarget} MCQs/day`,
        status: "PENDING",
      });
    }
  }

  return { plan, sessions: newSessions };
}

function roundHalfHour(hours: number): number {
  return Math.round(hours * 2) / 2;
}

function computeMaxSafeFreeHoursPerDay(
  goal: UserGoal,
  availability?: StudentAvailability
): number {
  if (availability?.weeklySlots) {
    const holidays = new Set(availability.weeklyHolidays || []);
    const activeDays = DAY_KEYS.filter((d) => !holidays.has(d));
    const totalMins = activeDays.reduce((sum, day) => {
      const slots = availability.weeklySlots[day] || [];
      return (
        sum +
        slots.reduce(
          (acc, s) => acc + Math.max(0, hmToMinutes(s.endHm) - hmToMinutes(s.startHm)),
          0
        )
      );
    }, 0);
    if (totalMins > 0 && activeDays.length > 0) {
      const avgFreeHrs = roundHalfHour(totalMins / activeDays.length / 60);
      return Math.min(availability.maxDailyHours || 24, Math.max(1.5, avgFreeHrs));
    }
  }

  const profile = goal.architectProfile;
  const wakeMin = parseHmToMins(profile?.wakeUpTime, 6 * 60);
  let sleepMin = parseHmToMins(profile?.sleepTime, 22 * 60 + 30);
  if (sleepMin <= wakeMin) sleepMin += 24 * 60;
  const awakeMins = sleepMin - wakeMin;

  const isWorking =
    profile?.currentlyWorking ??
    (goal.workSituation === "FULL_TIME_JOB" || goal.workSituation === "PART_TIME_JOB");
  const workStart = isWorking ? parseHmToMins(profile?.workHoursStart, 9 * 60) : 0;
  let workEnd = isWorking ? parseHmToMins(profile?.workHoursEnd, 18 * 60) : 0;
  if (isWorking && workEnd <= workStart) workEnd += 24 * 60;
  const workMins = isWorking ? Math.max(0, workEnd - workStart) : 0;

  const commuteMins = Math.min(180, goal.commuteMinutes ?? (isWorking ? 45 : 15));
  const householdMins = Math.min(180, profile?.householdMinutes ?? 45);
  const essentialMealBreakMins = 90;

  const freeMins = Math.max(150, awakeMins - workMins - commuteMins - householdMins - essentialMealBreakMins);
  return Math.min(12, Math.max(2.5, roundHalfHour(freeMins / 60)));
}

export function analyzeGoalRequirements(
  db: DatabaseSchema,
  userId: string,
  goal: UserGoal
): GoalAnalysisSummary {
  const { availability } = getOrBuildStudentAvailability(db, userId);
  const goalFilter: GoalFilterType = goal.goalFilter ?? "BALANCED_EXAM_READY";
  const topics = getMappedTopicsForGoal(db, goal);
  const completedIds = new Set(
    db.topicProgress
      .filter((tp) => tp.userId === userId && tp.status === "COMPLETED")
      .map((tp) => tp.topicId)
  );
  const remainingTopicsList = topics.filter((t) => !completedIds.has(t.id));
  const remainingTopics = remainingTopicsList.length;

  const levelMultiplier =
    goal.preparationLevel === "BEGINNER" ? 1.25 : goal.preparationLevel === "ADVANCED" ? 0.85 : 1.0;

  const atts = db.testAttempts.filter((a) => a.userId === userId && a.status !== "IN_PROGRESS");
  const baselineAccuracyPct =
    atts.length > 0
      ? Math.round(atts.reduce((acc, a) => acc + a.accuracy, 0) / atts.length)
      : goal.architectProfile?.averageMockScore ?? null;

  const weakSubjectsCount = goal.subjectRatings
    ? Object.values(goal.subjectRatings).filter((r) => r === "WEAK" || r === "NOT_STARTED").length
    : Object.values(goal.subjectConfidence || {}).filter((c) => c <= 2).length;

  const goalWorkloadMultiplier =
    goalFilter === "COMPLETE_SYLLABUS"
      ? 1.1
      : goalFilter === "SCORE_80_PLUS"
      ? 1.28
      : goalFilter === "TOP_RANK_INTENSIVE"
      ? 1.35
      : goalFilter === "FAST_TRACK_REVISION"
      ? 0.72
      : 1.05;

  const accuracyPenaltyFactor =
    baselineAccuracyPct !== null && baselineAccuracyPct < 55
      ? 1.18
      : baselineAccuracyPct !== null && baselineAccuracyPct < 70
      ? 1.08
      : 1.0;

  const baseTopicHours =
    remainingTopicsList.reduce(
      (acc, t) => acc + Math.max(4.5, ((t.estimatedMinutes || 60) * 6) / 60),
      0
    ) *
    levelMultiplier *
    goalWorkloadMultiplier *
    accuracyPenaltyFactor;

  const estimatedRequiredTotalHours = Math.max(60, Math.round(baseTopicHours));

  const today = todayIsoDate();
  let windowDays = Math.max(45, goal.durationMonths * 30);
  if (goal.targetExamDate) {
    const diff = Math.ceil(
      (new Date(goal.targetExamDate).getTime() - new Date(today).getTime()) / (1000 * 60 * 60 * 24)
    );
    if (diff >= 21) windowDays = Math.min(windowDays, diff);
  }
  const effectiveStudyDays = Math.max(30, Math.round(windowDays * 0.86));

  const rawNeededPerDay = estimatedRequiredTotalHours / effectiveStudyDays;
  const maxSafeFreeHoursPerDay = computeMaxSafeFreeHoursPerDay(goal, availability);
  const sustainableStudyCeiling = Math.min(maxSafeFreeHoursPerDay, 12);

  const minFloorForGoal =
    goalFilter === "TOP_RANK_INTENSIVE"
      ? 6.0
      : goalFilter === "SCORE_80_PLUS"
      ? 5.0
      : goalFilter === "COMPLETE_SYLLABUS"
      ? 4.5
      : goalFilter === "FAST_TRACK_REVISION"
      ? 4.5
      : 4.0;

  const systemRecommendedDailyHours = Math.min(
    sustainableStudyCeiling,
    Math.max(minFloorForGoal > sustainableStudyCeiling ? 2.5 : minFloorForGoal, roundHalfHour(rawNeededPerDay))
  );

  const recommendedDurationMonths = Math.max(
    2,
    Math.min(18, Math.ceil(estimatedRequiredTotalHours / (systemRecommendedDailyHours * 25)))
  );

  const defaultTargetAcc =
    goalFilter === "SCORE_80_PLUS"
      ? 82
      : goalFilter === "TOP_RANK_INTENSIVE"
      ? 85
      : goalFilter === "FAST_TRACK_REVISION"
      ? 75
      : goalFilter === "COMPLETE_SYLLABUS"
      ? 72
      : 75;
  const targetAccuracyPct = goal.targetAccuracyPct ?? defaultTargetAcc;

  const goalLabelMap: Record<GoalFilterType, string> = {
    COMPLETE_SYLLABUS: "Complete 100% Syllabus Coverage",
    SCORE_80_PLUS: "Score 80%+ Accuracy & High-Yield Mastery",
    BALANCED_EXAM_READY: "Balanced Prelims + Mains Readiness",
    FAST_TRACK_REVISION: "Fast-Track Revision & PYQ Blitz",
    TOP_RANK_INTENSIVE: "Top-Rank Intensive Mastery (85%+ Target)",
  };

  const hoursDelta = Number((systemRecommendedDailyHours - goal.dailyHours).toFixed(1));
  const comparisonNote =
    Math.abs(hoursDelta) >= 0.5
      ? hoursDelta > 0
        ? `Your stated ${goal.dailyHours}h/day is ${hoursDelta}h/day below the workload needed for "${goalLabelMap[goalFilter]}". We recommend ${systemRecommendedDailyHours}h/day.`
        : `Your stated ${goal.dailyHours}h/day exceeds sustainable efficiency; ${systemRecommendedDailyHours}h/day achieves your target without burnout.`
      : `Your stated ${goal.dailyHours}h/day closely aligns with our analyzed ${systemRecommendedDailyHours}h/day requirement.`;

  return {
    goalFilter,
    targetAccuracyPct,
    remainingTopics,
    totalMappedTopics: topics.length,
    estimatedRequiredTotalHours,
    maxSafeFreeHoursPerDay,
    userEnteredDailyHours: goal.dailyHours,
    systemRecommendedDailyHours,
    recommendedDurationMonths,
    baselineAccuracyPct,
    weakSubjectsCount,
    analysisHeadline: `AI recommends ${systemRecommendedDailyHours}h/day (${recommendedDurationMonths} mo) for ${goalLabelMap[goalFilter]}`,
    analysisReasons: [
      `${remainingTopics}/${topics.length} syllabus topics remaining (~${estimatedRequiredTotalHours}h deep mastery + revision + PYQs at ${goal.preparationLevel.toLowerCase()} pace).`,
      baselineAccuracyPct !== null
        ? `Baseline/mock accuracy (${baselineAccuracyPct}%) vs target (${targetAccuracyPct}%) calibrates daily MCQ volume and revision ratio.`
        : `No diagnostic/mock baseline recorded yet — initial daily MCQ drills are calibration-weighted toward ${targetAccuracyPct}% accuracy.`,
      weakSubjectsCount > 0
        ? `${weakSubjectsCount} subject(s) marked weak/unstarted receive priority slots in Phases 1–3.`
        : `Subject confidence appears balanced across core areas; schedule maintains rotation speed.`,
      `Conflict-free ceiling inside your awake, work, commute & household window is ${maxSafeFreeHoursPerDay}h/day. ${comparisonNote}`,
    ],
  };
}

export function getOverrideForOption(
  goal: UserGoal,
  optionKey: GoalPlanOptionStrategy,
  analysis: GoalAnalysisSummary
): GoalPlanOverride {
  const filter = analysis.goalFilter;
  const maxFree = analysis.maxSafeFreeHoursPerDay;
  const recHrs = analysis.systemRecommendedDailyHours;
  const recMonths = analysis.recommendedDurationMonths;

  const baseRatios =
    filter === "SCORE_80_PLUS"
      ? { learn: 0.35, rev: 0.25, prac: 0.4, mcq: 55 }
      : filter === "FAST_TRACK_REVISION"
      ? { learn: 0.3, rev: 0.4, prac: 0.3, mcq: 50 }
      : filter === "TOP_RANK_INTENSIVE"
      ? { learn: 0.4, rev: 0.25, prac: 0.35, mcq: 65 }
      : filter === "COMPLETE_SYLLABUS"
      ? { learn: 0.6, rev: 0.2, prac: 0.2, mcq: 35 }
      : { learn: 0.5, rev: 0.25, prac: 0.25, mcq: 40 };

  if (optionKey === "ACCELERATED_SPRINT") {
    const hrs = Math.min(maxFree, Math.max(recHrs, roundHalfHour(recHrs + 1.0)));
    return {
      optionKey,
      planTitle: "Plan 2: Accelerated Rank Sprint",
      goalFilter: filter,
      dailyHoursOverride: hrs,
      durationMonthsOverride: Math.max(2, recMonths - 1),
      ratioLearn: Number(Math.min(0.55, baseRatios.learn + 0.05).toFixed(2)),
      ratioRev: baseRatios.rev,
      ratioPrac: Number(Math.max(0.2, 1 - Math.min(0.55, baseRatios.learn + 0.05) - baseRatios.rev).toFixed(2)),
      dailyMcqOverride: baseRatios.mcq + 15,
      wantsWeeklyMockTests: true,
      lighterWeekends: false,
      wantsBufferDay: false,
    };
  }

  if (optionKey === "ACCURACY_MOCK_HEAVY") {
    const hrs = Math.min(maxFree, roundHalfHour(recHrs + 0.5));
    return {
      optionKey,
      planTitle: "Plan 3: 80%+ Accuracy & Mock Builder",
      goalFilter: filter,
      dailyHoursOverride: hrs,
      durationMonthsOverride: recMonths,
      ratioLearn: 0.35,
      ratioRev: 0.25,
      ratioPrac: 0.4,
      dailyMcqOverride: Math.max(60, baseRatios.mcq + 20),
      wantsWeeklyMockTests: true,
      lighterWeekends: false,
      wantsBufferDay: true,
    };
  }

  if (optionKey === "STEADY_SUSTAINABLE") {
    const hrs = Math.max(2.5, roundHalfHour(recHrs - 1.0));
    return {
      optionKey,
      planTitle: "Plan 4: Burnout-Free Steady Path",
      goalFilter: filter,
      dailyHoursOverride: hrs,
      durationMonthsOverride: Math.min(18, recMonths + 1),
      ratioLearn: 0.5,
      ratioRev: 0.3,
      ratioPrac: 0.2,
      dailyMcqOverride: Math.max(25, baseRatios.mcq - 10),
      wantsWeeklyMockTests: true,
      lighterWeekends: true,
      wantsBufferDay: true,
    };
  }

  if (optionKey === "WEEKEND_BOOSTER") {
    const hrs = Math.max(2.5, roundHalfHour(recHrs - 0.5));
    return {
      optionKey,
      planTitle: "Plan 5: Weekend Intensive & Weekday Lite",
      goalFilter: filter,
      dailyHoursOverride: hrs,
      durationMonthsOverride: recMonths,
      ratioLearn: 0.45,
      ratioRev: 0.25,
      ratioPrac: 0.3,
      dailyMcqOverride: baseRatios.mcq + 5,
      wantsWeeklyMockTests: true,
      lighterWeekends: false,
      wantsBufferDay: true,
    };
  }

  return {
    optionKey: "RECOMMENDED_OPTIMAL",
    planTitle: "Plan 1: AI Optimal Blueprint",
    goalFilter: filter,
    dailyHoursOverride: recHrs,
    durationMonthsOverride: recMonths,
    ratioLearn: baseRatios.learn,
    ratioRev: baseRatios.rev,
    ratioPrac: baseRatios.prac,
    dailyMcqOverride: baseRatios.mcq,
    wantsWeeklyMockTests: true,
    lighterWeekends: goal.architectProfile?.lighterWeekends ?? false,
    wantsBufferDay: goal.architectProfile?.wantsBufferDay ?? true,
  };
}

export function recommendPlanOptionsForGoal(
  db: DatabaseSchema,
  userId: string,
  goal: UserGoal,
  unavailableDates: string[] = []
): { analysis: GoalAnalysisSummary; planOptions: RecommendedPlanOption[] } {
  const analysis = analyzeGoalRequirements(db, userId, goal);
  const nextVersion = db.studyPlans.filter((p) => p.userId === userId).length + 1;

  const optionSpecs: Array<{
    key: GoalPlanOptionStrategy;
    badge: string;
    tagline: string;
    mockCount: number;
    whyRecommended: string;
  }> = [
    {
      key: "RECOMMENDED_OPTIMAL",
      badge: "AI Recommended Best Fit",
      tagline: `Exact ${analysis.systemRecommendedDailyHours}h/day balance matched to ${analysis.remainingTopics} topics & ${analysis.targetAccuracyPct}% accuracy target`,
      mockCount: 1,
      whyRecommended: `Matches system-calculated workload (${analysis.estimatedRequiredTotalHours}h) inside your safe free window (${analysis.maxSafeFreeHoursPerDay}h/day) without burnout.`,
    },
    {
      key: "ACCELERATED_SPRINT",
      badge: "Fastest Syllabus Finish",
      tagline: "Compresses syllabus closure earlier to unlock extra pre-exam full-length mock cycles",
      mockCount: 2,
      whyRecommended: "Best if you can stretch up to your free-time ceiling on weekdays and full weekends to gain a 3–4 week revision buffer.",
    },
    {
      key: "ACCURACY_MOCK_HEAVY",
      badge: "Score 80%+ Accuracy Boost",
      tagline: "40% daily timed practice + PYQ analysis + error-log remediation to lift negative-marking precision",
      mockCount: 2,
      whyRecommended: "Ideal when you want to break past a 65%–70% plateau toward 80%+ Prelims/Mains accuracy.",
    },
    {
      key: "STEADY_SUSTAINABLE",
      badge: "High-Consistency / Light Weekends",
      tagline: "Lower daily pressure with protected Sunday rest & extra retention buffers for working/college aspirants",
      mockCount: 1,
      whyRecommended: "Prioritizes 6-day consistency over high daily hours; ideal if past plans failed due to fatigue or work schedule.",
    },
    {
      key: "WEEKEND_BOOSTER",
      badge: "Busy Weekdays / Deep Weekends",
      tagline: "Compact weekday maintenance (~45% less weekday load) paired with 1.45x intensive Saturday & Sunday marathon blocks",
      mockCount: 2,
      whyRecommended: "Engineered for full-time workers or college students whose Mon–Fri routine leaves compact free windows.",
    },
  ];

  const planOptions: RecommendedPlanOption[] = optionSpecs.map((spec) => {
    const ov = getOverrideForOption(goal, spec.key, analysis);
    const simulatedGoal: UserGoal = {
      ...goal,
      goalFilter: analysis.goalFilter,
      selectedPlanOptionKey: spec.key,
      dailyHours: ov.dailyHoursOverride ?? analysis.systemRecommendedDailyHours,
      durationMonths: ov.durationMonthsOverride ?? analysis.recommendedDurationMonths,
      targetAccuracyPct: analysis.targetAccuracyPct,
      systemRecommendedDailyHours: analysis.systemRecommendedDailyHours,
    };
    const { plan, sessions } = buildPlanArtifacts(
      db,
      userId,
      simulatedGoal,
      nextVersion,
      unavailableDates,
      ov
    );
    plan.status = "DRAFT";
    const report = plan.architectReport;
    const weeklyHrs = plan.weeklyHours ?? Number((simulatedGoal.dailyHours * 7).toFixed(1));
    // Compute morning/afternoon/evening weekly hours distribution from slotted sessions
    let morningM = 0;
    let afternoonM = 0;
    let eveningM = 0;
    const sampleWeek = sessions.slice(0, Math.min(sessions.length, 21));
    for (const s of sampleWeek) {
      const startHmStr = (s.plannedTimeSlot || "07:00").split("–")[0]?.trim() || "07:00";
      const stMin = hmToMinutes(startHmStr, 7 * 60);
      if (stMin < 12 * 60) morningM += s.scheduledMinutes;
      else if (stMin < 17 * 60) afternoonM += s.scheduledMinutes;
      else eveningM += s.scheduledMinutes;
    }
    const totM = Math.max(1, morningM + afternoonM + eveningM);
    const morningHoursPerWeek = Number(((weeklyHrs * morningM) / totM).toFixed(1));
    const afternoonHoursPerWeek = Number(((weeklyHrs * afternoonM) / totM).toFixed(1));
    const eveningHoursPerWeek = Number(Math.max(0, weeklyHrs - morningHoursPerWeek - afternoonHoursPerWeek).toFixed(1));

    return {
      optionKey: spec.key,
      title: ov.planTitle || spec.key,
      badge: spec.badge,
      tagline: spec.tagline,
      recommendedDailyHours: simulatedGoal.dailyHours,
      recommendedDurationMonths: simulatedGoal.durationMonths,
      weeklyHours: weeklyHrs,
      morningHoursPerWeek,
      afternoonHoursPerWeek,
      eveningHoursPerWeek,
      dailyMcqTarget: ov.dailyMcqOverride ?? 40,
      weeklyMockCount: spec.mockCount,
      allocationSplit: {
        learnPct: Math.round((ov.ratioLearn ?? 0.5) * 100),
        revisePct: Math.round((ov.ratioRev ?? 0.25) * 100),
        practicePct: Math.round((ov.ratioPrac ?? 0.25) * 100),
      },
      estimatedCompletionDate:
        report?.plan1CourseRoadmap.estimatedCompletionDate ?? plan.endDate,
      feasibilityStatus: plan.feasibilityReport?.status ?? "ACHIEVABLE_WITH_ADJUSTMENTS",
      feasibilityLabel:
        plan.feasibilityReport?.label ??
        (report?.plan1CourseRoadmap.isFeasibleWithinWindow
          ? `Achievable (~${report.plan1CourseRoadmap.estimatedCompletionDate})`
          : `Achievable with adjustments`),
      whyRecommended: spec.whyRecommended,
      advantages: [
        `Protects sleep & meal commitments across all 7 days`,
        `${spec.mockCount} timed weekly mock(s) + ${ov.dailyMcqOverride ?? 40} daily MCQs`,
      ],
      tradeOffs:
        plan.tradeOffs && plan.tradeOffs.length > 0
          ? plan.tradeOffs
          : [`Requires steady ${simulatedGoal.dailyHours}h/day adherence within free windows.`],
      plan,
      sessionsCount: sessions.length,
      sampleSessions: sessions.slice(0, 6),
    };
  });

  return { analysis, planOptions };
}

export function previewStudyPlanDraft(
  db: DatabaseSchema,
  userId: string,
  goal: UserGoal,
  unavailableDates: string[] = [],
  override?: GoalPlanOverride
): { plan: StudyPlan; sessions: StudySession[] } {
  const nextVersion = db.studyPlans.filter((p) => p.userId === userId).length + 1;
  const { plan, sessions } = buildPlanArtifacts(
    db,
    userId,
    goal,
    nextVersion,
    unavailableDates,
    override
  );
  plan.status = "DRAFT";
  return { plan, sessions };
}

export function generateStudyPlanForGoal(
  db: DatabaseSchema,
  userId: string,
  goal: UserGoal,
  unavailableDates: string[] = [],
  override?: GoalPlanOverride,
  options?: { skipAutoSessionPopulation?: boolean }
): { plan: StudyPlan; sessions: StudySession[] } {
  const today = todayIsoDate();
  const existingPlans = db.studyPlans.filter((p) => p.userId === userId);
  const nextVersion = existingPlans.length + 1;

  for (const p of existingPlans) {
    if (p.status === "ACTIVE" || p.status === "DRAFT") p.status = "ARCHIVED";
  }

  // Remove only future PENDING sessions from old plans while preserving COMPLETED history
  db.studySessions = db.studySessions.filter(
    (s) => s.userId !== userId || s.status === "COMPLETED" || s.date < today
  );

  const { plan, sessions } = buildPlanArtifacts(
    db,
    userId,
    goal,
    nextVersion,
    unavailableDates,
    override
  );
  db.studyPlans.push(plan);
  const persistedSessions = options?.skipAutoSessionPopulation ? [] : sessions;
  if (persistedSessions.length > 0) {
    db.studySessions.push(...persistedSessions);
  }
  if (!Array.isArray(db.planAdjustmentLogs)) db.planAdjustmentLogs = [];
  db.planAdjustmentLogs.unshift({
    id: generateId("plog"),
    userId,
    planId: plan.id,
    planVersion: plan.version,
    triggerReason: nextVersion === 1 ? "Initial Architect Plan Generated" : "Goal / Availability Regenerated",
    summary: options?.skipAutoSessionPopulation
      ? `Saved ${plan.planTitle || `Study Plan v${plan.version}`} (${weeklyHoursOrFallback(plan)}h/week) in Self-Planned mode — no auto-generated template tasks added.`
      : `Generated ${plan.planTitle || `Study Plan v${plan.version}`} (${weeklyHoursOrFallback(plan)}h/week, ${persistedSessions.length} upcoming blocks) preserving prior completed records.`,
    createdAt: new Date().toISOString(),
  });
  return { plan, sessions: persistedSessions };
}

function weeklyHoursOrFallback(plan: StudyPlan): number {
  return plan.weeklyHours ?? Number(((plan.dailyTargetMinutes / 60) * 7).toFixed(1));
}

/**
 * Generates an explicit Adaptive Recovery Proposal without silently mutating the student's plan.
 * Protects revision & mock blocks, moves high-priority missed items into spare capacity,
 * and offers a Minimum Viable Plan if capacity is insufficient.
 */
export function createRecoveryProposal(
  db: DatabaseSchema,
  userId: string,
  options?: { force?: boolean }
): PlanProposal | null {
  const today = todayIsoDate();
  const activePlan = db.studyPlans.find(
    (p) => p.userId === userId && p.status === "ACTIVE"
  );
  const planId = activePlan?.id || "manual";
  const planVersion = activePlan?.version ?? 1;
  const maxDailyCapacity = Math.round((activePlan?.dailyTargetMinutes ?? 240) * 1.15);

  const missed = db.studySessions
    .filter(
      (s) =>
        s.userId === userId &&
        (s.status === "MISSED" || (s.status === "PENDING" && s.date < today))
    )
    .sort((a, b) => (b.priorityScore ?? 50) - (a.priorityScore ?? 50));

  if (missed.length === 0) return null;

  const missedIdsSignature = missed.map((m) => m.id).sort().join(",");
  const recoverySignature = `${planId}:v${planVersion}:cap${maxDailyCapacity}:${missedIdsSignature}`;

  // Return existing active PENDING recovery proposal idempotently for identical plan version & recovery state
  const existingPending = db.planProposals.find(
    (p) =>
      p.userId === userId &&
      p.kind === "RECOVERY" &&
      p.status === "PENDING" &&
      p.recoverySignature === recoverySignature
  );
  if (existingPending) {
    return existingPending;
  }

  // Respect an explicit user DECLINE for this exact recovery snapshot unless manually requested via UI button
  if (!options?.force) {
    const alreadyDeclined = db.planProposals.find(
      (p) =>
        p.userId === userId &&
        p.kind === "RECOVERY" &&
        p.status === "DECLINED" &&
        p.recoverySignature === recoverySignature
    );
    if (alreadyDeclined) {
      return null;
    }
  }

  const protectedCount = db.studySessions.filter(
    (s) =>
      s.userId === userId &&
      s.date >= today &&
      s.status === "PENDING" &&
      (s.sessionType === "REVISION" || s.sessionType === "MOCK")
  ).length;

  const simulatedDayLoad = new Map<string, number>();
  for (let offset = 0; offset <= 14; offset++) {
    const d = addDaysIso(today, offset);
    const load = db.studySessions
      .filter((s) => s.userId === userId && s.date === d && s.status === "PENDING")
      .reduce((acc, s) => acc + s.scheduledMinutes, 0);
    simulatedDayLoad.set(d, load);
  }

  const proposedChanges: PlanProposalChange[] = [];
  let movedCount = 0;
  let deferredCount = 0;

  for (const m of missed) {
    let placed = false;
    for (let offset = 0; offset <= 10; offset++) {
      const candidateDate = addDaysIso(today, offset);
      const currentLoad = simulatedDayLoad.get(candidateDate) ?? 0;
      if (currentLoad + m.scheduledMinutes <= maxDailyCapacity) {
        simulatedDayLoad.set(candidateDate, currentLoad + m.scheduledMinutes);
        proposedChanges.push({
          sessionId: m.id,
          action: "RESCHEDULE",
          title: m.title,
          fromDate: m.date,
          toDate: candidateDate,
          minutes: m.scheduledMinutes,
          topicId: m.topicId,
          subjectId: m.subjectId,
          sessionType: m.sessionType,
        });
        movedCount++;
        placed = true;
        break;
      }
    }
    if (!placed) {
      proposedChanges.push({
        sessionId: m.id,
        action: "DEFER",
        title: m.title,
        fromDate: m.date,
        toDate: addDaysIso(today, 14),
        minutes: m.scheduledMinutes,
        topicId: m.topicId,
        subjectId: m.subjectId,
        sessionType: m.sessionType,
      });
      deferredCount++;
    }
  }

  const isMinimumViable = deferredCount > 0 || missed.length >= 3;
  const tradeOffs = [
    `Protected ${protectedCount} upcoming Spaced Revision and Mock Test blocks from displacement.`,
    `Daily load capped at ${Math.round(maxDailyCapacity / 60)}h (${maxDailyCapacity}m) to prevent backlog burnout.`,
  ];
  if (deferredCount > 0) {
    tradeOffs.push(
      `Minimum Viable Mode: ${deferredCount} lower-priority item(s) deferred to week 2 so today remains achievable.`
    );
  }

  // Remove only stale PENDING recovery proposals whose signature changed (never purge APPROVED/DECLINED history)
  db.planProposals = db.planProposals.filter(
    (p) =>
      !(
        p.userId === userId &&
        p.kind === "RECOVERY" &&
        p.status === "PENDING" &&
        p.recoverySignature !== recoverySignature
      )
  );

  const proposal: PlanProposal = {
    id: generateId("prop"),
    userId,
    planId,
    planVersion,
    recoverySignature,
    kind: "RECOVERY",
    title: isMinimumViable
      ? `Minimum Viable Recovery Plan (${missed.length} missed items)`
      : `Adaptive Recovery for ${missed.length} Missed Session(s)`,
    reason: `Found ${missed.length} overdue/missed study block(s) prior to ${today}.`,
    summary: `Move ${movedCount} high-priority block(s) into spare capacity, protect ${protectedCount} revision/mock block(s), and defer ${deferredCount} lower-priority block(s).`,
    movedCount,
    protectedCount,
    deferredCount,
    isMinimumViable,
    tradeOffs,
    proposedChanges,
    status: "PENDING",
    createdAt: new Date().toISOString(),
  };

  db.planProposals.unshift(proposal);
  return proposal;
}

export function resolvePlanProposal(
  db: DatabaseSchema,
  userId: string,
  proposalId: string,
  decision: "APPROVED" | "DECLINED"
): { proposal: PlanProposal; appliedCount: number } | null {
  const proposal = db.planProposals.find(
    (p) => p.id === proposalId && p.userId === userId
  );
  if (!proposal) return null;

  proposal.status = decision;
  proposal.resolvedAt = new Date().toISOString();

  let appliedCount = 0;
  if (decision === "APPROVED") {
    const activePlan = db.studyPlans.find(
      (p) => p.userId === userId && p.status === "ACTIVE"
    );
    for (const ch of proposal.proposedChanges) {
      if (ch.action === "ADD" && ch.toDate) {
        db.studySessions.push({
          id: generateId("ses"),
          planId: activePlan?.id || "manual",
          userId,
          date: ch.toDate,
          topicId: ch.topicId,
          subjectId: ch.subjectId,
          title: ch.title,
          sessionType: ch.sessionType || "STUDY",
          scheduledMinutes: ch.minutes,
          actualMinutes: 0,
          priorityScore: 88,
          priorityReason: `Approved from ${proposal.kind.toLowerCase()} proposal`,
          status: "PENDING",
        });
        appliedCount++;
      } else if (ch.sessionId && ch.toDate) {
        const s = db.studySessions.find(
          (x) => x.id === ch.sessionId && x.userId === userId
        );
        if (s) {
          s.date = ch.toDate;
          s.status = "PENDING";
          s.notes =
            ch.action === "DEFER"
              ? "Deferred via Minimum Viable Recovery Plan"
              : "Rescheduled via Adaptive Recovery Plan";
          appliedCount++;
        }
      }
    }
    if (appliedCount > 0) {
      if (!Array.isArray(db.planAdjustmentLogs)) db.planAdjustmentLogs = [];
      db.planAdjustmentLogs.unshift({
        id: generateId("plog"),
        userId,
        planId: activePlan?.id || "manual",
        planVersion: activePlan?.version ?? 1,
        triggerReason: `${proposal.kind} Approved by Student`,
        summary: `${proposal.title}: applied ${appliedCount} adjustment(s), kept ${proposal.protectedCount} revision/mock block(s) intact.`,
        createdAt: new Date().toISOString(),
      });
    }
  }

  return { proposal, appliedCount };
}

export function rescheduleMissedSessions(db: DatabaseSchema, userId: string): number {
  const proposal = createRecoveryProposal(db, userId);
  if (!proposal) return 0;
  const resolved = resolvePlanProposal(db, userId, proposal.id, "APPROVED");
  return resolved?.appliedCount ?? 0;
}

/**
 * Evaluates missed sessions and test/topic accuracy drops to generate an explicit
 * automatic study-plan adjustment proposal (recovery + targeted weak-subject practice blocks).
 */
export function evaluateAutomaticPlanAdjustments(
  db: DatabaseSchema,
  userId: string,
  context?: {
    latestAccuracy?: number;
    subjectBreakdown?: Array<{ subjectId: string; subjectName: string; accuracy: number; total: number }>;
  }
): PlanProposal | null {
  const recovery = createRecoveryProposal(db, userId);
  if (recovery) return recovery;

  const today = todayIsoDate();
  const goal = db.userGoals.find((g) => g.userId === userId && g.isActive);
  const targetAcc = goal?.targetAccuracyPct ?? goal?.architectProfile?.targetScoreBenchmark ?? 68;

  const breakdown =
    context?.subjectBreakdown ??
    db.testAttempts
      .filter((a) => a.userId === userId && a.status !== "IN_PROGRESS")
      .sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0]?.subjectBreakdown ??
    [];

  const weakSubs = breakdown
    .filter((sb) => sb.total > 0 && sb.accuracy < targetAcc)
    .sort((a, b) => a.accuracy - b.accuracy)
    .slice(0, 2);

  if (weakSubs.length === 0 && (context?.latestAccuracy === undefined || context.latestAccuracy >= targetAcc)) {
    return null;
  }

  const proposedChanges: PlanProposalChange[] = (
    weakSubs.length > 0
      ? weakSubs
      : [{ subjectId: "sub_pol", subjectName: "Core GS", accuracy: context?.latestAccuracy ?? 55, total: 1 }]
  ).map((ws, idx) => ({
    sessionId: generateId("newses"),
    action: "ADD",
    title: `Targeted Accuracy Drill & Concept Recall: ${ws.subjectName}`,
    toDate: addDaysIso(today, idx + 1),
    minutes: 45,
    subjectId: ws.subjectId,
    sessionType: "PRACTICE",
  }));

  const activePlan = db.studyPlans.find(
    (p) => p.userId === userId && p.status === "ACTIVE"
  );
  const planId = activePlan?.id || "manual";
  const planVersion = activePlan?.version ?? 1;
  const targetSubjectsSig = weakSubs.map((w) => `${w.subjectId}:${w.accuracy}`).join(",") || `acc:${context?.latestAccuracy ?? 55}`;
  const remediationSig = `ai_rem:${planId}:v${planVersion}:${today}:${targetSubjectsSig}`;

  const existingRemediation = db.planProposals.find(
    (p) =>
      p.userId === userId &&
      p.kind === "AI_SUGGESTION" &&
      p.status === "PENDING" &&
      p.recoverySignature === remediationSig
  );
  if (existingRemediation) return existingRemediation;

  db.planProposals = db.planProposals.filter(
    (p) =>
      !(
        p.userId === userId &&
        p.kind === "AI_SUGGESTION" &&
        p.status === "PENDING" &&
        p.recoverySignature !== remediationSig
      )
  );

  const proposal: PlanProposal = {
    id: generateId("prop"),
    userId,
    planId,
    planVersion,
    recoverySignature: remediationSig,
    kind: "AI_SUGGESTION",
    title: `Accuracy Remediation Adjustment (Below ${targetAcc}% Target)`,
    reason:
      weakSubs.length > 0
        ? `${weakSubs.map((w) => `${w.subjectName} (${w.accuracy}%)`).join(", ")} scored below your ${targetAcc}% accuracy benchmark.`
        : `Recent test accuracy (${context?.latestAccuracy ?? 0}%) fell below your ${targetAcc}% benchmark.`,
    summary: `Add ${proposedChanges.length} focused 45-min concept + MCQ remediation block(s) across the next 48 hours while preserving existing revisions.`,
    movedCount: proposedChanges.length,
    protectedCount: db.studySessions.filter(
      (s) => s.userId === userId && s.date >= today && s.status === "PENDING" && s.sessionType === "REVISION"
    ).length,
    deferredCount: 0,
    isMinimumViable: false,
    tradeOffs: [
      `Prioritises ${weakSubs[0]?.subjectName || "weak areas"} immediately before moving to new low-weightage chapters.`,
      "Existing spaced-repetition blocks remain completely untouched.",
    ],
    proposedChanges,
    status: "PENDING",
    createdAt: new Date().toISOString(),
  };

  db.planProposals.unshift(proposal);
  return proposal;
}

/**
 * Adaptive Rule #1: When a topic is completed ahead of schedule, remove any remaining future PENDING
 * study blocks for that completed topic and promote the next uncompleted priority topic into that freed slot.
 */
export function adaptPlanOnEarlyCompletion(
  db: DatabaseSchema,
  userId: string,
  completedTopicId: string
): number {
  const today = todayIsoDate();
  const goal = db.userGoals.find((g) => g.userId === userId && g.isActive);
  if (!goal) return 0;

  const redundantFuture = db.studySessions.filter(
    (s) =>
      s.userId === userId &&
      s.topicId === completedTopicId &&
      s.sessionType === "STUDY" &&
      s.status === "PENDING" &&
      s.date >= today
  );
  if (redundantFuture.length === 0) return 0;

  const doneIds = new Set(
    db.topicProgress
      .filter((tp) => tp.userId === userId && ["COMPLETED", "PRACTICE_COMPLETED", "REVISED", "MASTERED"].includes(tp.status))
      .map((tp) => tp.topicId)
  );
  doneIds.add(completedTopicId);

  const applicabilityMap = getTopicApplicabilityMap(db, goal);
  const nextTopics = getMappedTopicsForGoal(db, goal)
    .filter((t) => !doneIds.has(t.id))
    .map((t) => ({ topic: t, ...scoreTopicPriority(db, userId, t, goal, applicabilityMap, 90) }))
    .sort((a, b) => b.score - a.score);

  let updated = 0;
  redundantFuture.forEach((ses, i) => {
    const rep = nextTopics[i % Math.max(1, nextTopics.length)];
    if (rep) {
      ses.topicId = rep.topic.id;
      ses.subjectId = rep.topic.subjectId;
      ses.title = `Study (Promoted Early): ${rep.topic.titleEn}`;
      ses.priorityScore = rep.score;
      ses.priorityReason = "Promoted automatically after prior topic completed early";
      updated++;
    }
  });

  if (updated > 0) {
    if (!Array.isArray(db.planAdjustmentLogs)) db.planAdjustmentLogs = [];
    const activePlan = db.studyPlans.find((p) => p.userId === userId && p.status === "ACTIVE");
    db.planAdjustmentLogs.unshift({
      id: generateId("plog"),
      userId,
      planId: activePlan?.id || "plan",
      planVersion: activePlan?.version ?? 1,
      triggerReason: "Early Topic Completion",
      summary: `Promoted ${updated} queued priority topic(s) into freed slot(s) after finishing topic early.`,
      createdAt: new Date().toISOString(),
    });
  }

  return updated;
}

/**
 * Adaptive Rule #5: Recalculates all future PENDING sessions when availability/commitments change,
 * strictly preserving every past/completed session record and writing a PlanAdjustmentLog entry.
 */
export function adaptPlanOnAvailabilityChange(
  db: DatabaseSchema,
  userId: string
): { plan: StudyPlan; sessionsCount: number } | null {
  const goal = db.userGoals.find((g) => g.userId === userId && g.isActive);
  if (!goal) return null;

  const { availability, commitments } = getOrBuildStudentAvailability(db, userId);
  const updatedWeeklyAvailability: WeeklyAvailability = {
    mon: 0,
    tue: 0,
    wed: 0,
    thu: 0,
    fri: 0,
    sat: 0,
    sun: 0,
  };
  let activeDaysCount = 0;
  let totalWeeklyMins = 0;
  const holidaySet = new Set(availability.weeklyHolidays || []);
  for (const dayKey of ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const) {
    if (holidaySet.has(dayKey)) {
      updatedWeeklyAvailability[dayKey] = 0;
      continue;
    }
    const dayMins = (availability.weeklySlots[dayKey] || []).reduce(
      (acc, sl) => acc + Math.max(0, hmToMinutes(sl.endHm) - hmToMinutes(sl.startHm)),
      0
    );
    updatedWeeklyAvailability[dayKey] = Number((dayMins / 60).toFixed(1));
    if (dayMins > 0) activeDaysCount++;
    totalWeeklyMins += dayMins;
  }
  goal.weeklyAvailability = updatedWeeklyAvailability;
  if (totalWeeklyMins > 0) {
    goal.dailyHours = Math.max(
      1,
      Number((totalWeeklyMins / Math.max(1, activeDaysCount) / 60).toFixed(1))
    );
  }
  if (commitments.length > 0) {
    goal.routineMode = availability.routineMode ?? goal.routineMode;
  }
  goal.preferredSessionMinutes = availability.preferredSessionMinutes;
  goal.unavailableDates = availability.unavailableDates;
  goal.updatedAt = new Date().toISOString();

  const analysis = analyzeGoalRequirements(db, userId, goal);
  const chosenKey = goal.selectedPlanOptionKey ?? "RECOMMENDED_OPTIMAL";
  const ov = getOverrideForOption(goal, chosenKey, analysis);
  const { plan, sessions } = generateStudyPlanForGoal(
    db,
    userId,
    goal,
    availability.unavailableDates,
    { ...ov, dailyHoursOverride: undefined }
  );
  return { plan, sessionsCount: sessions.length };
}
