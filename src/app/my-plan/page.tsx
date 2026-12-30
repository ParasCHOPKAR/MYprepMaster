"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  History,
  Layers,
  PauseCircle,
  PlayCircle,
  Plus,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Target,
} from "lucide-react";
import { StudentShell } from "@/components/layout/StudentShell";
import { Badge } from "@/components/ui/Badge";
import { FeasibilityBreakdownPanel } from "@/components/planner/FeasibilityBreakdownPanel";
import { StudyHistoryOverviewCard } from "@/components/planner/StudyHistoryOverviewCard";
import { formatMinutes, todayIsoDate } from "@/lib/utils/format";
import { getIstDateKey } from "@/lib/utils/ist-time";
import { formatHm12h, formatTimeSlotRange } from "@/lib/utils/routine-ui";
import {
  clearGlobalStudyTimerIfMatches,
  launchGlobalStudyTimer,
  notifyStudyHistoryUpdated,
  STUDY_HISTORY_SYNC_EVENT,
  TIMER_SYNC_EVENT,
} from "@/lib/utils/timer";
import { useAppStore } from "@/stores/app-store";
import { hasPlanFeature } from "@/lib/permissions/entitlements";
import type { StudentCommandCentrePayload } from "@/services/command-centre.service";
import type { UnifiedStudySummary } from "@/services/study-sync.service";
import type {
  ArchitectPlanReport,
  DailyStudyTask,
  GoalAnalysisSummary,
  GoalFilterType,
  GoalPlanOptionStrategy,
  PlanAdjustmentLog,
  PlanProposal,
  PreparationAssessment,
  RecommendedPlanOption,
  StudyPlan,
  StudySession,
  UserGoal,
} from "@/types/domain";

type ArchitectTab =
  | "OVERVIEW"
  | "DAILY"
  | "WEEKLY"
  | "MONTHLY"
  | "SYLLABUS"
  | "RECOVERY"
  | "SETTINGS";

interface SyllabusSubjectSummary {
  subjectId: string;
  nameEn: string;
  nameMr: string;
  color: string;
  totalTopics: number;
  completedTopics: number;
  progressPct: number;
}

