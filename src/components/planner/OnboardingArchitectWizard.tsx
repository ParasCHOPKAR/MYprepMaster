"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Layers,
  ShieldCheck,
} from "lucide-react";
import { OnboardingHeaderNav } from "@/components/planner/OnboardingHeaderNav";
import { FeasibilityBreakdownPanel } from "@/components/planner/FeasibilityBreakdownPanel";
import { Routine24HourVennDiagram } from "@/components/planner/Routine24HourVennDiagram";
import { ALL_DAY_KEYS, computeFreeStudyWindowsFrom24h } from "@/services/availability.service";
import { useAppStore } from "@/stores/app-store";
import type {
  ExamGroup,
  GoalAnalysisSummary,
  GoalFilterType,
  GoalPlanOptionStrategy,
  LanguagePref,
  Post,
  PrepLevel,
  PreparationAssessment,
  RecommendedPlanOption,
  RoutineMode,
  StudyPlan,
  Subject,
  SubjectProficiencyRating,
  WeeklyAvailability,
  WorkSituation,
} from "@/types/domain";
import type { RoutineBuilderState } from "@/components/planner/Routine24HourBuilder";

const STEP_TITLES = [
  { step: 1, title: "Your Profile", sub: "Name, city, language & study mode" },
  { step: 2, title: "Target Exam", sub: "Posts, target year, stages & goal" },
  { step: 3, title: "Past Prep", sub: "Study history & main hurdles" },
  { step: 4, title: "Daily Schedule", sub: "Your routine hours & best focus times" },
  { step: 5, title: "Subject Comfort", sub: "Quick rating across your subjects" },
  { step: 6, title: "Study Material", sub: "Books, notes, PYQs & videos you use" },
  { step: 7, title: "Study Targets", sub: "Daily MCQs, breaks & reminders" },
  { step: 8, title: "5-Plan Blueprint", sub: "Quick check & choose your best plan" },
] as const;

const DEFAULT_AVAILABILITY: WeeklyAvailability = {
  mon: 4,
  tue: 4,
  wed: 4,
  thu: 4,
  fri: 4,
  sat: 6,
  sun: 6,
};

const PROBLEM_OPTIONS = [
  "Staying consistent daily",
  "Shortage of free time",
  "Understanding difficult concepts",
  "Remembering what I read",
  "Not revising on time",
  "Low practice test scores",
  "Difficulty in Mathematics",
  "Difficulty in Reasoning",
  "Difficulty in Marathi / English",
  "Too many books & notes",
  "Unsure what to study next",
  "Exam stress / anxiety",
];

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

interface DiagQuestion {
  id: string;
  textEn: string;
  textMr: string;
  options: Array<{ id: string; textEn: string; textMr: string }>;
  subjectId: string;
  subjectName: string;
  difficulty: string;
}

