"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  Flame,
  Sparkles,
  Target,
  TrendingUp,
  AlertTriangle,
  ArrowRight,
  Lock,
  PieChart,
  RefreshCw,
} from "lucide-react";
import { StudentShell } from "@/components/layout/StudentShell";
import { Badge } from "@/components/ui/Badge";
import { DashboardFreeChatbotCard } from "@/components/chat/FreeChatbotWidget";
import { MPSC_ALL_11_SUBJECTS } from "@/lib/content/mpsc-master-subjects";
import {
  PRELIMS_VERIFIED_TAGGED_TOTAL,
  PRELIMS_WEIGHTAGE_2023_2025,
} from "@/lib/content/mpsc-weightage-analysis";
import { useAppStore } from "@/stores/app-store";
import { formatMinutes } from "@/lib/utils/format";
import { getIstDateKey } from "@/lib/utils/ist-time";
import { formatHm12h, formatTimeSlotRange, getFriendlyCategory } from "@/lib/utils/routine-ui";
import { StudyHistoryOverviewCard } from "@/components/planner/StudyHistoryOverviewCard";
import {
  computeElapsedTimerSeconds,
  formatElapsedClock,
  launchGlobalStudyTimer,
  notifyStudyHistoryUpdated,
  readGlobalStudyTimer,
  STUDY_HISTORY_SYNC_EVENT,
  syncGlobalStudyTimerFromServerEntry,
  TIMER_SYNC_EVENT,
  type StoredFocusTimerState,
} from "@/lib/utils/timer";
import { enqueueOfflineAction } from "@/lib/offline/sync";
import { hasPlanFeature } from "@/lib/permissions/entitlements";
import {
  Routine24HourBuilder,
  type RoutineBuilderState,
} from "@/components/planner/Routine24HourBuilder";
import { Routine24HourPieChart } from "@/components/planner/Routine24HourPieChart";
import { DailyStudyTaskPlanner } from "@/components/planner/DailyStudyTaskPlanner";
import type { StudentCommandCentrePayload } from "@/services/command-centre.service";
import type { EveningCheckin, PlanProposal, StudySession, UserGoal } from "@/types/domain";

interface AnalyticsData {
  syllabus: {
    totalTopics: number;
    completedTopics: number;
    inProgressTopics: number;
    pendingTopics: number;
    coveragePct: number;
    subjectProgress: Array<{
      subjectId: string;
      nameEn: string;
      nameMr: string;
      color: string;
      totalTopics: number;
      completedTopics: number;
      progressPct: number;
    }>;
  };
  study: {
    totalStudyHours: number;
    weeklyStudyHours: number;
    wmpd: number;
    streakDays: number;
    weeklyHoursChart: Array<{ date: string; label: string; hours: number }>;
  };
  tests: {
    totalTests: number;
    averageAccuracy: number;
    averageScorePct: number;
    scoreTrend: Array<{ attemptId: string; label: string; score: number; maxScore: number; accuracy: number }>;
  };
  revisions: {
    dueTodayCount: number;
    overdueCount: number;
    consistencyPct: number;
  };
  weakTopics: Array<{ topicId: string; titleEn: string; subjectName: string; reason: string }>;
  readiness: {
    score: number;
    formulaVersion: string;
    formula: string;
    evidenceVolume: number;
    isLowSample: boolean;
    uncertaintyNote: string;
    disclaimer: string;
  };
}