export default function MyPlanPage() {
  const { user } = useAppStore();
  const canRecovery = user ? hasPlanFeature(user, "ADAPTIVE_RECOVERY") : false;
  const [plan, setPlan] = useState<StudyPlan | null>(null);
  const [planVersions, setPlanVersions] = useState<StudyPlan[]>([]);
  const [goal, setGoal] = useState<UserGoal | null>(null);
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [autoTemplateCount, setAutoTemplateCount] = useState(0);
  const [dailyStudyTasks, setDailyStudyTasks] = useState<DailyStudyTask[]>([]);
  const [studySummary, setStudySummary] = useState<UnifiedStudySummary | null>(null);
  const [missedCount, setMissedCount] = useState(0);
  const [pendingProposals, setPendingProposals] = useState<PlanProposal[]>([]);
  const [proposalHistory, setProposalHistory] = useState<PlanProposal[]>([]);
  const [adjustmentLogs, setAdjustmentLogs] = useState<PlanAdjustmentLog[]>([]);
  const [syllabusProgress, setSyllabusProgress] = useState<SyllabusSubjectSummary[]>([]);
  const [latestAssessment, setLatestAssessment] = useState<PreparationAssessment | null>(null);
  const [planOverview, setPlanOverview] = useState<StudentCommandCentrePayload["planOverview"] | null>(null);
  const [view, setView] = useState<ArchitectTab>("OVERVIEW");
  const [dailyHours, setDailyHours] = useState(5);
  const [durationMonths, setDurationMonths] = useState(6);
  const [unavailableDate, setUnavailableDate] = useState("");
  const [manualTitle, setManualTitle] = useState("");
  const [manualDate, setManualDate] = useState("");
  const [manualMinutes, setManualMinutes] = useState(45);
  const [manualType, setManualType] = useState<"STUDY" | "REVISION" | "PRACTICE" | "MOCK">("STUDY");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [goalFilter, setGoalFilter] = useState<GoalFilterType>("BALANCED_EXAM_READY");
  const [targetAccuracyPct, setTargetAccuracyPct] = useState(75);
  const [planAnalysis, setPlanAnalysis] = useState<GoalAnalysisSummary | null>(null);
  const [planOptions, setPlanOptions] = useState<RecommendedPlanOption[]>([]);
  const [optionsLoading, setOptionsLoading] = useState(false);

  const loadPlan = useCallback(async () => {
    const res = await fetch("/api/plans", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setPlan(data.plan);
      setPlanVersions(data.planVersions || []);
      setGoal(data.goal);
      setSessions(data.sessions || []);
      setAutoTemplateCount(data.autoTemplateCount || 0);
      setDailyStudyTasks(data.dailyStudyTasks || []);
      setStudySummary(data.studySummary || null);
      setMissedCount(data.missedCount || 0);
      setPendingProposals(data.pendingProposals || []);
      setProposalHistory(data.proposalHistory || []);
      setAdjustmentLogs(data.adjustmentLogs || []);
      setLatestAssessment(data.latestAssessment || null);
      if (data.analytics?.syllabus?.subjectProgress) {
        setSyllabusProgress(data.analytics.syllabus.subjectProgress);
      }
      if (data.planOverview) setPlanOverview(data.planOverview);
      if (data.goal) {
        setDailyHours(data.goal.dailyHours);
        setDurationMonths(data.goal.durationMonths);
        if (data.goal.goalFilter) setGoalFilter(data.goal.goalFilter);
        if (typeof data.goal.targetAccuracyPct === "number") setTargetAccuracyPct(data.goal.targetAccuracyPct);
      }
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) setManualDate((prev) => prev || todayIsoDate());
    });
    fetch("/api/plans", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setPlan(data.plan);
        setPlanVersions(data.planVersions || []);
        setGoal(data.goal);
        setSessions(data.sessions || []);
        setAutoTemplateCount(data.autoTemplateCount || 0);
        setDailyStudyTasks(data.dailyStudyTasks || []);
        setStudySummary(data.studySummary || null);
        setMissedCount(data.missedCount || 0);
        setPendingProposals(data.pendingProposals || []);
        setProposalHistory(data.proposalHistory || []);
        setAdjustmentLogs(data.adjustmentLogs || []);
        setLatestAssessment(data.latestAssessment || null);
        if (data.analytics?.syllabus?.subjectProgress) {
          setSyllabusProgress(data.analytics.syllabus.subjectProgress);
        }
        if (data.planOverview) setPlanOverview(data.planOverview);
        if (data.goal) {
          setDailyHours(data.goal.dailyHours);
          setDurationMonths(data.goal.durationMonths);
          if (data.goal.goalFilter) setGoalFilter(data.goal.goalFilter);
          if (typeof data.goal.targetAccuracyPct === "number") setTargetAccuracyPct(data.goal.targetAccuracyPct);
        }
      });

    function handleExternalSync() {
      if (active) void loadPlan();
    }
    window.addEventListener(STUDY_HISTORY_SYNC_EVENT, handleExternalSync);
    window.addEventListener(TIMER_SYNC_EVENT, handleExternalSync);
    window.addEventListener("storage", handleExternalSync);
    return () => {
      active = false;
      window.removeEventListener(STUDY_HISTORY_SYNC_EVENT, handleExternalSync);
      window.removeEventListener(TIMER_SYNC_EVENT, handleExternalSync);
      window.removeEventListener("storage", handleExternalSync);
    };
  }, [loadPlan]);

  async function recommendPlanOptions(overrideFilter?: GoalFilterType, overrideAcc?: number) {
    setOptionsLoading(true);
    setMessage("");
    const activeFilter = overrideFilter ?? goalFilter;
    const activeAcc = overrideAcc ?? targetAccuracyPct;
    const res = await fetch("/api/plans", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "recommend-options",
        goalFilter: activeFilter,
        targetAccuracyPct: activeAcc,
      }),
    });
    const data = await res.json();
    setOptionsLoading(false);
    if (!res.ok) {
      setMessage(data.error || "Could not analyze goal and recommend plans.");
      return;
    }
    setPlanAnalysis(data.analysis || null);
    setPlanOptions(data.planOptions || []);
  }

  async function activatePlanOption(optionKey: GoalPlanOptionStrategy) {
    setBusy(true);
    setMessage("");
    const res = await fetch("/api/plans", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "activate-option",
        selectedPlanOptionKey: optionKey,
        goalFilter,
        targetAccuracyPct,
      }),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) {
      setMessage(data.error || "Failed to activate selected plan.");
      return;
    }
    setMessage(
      `Activated ${data.plan?.planTitle || optionKey} (${data.goal?.dailyHours ?? dailyHours}h/day recommended by system analysis, ${data.sessionsCount} upcoming sessions).`
    );
    notifyStudyHistoryUpdated();
    await loadPlan();
  }

  async function syncStudyPlanWithProgress(rescheduleMissed = false) {
    setBusy(true);
    setMessage("");
    const res = await fetch("/api/plans", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "sync-progress", rescheduleMissed }),
    });
    const d = await res.json().catch(() => null);
    setBusy(false);
    setMessage(d?.message || d?.error || "Synchronized My Study Plan with latest study history.");
    notifyStudyHistoryUpdated();
    await loadPlan();
  }

  async function startDailyTaskFromPlan(task: DailyStudyTask) {
    setBusy(true);
    await fetch(`/api/daily-tasks/${task.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "IN_PROGRESS" }),
    });
    let startedEntryId: string | undefined;
    try {
      const tsRes = await fetch("/api/timesheet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "start",
          taskTitle: `${task.subjectName}: ${task.topicName}`,
          category: "STUDY_LEARNING",
          sourceType: "STUDY_PLAN",
          sourceRefId: task.id,
          plannedMinutes: task.durationMinutes,
          date: getIstDateKey(),
        }),
      });
      if (tsRes.ok) {
        const tsJson = await tsRes.json().catch(() => null);
        startedEntryId = tsJson?.startedEntry?.id;
      }
    } catch {
      // Fallback gracefully
    }
    launchGlobalStudyTimer({
      title: `${task.subjectName}: ${task.topicName}`,
      subjectId: task.subjectId,
      chapterLabel: task.chapterName,
      dailyTaskId: task.id,
      timesheetEntryId: startedEntryId,
      plannedMinutes: task.durationMinutes,
      source: "TODAY_DAILY_TASK",
    });
    setBusy(false);
    setMessage(`Started "${task.topicName}" — synced live with Overview, IST Timesheet & Calendar Timer.`);
    notifyStudyHistoryUpdated();
    await loadPlan();
  }

  async function toggleDailyTaskCompleteInPlan(task: DailyStudyTask) {
    setBusy(true);
    const nextStatus = task.status === "COMPLETED" ? "PENDING" : "COMPLETED";
    await fetch(`/api/daily-tasks/${task.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (nextStatus === "COMPLETED") {
      clearGlobalStudyTimerIfMatches({ dailyTaskId: task.id });
    }
    setBusy(false);
    setMessage(
      nextStatus === "COMPLETED"
        ? `Marked "${task.topicName}" complete — updated Daily Study History & Overview!`
        : `Reopened "${task.topicName}".`
    );
    notifyStudyHistoryUpdated();
    await loadPlan();
  }

  async function regeneratePlan() {
    setBusy(true);
    setMessage("");
    const res = await fetch("/api/plans", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "generate",
        dailyHours: Number(dailyHours),
        durationMonths: Number(durationMonths),
        unavailableDates: unavailableDate ? [unavailableDate] : [],
      }),
    });
    const data = await res.json();
    setBusy(false);
    if (res.ok) {
      setMessage(
        `Generated AI Study Architect Plan v${data.plan.version} with ${data.sessionsCount} scheduled sessions. Completed history preserved.`
      );
      notifyStudyHistoryUpdated();
      loadPlan();
    } else {
      setMessage(data.error || "Could not regenerate plan");
    }
  }

  async function proposeRecovery() {
    setBusy(true);
    const res = await fetch("/api/plans", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "propose-recovery" }),
    });
    const data = await res.json();
    setBusy(false);
    if (data.proposal) {
      setMessage("Recovery proposal generated below. Review trade-offs and confirm to apply.");
    } else {
      setMessage(data.message || "No missed sessions found.");
    }
    notifyStudyHistoryUpdated();
    loadPlan();
  }

  async function resolveProposal(proposalId: string, decision: "APPROVED" | "DECLINED") {
    const res = await fetch("/api/plans", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "resolve-proposal", proposalId, decision }),
    });
    const data = await res.json();
    setMessage(data.message || "Proposal updated.");
    notifyStudyHistoryUpdated();
    loadPlan();
  }

  async function addManualBlock(e: React.FormEvent) {
    e.preventDefault();
    if (!manualTitle.trim()) return;
    const res = await fetch("/api/plans", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "add-manual-block",
        title: manualTitle,
        date: manualDate,
        minutes: Number(manualMinutes),
        sessionType: manualType,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setManualTitle("");
      setMessage(
        data.overloadWarning
          ? `Added manual block. ${data.overloadWarning}`
          : "Manual study block added."
      );
      notifyStudyHistoryUpdated();
      loadPlan();
    } else {
      setMessage(data.error || "Could not add manual block");
    }
  }

  async function moveSessionDate(sessionId: string, newDate: string) {
    if (!newDate) return;
    await fetch("/api/plans", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId, newDate }),
    });
    setMessage(`Session moved to ${newDate}.`);
    notifyStudyHistoryUpdated();
    loadPlan();
  }

  async function togglePause() {
    if (!plan) return;
    const next = plan.status === "ACTIVE" ? "PAUSED" : "ACTIVE";
    await fetch("/api/plans", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    notifyStudyHistoryUpdated();
    loadPlan();
  }

  const todayKeyStr = studySummary?.asOfDate || todayIsoDate();
  const scheduledSessionsOnly = sessions.filter(
    (s) =>
      !s.clientSessionToken?.startsWith("dte_") &&
      !s.clientSessionToken?.startsWith("dtk_done_")
  );
  const groupedByDate = scheduledSessionsOnly.reduce<Record<string, StudySession[]>>((acc, s) => {
    if (!acc[s.date]) acc[s.date] = [];
    acc[s.date].push(s);
    return acc;
  }, {});
  for (const dt of dailyStudyTasks) {
    if (!groupedByDate[dt.studyDate]) groupedByDate[dt.studyDate] = [];
  }
  const allDatesSorted = Object.keys(groupedByDate).sort();
  const futureAndTodayDates = allDatesSorted.filter((d) => d >= todayKeyStr);
  const scheduleDatesSource =
    futureAndTodayDates.length > 0 ? futureAndTodayDates : allDatesSorted;
  const visibleDates =
    view === "DAILY"
      ? scheduleDatesSource.slice(0, 3)
      : view === "WEEKLY"
      ? scheduleDatesSource.slice(0, 7)
      : scheduleDatesSource;

  const report: ArchitectPlanReport | undefined = plan?.architectReport;
  const roadmap = report?.plan1CourseRoadmap;

  return (
    <StudentShell>
      <div className="space-y-6">
        {/* AI Study Architect Hero Header */}
        <div className="bg-gradient-to-r from-[#7a0d27] to-[#4c0717] text-white rounded-2xl p-6 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-[#e5b339] text-[#2b1016] text-[10px] font-extrabold uppercase tracking-wider mb-1">
              My Study Plan v{plan?.version ?? 1} &bull; {plan?.status === "PAUSED" ? "Paused" : "Active"} &bull;{" "}
              {goal?.examGroup === "GROUP_C"
                ? "MPSC Group C"
                : goal?.examGroup === "BOTH"
                ? "Group B & C"
                : "MPSC Group B"}
            </div>
            <h1 className="text-2xl font-extrabold">
              My Study Plan &amp; Roadmap
            </h1>
            <p className="text-xs text-[#f6dce2]">
              Daily Target: {formatMinutes(plan?.dailyTargetMinutes ?? 240)} •{" "}
              {roadmap
                ? `${roadmap.completedTopics} of ${roadmap.totalMappedTopics} topics covered • Expected finish: ${roadmap.estimatedCompletionDate}`
                : "Automatically keeps your revisions and mock tests safe."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => syncStudyPlanWithProgress(false)}
              disabled={busy}
              className="px-3.5 py-2 rounded-xl bg-white text-[#7a0d27] hover:bg-[#fdf2f4] text-xs font-extrabold inline-flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${busy ? "animate-spin" : ""}`} /> Sync Plan with Progress
            </button>
            <Link
              href="/dashboard"
              className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              Overview <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              href="/today"
              className="px-3.5 py-2 rounded-xl bg-[#e5b339] hover:bg-[#d49a24] text-[#2b1016] text-xs font-extrabold inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" /> Daily Task Planner
            </Link>
            <Link
              href="/calendar"
              className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold flex items-center gap-1.5"
            >
              <Clock className="w-3.5 h-3.5" /> Start Focus Timer
            </Link>
            {canRecovery && (
              <>
                <button
                  onClick={proposeRecovery}
                  disabled={busy}
                  className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Propose Recovery ({missedCount})
                </button>
                {missedCount > 0 && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      const res = await fetch("/api/sessions?scope=unstarted-backlog", {
                        method: "DELETE",
                      });
                      const d = await res.json().catch(() => null);
                      setBusy(false);
                      setMessage(
                        d?.removedCount
                          ? `Cleared ${d.removedCount} unstarted backlog block(s) while preserving your real study history.`
                          : "No unstarted backlog blocks to clear."
                      );
                      notifyStudyHistoryUpdated();
                      await loadPlan();
                    }}
                    className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold"
                  >
                    Clear Backlog (0m)
                  </button>
                )}
                <button
                  onClick={async () => {
                    setBusy(true);
                    setMessage("");
                    const res = await fetch("/api/plans", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ action: "auto-adjust" }),
                    });
                    const d = await res.json();
                    setBusy(false);
                    setMessage(d.message || d.error || "Checked plan adjustments.");
                    notifyStudyHistoryUpdated();
                    loadPlan();
                  }}
                  disabled={busy}
                  className="px-3.5 py-2 rounded-xl bg-[#e5b339] hover:bg-[#d49a24] text-[#2b1016] text-xs font-extrabold flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Auto-Adjust Check
                </button>
              </>
            )}
            <button
              onClick={togglePause}
              className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 text-xs font-semibold flex items-center gap-1.5"
            >
              {plan?.status === "PAUSED" ? (
                <>
                  <PlayCircle className="w-3.5 h-3.5 text-emerald-600" /> Resume Plan
                </>
              ) : (
                <>
                  <PauseCircle className="w-3.5 h-3.5 text-slate-600" /> Pause Plan
                </>
              )}
            </button>
          </div>
        </div>

        {message && (
          <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900 font-medium">
            {message}
          </div>
        )}

        {/* 7 Organized Study Plan Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-2 rounded-2xl border border-[#eadcdf] shadow-2xs">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "OVERVIEW", label: "1. Overview" },
                { id: "DAILY", label: "2. Daily Schedule" },
                { id: "WEEKLY", label: "3. Weekly Timetable" },
                { id: "MONTHLY", label: "4. Monthly Goals" },
                { id: "SYLLABUS", label: "5. Syllabus Progress" },
                {
                  id: "RECOVERY",
                  label: `6. Recovery & Backlog${
                    missedCount + pendingProposals.length > 0
                      ? ` (${missedCount + pendingProposals.length})`
                      : ""
                  }`,
                },
                { id: "SETTINGS", label: "7. Plan Settings" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setView(t.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition ${
                  view === t.id
                    ? "bg-[#7a0d27] text-white shadow-xs"
                    : "text-[#4b383d] hover:bg-[#faf6f2]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          {planVersions.length > 0 && (
            <div className="flex items-center gap-1.5 text-[11px] text-[#6e5a60] px-2">
              <History className="w-3.5 h-3.5 text-[#7a0d27]" />
              <span>
                Active: <b>v{plan?.version ?? 1}</b> ({planVersions.length} version{planVersions.length === 1 ? "" : "s"})
              </span>
            </div>
          )}
        </div>

        {/* TAB 1: PLAN OVERVIEW & STUDY HISTORY */}
        {view === "OVERVIEW" && (
          <div className="space-y-6">
            {planOverview && (
              <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-extrabold text-[#1f1216]">
                    Plan Overview, Study Hours Till Date &amp; Trajectory (Synced with Dashboard Overview)
                  </h2>
                  <div className="flex flex-wrap gap-3 text-xs">
                    <Link href="/dashboard#study-history" className="font-bold text-[#7a0d27] hover:underline">
                      View on Dashboard Overview →
                    </Link>
                    <Link href="/today" className="font-bold text-[#7a0d27] hover:underline">
                      Open Today&apos;s Tasks →
                    </Link>
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-gradient-to-br from-[#7a0d27] to-[#4c0717] text-white">
                    <div className="text-[10px] font-bold text-[#f8d77d] uppercase">Studied Till Date</div>
                    <div className="text-lg font-extrabold mt-0.5">
                      {studySummary?.totalStudyHoursTillDate ?? planOverview.totalStudyHoursTillDate ?? 0}h
                    </div>
                    <div className="text-[10px] text-[#f5dce2]">
                      {formatMinutes(studySummary?.todayStudyMinutes ?? 0)} today &bull; {studySummary?.activeStudyDaysCount ?? 0}d active
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-[#faf6f2] border border-[#eadcdf]">
                    <div className="text-[10px] font-bold text-[#6e5a60] uppercase">Start / Target Date</div>
                    <div className="font-bold text-[#1f1216] mt-0.5">
                      {planOverview.startDate} → {planOverview.targetExamDate}
                    </div>
                    <div className="text-[10px] text-[#5d4249]">
                      Est. finish: {planOverview.estimatedCompletionDate}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-[#faf6f2] border border-[#eadcdf]">
                    <div className="text-[10px] font-bold text-[#6e5a60] uppercase">Syllabus Mastered</div>
                    <div className="font-bold text-[#1f1216] mt-0.5">
                      {planOverview.completedTopics} done / {planOverview.remainingTopics} left (
                      {planOverview.totalTopics} total)
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-[#faf6f2] border border-[#eadcdf]">
                    <div className="text-[10px] font-bold text-[#6e5a60] uppercase">Daily Tasks Till Date</div>
                    <div className="font-bold text-emerald-800 mt-0.5">
                      {studySummary?.dailyTasksTillDate.completed ?? 0}/
                      {studySummary?.dailyTasksTillDate.total ?? 0} done
                    </div>
                    <div className="text-[10px] text-[#5d4249]">
                      In Progress: {studySummary?.dailyTasksTillDate.inProgress ?? 0} &bull; Pending: {studySummary?.dailyTasksTillDate.pending ?? 0}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-[#faf6f2] border border-[#eadcdf]">
                    <div className="text-[10px] font-bold text-[#6e5a60] uppercase">Plan Pace &amp; Remaining</div>
                    <div className="font-bold text-[#7a0d27] mt-0.5">
                      {planOverview.planAdherencePct ?? 0}% pace
                    </div>
                    <div className="text-[10px] text-[#5d4249]">
                      {planOverview.estimatedRemainingHours}h left &bull;{" "}
                      {studySummary?.planStats.totalScheduledSessions
                        ? `${studySummary.planStats.completedScheduledSessions}/${studySummary.planStats.totalScheduledSessions} blocks`
                        : `${studySummary?.dailyTasksTillDate.completed ?? 0}/${studySummary?.dailyTasksTillDate.total ?? 0} daily tasks`}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-[#faf6f2] border border-[#eadcdf]">
                    <div className="text-[10px] font-bold text-[#6e5a60] uppercase">Current Phase</div>
                    <div className="font-bold text-[#7a0d27] mt-0.5 truncate" title={planOverview.currentPhase}>
                      {planOverview.currentPhase}
                    </div>
                    <div className="text-[10px] text-[#5d4249] truncate">{planOverview.nextMilestone}</div>
                  </div>
                </div>
                <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-[#f3e8eb]">
                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-[#1f1216]">Subject Time Allocation (Planned Weekly vs Logged Till Date)</div>
                    {planOverview.subjectAllocations.length === 0 ? (
                      <div className="p-2.5 rounded-lg bg-slate-50 border border-dashed border-slate-300 text-[11px] text-[#6e5a60]">
                        No subject schedule allocated yet — add study tasks in Today&apos;s Study to track subject-wise hours.
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                        {planOverview.subjectAllocations.slice(0, 6).map((sa) => (
                          <div key={sa.subjectId} className="flex justify-between p-2 rounded-lg bg-slate-50 border border-slate-200 gap-2">
                            <span className="font-semibold truncate">{sa.subjectName}</span>
                            <span className="font-bold text-[#7a0d27] shrink-0">
                              {sa.weeklyHours}h/wk • {sa.loggedHoursTillDate ?? 0}h
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-[#1f1216]">Chapter Targets &amp; Progress</div>
                    {planOverview.chapterDeadlines.length === 0 ? (
                      <div className="p-2.5 rounded-lg bg-slate-50 border border-dashed border-slate-300 text-[11px] text-[#6e5a60]">
                        No chapter targets scheduled yet — add study topics in Today&apos;s Study to track chapter deadlines.
                      </div>
                    ) : (
                      <div className="space-y-1 text-[11px]">
                        {planOverview.chapterDeadlines.slice(0, 4).map((cd) => (
                          <div key={cd.chapterId} className="flex items-center justify-between p-1.5 rounded-lg bg-slate-50 border border-slate-200">
                            <span className="truncate pr-2 font-medium">
                              {cd.subjectName}: {cd.chapterTitle}
                            </span>
                            <span className="font-bold text-[#7a0d27] shrink-0">
                              {cd.plannedDate} ({cd.status})
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                {autoTemplateCount > 0 && (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-amber-950 font-medium">
                      Found <b>{autoTemplateCount}</b> unstarted auto-generated schedule block(s) from an earlier preset plan. Clear them anytime without affecting your logged hours or daily tasks.
                    </span>
                    <button
                      type="button"
                      onClick={async () => {
                        setBusy(true);
                        const res = await fetch("/api/sessions?scope=unstarted-auto", { method: "DELETE" });
                        const d = await res.json().catch(() => null);
                        setBusy(false);
                        setMessage(
                          d?.removedCount
                            ? `Cleared ${d.removedCount} unstarted template block(s) while preserving all real study history.`
                            : "No unstarted template blocks left to clear."
                        );
                        notifyStudyHistoryUpdated();
                        loadPlan();
                      }}
                      className="px-3 py-1.5 rounded-lg bg-amber-700 hover:bg-amber-800 text-white text-[11px] font-extrabold shrink-0"
                    >
                      Clear Unstarted Auto-Blocks ({autoTemplateCount})
                    </button>
                  </div>
                )}
              </div>
            )}

            <FeasibilityBreakdownPanel
              breakdown={plan?.timeBreakdown}
              feasibility={plan?.feasibilityReport}
            />

            {report && roadmap && (
              <div
                className={`rounded-2xl border p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 ${
                  roadmap.isFeasibleWithinWindow
                    ? "bg-emerald-50/80 border-emerald-200 text-emerald-950"
                    : "bg-amber-50 border-amber-300 text-amber-950"
                }`}
              >
                <div className="flex items-start gap-3">
                  {roadmap.isFeasibleWithinWindow ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                  )}
                  <div className="space-y-1">
                    <div className="text-xs font-extrabold uppercase tracking-wider">
                      {roadmap.isFeasibleWithinWindow
                        ? "Realistic Pace Within Your Window"
                        : `Feasibility Warning: ${roadmap.riskTopicsCount} Topics At Risk Within Remaining Days`}
                    </div>
                    <p className="text-xs leading-relaxed">{roadmap.feasibilityNote}</p>
                    <p className="text-[11px] opacity-85">{report.honestFeedbackSummary}</p>
                  </div>
                </div>
                <Link
                  href="/onboarding/exam-setup"
                  className="px-3.5 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-900 text-xs font-semibold shrink-0 text-center"
                >
                  Edit Exam &amp; Routine Setup
                </Link>
              </div>
            )}

            <StudyHistoryOverviewCard
              studySummary={studySummary}
              planOverview={planOverview}
              currentView="my-plan"
              onSyncPlanClick={() => syncStudyPlanWithProgress(false)}
              syncingPlan={busy}
            />
          </div>
        )}

        {/* TAB 7: PLAN SETTINGS & 5-PLAN ARCHITECTURE */}
        {view === "SETTINGS" && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#7a0d27] flex items-center gap-1.5">
                    <Target className="w-3.5 h-3.5" />
                    Choose Your Exam Goal &amp; Compare Study Plans
                  </div>
                  <p className="text-xs text-[#5d4249] mt-0.5">
                    Pick what matters most right now. Updating plan settings preserves all completed tasks &amp; study logs safely.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => recommendPlanOptions()}
                  disabled={optionsLoading || !goal}
                  className="px-4 py-2 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white text-xs font-extrabold flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {optionsLoading ? "Finding Best Plans..." : "Compare 5 Study Plans"}
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                {(
                  [
                    { id: "COMPLETE_SYLLABUS", label: "Complete 100% Syllabus", acc: 72 },
                    { id: "SCORE_80_PLUS", label: "Score 80%+ Accuracy", acc: 82 },
                    { id: "BALANCED_EXAM_READY", label: "Balanced Prelims+Mains", acc: 75 },
                    { id: "FAST_TRACK_REVISION", label: "Fast-Track Revision", acc: 75 },
                    { id: "TOP_RANK_INTENSIVE", label: "Top Rank Mastery (85%+)", acc: 85 },
                  ] as const
                ).map((gf) => (
                  <button
                    key={gf.id}
                    type="button"
                    onClick={() => {
                      setGoalFilter(gf.id);
                      setTargetAccuracyPct(gf.acc);
                      if (goal) recommendPlanOptions(gf.id, gf.acc);
                    }}
                    className={`p-2.5 rounded-xl border text-left transition ${
                      goalFilter === gf.id
                        ? "bg-[#7a0d27] text-white border-[#7a0d27] font-extrabold shadow-sm"
                        : "bg-[#faf6f2] text-[#3f2a30] border-[#e3cfd4] hover:border-[#cda3ae] font-bold"
                    }`}
                  >
                    <div className="text-[11px]">{gf.label}</div>
                    <div className={`text-[10px] mt-0.5 ${goalFilter === gf.id ? "text-[#f8dce3]" : "text-[#6e5a60]"}`}>
                      Target Accuracy: {gf.acc}%+
                    </div>
                  </button>
                ))}
              </div>

              {planAnalysis && (
                <div className="p-4 rounded-xl bg-[#fdf4f6] border border-[#ebd2d8] space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-extrabold text-[#7a0d27]">{planAnalysis.analysisHeadline}</div>
                    <span className="px-2.5 py-1 rounded-lg bg-white border border-[#e3cfd4] font-extrabold text-[#1f1216]">
                      Recommended: {planAnalysis.systemRecommendedDailyHours}h/day • Max Safe Free: {planAnalysis.maxSafeFreeHoursPerDay}h/day
                    </span>
                  </div>
                  <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-[#4b232d]">
                    {planAnalysis.analysisReasons.map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                </div>
              )}

              {planOptions.length > 0 && (
                <div className="grid md:grid-cols-2 gap-3 text-xs">
                  {planOptions.map((opt) => {
                    const isActiveOption = plan?.planOptionKey === opt.optionKey;
                    return (
                      <div
                        key={opt.optionKey}
                        className={`p-4 rounded-xl border-2 space-y-2.5 ${
                          isActiveOption ? "border-emerald-600 bg-emerald-50/40" : "border-[#eadcdf] bg-white"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="inline-block px-2 py-0.5 rounded-full bg-[#f3e6e9] text-[#7a0d27] text-[10px] font-extrabold">
                              {opt.badge}
                            </span>
                            <div className="font-extrabold text-[#1f1216] text-sm mt-1">{opt.title}</div>
                          </div>
                          {isActiveOption && <Badge tone="green">Active Plan</Badge>}
                        </div>
                        <p className="text-[11px] text-[#4a373c]">{opt.tagline}</p>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[10px]">
                          <div className="p-2 rounded-lg bg-[#faf6f2] border border-[#eadcdf]">
                            <div className="text-[#6e5a60]">Daily / Weekly</div>
                            <div className="font-extrabold text-[#7a0d27]">
                              {opt.recommendedDailyHours}h ({opt.weeklyHours}h/wk)
                            </div>
                          </div>
                          <div className="p-2 rounded-lg bg-[#faf6f2] border border-[#eadcdf]">
                            <div className="text-[#6e5a60]">Est. Completion</div>
                            <div className="font-extrabold text-[#1f1216]">
                              {opt.estimatedCompletionDate ?? `${opt.recommendedDurationMonths} mo`}
                            </div>
                          </div>
                          <div className="p-2 rounded-lg bg-[#faf6f2] border border-[#eadcdf]">
                            <div className="text-[#6e5a60]">MCQs/day</div>
                            <div className="font-extrabold text-[#1f1216]">{opt.dailyMcqTarget}</div>
                          </div>
                          <div className="p-2 rounded-lg bg-[#faf6f2] border border-[#eadcdf]">
                            <div className="text-[#6e5a60]">Mocks/wk</div>
                            <div className="font-extrabold text-[#1f1216]">{opt.weeklyMockCount}</div>
                          </div>
                        </div>
                        <div className="pt-1 flex items-center justify-between gap-2">
                          <span className="text-[10px] text-[#6e5a60]">{opt.sessionsCount} upcoming sessions</span>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => activatePlanOption(opt.optionKey)}
                            className={`px-3.5 py-1.5 rounded-lg text-[11px] font-extrabold ${
                              isActiveOption ? "bg-emerald-700 text-white" : "bg-[#7a0d27] hover:bg-[#5e091e] text-white"
                            }`}
                          >
                            {isActiveOption ? "Re-Apply This Plan" : "Select & Activate Plan"}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-blue-700" />
                Adjust Capacity &amp; Save New Version (Preserves Completed History)
              </h2>
              <div className="grid sm:grid-cols-3 gap-3 items-end">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Daily Hours</label>
                  <input
                    type="number"
                    min={1}
                    max={14}
                    value={dailyHours}
                    onChange={(e) => setDailyHours(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Months</label>
                  <input
                    type="number"
                    min={1}
                    max={36}
                    value={durationMonths}
                    onChange={(e) => setDurationMonths(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Unavailable Day</label>
                  <input
                    type="date"
                    value={unavailableDate}
                    onChange={(e) => setUnavailableDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              </div>
              <button
                onClick={regeneratePlan}
                disabled={busy}
                className="w-full bg-[#7a0d27] hover:bg-[#5e091e] text-white text-xs font-extrabold py-2.5 px-4 rounded-xl"
              >
                {busy ? "Generating..." : "Save New Plan Version"}
              </button>
            </div>

            {planVersions.length > 0 && (
              <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-sm space-y-2.5">
                <h3 className="text-sm font-bold text-[#1f1216]">Saved Plan Versions ({planVersions.length})</h3>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                  {planVersions.map((pv) => (
                    <div key={pv.id} className="p-3 rounded-xl border border-[#eadcdf] bg-[#faf6f2]">
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-[#7a0d27]">Version {pv.version}</span>
                        <Badge tone={pv.status === "ACTIVE" ? "green" : "amber"}>{pv.status}</Badge>
                      </div>
                      <div className="text-[#1f1216] font-semibold mt-1 truncate">{pv.planTitle || "Study Plan"}</div>
                      <div className="text-[11px] text-[#6e5a60]">
                        {Math.round((pv.dailyTargetMinutes || 240) / 60 * 10) / 10}h/day &bull; {pv.startDate} → {pv.endDate}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {report && (
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
                <div className="flex items-start gap-2.5">
                  <ShieldAlert className="w-5 h-5 text-[#7a0d27] shrink-0 mt-0.5" />
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">Honest Evidence &amp; Scheduling Formula</h2>
                    <p className="text-xs text-slate-700 mt-1">{report.honestFeedbackSummary}</p>
                    <p className="text-[11px] font-mono text-slate-500 mt-1">{report.priorityFormulaNote}</p>
                  </div>
                </div>
              </div>
            )}

            {latestAssessment && (
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">Latest Onboarding Diagnostic Baseline</h3>
                  <Badge tone="blue">
                    {latestAssessment.correctAnswers}/{latestAssessment.totalQuestions} Correct ({latestAssessment.accuracyPct}%)
                  </Badge>
                </div>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                  {latestAssessment.subjectBreakdown.map((sb) => (
                    <div key={sb.subjectId} className="p-3 rounded-xl border border-slate-200 bg-slate-50">
                      <div className="font-bold text-slate-900">{sb.subjectName}</div>
                      <div className="text-[11px] text-slate-600 mt-0.5">
                        Actual: <b>{sb.accuracyPct}%</b> • Self-Confidence: <b>{sb.selfConfidenceRating}/5</b>
                      </div>
                      <div className="text-[11px] text-amber-800 mt-1">{sb.confidenceGapNote}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 5: SYLLABUS PROGRESS */}
        {view === "SYLLABUS" && (
          <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-extrabold text-[#1f1216]">
                  Official Syllabus Mastery Progress ({planOverview?.completedTopics ?? 0}/{planOverview?.totalTopics ?? 0} Topics)
                </h2>
                <p className="text-xs text-[#6e5a60]">
                  Tracked separately from custom daily study checklists so reading a topic or checking off a daily task is never confused with syllabus mastery.
                </p>
              </div>
              <Link
                href="/syllabus"
                className="px-3.5 py-2 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white text-xs font-extrabold"
              >
                Open Interactive Syllabus →
              </Link>
            </div>
            <div className="grid sm:grid-cols-2 gap-3 text-xs">
              {syllabusProgress.map((sp) => (
                <div key={sp.subjectId} className="p-3.5 rounded-xl border border-[#eadcdf] bg-[#faf6f2]/70 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#1f1216]">{sp.nameEn}</span>
                    <span className="font-extrabold text-[#7a0d27]">
                      {sp.completedTopics}/{sp.totalTopics} ({sp.progressPct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-white border border-[#eadcdf] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${sp.progressPct}%`, backgroundColor: sp.color || "#7a0d27" }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 6: RECOVERY & BACKLOG + PROPOSAL HISTORY */}
        {view === "RECOVERY" && (
          <div className="space-y-5">
            {canRecovery && pendingProposals.length > 0 && (
              <div className="space-y-3">
                {pendingProposals.map((prop) => (
                  <div
                    key={prop.id}
                    className="bg-amber-50 border border-amber-200 rounded-2xl p-5 space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <Badge tone="amber">
                            {prop.isMinimumViable ? "Minimum Viable Plan" : prop.kind}
                          </Badge>
                          <h3 className="font-bold text-sm text-slate-900">{prop.title}</h3>
                        </div>
                        <p className="text-xs text-slate-700 mt-1">{prop.summary}</p>
                      </div>
                      <div className="flex gap-2 shrink-0">
                        <button
                          onClick={() => resolveProposal(prop.id, "APPROVED")}
                          className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
                        >
                          Approve &amp; Apply
                        </button>
                        <button
                          onClick={() => resolveProposal(prop.id, "DECLINED")}
                          className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold"
                        >
                          Decline
                        </button>
                      </div>
                    </div>
                    <div className="grid sm:grid-cols-3 gap-2 text-xs">
                      <div className="p-2.5 rounded-lg bg-white border border-amber-200">
                        Moved to spare slots: <b>{prop.movedCount}</b>
                      </div>
                      <div className="p-2.5 rounded-lg bg-white border border-amber-200">
                        Protected revisions/mocks: <b>{prop.protectedCount}</b>
                      </div>
                      <div className="p-2.5 rounded-lg bg-white border border-amber-200">
                        Deferred lower-priority: <b>{prop.deferredCount}</b>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-sm space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold text-[#1f1216]">
                  Backlog Status &amp; Recovery History ({proposalHistory.length})
                </h2>
                {missedCount > 0 && (
                  <button
                    type="button"
                    onClick={async () => {
                      setBusy(true);
                      const res = await fetch("/api/sessions?scope=unstarted-backlog", { method: "DELETE" });
                      const d = await res.json().catch(() => null);
                      setBusy(false);
                      setMessage(
                        d?.removedCount
                          ? `Cleared ${d.removedCount} unstarted overdue block(s) while preserving your real study history.`
                          : "No unstarted backlog blocks to clear."
                      );
                      notifyStudyHistoryUpdated();
                      loadPlan();
                    }}
                    className="px-3 py-1.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-950 text-[11px] font-bold"
                  >
                    Clear Unstarted Backlog (0m)
                  </button>
                )}
              </div>
              <p className="text-xs text-[#6e5a60]">
                {missedCount > 0
                  ? `${missedCount} missed/overdue session(s) detected. Active proposals prevent duplicate generation on refresh and protect all revision & mock test blocks.`
                  : "Zero missed backlog sessions — your preparation schedule is caught up."}
              </p>
              {proposalHistory.length > 0 && (
                <div className="divide-y divide-slate-100">
                  {proposalHistory.map((hp) => (
                    <div key={hp.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div>
                        <span className="font-bold text-[#1f1216] mr-2">{hp.title}</span>
                        <Badge tone={hp.status === "APPROVED" ? "green" : "slate"}>{hp.status}</Badge>
                        <div className="text-[11px] text-[#6e5a60] mt-0.5">
                          Moved {hp.movedCount} &bull; Protected {hp.protectedCount} &bull; Deferred {hp.deferredCount}
                        </div>
                      </div>
                      <span className="text-[11px] text-[#6e5a60]">
                        {hp.resolvedAt ? new Date(hp.resolvedAt).toLocaleDateString() : ""}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <History className="w-4 h-4 text-[#7a0d27]" />
                Adaptive Plan Adjustment Log ({adjustmentLogs.length})
              </h3>
              {adjustmentLogs.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No adjustment events recorded yet.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {adjustmentLogs.map((log) => (
                    <div key={log.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                      <div>
                        <span className="font-bold text-slate-900">Plan v{log.planVersion}</span>{" "}
                        <Badge tone="blue">{log.triggerReason}</Badge>
                        <div className="text-slate-600 mt-0.5">{log.summary}</div>
                      </div>
                      <span className="text-[11px] text-slate-400 shrink-0">
                        {new Date(log.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2 Add Manual Block (available inside Daily Schedule tab) */}
        {view === "DAILY" && canRecovery && (
          <form
            onSubmit={addManualBlock}
            className="bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-sm space-y-3"
          >
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#7a0d27]" />
              Add Manual Study Block (Conflict-Checked)
            </h2>
            <div className="grid sm:grid-cols-4 gap-3">
              <input
                value={manualTitle}
                onChange={(e) => setManualTitle(e.target.value)}
                required
                placeholder="e.g., Revise GST Council Notes"
                className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
              <input
                type="date"
                value={manualDate}
                onChange={(e) => setManualDate(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
              <div className="flex gap-2">
                <input
                  type="number"
                  min={15}
                  max={240}
                  value={manualMinutes}
                  onChange={(e) => setManualMinutes(Number(e.target.value))}
                  className="w-16 px-2 py-2 rounded-lg border border-slate-300 text-xs"
                />
                <select
                  value={manualType}
                  onChange={(e) =>
                    setManualType(e.target.value as "STUDY" | "REVISION" | "PRACTICE" | "MOCK")
                  }
                  className="flex-1 px-2 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                >
                  <option value="STUDY">Study</option>
                  <option value="REVISION">Revision</option>
                  <option value="PRACTICE">MCQ</option>
                  <option value="MOCK">Mock</option>
                </select>
              </div>
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white text-xs font-bold"
            >
              Add to Schedule
            </button>
          </form>
        )}

        {/* TAB 2: Plan 5 Daily Clock Template */}
        {view === "DAILY" && report?.plan5DailyTemplate && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#7a0d27]" />
                  Plan 5 — Conflict-Free Daily Clock Schedule
                </h2>
                <p className="text-[11px] text-slate-500">
                  Respects your wake/sleep window, work shifts, and daily commute so no study block clashes with fixed commitments.
                </p>
              </div>
              <Link
                href="/calendar"
                className="px-3 py-1.5 rounded-lg bg-[#7a0d27] text-white text-xs font-semibold"
              >
                Open Live Study Timer →
              </Link>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
              {report.plan5DailyTemplate.map((slot, idx) => (
                <div
                  key={`${slot.timeSlot}-${idx}`}
                  className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-[#7a0d27]">{slot.timeSlot}</span>
                    <Badge
                      tone={
                        slot.sessionType === "REVISION"
                          ? "amber"
                          : slot.sessionType === "PRACTICE"
                          ? "green"
                          : "blue"
                      }
                    >
                      {slot.sessionType} • {slot.minutes}m
                    </Badge>
                  </div>
                  <div className="text-xs font-bold text-slate-900">{slot.blockTitle}</div>
                  <div className="text-[11px] text-slate-600">{slot.purpose}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* PLAN 4: Weekly Timetable */}
        {view === "WEEKLY" && report?.plan4WeeklyTimetable && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <CalendarDays className="w-4 h-4 text-[#7a0d27]" />
                Plan 4 — Weekly Balanced Subject Rotation
              </h2>
              <p className="text-[11px] text-slate-500">
                High-weightage core concepts paired with secondary rotation, MCQ drills, Sunday mock/revision, and catch-up buffer.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3 font-semibold">Day</th>
                    <th className="py-2 pr-3 font-semibold">Primary Focus</th>
                    <th className="py-2 pr-3 font-semibold">Secondary / Language</th>
                    <th className="py-2 pr-3 font-semibold">Practice Mode</th>
                    <th className="py-2 pr-3 font-semibold">Hours</th>
                    <th className="py-2 font-semibold">Slot Purpose</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {report.plan4WeeklyTimetable.map((row) => (
                    <tr key={row.day}>
                      <td className="py-2.5 pr-3 font-bold text-slate-900">{row.day}</td>
                      <td className="py-2.5 pr-3 font-semibold text-[#7a0d27]">{row.mainSubject}</td>
                      <td className="py-2.5 pr-3 text-slate-700">{row.secondarySubject}</td>
                      <td className="py-2.5 pr-3">
                        <Badge tone="blue">{row.practiceType}</Badge>
                      </td>
                      <td className="py-2.5 pr-3 font-semibold">{row.plannedHours}h</td>
                      <td className="py-2.5 text-slate-600">{row.slotSummary}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* PLAN 3: Monthly Targets & Complete Roadmap */}
        {view === "MONTHLY" && (
          <div className="space-y-6">
            {report?.plan3MonthlyTargets && (
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Target className="w-4 h-4 text-[#7a0d27]" />
                    Monthly Goals &amp; Milestone Buffers
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Includes chapters, planned MCQs, revision blocks, mocks, and dedicated backlog catch-up buffer hours.
                  </p>
                </div>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {report.plan3MonthlyTargets.map((m) => (
                    <div
                      key={m.monthNo}
                      className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-[#7a0d27]">{m.label}</span>
                        <Badge tone="amber">Buffer: {m.backlogBufferHours}h</Badge>
                      </div>
                      <div className="text-[11px] text-slate-700">
                        <b>Subjects:</b> {m.subjects.join(", ")}
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 text-[11px] text-slate-700 pt-1 border-t border-slate-200/80">
                        <div>Topics Target: <b>{m.targetChapters}</b></div>
                        <div>Sessions: <b>{m.targetSessions}</b></div>
                        <div>MCQ Drill: <b>{m.targetMcqs}</b></div>
                        <div>Revisions: <b>{m.revisionBlocks}</b></div>
                        <div>Mocks: <b>{m.mockCount}</b></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {report && roadmap && (
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <Layers className="w-4 h-4 text-[#7a0d27]" />
                      Course Roadmap (8 Structured Phases)
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      {roadmap.completedTopics} completed &bull; {roadmap.remainingTopics} remaining &bull; Target completion: {roadmap.estimatedCompletionDate}
                    </p>
                  </div>
                  <Badge tone={roadmap.isFeasibleWithinWindow ? "green" : "amber"}>
                    {roadmap.isFeasibleWithinWindow ? "Feasible Within Horizon" : "Over-Scoped Window"}
                  </Badge>
                </div>
                <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-3">
                  {roadmap.phases.map((p) => (
                    <div
                      key={p.phaseNo}
                      className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-extrabold text-[#7a0d27]">Phase {p.phaseNo}</span>
                        <span className="text-[11px] font-semibold text-slate-500">~{p.estimatedDays}d</span>
                      </div>
                      <div className="text-xs font-bold text-slate-900">{p.title}</div>
                      <div className="text-[11px] text-slate-600">{p.objective}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Scheduled Study Sessions & Personal Daily Study Tasks (for DAILY / WEEKLY / MONTHLY tabs) */}
        {(view === "DAILY" || view === "WEEKLY" || view === "MONTHLY") && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <h2 className="text-sm font-bold text-slate-900">
                Today &amp; Upcoming Schedule ({visibleDates.length} day{visibleDates.length === 1 ? "" : "s"} shown)
              </h2>
              <button
                type="button"
                onClick={() => setView("OVERVIEW")}
                className="text-xs font-bold text-[#7a0d27] hover:underline inline-flex items-center gap-1"
              >
                <History className="w-3.5 h-3.5" /> View Completed Daily Study History ({studySummary?.totalStudyHoursTillDate ?? 0}h logged) →
              </button>
            </div>
            {visibleDates.map((dt) => {
              const dayTasks = dailyStudyTasks.filter((t) => t.studyDate === dt);
              const dayPlanTotal = groupedByDate[dt].reduce((a, b) => a + b.scheduledMinutes, 0);
              const dayTaskTotal = dayTasks.reduce((a, b) => a + b.durationMinutes, 0);
              return (
              <div
                key={dt}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3"
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <div className="font-bold text-sm text-slate-900 flex items-center gap-2">
                    <CalendarDays className="w-4 h-4 text-[#7a0d27]" />
                    <span>{dt}</span>
                    {dt === todayKeyStr && <Badge tone="maroon">Today</Badge>}
                  </div>
                  <span className="text-xs text-slate-500">
                    Total Planned: <b>{formatMinutes(dayPlanTotal + dayTaskTotal)}</b>
                  </span>
                </div>

                {/* Personal & Suggested Daily Study Tasks for this date */}
                {dayTasks.length > 0 && (
                  <div className="space-y-2 pb-1">
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#7a0d27]">
                      My Daily Study Tasks ({dayTasks.filter((t) => t.status === "COMPLETED").length}/{dayTasks.length} Done)
                    </div>
                    <div className="grid md:grid-cols-2 gap-2.5">
                      {dayTasks.map((task) => (
                        <div
                          key={task.id}
                          className={`p-3 rounded-xl border space-y-2 ${
                            task.status === "COMPLETED"
                              ? "border-emerald-200 bg-emerald-50/40"
                              : "border-[#eadcdf] bg-[#faf6f2]/70"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-xs font-extrabold text-[#1f1216] truncate">
                                {task.subjectName}: {task.topicName}
                              </div>
                              <div className="text-[11px] text-[#5d4249]">
                                {task.chapterName} &bull; {task.sessionName} ({formatHm12h(task.sessionStartTime)}–{formatHm12h(task.sessionEndTime)}) &bull; {task.durationMinutes}m
                                {(task.actualMinutes ?? 0) > 0 && (
                                  <span className="ml-1 font-bold text-emerald-700">&bull; {task.actualMinutes}m tracked</span>
                                )}
                              </div>
                            </div>
                            <Badge
                              tone={
                                task.status === "COMPLETED"
                                  ? "green"
                                  : task.status === "IN_PROGRESS"
                                  ? "blue"
                                  : "amber"
                              }
                            >
                              {task.status === "COMPLETED" ? "Done" : task.status === "IN_PROGRESS" ? "Running" : "Pending"}
                            </Badge>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[#eadcdf]">
                            {task.status !== "COMPLETED" && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => startDailyTaskFromPlan(task)}
                                className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-800 text-[11px] font-bold inline-flex items-center gap-1"
                              >
                                <PlayCircle className="w-3 h-3" /> Start Timer
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => toggleDailyTaskCompleteInPlan(task)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 ${
                                task.status === "COMPLETED"
                                  ? "bg-white border border-slate-300 text-slate-700"
                                  : "bg-emerald-700 hover:bg-emerald-800 text-white"
                              }`}
                            >
                              <CheckCircle2 className="w-3 h-3" />{" "}
                              {task.status === "COMPLETED" ? "Reopen" : "Mark Complete"}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {groupedByDate[dt].length > 0 && (
                <div className="grid md:grid-cols-2 gap-3">
                  {groupedByDate[dt].map((s) => (
                    <div
                      key={s.id}
                      className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-900 truncate">
                            {s.title}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {s.sessionType === "STUDY"
                              ? "Concept Study"
                              : s.sessionType === "REVISION"
                              ? "Revision"
                              : s.sessionType === "PRACTICE"
                              ? "MCQ Practice"
                              : "Mock Test"}{" "}
                            • {formatMinutes(s.scheduledMinutes)}
                            {s.plannedTimeSlot ? ` • ${formatTimeSlotRange(s.plannedTimeSlot)}` : ""}
                            {s.isManual ? " • Added Manually" : ""}
                          </div>
                        </div>
                        <Badge
                          tone={
                            s.status === "COMPLETED"
                              ? "green"
                              : s.status === "MISSED"
                              ? "red"
                              : "amber"
                          }
                        >
                          {s.status === "COMPLETED" ? "Done" : s.status === "MISSED" ? "Missed" : "Upcoming"}
                        </Badge>
                      </div>
                      {s.priorityReason && (
                        <div className="text-[11px] text-blue-700">Why: {s.priorityReason}</div>
                      )}
                      <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/70">
                        {s.topicId ? (
                          <Link
                            href={`/study/${s.topicId}`}
                            className="text-[11px] text-blue-700 font-semibold hover:underline"
                          >
                            Open Topic →
                          </Link>
                        ) : (
                          <span />
                        )}
                        {s.status !== "COMPLETED" && (
                          <input
                            type="date"
                            aria-label="Reschedule session date"
                            defaultValue={s.date}
                            onChange={(e) => moveSessionDate(s.id, e.target.value)}
                            className="px-2 py-0.5 rounded border border-slate-300 text-[11px] bg-white"
                          />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                )}
              </div>
              );
            })}
          </div>
        )}
      </div>
    </StudentShell>
  );
}