export function OnboardingArchitectWizard() {
  const router = useRouter();
  const { lang: appLang, setLang: setAppLang, setUser } = useAppStore();
  const [step, setStep] = useState<number>(1);
  const [posts, setPosts] = useState<Post[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);

  // Section A – Student Profile
  const [fullName, setFullName] = useState("");
  const [age, setAge] = useState(24);
  const [stateName, setStateName] = useState("Maharashtra");
  const [districtOrCity, setDistrictOrCity] = useState("Pune");
  const [preferredLanguage, setPreferredLanguage] = useState<LanguagePref>("BOTH");
  const [highestQualification, setHighestQualification] = useState("Graduate (Bachelor's)");
  const [workSituation, setWorkSituation] = useState<WorkSituation>("FULL_TIME_PREP");
  const [bilingualNeeded, setBilingualNeeded] = useState(true);

  // Section B – Examination Details
  const [examGroup, setExamGroup] = useState<ExamGroup>("GROUP_B");
  const [targetPostIds, setTargetPostIds] = useState<string[]>(["post_sti", "post_aso"]);
  const [targetYear, setTargetYear] = useState(2027);
  const [attemptNumber, setAttemptNumber] = useState<"FIRST" | "SECOND" | "THIRD" | "OTHER">("FIRST");
  const [targetExamDate, setTargetExamDate] = useState("");
  const [isConfirmedOfficialDate, setIsConfirmedOfficialDate] = useState(false);
  const [targetStages, setTargetStages] = useState<string[]>(["Prelims", "Mains Paper 1", "Mains Paper 2"]);
  const [appearedPreviously, setAppearedPreviously] = useState(false);
  const [clearedPreviousStage, setClearedPreviousStage] = useState(false);
  const [syllabusCompletedBefore, setSyllabusCompletedBefore] = useState<"YES" | "PARTIALLY" | "NO">("NO");
  const [mainPreparationGoal, setMainPreparationGoal] = useState<
    "COMPLETE_SYLLABUS" | "IMPROVE_SCORE" | "REVISION" | "MOCK_TESTS"
  >("COMPLETE_SYLLABUS");
  const [preparationLevel, setPreparationLevel] = useState<PrepLevel>("INTERMEDIATE");
  const [durationMonths, setDurationMonths] = useState(6);

  // Section C – Preparation History
  const [prepStartMonth, setPrepStartMonth] = useState("2026-06");
  const [seriousMonths, setSeriousMonths] = useState(3);
  const [joinedCoaching, setJoinedCoaching] = useState(false);
  const [independentStudy, setIndependentStudy] = useState(true);
  const [pyqFrequency, setPyqFrequency] = useState<"REGULARLY" | "SOMETIMES" | "NEVER">("SOMETIMES");
  const [mocksAttemptedCount, setMocksAttemptedCount] = useState(2);
  const [averageMockScore, setAverageMockScore] = useState("");
  const [maintainsHandwrittenNotes, setMaintainsHandwrittenNotes] = useState(true);
  const [biggestProblems, setBiggestProblems] = useState<string[]>([
    "Staying consistent daily",
    "Not revising on time",
  ]);

  // Section D – Daily Availability (Synced with Option A / Option B)
  const [wakeUpTime, setWakeUpTime] = useState("06:00");
  const [sleepTime, setSleepTime] = useState("22:30");
  const [currentlyWorking, setCurrentlyWorking] = useState(false);
  const [workHoursStart, setWorkHoursStart] = useState("09:30");
  const [workHoursEnd, setWorkHoursEnd] = useState("18:00");
  const [weeklyAvailability, setWeeklyAvailability] = useState<WeeklyAvailability>(DEFAULT_AVAILABILITY);
  const [weekdaysAvailable] = useState<string[]>(WEEKDAYS);
  const [weekendAvailability, setWeekendAvailability] = useState<"YES" | "PARTIALLY" | "NO">("YES");
  const [lighterWeekends, setLighterWeekends] = useState(false);
  const [wantsBufferDay, setWantsBufferDay] = useState(true);
  const [preferredWindows, setPreferredWindows] = useState<
    ("MORNING" | "AFTERNOON" | "EVENING" | "NIGHT")[]
  >(["MORNING", "EVENING"]);
  const [commuteMinutes, setCommuteMinutes] = useState(30);
  const [householdMinutes, setHouseholdMinutes] = useState(45);
  const [preferredSessionMinutes, setPreferredSessionMinutes] = useState(40);
  const [preferredBreaksCount, setPreferredBreaksCount] = useState(3);

  const [routineMode, setRoutineMode] = useState<RoutineMode>("DETAILED_24H");
  const [hasSavedRoutine, setHasSavedRoutine] = useState(false);
  const [routineState, setRoutineState] = useState<RoutineBuilderState>({
    commitments: [],
    weeklyHolidays: [],
    unavailableDates: [],
    preferredSessionMinutes: 45,
    breakMinutes: 10,
    maxDailyHours: 24,
    unallocatedUsagePct: 70,
  });

  // Section E – Subject Knowledge
  const [subjectRatings, setSubjectRatings] = useState<Record<string, SubjectProficiencyRating>>({});
  const [subjectConfidence, setSubjectConfidence] = useState<Record<string, number>>({});

  // Section F – Resources
  const [resourcesChecklist, setResourcesChecklist] = useState({
    textbooks: true,
    coachingNotes: false,
    pdfs: true,
    videos: true,
    onlineMocks: true,
    pyqAccess: true,
    wantMyPrepMasterMaterial: true,
    wantAiRevisionNotes: true,
    wantDailyCurrentAffairs: true,
    wantDownloadableNotes: true,
  });
  const [customResourceTitle, setCustomResourceTitle] = useState("");
  const [customResources, setCustomResources] = useState<
    Array<{ title: string; verificationStatus: "STUDENT_ADDED_UNVERIFIED" | "ADMIN_VERIFIED" }>
  >([]);

  // Section G & H – Learning Preferences & Constraints
  const [learningStyle, setLearningStyle] = useState<"READING" | "VIDEOS" | "PRACTICE" | "MIXED">("MIXED");
  const [revisionFrequency, setRevisionFrequency] = useState<"DAILY" | "WEEKLY" | "ADAPTIVE">("ADAPTIVE");
  const [dailyMcqTarget, setDailyMcqTarget] = useState(30);
  const [wantsDailyQuizzes, setWantsDailyQuizzes] = useState(true);
  const [wantsWeeklyMockTests, setWantsWeeklyMockTests] = useState(true);
  const [wantsAiExplanations, setWantsAiExplanations] = useState(true);
  const [remindersEnabled, setRemindersEnabled] = useState(true);
  const [reminderTime, setReminderTime] = useState("07:00");
  const [targetScoreBenchmark, setTargetScoreBenchmark] = useState(75);
  const [whyExamSelected, setWhyExamSelected] = useState("Public service career in Maharashtra administration");
  const [biggestChallenge] = useState("Balancing revision with syllabus coverage");
  const [missSessionCause, setMissSessionCause] = useState("Unexpected work or fatigue");
  const [consistentDaysPerWeek, setConsistentDaysPerWeek] = useState(6);
  const [preferredRestDay, setPreferredRestDay] = useState("Sunday Evening");
  const [priorityFocus, setPriorityFocus] = useState<"SYLLABUS_COMPLETION" | "REVISION" | "BALANCED">("BALANCED");
  const [planReviewCadence, setPlanReviewCadence] = useState<"DAILY" | "WEEKLY">("WEEKLY");
  const [goalFilter, setGoalFilter] = useState<GoalFilterType>("BALANCED_EXAM_READY");
  const [targetAccuracyPct, setTargetAccuracyPct] = useState<number>(75);

  // Step 8 – Baseline Diagnostic + 5-Plan Preview
  const [diagQuestions, setDiagQuestions] = useState<DiagQuestion[]>([]);
  const [diagAnswers, setDiagAnswers] = useState<Record<string, string>>({});
  const [diagStartTime, setDiagStartTime] = useState<number>(0);
  const [assessmentResult, setAssessmentResult] = useState<PreparationAssessment | null>(null);
  const [draftPlan, setDraftPlan] = useState<StudyPlan | null>(null);
  const [goalAnalysis, setGoalAnalysis] = useState<GoalAnalysisSummary | null>(null);
  const [planOptions, setPlanOptions] = useState<RecommendedPlanOption[]>([]);
  const [selectedPlanOptionKey, setSelectedPlanOptionKey] =
    useState<GoalPlanOptionStrategy>("RECOMMENDED_OPTIMAL");
  const [sessionsCount, setSessionsCount] = useState(0);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/exams")
      .then((r) => r.json())
      .then((d) => setPosts(d.posts || []))
      .catch(() => undefined);

    fetch("/api/users/me")
      .then(async (r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d) return;
        if (d?.user?.fullName) setFullName(d.user.fullName);
        if (d?.user?.preferredLanguage) setPreferredLanguage(d.user.preferredLanguage);
        const g = d?.activeGoal;
        if (g) {
          if (g.examGroup) setExamGroup(g.examGroup);
          if (Array.isArray(g.targetPostIds) && g.targetPostIds.length > 0) setTargetPostIds(g.targetPostIds);
          if (g.preparationLevel) setPreparationLevel(g.preparationLevel);
          if (g.durationMonths) setDurationMonths(g.durationMonths);
          if (g.workSituation) setWorkSituation(g.workSituation);
          if (typeof g.commuteMinutes === "number") setCommuteMinutes(g.commuteMinutes);
          if (g.preferredSessionMinutes) setPreferredSessionMinutes(g.preferredSessionMinutes);
          if (g.weeklyAvailability) setWeeklyAvailability(g.weeklyAvailability);
          if (Array.isArray(g.preferredWindows) && g.preferredWindows.length > 0) setPreferredWindows(g.preferredWindows);
          if (g.targetExamDate) setTargetExamDate(g.targetExamDate);
          if (typeof g.isConfirmedOfficialDate === "boolean") setIsConfirmedOfficialDate(g.isConfirmedOfficialDate);
          if (g.goalFilter) setGoalFilter(g.goalFilter);
          if (typeof g.targetAccuracyPct === "number") setTargetAccuracyPct(g.targetAccuracyPct);
          if (g.selectedPlanOptionKey) setSelectedPlanOptionKey(g.selectedPlanOptionKey);
          const arch = g.architectProfile;
          if (arch) {
            if (typeof arch.age === "number") setAge(arch.age);
            if (arch.state) setStateName(arch.state);
            if (arch.districtOrCity) setDistrictOrCity(arch.districtOrCity);
            if (arch.highestQualification) setHighestQualification(arch.highestQualification);
            if (typeof arch.currentlyWorking === "boolean") setCurrentlyWorking(arch.currentlyWorking);
            if (arch.workHoursStart) setWorkHoursStart(arch.workHoursStart);
            if (arch.workHoursEnd) setWorkHoursEnd(arch.workHoursEnd);
            if (typeof arch.householdMinutes === "number") setHouseholdMinutes(arch.householdMinutes);
            if (typeof arch.preferredBreaksCount === "number") setPreferredBreaksCount(arch.preferredBreaksCount);
            if (typeof arch.dailyMcqTarget === "number") setDailyMcqTarget(arch.dailyMcqTarget);
            if (typeof arch.targetScoreBenchmark === "number") setTargetScoreBenchmark(arch.targetScoreBenchmark);
            if (typeof arch.consistentDaysPerWeek === "number") setConsistentDaysPerWeek(arch.consistentDaysPerWeek);
            if (arch.preferredRestDay) setPreferredRestDay(arch.preferredRestDay);
            if (arch.missSessionCause) setMissSessionCause(arch.missSessionCause);
            if (arch.whyExamSelected) setWhyExamSelected(arch.whyExamSelected);
            if (arch.priorityFocus) setPriorityFocus(arch.priorityFocus);
            if (Array.isArray(arch.biggestProblems)) setBiggestProblems(arch.biggestProblems);
          }
        }
      })
      .catch(() => undefined);

    fetch("/api/availability")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.availability && (d.hasSavedRoutine || (d.commitments && d.commitments.length > 0))) {
          setHasSavedRoutine(true);
          setRoutineMode(d.availability.routineMode ?? "DETAILED_24H");
          const nextState: RoutineBuilderState = {
            commitments: d.commitments || [],
            weeklyHolidays: d.availability.weeklyHolidays || [],
            unavailableDates: d.availability.unavailableDates || [],
            preferredSessionMinutes: d.availability.preferredSessionMinutes || 45,
            breakMinutes: d.availability.breakMinutes || 10,
            maxDailyHours: d.availability.maxDailyHours || 24,
            unallocatedUsagePct: d.availability.unallocatedUsagePct ?? 70,
          };
          setRoutineState(nextState);
          const derived = {} as WeeklyAvailability;
          for (const day of ALL_DAY_KEYS) {
            if (nextState.weeklyHolidays.includes(day)) {
              derived[day] = 0;
            } else {
              const calc = computeFreeStudyWindowsFrom24h(
                day,
                nextState.commitments,
                nextState.maxDailyHours,
                nextState.unallocatedUsagePct ?? 70
              );
              derived[day] = Number((calc.cappedStudyMinutes / 60).toFixed(1));
            }
          }
          setWeeklyAvailability(derived);
        }
      })
      .catch(() => undefined);

    fetch("/api/syllabus")
      .then((r) => r.json())
      .then((d) => {
        const subs: Subject[] = d.subjects || [];
        setSubjects(subs);
        setSubjectConfidence((prev) => {
          const next = { ...prev };
          for (const s of subs) {
            if (next[s.id] === undefined) next[s.id] = 3;
          }
          return next;
        });
        setSubjectRatings((prev) => {
          const next = { ...prev };
          for (const s of subs) {
            if (!next[s.id]) next[s.id] = "AVERAGE";
          }
          return next;
        });
      })
      .catch(() => undefined);
  }, []);

  async function loadDiagnosticQuestions() {
    const res = await fetch(`/api/onboarding/diagnostic?examGroup=${examGroup}&limit=12`);
    if (res.ok) {
      const d = await res.json();
      setDiagQuestions(d.questions || []);
      setDiagStartTime(Date.now());
      if (d.latestAssessment) setAssessmentResult(d.latestAssessment);
    }
  }

  const visiblePosts = posts.filter((p) => examGroup === "BOTH" || p.examGroup === examGroup);
  const weeklyTotalHours = Object.values(weeklyAvailability).reduce((a, b) => a + Number(b || 0), 0);
  const avgDailyHours = Math.max(1, Number((weeklyTotalHours / 7).toFixed(1)));
  const progressPct = Math.round((step / 8) * 100);

  function toggleArrayItem(arr: string[], item: string, setter: (next: string[]) => void) {
    setter(arr.includes(item) ? arr.filter((x) => x !== item) : [...arr, item]);
  }

  function buildPayload(previewOnly: boolean) {
    return {
      examGroup,
      targetPostIds,
      preparationLevel,
      durationMonths: Number(durationMonths),
      dailyHours: avgDailyHours,
      weeklyAvailability,
      preferredWindows,
      commuteMinutes: Number(commuteMinutes),
      preferredSessionMinutes: Number(preferredSessionMinutes),
      subjectConfidence,
      subjectRatings,
      latestAssessmentId: assessmentResult?.id,
      preferredLanguage,
      workSituation,
      targetExamDate: targetExamDate || undefined,
      isConfirmedOfficialDate,
      goalFilter,
      selectedPlanOptionKey,
      routineMode,
      unavailableDates: routineState.unavailableDates,
      targetAccuracyPct: Number(targetAccuracyPct),
      recommendOptions: previewOnly,
      useSystemRecommendedHours: !previewOnly,
      previewOnly,
      architectProfile: {
        fullName,
        age: Number(age),
        state: stateName,
        districtOrCity,
        highestQualification,
        employmentStatus: workSituation,
        bilingualNeeded,
        targetYear: Number(targetYear),
        attemptNumber,
        targetStages,
        appearedPreviously,
        clearedPreviousStage,
        syllabusCompletedBefore,
        mainPreparationGoal,
        prepStartMonth,
        seriousMonths: Number(seriousMonths),
        joinedCoaching,
        independentStudy,
        pyqFrequency,
        mocksAttemptedCount: Number(mocksAttemptedCount),
        averageMockScore: averageMockScore ? Number(averageMockScore) : null,
        maintainsHandwrittenNotes,
        biggestProblems,
        wakeUpTime,
        sleepTime,
        currentlyWorking,
        workHoursStart,
        workHoursEnd,
        weekdaysAvailable,
        weekendAvailability,
        lighterWeekends,
        wantsBufferDay,
        householdMinutes: Number(householdMinutes),
        preferredBreaksCount: Number(preferredBreaksCount),
        resourcesChecklist,
        customResources,
        learningStyle,
        revisionFrequency,
        dailyMcqTarget: Number(dailyMcqTarget),
        wantsDailyQuizzes,
        wantsWeeklyMockTests,
        wantsAiExplanations,
        remindersEnabled,
        reminderTime,
        targetScoreBenchmark: Number(targetScoreBenchmark),
        whyExamSelected,
        biggestChallenge,
        missSessionCause,
        consistentDaysPerWeek: Number(consistentDaysPerWeek),
        preferredRestDay,
        priorityFocus,
        planReviewCadence,
      },
    };
  }

  async function submitDiagnosticAndPreview() {
    setError("");
    if (targetPostIds.length === 0) {
      setError("Please select at least one exam post in Step 2.");
      return;
    }
    setSaving(true);

    if (diagQuestions.length > 0) {
      const elapsedSec = diagStartTime ? Math.max(10, Math.round((Date.now() - diagStartTime) / 1000)) : 60;
      const diagRes = await fetch("/api/onboarding/diagnostic", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          examGroup,
          targetPostIds,
          questionIds: diagQuestions.map((q) => q.id),
          answers: diagAnswers,
          timeSpentSeconds: elapsedSec,
          subjectConfidence,
        }),
      });
      if (diagRes.ok) {
        const dd = await diagRes.json();
        setAssessmentResult(dd.assessment);
      }
    }

    const planRes = await fetch("/api/goals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildPayload(true)),
    });
    const planData = await planRes.json();
    setSaving(false);
    if (!planRes.ok) {
      if (planRes.status === 401) {
        router.push("/auth?next=%2Fonboarding%2Fexam-setup");
        return;
      }
      setError(planData.error || "Could not prepare your study plan choices.");
      return;
    }
    setGoalAnalysis(planData.analysis || null);
    const options: RecommendedPlanOption[] = Array.isArray(planData.planOptions) ? planData.planOptions : [];
    setPlanOptions(options);
    if (options.length > 0) {
      const current = options.find((o) => o.optionKey === selectedPlanOptionKey) || options[0];
      setSelectedPlanOptionKey(current.optionKey);
      setDraftPlan(current.plan);
      setSessionsCount(current.sessionsCount || 0);
    } else {
      setDraftPlan(planData.plan);
      setSessionsCount(planData.sessionsCount || 0);
    }
  }

  async function previewCuratedPlansWithoutDiagnostic() {
    setError("");
    if (targetPostIds.length === 0) {
      setError("Please select at least one exam post in Step 2.");
      return;
    }
    setSaving(true);
    const planRes = await fetch("/api/goals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildPayload(true)),
    });
    const planData = await planRes.json();
    setSaving(false);
    if (!planRes.ok) {
      if (planRes.status === 401) {
        router.push("/auth?next=%2Fonboarding%2Fexam-setup");
        return;
      }
      setError(planData.error || "Could not preview 5 plans.");
      return;
    }
    setStep(8);
    setGoalAnalysis(planData.analysis || null);
    const options: RecommendedPlanOption[] = Array.isArray(planData.planOptions) ? planData.planOptions : [];
    setPlanOptions(options);
    if (options.length > 0) {
      const current = options.find((o) => o.optionKey === selectedPlanOptionKey) || options[0];
      setSelectedPlanOptionKey(current.optionKey);
      setDraftPlan(current.plan);
      setSessionsCount(current.sessionsCount || 0);
    }
  }

  async function confirmAndSave() {
    setSaving(true);
    setError("");
    const res = await fetch("/api/goals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildPayload(false)),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) {
      if (res.status === 401) {
        router.push("/auth?next=%2Fonboarding%2Fexam-setup");
        return;
      }
      setError(data.error || "Could not save your study plan.");
      return;
    }
    if (data.user) {
      setUser(data.user);
      setAppLang(data.user.preferredLanguage || "BOTH", { persistUser: false });
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-[#faf6f2] py-6 sm:py-8 px-4">
      <div className="max-w-4xl mx-auto space-y-5">
        <OnboardingHeaderNav
          activeStep="EXAM_PLAN"
          title={`${STEP_TITLES[step - 1].title} — ${STEP_TITLES[step - 1].sub}`}
          subtitle={`Step ${step} of 8 (${progressPct}% complete) • Answer clearly so we match your real exam target and schedule.`}
          backHref="/onboarding"
          backLabel="Routine Setup"
          secondaryActionHref="/onboarding/custom-routine"
          secondaryActionLabel="Edit Daily Routine"
        />

        {/* Quick 8-Step Stepper */}
        <div className="bg-white rounded-2xl border border-[#eadcdf] p-3 sm:p-4 shadow-xs space-y-3">
          <div className="h-2 rounded-full bg-[#f3e8eb] overflow-hidden">
            <div className="h-full bg-[#7a0d27] transition-all" style={{ width: `${progressPct}%` }} />
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5 text-[11px]">
            {STEP_TITLES.map((s) => (
              <button
                key={s.step}
                type="button"
                onClick={() => {
                  setStep(s.step);
                  if (s.step === 8 && diagQuestions.length === 0) loadDiagnosticQuestions();
                }}
                className={`px-2 py-1.5 rounded-lg font-bold text-center transition truncate ${
                  step === s.step
                    ? "bg-[#7a0d27] text-white"
                    : s.step < step
                    ? "bg-[#fdf2f4] text-[#7a0d27] border border-[#e7c5ce]"
                    : "bg-[#faf6f2] text-[#6e5a60]"
                }`}
              >
                {s.step}. {s.title.split(" ").slice(-1)[0]}
              </button>
            ))}
          </div>
        </div>

        {/* Main Card */}
        <div className="bg-white rounded-2xl border border-[#eadcdf] p-4 sm:p-8 shadow-sm space-y-5">
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 font-semibold">
              {error}
            </div>
          )}

          {/* STEP 1: PROFILE */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-[#faf6f2] border border-[#eadcdf] text-xs text-[#4b383d]">
                We only use this to choose your study language and realistic schedule. We never ask for caste, religion, or ID numbers.
              </div>
              <div className="grid sm:grid-cols-2 gap-4 text-xs">
                <label className="space-y-1">
                  <span className="font-bold text-[#1f1216]">Your Full Name</span>
                  <input
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Aarav Deshmukh"
                    className="w-full px-3 py-2.5 rounded-xl border border-[#e3cfd4]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-[#1f1216]">Age</span>
                  <input
                    type="number"
                    min={16}
                    max={60}
                    value={age}
                    onChange={(e) => setAge(Number(e.target.value) || 22)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#e3cfd4]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-[#1f1216]">State</span>
                  <select
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#e3cfd4] bg-white"
                  >
                    <option value="Maharashtra">Maharashtra</option>
                    <option value="Karnataka">Karnataka</option>
                    <option value="Gujarat">Gujarat</option>
                    <option value="Madhya Pradesh">Madhya Pradesh</option>
                    <option value="Other India">Other State</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-[#1f1216]">City or District</span>
                  <input
                    value={districtOrCity}
                    onChange={(e) => setDistrictOrCity(e.target.value)}
                    placeholder="e.g. Pune, Nagpur, Nashik"
                    className="w-full px-3 py-2.5 rounded-xl border border-[#e3cfd4]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-[#1f1216]">Preferred Study Language</span>
                  <select
                    value={preferredLanguage}
                    onChange={(e) => {
                      const nextLang = e.target.value as LanguagePref;
                      setPreferredLanguage(nextLang);
                      setAppLang(nextLang, { persistUser: false });
                    }}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#e3cfd4] bg-white"
                  >
                    <option value="BOTH">Multilingual (English + मराठी + हिंदी)</option>
                    <option value="EN">English</option>
                    <option value="HI">हिंदी (Hindi)</option>
                    <option value="MR">मराठी (Marathi)</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-[#1f1216]">Education Level</span>
                  <select
                    value={highestQualification}
                    onChange={(e) => setHighestQualification(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#e3cfd4] bg-white"
                  >
                    <option>Graduate (Bachelor&apos;s)</option>
                    <option>Post-Graduate (Master&apos;s)</option>
                    <option>Final Year Student</option>
                    <option>Diploma / Technical</option>
                    <option>HSC (12th Pass)</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-[#1f1216]">Current Daily Status</span>
                  <select
                    value={workSituation}
                    onChange={(e) => {
                      const val = e.target.value as WorkSituation;
                      setWorkSituation(val);
                      setCurrentlyWorking(val === "FULL_TIME_JOB" || val === "PART_TIME_JOB");
                    }}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#e3cfd4] bg-white"
                  >
                    <option value="FULL_TIME_PREP">Preparing Full-Time</option>
                    <option value="FULL_TIME_STUDENT">College Student</option>
                    <option value="PART_TIME_JOB">Working Part-Time</option>
                    <option value="FULL_TIME_JOB">Working Full-Time (Job)</option>
                  </select>
                </label>
                <div className="flex items-end pb-2">
                  <label className="flex items-center gap-2 font-bold text-[#1f1216] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={bilingualNeeded}
                      onChange={(e) => setBilingualNeeded(e.target.checked)}
                    />
                    Show explanations in English + Marathi / Hindi
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: TARGET EXAM */}
          {step === 2 && (
            <div className="space-y-5 text-xs">
              <div>
                <label className="block font-bold text-[#1f1216] mb-1.5">1. Which exam are you preparing for?</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(
                    [
                      { id: "GROUP_B", label: "MPSC Group B" },
                      { id: "GROUP_C", label: "MPSC Group C" },
                      { id: "BOTH", label: "Both Group B & C" },
                    ] as const
                  ).map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setExamGroup(g.id)}
                      className={`p-3 rounded-xl border font-bold ${
                        examGroup === g.id
                          ? "bg-[#7a0d27] text-white border-[#7a0d27]"
                          : "bg-white border-[#e3cfd4] text-[#3f2a30]"
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#1f1216] mb-1.5">
                  2. Which posts are you targeting? (Loads your exact official syllabus)
                </label>
                <div className="grid sm:grid-cols-2 gap-2">
                  {visiblePosts.map((p) => {
                    const selected = targetPostIds.includes(p.id);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => toggleArrayItem(targetPostIds, p.id, setTargetPostIds)}
                        className={`p-3 rounded-xl border text-left transition ${
                          selected
                            ? "border-[#7a0d27] bg-[#fdf4f6]"
                            : "border-[#e3cfd4] bg-white hover:bg-[#faf6f2]"
                        }`}
                      >
                        <div className="flex items-center justify-between font-bold text-[#1f1216]">
                          <span>{p.name}</span>
                          {selected && <CheckCircle2 className="w-4 h-4 text-[#7a0d27]" />}
                        </div>
                        <div className="text-[11px] text-[#5d4249] mt-0.5">
                          {p.code} &bull; {p.examGroup === "GROUP_B" ? "Group B" : "Group C"}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {hasSavedRoutine && routineState.commitments.length > 0 && (
                <Routine24HourVennDiagram
                  commitments={routineState.commitments}
                  weeklyHolidays={routineState.weeklyHolidays}
                  maxDailyHours={routineState.maxDailyHours}
                  unallocatedUsagePct={routineState.unallocatedUsagePct ?? 70}
                  editHref="/onboarding/custom-routine"
                  compact
                  title="Saved 24-Hour Routine Applied to Your Plan"
                />
              )}

              <div className="grid sm:grid-cols-3 gap-3">
                <label className="space-y-1">
                  <span className="font-bold text-[#1f1216]">Target Exam Year</span>
                  <select
                    value={targetYear}
                    onChange={(e) => setTargetYear(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#e3cfd4] bg-white"
                  >
                    <option value={2026}>2026</option>
                    <option value={2027}>2027</option>
                    <option value={2028}>2028</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-[#1f1216]">Attempt Number</span>
                  <select
                    value={attemptNumber}
                    onChange={(e) => setAttemptNumber(e.target.value as typeof attemptNumber)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#e3cfd4] bg-white"
                  >
                    <option value="FIRST">First Attempt</option>
                    <option value="SECOND">Second Attempt</option>
                    <option value="THIRD">Third Attempt</option>
                    <option value="OTHER">4th+ Attempt</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-[#1f1216]">Current Preparation Level</span>
                  <select
                    value={preparationLevel}
                    onChange={(e) => setPreparationLevel(e.target.value as PrepLevel)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#e3cfd4] bg-white"
                  >
                    <option value="BEGINNER">Beginner (Starting Fresh)</option>
                    <option value="INTERMEDIATE">Intermediate (Studied Basics)</option>
                    <option value="ADVANCED">Advanced (Focus on Mocks &amp; Speed)</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-[#1f1216]">Expected Exam Date (Optional)</span>
                  <input
                    type="date"
                    value={targetExamDate}
                    onChange={(e) => setTargetExamDate(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#e3cfd4]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-[#1f1216]">Study Plan Length (Months)</span>
                  <input
                    type="number"
                    min={1}
                    max={24}
                    value={durationMonths}
                    onChange={(e) => setDurationMonths(Math.max(1, Number(e.target.value) || 6))}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#e3cfd4]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-[#1f1216]">Main Goal Right Now</span>
                  <select
                    value={mainPreparationGoal}
                    onChange={(e) => setMainPreparationGoal(e.target.value as typeof mainPreparationGoal)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#e3cfd4] bg-white"
                  >
                    <option value="COMPLETE_SYLLABUS">Finish Full Syllabus</option>
                    <option value="IMPROVE_SCORE">Boost Accuracy &amp; Score</option>
                    <option value="REVISION">Quick Revision</option>
                    <option value="MOCK_TESTS">Mock Tests &amp; Speed</option>
                  </select>
                </label>
              </div>

              <div className="p-4 rounded-xl bg-[#fdf4f6] border border-[#ebd2d8] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-extrabold text-[#7a0d27]">
                      Choose Your Primary Goal Style
                    </div>
                    <p className="text-[11px] text-[#5d4249]">
                      We recommend the right daily hours and 5 different study plans based on your syllabus and this goal.
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-bold text-[#4a373c]">Score Goal:</span>
                    {[70, 75, 80, 85].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => {
                          setTargetAccuracyPct(pct);
                          setTargetScoreBenchmark(pct);
                        }}
                        className={`px-2.5 py-1 rounded-lg font-extrabold text-[11px] border ${
                          targetAccuracyPct === pct
                            ? "bg-[#7a0d27] text-white border-[#7a0d27]"
                            : "bg-white text-[#4a373c] border-[#e3cfd4]"
                        }`}
                      >
                        {pct}%+
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid sm:grid-cols-3 lg:grid-cols-5 gap-2">
                  {(
                    [
                      { id: "COMPLETE_SYLLABUS", label: "Finish 100% Syllabus", sub: "Steady full coverage", acc: 72, main: "COMPLETE_SYLLABUS" },
                      { id: "SCORE_80_PLUS", label: "Score 80%+ Accuracy", sub: "Extra PYQs & mocks", acc: 82, main: "IMPROVE_SCORE" },
                      { id: "BALANCED_EXAM_READY", label: "Balanced Prep", sub: "Learn + Revise + Practice", acc: 75, main: "COMPLETE_SYLLABUS" },
                      { id: "FAST_TRACK_REVISION", label: "Fast Revision", sub: "Quick recall focus", acc: 75, main: "REVISION" },
                      { id: "TOP_RANK_INTENSIVE", label: "Top Rank Push", sub: "85%+ practice intensity", acc: 85, main: "MOCK_TESTS" },
                    ] as const
                  ).map((gf) => (
                    <button
                      key={gf.id}
                      type="button"
                      onClick={() => {
                        setGoalFilter(gf.id);
                        setTargetAccuracyPct(gf.acc);
                        setTargetScoreBenchmark(gf.acc);
                        setMainPreparationGoal(gf.main);
                      }}
                      className={`p-2.5 rounded-xl border text-left transition ${
                        goalFilter === gf.id
                          ? "bg-[#7a0d27] text-white border-[#7a0d27] shadow-sm"
                          : "bg-white text-[#1f1216] border-[#e3cfd4] hover:bg-[#faf6f2]"
                      }`}
                    >
                      <div className="font-extrabold text-[11px]">{gf.label}</div>
                      <div className={`text-[10px] mt-0.5 ${goalFilter === gf.id ? "text-[#f8dce3]" : "text-[#6e5a60]"}`}>
                        {gf.sub}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-4 pt-1">
                <label className="flex items-center gap-2 font-semibold">
                  <input
                    type="checkbox"
                    checked={isConfirmedOfficialDate}
                    onChange={(e) => setIsConfirmedOfficialDate(e.target.checked)}
                  />
                  Official exam date already announced
                </label>
                <label className="flex items-center gap-2 font-semibold">
                  <input
                    type="checkbox"
                    checked={appearedPreviously}
                    onChange={(e) => setAppearedPreviously(e.target.checked)}
                  />
                  Attempted before
                </label>
                <label className="flex items-center gap-2 font-semibold">
                  <input
                    type="checkbox"
                    checked={clearedPreviousStage}
                    onChange={(e) => setClearedPreviousStage(e.target.checked)}
                  />
                  Cleared Prelims previously
                </label>
              </div>

              <div>
                <span className="font-bold text-[#1f1216]">Exam Stages &amp; Past Coverage:</span>
                <div className="flex flex-wrap gap-2 mt-1.5">
                  {["Prelims", "Mains Paper 1", "Mains Paper 2", "Physical / Typing Test"].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => toggleArrayItem(targetStages, st, setTargetStages)}
                      className={`px-3 py-1.5 rounded-lg border font-bold ${
                        targetStages.includes(st)
                          ? "bg-[#e5b339] border-[#e5b339] text-[#2b1016]"
                          : "bg-white border-[#e3cfd4] text-[#5e2937]"
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                  <select
                    value={syllabusCompletedBefore}
                    onChange={(e) => setSyllabusCompletedBefore(e.target.value as typeof syllabusCompletedBefore)}
                    className="px-3 py-1.5 rounded-lg border border-[#e3cfd4] bg-white font-semibold"
                  >
                    <option value="NO">Past Syllabus: Not Studied Yet</option>
                    <option value="PARTIALLY">Past Syllabus: Studied Partially</option>
                    <option value="YES">Past Syllabus: Studied Full Once</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: PREPARATION HISTORY */}
          {step === 3 && (
            <div className="space-y-4 text-xs">
              {hasSavedRoutine && routineState.commitments.length > 0 && (
                <Routine24HourVennDiagram
                  commitments={routineState.commitments}
                  weeklyHolidays={routineState.weeklyHolidays}
                  maxDailyHours={routineState.maxDailyHours}
                  unallocatedUsagePct={routineState.unallocatedUsagePct ?? 70}
                  editHref="/onboarding/custom-routine"
                  compact
                  title="Saved 24-Hour Routine Applied to Your Plan"
                />
              )}

              <div className="grid sm:grid-cols-3 gap-3">
                <label className="space-y-1">
                  <span className="font-bold text-[#1f1216]">When did you start preparing?</span>
                  <input
                    type="month"
                    value={prepStartMonth}
                    onChange={(e) => setPrepStartMonth(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#e3cfd4]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-[#1f1216]">Months of Focused Study So Far</span>
                  <input
                    type="number"
                    min={0}
                    max={120}
                    value={seriousMonths}
                    onChange={(e) => setSeriousMonths(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#e3cfd4]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-[#1f1216]">Previous Question Papers (PYQs)?</span>
                  <select
                    value={pyqFrequency}
                    onChange={(e) => setPyqFrequency(e.target.value as typeof pyqFrequency)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#e3cfd4] bg-white"
                  >
                    <option value="REGULARLY">Solve Regularly</option>
                    <option value="SOMETIMES">Solved Sometimes</option>
                    <option value="NEVER">Haven&apos;t Started PYQs Yet</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-[#1f1216]">Mock Tests Taken So Far</span>
                  <input
                    type="number"
                    min={0}
                    value={mocksAttemptedCount}
                    onChange={(e) => setMocksAttemptedCount(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#e3cfd4]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-[#1f1216]">Average Mock Score % (Optional)</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={averageMockScore}
                    onChange={(e) => setAverageMockScore(e.target.value)}
                    placeholder="e.g. 58 or leave blank"
                    className="w-full px-3 py-2.5 rounded-xl border border-[#e3cfd4]"
                  />
                </label>
                <div className="flex flex-col justify-center gap-2 pt-2">
                  <label className="flex items-center gap-2 font-semibold">
                    <input
                      type="checkbox"
                      checked={joinedCoaching}
                      onChange={(e) => setJoinedCoaching(e.target.checked)}
                    />
                    Attending Coaching Classes
                  </label>
                  <label className="flex items-center gap-2 font-semibold">
                    <input
                      type="checkbox"
                      checked={independentStudy}
                      onChange={(e) => setIndependentStudy(e.target.checked)}
                    />
                    Self-Study
                  </label>
                  <label className="flex items-center gap-2 font-semibold">
                    <input
                      type="checkbox"
                      checked={maintainsHandwrittenNotes}
                      onChange={(e) => setMaintainsHandwrittenNotes(e.target.checked)}
                    />
                    Make Handwritten Notes
                  </label>
                </div>
              </div>

              <div>
                <div className="font-bold text-[#1f1216] mb-2">
                  What challenges slow you down most? (Select any)
                </div>
                <div className="flex flex-wrap gap-2">
                  {PROBLEM_OPTIONS.map((prob) => (
                    <button
                      key={prob}
                      type="button"
                      onClick={() => toggleArrayItem(biggestProblems, prob, setBiggestProblems)}
                      className={`px-3 py-1.5 rounded-xl border font-semibold ${
                        biggestProblems.includes(prob)
                          ? "bg-[#7a0d27] text-white border-[#7a0d27]"
                          : "bg-white border-[#e3cfd4] text-[#4a373c]"
                      }`}
                    >
                      {prob}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: DAILY SCHEDULE SUMMARY & LINKS TO OPTION A / B */}
          {step === 4 && (
            <div className="space-y-4 text-xs">
              <div className="p-4 rounded-2xl bg-[#faf6f2] border border-[#eadcdf] flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-sm font-extrabold text-[#1f1216] flex items-center gap-2">
                    <CalendarDays className="w-4 h-4 text-[#7a0d27]" />
                    {hasSavedRoutine
                      ? `Your Saved Routine (${weeklyTotalHours.toFixed(1)} hrs/week • Avg ${avgDailyHours}h/day)`
                      : "Set Your Weekly Routine Using Option A or Option B"}
                  </div>
                  <p className="text-[#5d4249]">
                    {hasSavedRoutine
                      ? "Your sleep, meals, and daily commitments are protected. Want to change them?"
                      : "Choose your daily routine on our dedicated pages so your plan never clashes with work or sleep."}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link
                    href="/onboarding/custom-routine"
                    className="px-3.5 py-2 rounded-xl bg-white border border-[#e3cfd4] hover:border-[#7a0d27] text-[#7a0d27] font-bold"
                  >
                    Option A: Edit 24h Routine
                  </Link>
                  <Link
                    href="/onboarding/templates"
                    className="px-3.5 py-2 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white font-bold"
                  >
                    Option B: 5 Ready-Made Plans
                  </Link>
                </div>
              </div>

              {hasSavedRoutine && routineState.commitments.length > 0 && (
                <Routine24HourVennDiagram
                  commitments={routineState.commitments}
                  weeklyHolidays={routineState.weeklyHolidays}
                  maxDailyHours={routineState.maxDailyHours}
                  unallocatedUsagePct={routineState.unallocatedUsagePct ?? 70}
                  editHref="/onboarding/custom-routine"
                  compact
                  title="Saved 24-Hour Routine Applied to Your Plan"
                />
              )}

              <div className="grid sm:grid-cols-3 gap-3">
                <label className="space-y-1">
                  <span className="font-bold text-[#1f1216]">Usual Wake-up Time</span>
                  <input
                    type="time"
                    value={wakeUpTime}
                    onChange={(e) => setWakeUpTime(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#e3cfd4]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-[#1f1216]">Usual Sleep Time</span>
                  <input
                    type="time"
                    value={sleepTime}
                    onChange={(e) => setSleepTime(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#e3cfd4]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-[#1f1216]">Study Session Length</span>
                  <select
                    value={preferredSessionMinutes}
                    onChange={(e) => setPreferredSessionMinutes(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#e3cfd4] bg-white"
                  >
                    <option value={25}>25 min (Short Pomodoro)</option>
                    <option value={40}>40 min (Standard Block)</option>
                    <option value={60}>60 min (Deep Study)</option>
                    <option value={90}>90 min (Extended Block)</option>
                  </select>
                </label>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-[#1f1216]">
                    Daily Study Hours (Total: {weeklyTotalHours.toFixed(1)}h/week)
                  </span>
                  <span className="text-[#7a0d27] font-bold">Avg {avgDailyHours}h/day</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
                  {(
                    [
                      ["mon", "Mon"],
                      ["tue", "Tue"],
                      ["wed", "Wed"],
                      ["thu", "Thu"],
                      ["fri", "Fri"],
                      ["sat", "Sat"],
                      ["sun", "Sun"],
                    ] as const
                  ).map(([key, label]) => (
                    <div key={key} className="p-2 rounded-xl border border-[#eadcdf] bg-[#faf6f2] text-center space-y-1">
                      <div className="font-bold text-[#1f1216]">{label}</div>
                      <input
                        type="number"
                        min={0}
                        max={24}
                        step={0.5}
                        value={weeklyAvailability[key]}
                        onChange={(e) =>
                          setWeeklyAvailability((prev) => ({
                            ...prev,
                            [key]: Math.max(0, Math.min(24, Number(e.target.value) || 0)),
                          }))
                        }
                        className="w-full px-1 py-1 rounded border border-[#e3cfd4] bg-white text-center font-bold"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <label className="font-bold text-[#1f1216]">Best Focus Times:</label>
                {(
                  [
                    { id: "MORNING", label: "Morning" },
                    { id: "AFTERNOON", label: "Afternoon" },
                    { id: "EVENING", label: "Evening" },
                    { id: "NIGHT", label: "Night" },
                  ] as const
                ).map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() =>
                      setPreferredWindows((prev) =>
                        prev.includes(w.id)
                          ? prev.length > 1
                            ? prev.filter((x) => x !== w.id)
                            : prev
                          : [...prev, w.id]
                      )
                    }
                    className={`px-3 py-1.5 rounded-lg border font-bold ${
                      preferredWindows.includes(w.id)
                        ? "bg-[#7a0d27] text-white border-[#7a0d27]"
                        : "bg-white border-[#e3cfd4] text-[#4a373c]"
                    }`}
                  >
                    {w.label}
                  </button>
                ))}
                <select
                  value={weekendAvailability}
                  onChange={(e) => setWeekendAvailability(e.target.value as typeof weekendAvailability)}
                  className="px-3 py-1.5 rounded-lg border border-[#e3cfd4] bg-white font-semibold"
                >
                  <option value="YES">Weekends: Fully Available</option>
                  <option value="PARTIALLY">Weekends: Partially Free</option>
                  <option value="NO">Weekends: Keep Off</option>
                </select>
                <label className="flex items-center gap-1.5 font-semibold">
                  <input
                    type="checkbox"
                    checked={lighterWeekends}
                    onChange={(e) => setLighterWeekends(e.target.checked)}
                  />
                  Lighter weekends
                </label>
                <label className="flex items-center gap-1.5 font-semibold">
                  <input
                    type="checkbox"
                    checked={wantsBufferDay}
                    onChange={(e) => setWantsBufferDay(e.target.checked)}
                  />
                  Keep weekly catch-up time
                </label>
              </div>
            </div>
          )}

          {/* STEP 5: SUBJECT COMFORT */}
          {step === 5 && (
            <div className="space-y-4 text-xs">
              <div className="p-3.5 rounded-xl bg-[#faf6f2] border border-[#eadcdf] text-[#4b383d]">
                Tap how comfortable you feel with each subject. This helps us give extra study time to weak subjects first.
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                {subjects.map((sub) => {
                  const rating = subjectRatings[sub.id] ?? "AVERAGE";
                  const conf = subjectConfidence[sub.id] ?? 3;
                  return (
                    <div key={sub.id} className="p-3.5 rounded-xl border border-[#eadcdf] bg-white space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-[#1f1216]">{sub.nameEn}</span>
                        <span className="text-[11px] text-[#7a0d27] font-bold">Confidence: {conf}/5</span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                        {(
                          [
                            { val: "NOT_STARTED", label: "New" },
                            { val: "WEAK", label: "Weak" },
                            { val: "AVERAGE", label: "Okay" },
                            { val: "GOOD", label: "Strong" },
                          ] as Array<{ val: SubjectProficiencyRating; label: string }>
                        ).map((lvl) => (
                          <button
                            key={lvl.val}
                            type="button"
                            onClick={() => {
                              setSubjectRatings((prev) => ({ ...prev, [sub.id]: lvl.val }));
                              const mappedConf =
                                lvl.val === "NOT_STARTED" ? 1 : lvl.val === "WEAK" ? 2 : lvl.val === "AVERAGE" ? 3 : 5;
                              setSubjectConfidence((prev) => ({ ...prev, [sub.id]: mappedConf }));
                            }}
                            className={`py-1.5 rounded-lg border text-[11px] font-bold ${
                              rating === lvl.val
                                ? "bg-[#7a0d27] text-white border-[#7a0d27]"
                                : "bg-[#faf6f2] border-[#e3cfd4] text-[#4a373c]"
                            }`}
                          >
                            {lvl.label}
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center justify-between pt-1 border-t border-[#f3e8eb]">
                        <span className="text-[10px] font-semibold text-[#6e5a60]">
                          Confidence (1 = Low, 5 = High):
                        </span>
                        <div className="flex gap-1" data-no-translate="true">
                          {([1, 2, 3, 4, 5] as const).map((cVal) => (
                            <button
                              key={cVal}
                              type="button"
                              onClick={() =>
                                setSubjectConfidence((prev) => ({ ...prev, [sub.id]: cVal }))
                              }
                              className={`w-6 h-6 rounded-md text-[10px] font-extrabold border transition ${
                                conf === cVal
                                  ? "bg-[#e5b339] text-[#2b1016] border-[#d49a24]"
                                  : "bg-[#faf6f2] text-[#4a373c] border-[#e3cfd4]"
                              }`}
                            >
                              {cVal}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 6: STUDY MATERIAL */}
          {step === 6 && (
            <div className="space-y-4 text-xs">
              <div className="grid sm:grid-cols-2 gap-2.5">
                {(
                  [
                    ["textbooks", "Standard Textbooks (NCERT / State Board / Laxmikanth)"],
                    ["coachingNotes", "Coaching Class Notes"],
                    ["pdfs", "Digital PDF Notes"],
                    ["videos", "Video Lectures"],
                    ["onlineMocks", "Online Practice & Mock Tests"],
                    ["pyqAccess", "Previous-Year Question Papers (PYQs)"],
                    ["wantMyPrepMasterMaterial", "Include MyPrepMaster Study Notes"],
                    ["wantAiRevisionNotes", "Include Quick AI Revision Summaries"],
                    ["wantDailyCurrentAffairs", "Include Daily Current Affairs"],
                    ["wantDownloadableNotes", "Downloadable Revision Sheets"],
                  ] as const
                ).map(([key, label]) => (
                  <label
                    key={key}
                    className="p-3 rounded-xl border border-[#eadcdf] bg-[#faf6f2] flex items-center gap-2.5 font-semibold text-[#1f1216] cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(resourcesChecklist[key])}
                      onChange={(e) =>
                        setResourcesChecklist((prev) => ({ ...prev, [key]: e.target.checked }))
                      }
                    />
                    {label}
                  </label>
                ))}
              </div>

              <div className="p-4 rounded-xl border border-[#eadcdf] bg-white space-y-2.5">
                <div className="font-bold text-[#1f1216]">Add Your Own Book or Notes (Optional)</div>
                <div className="flex gap-2">
                  <input
                    value={customResourceTitle}
                    onChange={(e) => setCustomResourceTitle(e.target.value)}
                    placeholder="e.g. Lokrajya Magazine / Personal Handwritten Grammar Book"
                    className="flex-1 px-3 py-2 rounded-xl border border-[#e3cfd4]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!customResourceTitle.trim()) return;
                      setCustomResources((prev) => [
                        ...prev,
                        { title: customResourceTitle.trim(), verificationStatus: "STUDENT_ADDED_UNVERIFIED" },
                      ]);
                      setCustomResourceTitle("");
                    }}
                    className="px-4 py-2 rounded-xl bg-[#7a0d27] text-white font-bold"
                  >
                    Add
                  </button>
                </div>
                {customResources.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {customResources.map((r, i) => (
                      <span
                        key={`${r.title}-${i}`}
                        className="px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-semibold"
                      >
                        {r.title}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 7: STUDY TARGETS */}
          {step === 7 && (
            <div className="space-y-4 text-xs">
              {hasSavedRoutine && routineState.commitments.length > 0 && (
                <Routine24HourVennDiagram
                  commitments={routineState.commitments}
                  weeklyHolidays={routineState.weeklyHolidays}
                  maxDailyHours={routineState.maxDailyHours}
                  unallocatedUsagePct={routineState.unallocatedUsagePct ?? 70}
                  editHref="/onboarding/custom-routine"
                  compact
                  title="Saved 24-Hour Routine Applied to Your Plan"
                />
              )}

              <div className="grid sm:grid-cols-3 gap-3">
                <label className="space-y-1">
                  <span className="font-bold text-[#1f1216]">How Do You Learn Best?</span>
                  <select
                    value={learningStyle}
                    onChange={(e) => setLearningStyle(e.target.value as typeof learningStyle)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#e3cfd4] bg-white"
                  >
                    <option value="MIXED">Balanced (Read + Practice)</option>
                    <option value="READING">Reading Notes &amp; Books</option>
                    <option value="PRACTICE">MCQ Practice-First</option>
                    <option value="VIDEOS">Video Lessons</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-[#1f1216]">How Often Should We Schedule Revision?</span>
                  <select
                    value={revisionFrequency}
                    onChange={(e) => setRevisionFrequency(e.target.value as typeof revisionFrequency)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#e3cfd4] bg-white"
                  >
                    <option value="ADAPTIVE">Smart Spaced Revision (1–3–7–14–30d)</option>
                    <option value="DAILY">Quick Daily Review</option>
                    <option value="WEEKLY">Weekly Review</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-[#1f1216]">Daily MCQ Target</span>
                  <input
                    type="number"
                    min={5}
                    max={200}
                    value={dailyMcqTarget}
                    onChange={(e) => setDailyMcqTarget(Number(e.target.value) || 25)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#e3cfd4]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-[#1f1216]">Personal Practice Score Goal %</span>
                  <input
                    type="number"
                    min={35}
                    max={95}
                    value={targetScoreBenchmark}
                    onChange={(e) => setTargetScoreBenchmark(Number(e.target.value) || 65)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#e3cfd4]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-[#1f1216]">Study Days Per Week</span>
                  <input
                    type="number"
                    min={1}
                    max={7}
                    value={consistentDaysPerWeek}
                    onChange={(e) => setConsistentDaysPerWeek(Math.max(1, Math.min(7, Number(e.target.value) || 6)))}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#e3cfd4]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-[#1f1216]">Plan Check-In Frequency</span>
                  <select
                    value={planReviewCadence}
                    onChange={(e) => setPlanReviewCadence(e.target.value as typeof planReviewCadence)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#e3cfd4] bg-white"
                  >
                    <option value="WEEKLY">Once a Week (Sundays)</option>
                    <option value="DAILY">Daily Evening Check-in</option>
                  </select>
                </label>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="font-bold text-[#1f1216]">What Matters Most Right Now?</span>
                  <select
                    value={priorityFocus}
                    onChange={(e) => setPriorityFocus(e.target.value as typeof priorityFocus)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#e3cfd4] bg-white"
                  >
                    <option value="BALANCED">Balanced (Learn + Revise + Practice)</option>
                    <option value="SYLLABUS_COMPLETION">Finish New Chapters First</option>
                    <option value="REVISION">Strengthen Weak Topics &amp; Revise</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-[#1f1216]">Weekly Rest Time &amp; Daily Reminder</span>
                  <div className="flex gap-2">
                    <input
                      value={preferredRestDay}
                      onChange={(e) => setPreferredRestDay(e.target.value)}
                      className="flex-1 px-3 py-2.5 rounded-xl border border-[#e3cfd4]"
                    />
                    <input
                      type="time"
                      value={reminderTime}
                      onChange={(e) => setReminderTime(e.target.value)}
                      className="px-3 py-2.5 rounded-xl border border-[#e3cfd4]"
                    />
                  </div>
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-[#1f1216]">What usually disrupts your study?</span>
                  <input
                    value={missSessionCause}
                    onChange={(e) => setMissSessionCause(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#e3cfd4]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-[#1f1216]">Your Goal / Motivation</span>
                  <input
                    value={whyExamSelected}
                    onChange={(e) => setWhyExamSelected(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#e3cfd4]"
                  />
                </label>
              </div>

              <div className="flex flex-wrap gap-4 pt-1 font-semibold">
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={wantsDailyQuizzes} onChange={(e) => setWantsDailyQuizzes(e.target.checked)} />
                  Daily Practice Quizzes
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={wantsWeeklyMockTests} onChange={(e) => setWantsWeeklyMockTests(e.target.checked)} />
                  Weekly Mock Tests
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={wantsAiExplanations} onChange={(e) => setWantsAiExplanations(e.target.checked)} />
                  Easy AI Explanations
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={remindersEnabled} onChange={(e) => setRemindersEnabled(e.target.checked)} />
                  Daily Study Reminders
                </label>
              </div>
            </div>
          )}

          {/* STEP 8: DIAGNOSTIC & 5-PLAN BLUEPRINT */}
          {step === 8 && (
            <div className="space-y-5 text-xs">
              {!draftPlan ? (
                <>
                  <div className="p-4 rounded-xl bg-[#faf6f2] border border-[#eadcdf] space-y-1">
                    <div className="font-extrabold text-[#7a0d27] flex items-center gap-1.5 text-sm">
                      <ClipboardCheck className="w-4 h-4" />
                      Quick 12-Question Baseline Check (Optional)
                    </div>
                    <p className="text-[#4a373c]">
                      Answer a few quick questions so we can spot weak topics accurately, or skip straight to compare your 5 personalized study plans.
                    </p>
                  </div>

                  {diagQuestions.length === 0 ? (
                    <button
                      type="button"
                      onClick={loadDiagnosticQuestions}
                      className="px-4 py-2 rounded-xl bg-[#7a0d27] text-white font-bold"
                    >
                      Load Quick Questions
                    </button>
                  ) : (
                    <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                      {diagQuestions.map((dq, idx) => (
                        <div key={dq.id} className="p-4 rounded-xl border border-[#eadcdf] bg-white space-y-2">
                          <div className="flex items-center justify-between text-[11px] font-bold text-[#7a0d27]">
                            <span>{dq.subjectName}</span>
                            <span>{dq.difficulty}</span>
                          </div>
                          <div className="font-bold text-[#1f1216]">
                            Q{idx + 1}. {preferredLanguage === "MR" || appLang === "MR" ? dq.textMr : dq.textEn}
                          </div>
                          <div className="grid sm:grid-cols-2 gap-1.5">
                            {dq.options.map((opt) => (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => setDiagAnswers((prev) => ({ ...prev, [dq.id]: opt.id }))}
                                className={`text-left px-3 py-2 rounded-lg border transition ${
                                  diagAnswers[dq.id] === opt.id
                                    ? "bg-[#7a0d27] text-white border-[#7a0d27] font-bold"
                                    : "bg-[#faf6f2] border-[#e3cfd4] text-[#3f2a30]"
                                }`}
                              >
                                {preferredLanguage === "MR" || appLang === "MR" ? opt.textMr : opt.textEn}
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-wrap justify-between gap-2">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={previewCuratedPlansWithoutDiagnostic}
                      className="px-4 py-2.5 rounded-xl border border-[#e3cfd4] bg-[#faf6f2] hover:bg-white text-[#7a0d27] font-bold"
                    >
                      Skip Check &amp; Show 5 Plans →
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={submitDiagnosticAndPreview}
                      className="px-5 py-2.5 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white font-extrabold flex items-center gap-2"
                    >
                      <Layers className="w-4 h-4" />
                      {saving ? "Calculating Your Best Plans..." : "Check Score & Preview 5 Plans"}
                    </button>
                  </div>
                </>
              ) : (
                <div className="space-y-4">
                  {assessmentResult && (
                    <div className="p-4 rounded-xl bg-[#faf6f2] border border-[#eadcdf] space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="font-extrabold text-[#7a0d27] text-sm">
                          Baseline Check Score: {assessmentResult.accuracyPct}% ({assessmentResult.correctAnswers}/
                          {assessmentResult.totalQuestions} Correct)
                        </div>
                      </div>
                      <div className="grid sm:grid-cols-2 gap-2">
                        {assessmentResult.subjectBreakdown.map((sb) => (
                          <div key={sb.subjectId} className="p-2.5 rounded-lg bg-white border border-[#eadcdf]">
                            <div className="font-bold text-[#1f1216]">
                              {sb.subjectName}: {sb.accuracyPct}% ({sb.correct}/{sb.total})
                            </div>
                            <div className="text-[11px] text-[#7a0d27]">{sb.confidenceGapNote}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {goalAnalysis && (
                    <div className="p-4 rounded-xl bg-gradient-to-br from-[#7a0d27] to-[#4c0717] text-white space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#f8d77d]">
                            Our Study Time Recommendation
                          </div>
                          <div className="text-sm font-extrabold mt-0.5">{goalAnalysis.analysisHeadline}</div>
                        </div>
                        <span className="px-3 py-1 rounded-lg bg-[#e5b339] text-[#2b1016] font-extrabold">
                          Recommended: {goalAnalysis.systemRecommendedDailyHours}h/day ({goalAnalysis.recommendedDurationMonths} mo)
                        </span>
                      </div>
                      <ul className="space-y-1 text-[11px] text-[#f7e7eb] list-disc pl-4">
                        {goalAnalysis.analysisReasons.map((reason) => (
                          <li key={reason}>{reason}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {planOptions.length > 0 && (
                    <div className="space-y-2.5">
                      <div className="font-extrabold text-[#1f1216] text-sm">
                        Pick the Plan That Fits You Best ({planOptions.length} Options)
                      </div>
                      <div className="grid md:grid-cols-2 gap-3">
                        {planOptions.map((opt) => {
                          const isSelected = selectedPlanOptionKey === opt.optionKey;
                          return (
                            <button
                              key={opt.optionKey}
                              type="button"
                              onClick={() => {
                                setSelectedPlanOptionKey(opt.optionKey);
                                setDraftPlan(opt.plan);
                                setSessionsCount(opt.sessionsCount);
                              }}
                              className={`p-4 rounded-xl border-2 text-left transition space-y-2 ${
                                isSelected
                                  ? "border-[#7a0d27] bg-[#fdf4f6] shadow-sm"
                                  : "border-[#eadcdf] bg-white hover:border-[#cda3ae]"
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <span
                                    className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                                      isSelected ? "bg-[#7a0d27] text-white" : "bg-[#f3e6e9] text-[#7a0d27]"
                                    }`}
                                  >
                                    {opt.badge}
                                  </span>
                                  <div className="font-extrabold text-[#1f1216] text-sm mt-1">
                                    {opt.title}
                                  </div>
                                </div>
                                {isSelected && <CheckCircle2 className="w-5 h-5 text-[#7a0d27] shrink-0" />}
                              </div>
                              <p className="text-[11px] text-[#4a373c] leading-relaxed">{opt.tagline}</p>
                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[10px] pt-1">
                                <div className="p-1.5 rounded-lg bg-white border border-[#eadcdf]">
                                  <div className="text-[#6e5a60]">Daily</div>
                                  <div className="font-extrabold text-[#7a0d27]">
                                    {opt.recommendedDailyHours}h ({opt.weeklyHours}h/wk)
                                  </div>
                                </div>
                                <div className="p-1.5 rounded-lg bg-white border border-[#eadcdf]">
                                  <div className="text-[#6e5a60]">Finishes</div>
                                  <div className="font-extrabold text-[#1f1216]">
                                    {opt.estimatedCompletionDate ?? `${opt.recommendedDurationMonths} mo`}
                                  </div>
                                </div>
                                <div className="p-1.5 rounded-lg bg-white border border-[#eadcdf]">
                                  <div className="text-[#6e5a60]">MCQs/day</div>
                                  <div className="font-extrabold text-[#1f1216]">{opt.dailyMcqTarget}</div>
                                </div>
                                <div className="p-1.5 rounded-lg bg-white border border-[#eadcdf]">
                                  <div className="text-[#6e5a60]">Mocks/wk</div>
                                  <div className="font-extrabold text-[#1f1216]">{opt.weeklyMockCount}</div>
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <FeasibilityBreakdownPanel
                    breakdown={draftPlan.timeBreakdown}
                    feasibility={draftPlan.feasibilityReport}
                  />

                  {draftPlan.architectReport && (
                    <div className="p-4 rounded-xl bg-[#fdf4f6] border border-[#ebd2d8] space-y-2.5">
                      <div className="font-extrabold text-[#7a0d27] text-sm flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4" />
                        Selected Plan Preview: {draftPlan.planTitle || "Your Study Plan"} ({sessionsCount} sessions)
                      </div>
                      <p className="text-[#4b232d]">{draftPlan.architectReport.plan1CourseRoadmap.feasibilityNote}</p>
                      <div className="p-3 rounded-lg bg-white border border-[#eadcdf] space-y-1.5">
                        <div className="font-bold text-[#1f1216] flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-[#7a0d27]" /> Sample Daily Schedule Slots:
                        </div>
                        <div className="grid sm:grid-cols-2 gap-2">
                          {draftPlan.architectReport.plan5DailyTemplate.map((sl) => (
                            <div key={sl.timeSlot} className="text-[11px] p-2 rounded bg-[#faf6f2] border border-[#eadcdf]">
                              <strong className="text-[#7a0d27]">{sl.timeSlot}:</strong> {sl.blockTitle} ({sl.minutes}m)
                            </div>
                          ))}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-2 text-[11px]">
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                        <span>{draftPlan.architectReport.honestFeedbackSummary}</span>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Footer Navigation */}
          <div className="pt-4 border-t border-[#f1e5e8] flex items-center justify-between gap-3">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => {
                  setDraftPlan(null);
                  setStep((s) => s - 1);
                }}
                className="px-4 py-2.5 rounded-xl border border-[#e3cfd4] text-[#5e2937] text-xs font-bold flex items-center gap-1.5"
              >
                <ArrowLeft className="w-4 h-4" /> Previous Step
              </button>
            ) : (
              <Link
                href="/onboarding"
                className="px-4 py-2.5 rounded-xl border border-[#e3cfd4] text-[#5e2937] text-xs font-bold flex items-center gap-1.5"
              >
                <ArrowLeft className="w-4 h-4" /> Back to Method Choice
              </Link>
            )}

            {step < 8 ? (
              <button
                type="button"
                onClick={() => {
                  const next = step + 1;
                  setStep(next);
                  if (next === 8 && diagQuestions.length === 0) {
                    loadDiagnosticQuestions();
                  }
                }}
                className="px-5 py-2.5 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white text-xs font-extrabold flex items-center gap-1.5"
              >
                Next Step <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              draftPlan && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={confirmAndSave}
                  className="px-6 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-extrabold flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {saving ? "Activating Plan..." : "Activate My Study Plan"}
                </button>
              )
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