export default function DashboardPage() {
  const { user, lang } = useAppStore();
  const canTimer = user ? hasPlanFeature(user, "STUDY_TIMER") : false;
  const canRecovery = user ? hasPlanFeature(user, "ADAPTIVE_RECOVERY") : false;
  const canAiCoach = user ? hasPlanFeature(user, "AI_COACH") : false;
  const canProAnalytics = user ? hasPlanFeature(user, "ADVANCED_ANALYTICS") : false;
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [commandCentre, setCommandCentre] = useState<StudentCommandCentrePayload | null>(null);
  const [goal, setGoal] = useState<UserGoal | null>(null);
  const [todaySessions, setTodaySessions] = useState<StudySession[]>([]);
  const [missedCount, setMissedCount] = useState(0);
  const [pendingProposals, setPendingProposals] = useState<PlanProposal[]>([]);
  const [todayCheckin, setTodayCheckin] = useState<EveningCheckin | null>(null);
  const [energyLevel, setEnergyLevel] = useState<1 | 2 | 3 | 4 | 5>(4);
  const [blocker, setBlocker] = useState("");
  const [coachTips, setCoachTips] = useState<string[]>([]);
  const [actionMsg, setActionMsg] = useState("");
  const [syncingPlan, setSyncingPlan] = useState(false);
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [routineExpanded, setRoutineExpanded] = useState(false);
  const [historyExpanded, setHistoryExpanded] = useState(false);
  const [liveTimer, setLiveTimer] = useState<StoredFocusTimerState | null>(null);
  const [liveTimerSec, setLiveTimerSec] = useState(0);
  const [routineModalOpen, setRoutineModalOpen] = useState(false);
  const [routineLoading, setRoutineLoading] = useState(false);
  const [routineSaving, setRoutineSaving] = useState(false);
  const [routineError, setRoutineError] = useState("");
  const [routineModalState, setRoutineModalState] = useState<RoutineBuilderState>({
    commitments: [],
    weeklyHolidays: [],
    unavailableDates: [],
    preferredSessionMinutes: 45,
    breakMinutes: 10,
    maxDailyHours: 24,
    unallocatedUsagePct: 70,
  });

  async function openRoutineEditorModal() {
    setRoutineModalOpen(true);
    setRoutineError("");
    setRoutineLoading(true);
    try {
      const res = await fetch("/api/availability", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        const avail = data.availability;
        setRoutineModalState({
          commitments: data.commitments || [],
          weeklyHolidays: avail?.weeklyHolidays || [],
          unavailableDates: avail?.unavailableDates || [],
          preferredSessionMinutes: avail?.preferredSessionMinutes || 45,
          breakMinutes: avail?.breakMinutes || 10,
          maxDailyHours: avail?.maxDailyHours || 24,
          unallocatedUsagePct: avail?.unallocatedUsagePct ?? 70,
        });
      }
    } catch {
      setRoutineError("Could not load your saved 24-hour routine. Try refreshing.");
    } finally {
      setRoutineLoading(false);
    }
  }

  async function saveDashboardRoutine() {
    setRoutineSaving(true);
    setRoutineError("");
    try {
      const res = await fetch("/api/availability", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...routineModalState,
          recalculatePlan: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setRoutineError(data.error || "Please resolve overlapping times before saving.");
        setRoutineSaving(false);
        return;
      }
      setRoutineModalOpen(false);
      const updatedWeeklyHrs = Object.values(
        (data.routineSummary as Record<string, { cappedStudyHours?: number }> | undefined) || {}
      )
        .reduce((acc, d) => acc + (d?.cappedStudyHours || 0), 0)
        .toFixed(1);
      setActionMsg(
        `Saved your 24-hour routine (${updatedWeeklyHrs}h/week) and updated your dashboard & daily study timetable.`
      );
      await loadDashboard();
    } catch {
      setRoutineError("Failed to save routine. Please try again.");
    } finally {
      setRoutineSaving(false);
    }
  }

  async function loadDashboard() {
    const [progRes, planRes, goalRes] = await Promise.all([
      fetch("/api/progress", { cache: "no-store" }),
      fetch("/api/plans", { cache: "no-store" }),
      fetch("/api/goals", { cache: "no-store" }),
    ]);
    if (progRes.ok) {
      const p = await progRes.json();
      setAnalytics(p.analytics);
      if (p.commandCentre) setCommandCentre(p.commandCentre);
    }
    if (planRes.ok) {
      const pl = await planRes.json();
      setTodaySessions(pl.todaySessions || []);
      setMissedCount(pl.missedCount || 0);
      setPendingProposals(pl.pendingProposals || []);
      setTodayCheckin(pl.todayCheckin || null);
    }
    if (goalRes.ok) {
      const g = await goalRes.json();
      setGoal(g.activeGoal);
    }
  }

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/progress", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)),
      fetch("/api/plans", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)),
      fetch("/api/goals", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)),
      fetch("/api/timesheet", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([p, pl, g, ts]) => {
        if (!active) return;
        if (p) {
          setAnalytics(p.analytics);
          if (p.commandCentre) setCommandCentre(p.commandCentre);
        }
        if (pl) {
          setTodaySessions(pl.todaySessions || []);
          setMissedCount(pl.missedCount || 0);
          setPendingProposals(pl.pendingProposals || []);
          setTodayCheckin(pl.todayCheckin || null);
        }
        if (g) setGoal(g.activeGoal);
        if (ts?.timesheet) {
          syncGlobalStudyTimerFromServerEntry(ts.timesheet.activeTimerEntry ?? ts.timesheet.activeRunningEntry);
        }
      })
      .finally(() => {
        if (active) setDashboardLoading(false);
      });
    function syncLiveTimer() {
      const cur = readGlobalStudyTimer();
      setLiveTimer(cur);
      setLiveTimerSec(computeElapsedTimerSeconds(cur));
    }
    function handleHistoryRefresh() {
      syncLiveTimer();
      void loadDashboard();
    }
    Promise.resolve().then(syncLiveTimer);
    const interval = window.setInterval(syncLiveTimer, 1000);
    window.addEventListener(TIMER_SYNC_EVENT, syncLiveTimer);
    window.addEventListener("storage", syncLiveTimer);
    window.addEventListener(STUDY_HISTORY_SYNC_EVENT, handleHistoryRefresh);
    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener(TIMER_SYNC_EVENT, syncLiveTimer);
      window.removeEventListener("storage", syncLiveTimer);
      window.removeEventListener(STUDY_HISTORY_SYNC_EVENT, handleHistoryRefresh);
    };
  }, []);

  async function toggleSessionDone(s: StudySession) {
    const nextStatus = s.status === "COMPLETED" ? "PENDING" : "COMPLETED";
    const payload = {
      sessionId: s.id,
      status: nextStatus,
      actualMinutes: nextStatus === "COMPLETED" ? s.scheduledMinutes : 0,
    };

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      enqueueOfflineAction({
        endpoint: "/api/sessions",
        method: "PATCH",
        body: payload,
        label: `Session: ${s.title}`,
      });
      setTodaySessions((prev) =>
        prev.map((x) => (x.id === s.id ? { ...x, status: nextStatus } : x))
      );
      setActionMsg("Saved offline — will sync automatically when online.");
      return;
    }

    const prevSessions = todaySessions;
    setTodaySessions((prev) =>
      prev.map((x) => (x.id === s.id ? { ...x, status: nextStatus } : x))
    );
    try {
      const res = await fetch("/api/sessions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        setTodaySessions(prevSessions);
        setActionMsg("Could not update study session — reverted cleanly.");
        return;
      }
      notifyStudyHistoryUpdated();
      loadDashboard();
    } catch {
      setTodaySessions(prevSessions);
      setActionMsg("Network error updating session — reverted cleanly.");
    }
  }

  async function resolveProposal(proposalId: string, decision: "APPROVED" | "DECLINED") {
    const res = await fetch("/api/plans", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "resolve-proposal", proposalId, decision }),
    });
    if (res.ok) {
      const d = await res.json();
      setActionMsg(d.message || "Proposal updated.");
      notifyStudyHistoryUpdated();
      loadDashboard();
    }
  }

  async function syncStudyPlanFromOverview() {
    setSyncingPlan(true);
    setActionMsg("");
    try {
      const res = await fetch("/api/plans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "sync-progress", rescheduleMissed: false }),
      });
      const d = await res.json().catch(() => null);
      if (res.ok) {
        setActionMsg(
          d?.message ||
            "Synchronized Overview study progress & history with My Study Plan."
        );
        notifyStudyHistoryUpdated();
        await loadDashboard();
      } else {
        setActionMsg(d?.error || "Could not sync My Study Plan.");
      }
    } finally {
      setSyncingPlan(false);
    }
  }

  async function submitCheckin(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/plans", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "evening-checkin", energyLevel, blocker }),
    });
    if (res.ok) {
      const d = await res.json();
      setTodayCheckin(d.checkin);
      setActionMsg("Evening check-in saved!");
      loadDashboard();
    }
  }

  async function loadAiCoach() {
    const res = await fetch("/api/ai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "COACH", proposePlanChange: true }),
    });
    if (res.ok) {
      const d = await res.json();
      setCoachTips(d.recommendations || []);
      if (d.proposal) loadDashboard();
    }
  }

  return (
    <StudentShell>
      <div className="space-y-6">
        {/* A. Clean Greeting Banner */}
        <div className="bg-gradient-to-r from-[#5a081c] via-[#7a0d27] to-[#490616] rounded-2xl p-5 sm:p-6 text-white shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-400 text-[#102616] text-[11px] font-extrabold uppercase tracking-wider">
                {commandCentre?.fiveQuestions.paceStatus || "On track"}
              </span>
              <Badge tone="gold" className="bg-[#e5b339] text-[#2b1016] border-[#f0c966] font-bold">
                {goal ? `${commandCentre?.fiveQuestions.targetYear || new Date().getFullYear()} target • ` : ""}
                {commandCentre?.fiveQuestions.targetExamLabel ||
                  (goal
                    ? goal.examGroup === "GROUP_C"
                      ? "MPSC Group C"
                      : goal.examGroup === "BOTH"
                      ? "Group B & C Combined"
                      : "MPSC STI (Group B)"
                    : "Select Exam Goal")}
              </Badge>
              {goal?.preparationLevel && (
                <span className="px-2.5 py-0.5 rounded-full bg-white/15 text-white text-[11px] font-semibold">
                  {goal.preparationLevel}
                </span>
              )}
            </div>
            <h1 className="text-xl sm:text-2xl font-bold">
              {lang === "MR" ? (
                <>
                  <span>स्वागत आहे, </span>
                  <span data-no-translate="true">{user?.fullName || "Aspirant"}</span>
                </>
              ) : lang === "HI" ? (
                <>
                  <span>वापसी पर स्वागत है, </span>
                  <span data-no-translate="true">{user?.fullName || "Aspirant"}</span>
                </>
              ) : (
                <>
                  <span>Welcome back, </span>
                  <span data-no-translate="true">{user?.fullName || "Aspirant"}</span>
                </>
              )}
            </h1>
            <p className="text-xs text-[#f6dce2]">
              {commandCentre?.fiveQuestions.targetPostLabel || "Configure your target exam in Onboarding"} &bull;{" "}
              {goal
                ? `Daily Goal: ${goal.dailyHours} hrs/day • ${goal.durationMonths} months`
                : "Set up your weekly routine to personalize your schedule."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/today"
              className="px-4 py-2 rounded-xl bg-[#e5b339] hover:bg-[#d49a24] text-[#2b1016] text-xs font-extrabold flex items-center gap-1.5 transition"
            >
              <Target className="w-4 h-4" /> Open Today&apos;s Study
            </Link>
            <button
              type="button"
              onClick={openRoutineEditorModal}
              className="px-4 py-2 rounded-xl bg-white text-[#7a0d27] hover:bg-[#fdf2f4] text-xs font-bold flex items-center gap-1.5 transition"
            >
              <CalendarDays className="w-4 h-4" /> Edit 24h Routine
            </button>
            <Link
              href="/timesheet"
              className="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <Clock className="w-4 h-4" /> Daily Timesheet &amp; IST
            </Link>
            <Link
              href="/weightage"
              className="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <PieChart className="w-4 h-4" /> Exam Weightage (10-Yr)
            </Link>
            {canTimer && (
              <Link
                href="/calendar"
                className="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold flex items-center gap-1.5 transition"
              >
                <Clock className="w-4 h-4" /> Study Timer
              </Link>
            )}
          </div>
        </div>

        {/* Active Live/Paused Task Sync Banner */}
        {liveTimer && (liveTimer.running || liveTimerSec > 0) && (
          <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-800 to-emerald-700 text-white shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="space-y-0.5 min-w-0">
              <div className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-100">
                <span
                  className={`w-2 h-2 rounded-full ${
                    liveTimer.running ? "bg-amber-300 animate-ping" : "bg-amber-200"
                  }`}
                />
                {liveTimer.running ? "Live Active Study Task" : "Paused Study Timer"} &bull; Synced Across Today&apos;s Study, Calendar &amp; IST Timesheet
              </div>
              <div className="text-sm sm:text-base font-extrabold truncate">
                {liveTimer.title}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <span className="px-3 py-1.5 rounded-xl bg-black/25 font-mono text-base font-extrabold tabular-nums">
                {formatElapsedClock(liveTimerSec)}
              </span>
              <Link
                href="/today"
                className="px-3 py-1.5 rounded-xl bg-white text-emerald-900 hover:bg-emerald-50 text-xs font-extrabold"
              >
                Today&apos;s Tasks
              </Link>
              <Link
                href="/calendar"
                className="px-3 py-1.5 rounded-xl bg-[#e5b339] hover:bg-[#d49a24] text-[#2b1016] text-xs font-extrabold"
              >
                Calendar Timer
              </Link>
              <Link
                href="/timesheet"
                className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold"
              >
                IST Timesheet
              </Link>
            </div>
          </div>
        )}

        {/* Loading Skeleton while hydrating dashboard state */}
        {dashboardLoading && !commandCentre && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse" aria-busy="true">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-24 rounded-2xl bg-white border border-[#eadcdf]" />
            ))}
          </div>
        )}

        {/* B. 4 Unified Key Metrics Connected to Today, History, Syllabus & My Study Plan */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Link
            href="/today"
            className="bg-white rounded-2xl border border-[#eadcdf] hover:border-[#7a0d27]/40 p-4 shadow-xs transition space-y-1.5"
          >
            <div className="flex items-center justify-between text-xs text-[#5d4249] font-semibold">
              <span>Today&apos;s Progress</span>
              <span className="w-7 h-7 rounded-lg bg-[#fdf2f4] text-[#7a0d27] flex items-center justify-center">
                <CheckCircle2 className="w-4 h-4" />
              </span>
            </div>
            <div className="text-2xl font-extrabold text-[#1f1216]">
              {commandCentre?.fiveQuestions.tasksCompletedCount ?? 0}/
              {commandCentre?.fiveQuestions.tasksTotalCount ?? todaySessions.length}
              <span className="text-xs font-bold text-[#7a0d27] ml-1.5">
                ({commandCentre?.fiveQuestions.tasksCompletionPct ?? 0}%)
              </span>
            </div>
            <div className="text-[11px] text-[#6e5a60]">
              {commandCentre?.fiveQuestions.tasksInProgressCount ?? 0} in progress &bull;{" "}
              {commandCentre?.fiveQuestions.tasksPendingCount ?? 0} pending
            </div>
          </Link>

          <a
            href="#study-history"
            className="bg-white rounded-2xl border border-[#eadcdf] hover:border-[#7a0d27]/40 p-4 shadow-xs transition space-y-1.5"
          >
            <div className="flex items-center justify-between text-xs text-[#5d4249] font-semibold">
              <span>Actual Study Hours</span>
              <span className="w-7 h-7 rounded-lg bg-[#fdf2f4] text-[#7a0d27] flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </span>
            </div>
            <div className="text-2xl font-extrabold text-[#7a0d27]">
              {formatMinutes(commandCentre?.fiveQuestions.studyTimeTodayMinutes ?? 0)}
              <span className="text-xs font-semibold text-[#6e5a60] ml-1.5">today</span>
            </div>
            <div className="text-[11px] text-[#6e5a60]">
              {commandCentre?.studySummary?.totalStudyHoursTillDate ?? analytics?.study.totalStudyHours ?? 0}h total &bull;{" "}
              {commandCentre?.studySummary?.activeStudyDaysCount ?? 0} active days
            </div>
          </a>

          <Link
            href="/my-plan"
            className="bg-white rounded-2xl border border-[#eadcdf] hover:border-[#7a0d27]/40 p-4 shadow-xs transition space-y-1.5"
          >
            <div className="flex items-center justify-between text-xs text-[#5d4249] font-semibold">
              <span>My Study Plan v{commandCentre?.planOverview.planVersion ?? 1}</span>
              <span className="w-7 h-7 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
                <CalendarDays className="w-4 h-4" />
              </span>
            </div>
            <div className="text-2xl font-extrabold text-[#1f1216]">
              {commandCentre?.planOverview.planAdherencePct ?? 0}% pace
            </div>
            <div className="text-[11px] text-[#6e5a60] truncate">
              {commandCentre?.planOverview.estimatedRemainingHours ?? commandCentre?.availabilityOverview?.remainingHours ?? 0}h left &bull; Finish{" "}
              {commandCentre?.planOverview.estimatedCompletionDate || "TBD"}
            </div>
          </Link>

          <Link
            href="/syllabus"
            className="bg-white rounded-2xl border border-[#eadcdf] hover:border-[#7a0d27]/40 p-4 shadow-xs transition space-y-1.5"
          >
            <div className="flex items-center justify-between text-xs text-[#5d4249] font-semibold">
              <span>Syllabus &amp; Accuracy</span>
              <span className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <Flame className="w-4 h-4" />
              </span>
            </div>
            <div className="text-2xl font-extrabold text-[#1f1216]">
              {commandCentre?.fiveQuestions.preparationProgressPct ?? analytics?.syllabus.coveragePct ?? 0}%
            </div>
            <div className="h-1.5 rounded-full bg-[#f3e8eb] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#7a0d27]"
                style={{ width: `${commandCentre?.fiveQuestions.preparationProgressPct ?? analytics?.syllabus.coveragePct ?? 0}%` }}
              />
            </div>
            <div className="text-[11px] text-[#6e5a60]">
              {analytics?.syllabus.completedTopics ?? 0}/{analytics?.syllabus.totalTopics ?? 0} mastered &bull;{" "}
              {commandCentre?.fiveQuestions.practiceAccuracyPct ?? analytics?.tests.averageAccuracy ?? 0}% acc &bull;{" "}
              {commandCentre?.fiveQuestions.studyStreakDays ?? analytics?.study.streakDays ?? 0}d streak
            </div>
          </Link>
        </div>

        {/* B1. Top Priority Next Recommended Task & Quick Study Timer */}
        {commandCentre && (
          <div className="p-4 sm:p-5 rounded-2xl bg-amber-50/80 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-amber-900">
                Next Recommended Action
              </div>
              <div className="text-sm sm:text-base font-extrabold text-[#1f1216] truncate">
                {commandCentre.fiveQuestions.nextTaskMinutes > 0
                  ? `${commandCentre.fiveQuestions.nextTaskSubject} — ${commandCentre.fiveQuestions.nextTaskTitle}`
                  : "Add a study topic for today to begin"}
              </div>
              <p className="text-xs text-amber-950">
                {commandCentre.fiveQuestions.nextTaskMinutes > 0 ? (
                  <>
                    Planned: {commandCentre.fiveQuestions.nextTaskMinutes} min &bull; Daily MCQs:{" "}
                    {commandCentre.fiveQuestions.mcqsTodayCount}/{commandCentre.fiveQuestions.dailyMcqTarget} &bull; Due Revisions:{" "}
                    {commandCentre.fiveQuestions.dueRevisionsCount}
                  </>
                ) : (
                  "Open Today's Study to create custom topics or apply MyPrepMaster suggestions."
                )}
              </p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <Link
                href="/today"
                className="px-4 py-2 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white text-xs font-extrabold"
              >
                {commandCentre.fiveQuestions.nextTaskMinutes > 0 ? "Go to Today's Task →" : "Add Study Task →"}
              </Link>
              {canTimer && commandCentre.fiveQuestions.nextTaskMinutes > 0 && (
                <button
                  type="button"
                  onClick={async () => {
                    let startedEntryId: string | undefined;
                    try {
                      const tsRes = await fetch("/api/timesheet", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          action: "start",
                          taskTitle: `${commandCentre.fiveQuestions.nextTaskSubject}: ${commandCentre.fiveQuestions.nextTaskTitle}`,
                          category: "STUDY_LEARNING",
                          sourceType: "STUDY_PLAN",
                          plannedMinutes: commandCentre.fiveQuestions.nextTaskMinutes,
                          date: getIstDateKey(),
                        }),
                      });
                      if (tsRes.ok) {
                        const tsJson = await tsRes.json().catch(() => null);
                        startedEntryId = tsJson?.startedEntry?.id;
                      }
                    } catch {
                      // Non-blocking fallback
                    }
                    launchGlobalStudyTimer({
                      title: commandCentre.fiveQuestions.nextTaskTitle,
                      chapterLabel: commandCentre.fiveQuestions.nextTaskSubject,
                      timesheetEntryId: startedEntryId,
                      plannedMinutes: commandCentre.fiveQuestions.nextTaskMinutes,
                    });
                    notifyStudyHistoryUpdated();
                    setActionMsg(
                      `Focus timer started for "${commandCentre.fiveQuestions.nextTaskTitle}" — synced to IST Timesheet, Calendar & Overview!`
                    );
                  }}
                  className="px-3.5 py-2 rounded-xl bg-[#e5b339] hover:bg-[#d49a24] text-[#2b1016] text-xs font-extrabold inline-flex items-center gap-1"
                >
                  <Clock className="w-3.5 h-3.5" /> Start Focus Timer
                </button>
              )}
            </div>
          </div>
        )}

        {/* B2. Connected My Study Plan Live Status Card */}
        {commandCentre?.planOverview && (
          <div className="bg-white rounded-2xl border border-[#eadcdf] p-4 sm:p-5 shadow-xs space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#fdf2f4] border border-[#e7c5ce] text-[#7a0d27] text-[10px] font-extrabold uppercase tracking-wider">
                    Connected Plan &bull; v{commandCentre.planOverview.planVersion} ({commandCentre.planOverview.planStatus})
                  </span>
                  <span className="text-xs font-extrabold text-[#1f1216]">
                    {commandCentre.planOverview.planTitle || "Adaptive Study Plan"}
                  </span>
                </div>
                <p className="text-xs text-[#5d4249] mt-1">
                  Phase: <b>{commandCentre.planOverview.currentPhase}</b> &bull; Start{" "}
                  <b>{commandCentre.planOverview.startDate}</b> → Target{" "}
                  <b>{commandCentre.planOverview.targetExamDate}</b> &bull; Next Milestone:{" "}
                  <b>{commandCentre.planOverview.nextMilestone}</b>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={syncingPlan}
                  onClick={syncStudyPlanFromOverview}
                  className="px-3 py-1.5 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] disabled:opacity-60 text-white text-xs font-extrabold inline-flex items-center gap-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncingPlan ? "animate-spin" : ""}`} />
                  {syncingPlan ? "Updating Plan..." : "Sync & Update Plan"}
                </button>
                <Link
                  href="/my-plan"
                  className="px-3 py-1.5 rounded-xl border border-[#e3cfd4] hover:bg-[#fdf2f4] text-[#7a0d27] text-xs font-bold"
                >
                  Open My Study Plan →
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              <div className="p-2.5 rounded-xl bg-[#faf6f2] border border-[#eadcdf]">
                <div className="text-[10px] text-[#6e5a60] font-semibold">Hours Studied vs Required</div>
                <div className="font-extrabold text-[#7a0d27]">
                  {commandCentre.studySummary?.totalStudyHoursTillDate ?? 0}h /{" "}
                  {commandCentre.studySummary?.planStats.estimatedRequiredHours ||
                    commandCentre.availabilityOverview?.estimatedRequiredHours ||
                    0}h
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-[#faf6f2] border border-[#eadcdf]">
                <div className="text-[10px] text-[#6e5a60] font-semibold">Plan Sessions Done</div>
                <div className="font-extrabold text-[#1f1216]">
                  {commandCentre.studySummary?.planStats.completedScheduledSessions ?? 0}/
                  {commandCentre.studySummary?.planStats.totalScheduledSessions ?? 0} ({commandCentre.studySummary?.planStats.upcomingScheduledSessions ?? 0} upcoming)
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-[#faf6f2] border border-[#eadcdf]">
                <div className="text-[10px] text-[#6e5a60] font-semibold">Daily Tasks Till Date</div>
                <div className="font-extrabold text-emerald-800">
                  {commandCentre.studySummary?.dailyTasksTillDate.completed ?? 0}/
                  {commandCentre.studySummary?.dailyTasksTillDate.total ?? 0} ({commandCentre.studySummary?.dailyTasksTillDate.completionPct ?? 0}%)
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-[#faf6f2] border border-[#eadcdf]">
                <div className="text-[10px] text-[#6e5a60] font-semibold">Routine &amp; Backlog</div>
                <div className="font-extrabold text-[#1f1216]">
                  {commandCentre.availabilityOverview?.availableHoursPerWeek ?? 0}h/wk &bull;{" "}
                  {missedCount > 0 ? (
                    <span className="text-amber-700">{missedCount} backlog</span>
                  ) : (
                    <span className="text-emerald-700">0 missed</span>
                  )}
                </div>
              </div>
            </div>

            {commandCentre.planOverview.subjectAllocations.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1 text-[11px]">
                {commandCentre.planOverview.subjectAllocations.slice(0, 6).map((sa) => (
                  <span
                    key={sa.subjectId}
                    className="px-2.5 py-1 rounded-lg bg-[#faf6f2] border border-[#eadcdf] text-[#3b2329]"
                  >
                    <b>{sa.subjectName}</b>: {sa.weeklyHours}h/wk plan &bull;{" "}
                    <span className="text-[#7a0d27] font-bold">{sa.loggedHoursTillDate}h done</span>
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* C. Compact Routine Feasibility Strip */}
        {commandCentre?.availabilityOverview && commandCentre.availabilityOverview.estimatedRequiredHours > 0 && (
          <div className="bg-white rounded-2xl border border-[#eadcdf] px-4 py-3.5 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <div>
                <span className="text-[#6e5a60]">Free Today: </span>
                <strong className="text-[#1f1216]">{commandCentre.availabilityOverview.todayAvailableHours} hrs</strong>
              </div>
              <div>
                <span className="text-[#6e5a60]">Syllabus Effort Left: </span>
                <strong className="text-[#1f1216]">{commandCentre.availabilityOverview.remainingHours} hrs of {commandCentre.availabilityOverview.estimatedRequiredHours} hrs</strong>
              </div>
              <div>
                <span className="text-[#6e5a60]">Expected Finish: </span>
                <strong className="text-[#1f1216]">{commandCentre.planOverview.estimatedCompletionDate}</strong>
              </div>
              <Badge
                tone={
                  commandCentre.availabilityOverview.feasibilityReport?.status === "ACHIEVABLE"
                    ? "green"
                    : commandCentre.availabilityOverview.feasibilityReport?.status === "ACHIEVABLE_WITH_ADJUSTMENTS"
                    ? "amber"
                    : "red"
                }
              >
                {commandCentre.availabilityOverview.feasibilityReport?.label || "Calculated"}
              </Badge>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={openRoutineEditorModal}
                className="px-3 py-1.5 rounded-xl border border-[#e3cfd4] hover:bg-[#faf6f2] text-[#7a0d27] font-bold"
              >
                Edit 24h Routine
              </button>
              <Link
                href="/my-plan"
                className="px-3 py-1.5 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white font-bold"
              >
                Open Full Plan
              </Link>
            </div>
          </div>
        )}

        {/* C2. Collapsible 24-Hour Routine Breakdown & Protected Commitments (keeps Overview clean above the fold) */}
        {commandCentre?.availabilityOverview?.allDaysBreakdown ? (
          <div className="bg-white rounded-2xl border border-[#eadcdf] p-4 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs">
                <span className="font-extrabold text-[#1f1216]">
                  24-Hour Daily Routine ({commandCentre.availabilityOverview.selectedRoutineLabel})
                </span>
                <span className="text-[#6e5a60] ml-2">
                  {commandCentre.availabilityOverview.availableHoursPerWeek}h/wk available study &bull;{" "}
                  {commandCentre.availabilityOverview.todayCommitments?.length ?? 0} commitment block(s) today
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setRoutineExpanded((v) => !v)}
                  className="px-3 py-1.5 rounded-xl bg-[#faf6f2] border border-[#eadcdf] hover:border-[#7a0d27] font-bold text-[#7a0d27]"
                >
                  {routineExpanded ? "Hide 24h Breakdown" : "Show 24h Pie & Routine Details"}
                </button>
                <button
                  type="button"
                  onClick={openRoutineEditorModal}
                  className="px-3 py-1.5 rounded-xl border border-[#e3cfd4] hover:bg-[#fdf2f4] font-bold text-[#3b2329]"
                >
                  Edit 24h Routine
                </button>
              </div>
            </div>

            {routineExpanded && (
              <div className="space-y-3 pt-2 border-t border-[#f1e5e8]">
                <Routine24HourPieChart
                  initialDay={commandCentre.availabilityOverview.todayDayKey}
                  precomputedWeek={commandCentre.availabilityOverview.allDaysBreakdown}
                  onEditClick={openRoutineEditorModal}
                  title={`My 24-Hour Daily Routine (${commandCentre.availabilityOverview.selectedRoutineLabel})`}
                />

                {commandCentre.availabilityOverview.todayCommitments &&
                  commandCentre.availabilityOverview.todayCommitments.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {commandCentre.availabilityOverview.todayCommitments.map((c) => {
                        const friendly = getFriendlyCategory(c.category);
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={openRoutineEditorModal}
                            className="px-3 py-1.5 rounded-xl bg-[#faf6f2] hover:bg-[#fdf2f4] border border-[#eadcdf] text-[11px] font-semibold text-[#3b2329] flex items-center gap-1.5 transition"
                          >
                            <span>{friendly.icon}</span>
                            <span className="font-bold text-[#1f1216]">{c.title}</span>
                            <span className="text-[#6e5a60]">
                              ({formatHm12h(c.startHm)} – {formatHm12h(c.endHm)})
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
              </div>
            )}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-dashed border-[#cfaab4] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div>
              <div className="font-extrabold text-[#1f1216]">
                No 24-Hour Daily Routine Saved Yet
              </div>
              <p className="text-[#6e5a60] mt-0.5">
                Add your real sleep, meals, college/work hours, and personal commitments so your Dashboard &amp; Study Plan reflect your actual free time.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={openRoutineEditorModal}
                className="px-3.5 py-2 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white font-extrabold"
              >
                Build 24h Routine Now
              </button>
              <Link
                href="/onboarding"
                className="px-3.5 py-2 rounded-xl border border-[#e3cfd4] text-[#7a0d27] font-bold hover:bg-[#fdf2f4]"
              >
                Routine Onboarding →
              </Link>
            </div>
          </div>
        )}

        {actionMsg && (
          <div className="p-3.5 rounded-xl bg-[#fdf4f6] border border-[#ebd2d8] text-xs text-[#7a0d27] font-semibold">
            {actionMsg}
          </div>
        )}

        {/* Pending Plan Change Proposals (Starter+ Adaptive Recovery & AI Coach) */}
        {canRecovery && pendingProposals.length > 0 && (
          <div className="space-y-3">
            {pendingProposals.map((prop) => (
              <div
                key={prop.id}
                className="bg-amber-50 border border-amber-200 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge tone="amber">
                      {prop.kind === "RECOVERY" ? "Adaptive Recovery Proposal" : "AI Coach Suggestion"}
                    </Badge>
                    <span className="text-xs font-bold text-[#1f1216]">{prop.title}</span>
                  </div>
                  <p className="text-xs text-[#4b383d]">{prop.summary}</p>
                  <div className="text-[11px] text-amber-900">
                    {prop.tradeOffs.map((t) => (
                      <span key={t} className="mr-3">
                        • {t}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => resolveProposal(prop.id, "APPROVED")}
                    className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
                  >
                    Approve &amp; Apply
                  </button>
                  <button
                    onClick={() => resolveProposal(prop.id, "DECLINED")}
                    className="px-3.5 py-2 rounded-xl border border-amber-300 bg-white text-xs font-semibold text-[#3b2329]"
                  >
                    Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* C3. My Daily Study Tasks (Self-Created + Suggested + Progress Analytics) */}
        <DailyStudyTaskPlanner variant="dashboard" onTasksChanged={() => void loadDashboard()} />

        {/* D. Unified Today's Scheduled Plan Sessions & Guidance Grid */}
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-extrabold text-[#1f1216] flex items-center gap-2 text-sm">
                  <CalendarDays className="w-4 h-4 text-[#7a0d27]" />
                  Today&apos;s Study Checklist
                </h2>
                <p className="text-xs text-[#6e5a60]">
                  {missedCount > 0
                    ? `${missedCount} missed unstarted block(s) from prior dates.`
                    : "Mark sessions complete as you progress through today's blocks."}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {missedCount > 0 && (
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await fetch("/api/sessions?scope=unstarted-backlog", {
                        method: "DELETE",
                      });
                      const d = await res.json().catch(() => null);
                      setActionMsg(
                        d?.removedCount
                          ? `Cleared ${d.removedCount} stale missed session(s) while keeping your real study history.`
                          : "No stale 0m backlog sessions to clear."
                      );
                      notifyStudyHistoryUpdated();
                      await loadDashboard();
                    }}
                    className="px-2.5 py-1 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-[11px] font-bold"
                  >
                    Clear Stale Backlog
                  </button>
                )}
                <Link href="/today" className="text-xs font-bold text-[#7a0d27] hover:underline">
                  Detailed View →
                </Link>
              </div>
            </div>

            {todaySessions.length === 0 ? (
              <div className="p-6 rounded-xl bg-[#faf6f2] border border-[#eadcdf] text-center text-xs text-[#6e5a60]">
                No study sessions scheduled for today yet. Configure your routine or open{" "}
                <Link href="/my-plan" className="text-[#7a0d27] font-bold underline">
                  My Study Plan
                </Link>
                .
              </div>
            ) : (
              <div className="space-y-2">
                {todaySessions.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between p-3 rounded-xl border border-[#eadcdf] hover:bg-[#faf6f2] transition"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        onClick={() => toggleSessionDone(s)}
                        className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 transition ${
                          s.status === "COMPLETED"
                            ? "bg-emerald-600 border-emerald-600 text-white"
                            : "border-[#d8b8c0] text-transparent hover:border-[#7a0d27]"
                        }`}
                        aria-label="Toggle session completion"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      </button>
                      <div className="min-w-0">
                        <div
                          className={`text-sm font-semibold truncate ${
                            s.status === "COMPLETED" ? "line-through text-slate-400" : "text-[#1f1216]"
                          }`}
                        >
                          {s.title}
                        </div>
                        <div className="text-[11px] text-[#6e5a60] flex flex-wrap items-center gap-2">
                          <span>
                            {s.sessionType === "STUDY"
                              ? "Concept Study"
                              : s.sessionType === "REVISION"
                              ? "Revision"
                              : s.sessionType === "PRACTICE"
                              ? "MCQ Practice"
                              : "Mock Test"}
                          </span>
                          <span>•</span>
                          <span>{formatMinutes(s.scheduledMinutes)}</span>
                          {s.plannedTimeSlot && (
                            <>
                              <span>•</span>
                              <span className="font-semibold text-[#7a0d27]">
                                {formatTimeSlotRange(s.plannedTimeSlot)}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {s.topicId && (
                        <Link
                          href={`/study/${s.topicId}`}
                          className="text-xs font-bold text-[#7a0d27] hover:underline px-2 py-1"
                        >
                          Read Topic
                        </Link>
                      )}
                      <Badge tone={s.status === "COMPLETED" ? "green" : s.status === "MISSED" ? "red" : "amber"}>
                        {s.status === "COMPLETED" ? "Done" : s.status === "MISSED" ? "Missed" : "To Do"}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* D & G. Revision + AI Coach (Plan-Scoped or Upgrade Prompt) */}
          <div className="space-y-6">
            {canAiCoach ? (
              <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-extrabold text-[#1f1216] text-sm flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#7a0d27]" />
                    AI Revision Coach
                  </h2>
                  <button
                    onClick={loadAiCoach}
                    className="text-xs font-bold text-[#7a0d27] hover:underline"
                  >
                    Refresh Insights
                  </button>
                </div>
                {coachTips.length > 0 ? (
                  <ul className="space-y-2 text-xs text-[#4a373c]">
                    {coachTips.map((tip, i) => (
                      <li key={i} className="p-2.5 rounded-lg bg-[#fdf4f6] border border-[#ebd2d8]">
                        {tip}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-[#5d4249]">
                    Click &ldquo;Refresh Insights&rdquo; to analyse your overdue revisions, weak topics, and study consistency.
                  </p>
                )}
                <Link
                  href="/ai-tutor"
                  className="inline-flex items-center gap-1 text-xs font-extrabold text-[#7a0d27] hover:underline"
                >
                  Open AI Tutor &amp; Generators <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-sm space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-extrabold text-[#1f1216] text-sm flex items-center gap-2">
                    <Lock className="w-4 h-4 text-[#7a0d27]" />
                    AI Study Coach &amp; Quiz Generator
                  </h2>
                  <Badge tone="gold">AI Coach ₹199/mo</Badge>
                </div>
                <p className="text-xs text-[#5d4249] leading-relaxed">
                  Unlock the Bilingual AI Tutor, topic notes summariser, AI quiz generator, and adaptive memory on the <strong>AI Coach</strong> plan or higher.
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <Link
                    href="/subscription?upgrade=AI_COACH&billing=MONTHLY&checkout=1"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white text-xs font-bold"
                  >
                    Upgrade to AI Coach (₹199/mo) <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  <Link
                    href="/pricing"
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#e3cfd4] text-[#4b232d] text-xs font-semibold hover:bg-[#faf6f2]"
                  >
                    Compare Plans
                  </Link>
                </div>
              </div>
            )}

            {!canProAnalytics && (
              <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-sm space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-extrabold text-[#1f1216] text-sm flex items-center gap-2">
                    <Lock className="w-4 h-4 text-[#7a0d27]" />
                    Full Mocks, PYQs &amp; Mains Evaluation
                  </h2>
                  <Badge tone="maroon">Pro ₹299/mo</Badge>
                </div>
                <p className="text-xs text-[#5d4249] leading-relaxed">
                  Access unlimited MPSC Prelims &amp; Mains mock tests, complete official PYQ archive, Explainable Readiness Score, and Mains answer rubric feedback.
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <Link
                    href="/subscription?upgrade=PRO&billing=MONTHLY&checkout=1"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white text-xs font-bold"
                  >
                    Upgrade to Pro (₹299/mo) <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            )}

              {/* Evening Check-in (Starter+) */}
              {canRecovery && (
                <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-sm space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="font-extrabold text-[#1f1216] text-sm">Evening Check-in</h2>
                    {todayCheckin && <Badge tone="green">Logged Today</Badge>}
                  </div>
                  {todayCheckin ? (
                    <div className="text-xs text-[#4a373c] space-y-1">
                      <div>
                        Energy: {todayCheckin.energyLevel}/5 • Completed: {todayCheckin.completedCount} •
                        Remaining: {todayCheckin.missedCount}
                      </div>
                      {todayCheckin.blocker && (
                        <div className="text-amber-800">Blocker: {todayCheckin.blocker}</div>
                      )}
                    </div>
                  ) : (
                    <form onSubmit={submitCheckin} className="space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[#5d4249] font-medium">Focus &amp; Energy:</span>
                        <div className="flex gap-1">
                          {([1, 2, 3, 4, 5] as const).map((lvl) => (
                            <button
                              key={lvl}
                              type="button"
                              onClick={() => setEnergyLevel(lvl)}
                              className={`w-6 h-6 rounded text-xs font-bold ${
                                energyLevel === lvl
                                  ? "bg-[#7a0d27] text-white"
                                  : "bg-[#faf6f2] border border-[#eadcdf] text-[#5e3942]"
                              }`}
                            >
                              {lvl}
                            </button>
                          ))}
                        </div>
                      </div>
                      <input
                        value={blocker}
                        onChange={(e) => setBlocker(e.target.value)}
                        placeholder="Any blocker today? (e.g., extra shift, tricky topic)"
                        className="w-full px-3 py-1.5 rounded-lg border border-[#e3cfd4] text-xs"
                      />
                      <button
                        type="submit"
                        className="w-full py-2 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white text-xs font-bold"
                      >
                        Submit Check-in &amp; Check Recovery
                      </button>
                    </form>
                  )}
                </div>
              )}

              {/* E. Weak Topics (Pro) */}
              {canProAnalytics && (
                <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-sm space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="font-extrabold text-[#1f1216] text-sm flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-600" />
                      Weak Topics Detected
                    </h2>
                    <Link href="/practice" className="text-xs text-[#7a0d27] font-bold hover:underline">
                      Practise
                    </Link>
                  </div>
                  {analytics?.weakTopics.length ? (
                    <div className="space-y-2">
                      {analytics.weakTopics.slice(0, 4).map((wt) => (
                        <Link
                          key={wt.topicId}
                          href={`/study/${wt.topicId}`}
                          className="block p-2.5 rounded-lg bg-amber-50/70 border border-amber-200 hover:bg-amber-50"
                        >
                          <div className="text-xs font-semibold text-[#1f1216]">{wt.titleEn}</div>
                          <div className="text-[11px] text-amber-800">{wt.reason}</div>
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-[#6e5a60]">
                      No weak topics flagged right now. Keep practising quizzes!
                    </p>
                  )}
                </div>
              )}
          </div>
        </div>

        {/* E. Performance & Subject Progress Overview */}
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-[#eadcdf] p-4 sm:p-5 shadow-xs space-y-4 min-w-0">
            <div className="flex items-center justify-between">
              <h2 className="font-extrabold text-[#1f1216] text-sm flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#7a0d27]" />
                Subject-Wise Syllabus Coverage
              </h2>
              <Link href="/exam-guide" className="text-xs text-[#7a0d27] font-bold hover:underline">
                All 11 Subjects →
              </Link>
            </div>
            <div className="space-y-3">
              {analytics?.syllabus.subjectProgress.slice(0, 6).map((sub) => (
                <div key={sub.subjectId}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-semibold text-[#1f1216]">
                      {lang === "MR" ? sub.nameMr : sub.nameEn}
                    </span>
                    <span className="text-[#6e5a60] font-medium">
                      {sub.completedTopics}/{sub.totalTopics} ({sub.progressPct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#faf6f2] border border-[#f1e5e8] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${sub.progressPct}%`,
                        backgroundColor: sub.color || "#7a0d27",
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[#f3e8eb]">
              {MPSC_ALL_11_SUBJECTS.map((sub) => (
                <Link
                  key={sub.id}
                  href={sub.href}
                  className="px-2.5 py-1 rounded-lg bg-[#faf6f2] hover:bg-[#fdf2f4] border border-[#eadcdf] text-[11px] font-semibold text-[#4b232d] transition"
                >
                  {lang === "MR" ? sub.nameMr : sub.nameEn}
                </Link>
              ))}
            </div>

            {/* Historical PYQ Weightage Visual Summary */}
            <div className="p-3.5 rounded-xl bg-[#faf6f2] border border-[#eadcdf] space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-extrabold text-[#1f1216] flex items-center gap-1.5">
                  <PieChart className="w-3.5 h-3.5 text-[#7a0d27]" />
                  Verified Prelims Weightage ({PRELIMS_VERIFIED_TAGGED_TOTAL.total} Qs, 2023–25)
                </span>
                <Link href="/weightage" className="text-[11px] font-extrabold text-[#7a0d27] hover:underline">
                  View Diagrams &amp; Mains Split →
                </Link>
              </div>
              <div className="h-3 rounded-full overflow-hidden flex border border-[#eadcdf]">
                {PRELIMS_WEIGHTAGE_2023_2025.map((w) => (
                  <div
                    key={w.id}
                    style={{ width: `${w.weightagePct}%`, backgroundColor: w.color }}
                    title={`${w.subjectEn}: ${w.totalQuestions} Qs (${w.weightagePct}%)`}
                  />
                ))}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] text-[#5d4249]">
                <span>
                  Top 5 (Maths/Reas, Econ, Polity, Science, CA) ={" "}
                  <b>{PRELIMS_VERIFIED_TAGGED_TOTAL.topFiveCombinedPct}%</b>
                </span>
                <span>Mains: 200M Lang + 200M GS</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#eadcdf] p-4 sm:p-5 shadow-xs space-y-4 min-w-0">
            <div className="flex items-center justify-between">
              <h2 className="font-extrabold text-[#1f1216] text-sm">
                7-Day Study Consistency
              </h2>
              {canProAnalytics && (
                <Link href="/performance" className="text-xs text-[#7a0d27] font-bold hover:underline">
                  Analytics →
                </Link>
              )}
            </div>
            <div className="grid grid-cols-7 gap-1 sm:gap-2 items-end h-28 pt-2">
              {analytics?.study.weeklyHoursChart.map((d) => (
                <div key={d.date} className="flex flex-col items-center gap-1 h-full justify-end min-w-0">
                  <div className="text-[9px] sm:text-[10px] text-[#6e5a60] font-semibold truncate">{d.hours}h</div>
                  <div
                    className="w-full rounded-t-md bg-[#7a0d27]/85 min-h-[4px]"
                    style={{ height: `${Math.min(100, Math.max(6, d.hours * 16))}%` }}
                  />
                  <div className="text-[9px] sm:text-[10px] text-[#6e5a60] truncate">{d.label}</div>
                </div>
              ))}
            </div>
            {canProAnalytics && (
              <div className="p-3 rounded-xl bg-[#faf6f2] border border-[#eadcdf] flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-[#1f1216]">
                    Preparation Readiness Indicator: {analytics?.readiness.score ?? 0}/100
                  </div>
                  <div className="text-[11px] text-[#6e5a60]">
                    {analytics?.readiness.disclaimer}
                  </div>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-[#e5b339] text-[#2b1016] text-[10px] font-extrabold">
                  Estimate
                </span>
              </div>
            )}
          </div>
        </div>

        {/* E2. Collapsible Cumulative Study History Ledger (keeps first screen focused) */}
        <div id="study-history" className="space-y-3">
          <div className="bg-white rounded-2xl border border-[#eadcdf] p-4 shadow-xs flex flex-wrap items-center justify-between gap-2 text-xs">
            <div>
              <span className="font-extrabold text-[#1f1216]">
                Cumulative Study History Ledger ({commandCentre?.studySummary?.totalStudyHoursTillDate ?? 0}h logged till {commandCentre?.studySummary?.asOfDate ?? getIstDateKey()})
              </span>
              <p className="text-[#6e5a60]">
                Expand to review day-by-day completed tasks, planned vs actual hours, and MCQs.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setHistoryExpanded((v) => !v)}
              className="px-3.5 py-1.5 rounded-xl bg-[#faf6f2] border border-[#eadcdf] hover:border-[#7a0d27] font-bold text-[#7a0d27]"
            >
              {historyExpanded ? "Hide Full History" : "View Study History Ledger"}
            </button>
          </div>
          {historyExpanded && (
            <StudyHistoryOverviewCard
              studySummary={commandCentre?.studySummary}
              planOverview={commandCentre?.planOverview}
              currentView="overview"
              onSyncPlanClick={syncStudyPlanFromOverview}
              syncingPlan={syncingPlan}
            />
          )}
        </div>

        {/* F. Free Exam & Doubt Assistant */}
        <DashboardFreeChatbotCard userName={user?.fullName} initialLang={lang} />
      </div>

      {/* Inline / Modal 24-Hour Routine Editor Directly on Dashboard */}
      {routineModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-2 sm:p-4">
          <div className="w-full max-w-5xl bg-[#fcf9fa] rounded-2xl border border-[#eadcdf] shadow-2xl flex flex-col max-h-[92dvh]">
            <div className="px-5 py-4 bg-white border-b border-[#eadcdf] rounded-t-2xl flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base sm:text-lg font-extrabold text-[#7a0d27]">
                  Edit My 24-Hour Daily Routine
                </h2>
                <p className="text-xs text-[#5d4249]">
                  Saving recalculates your dashboard pie chart, weekly study hours, and daily timetable automatically.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href="/settings/study"
                  className="px-3 py-1.5 rounded-xl border border-[#e3cfd4] text-xs font-bold text-[#7a0d27] hover:bg-[#faf6f2]"
                >
                  Open Full Routine Page
                </Link>
                <button
                  type="button"
                  onClick={() => setRoutineModalOpen(false)}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
                >
                  Close ✕
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
              {routineError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-800">
                  {routineError}
                </div>
              )}
              {routineLoading ? (
                <div className="p-10 text-center text-xs font-bold text-[#7a0d27]">
                  Loading your saved Monday–Sunday routine...
                </div>
              ) : (
                <Routine24HourBuilder state={routineModalState} onChange={setRoutineModalState} />
              )}
            </div>

            <div className="px-5 py-3.5 bg-white border-t border-[#eadcdf] rounded-b-2xl flex flex-wrap items-center justify-between gap-3">
              <div className="text-[11px] text-[#6e5a60]">
                Completed sessions stay safe — only upcoming daily slots adapt to your new routine.
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRoutineModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#e3cfd4] text-xs font-bold text-[#5d4249] hover:bg-[#faf6f2]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={routineSaving || routineLoading}
                  onClick={saveDashboardRoutine}
                  className="px-5 py-2 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] disabled:opacity-60 text-white text-xs font-extrabold shadow-sm transition"
                >
                  {routineSaving
                    ? "Saving & Updating Timetable..."
                    : "Save Routine & Update Timetable"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </StudentShell>
  );
}
