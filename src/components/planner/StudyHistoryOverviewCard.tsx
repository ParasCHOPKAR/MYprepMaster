"use client";

import { useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock,
  History,
  RefreshCw,
  Target,
  TrendingUp,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { formatMinutes } from "@/lib/utils/format";
import type { StudentCommandCentrePayload } from "@/services/command-centre.service";
import type { UnifiedStudySummary } from "@/services/study-sync.service";

const KIND_BADGE: Record<
  "DAILY_TASK" | "STUDY_PLAN" | "TIMESHEET" | "CALENDAR",
  { label: string; tone: "maroon" | "blue" | "amber" | "green" }
> = {
  DAILY_TASK: { label: "Daily Task", tone: "maroon" },
  STUDY_PLAN: { label: "Study Plan", tone: "blue" },
  TIMESHEET: { label: "IST Timesheet", tone: "amber" },
  CALENDAR: { label: "Calendar Timer", tone: "green" },
};

export function StudyHistoryOverviewCard({
  studySummary,
  planOverview,
  currentView = "overview",
  onSyncPlanClick,
  syncingPlan = false,
}: {
  studySummary?: UnifiedStudySummary | null;
  planOverview?: StudentCommandCentrePayload["planOverview"] | null;
  currentView?: "overview" | "my-plan";
  onSyncPlanClick?: () => void;
  syncingPlan?: boolean;
}) {
  const [historyFilter, setHistoryFilter] = useState<"7D" | "ALL">("7D");

  if (!studySummary) return null;

  const visibleDays =
    historyFilter === "7D"
      ? studySummary.dailyHistory.slice(0, 7)
      : studySummary.dailyHistory;

  const maxSubjectMins = Math.max(
    60,
    studySummary.subjectHoursTillDate[0]?.totalMinutes ?? 60
  );

  return (
    <div
      id="study-history"
      className="bg-white rounded-2xl border border-[#eadcdf] p-4 sm:p-5 shadow-xs space-y-5"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#f3e8eb] pb-3.5">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#fdf2f4] border border-[#e7c5ce] text-[#7a0d27] text-[10px] font-extrabold uppercase tracking-wider">
            <History className="w-3 h-3" />
            Cumulative Progress &amp; Daily Study History (Till {studySummary.asOfDate})
          </div>
          <h2 className="text-base font-extrabold text-[#1f1216]">
            Total Study Hours Till Date &amp; Day-by-Day Record
          </h2>
          <p className="text-xs text-[#6e5a60]">
            Since {studySummary.planStartDate} &bull; Live synced across Today&apos;s Tasks, IST Timesheet, Calendar Timer, and{" "}
            <Link href="/my-plan" className="text-[#7a0d27] font-bold hover:underline">
              My Study Plan
            </Link>
            .
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onSyncPlanClick && (
            <button
              type="button"
              disabled={syncingPlan}
              onClick={onSyncPlanClick}
              className="px-3 py-1.5 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] disabled:opacity-60 text-white text-xs font-extrabold inline-flex items-center gap-1.5 transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncingPlan ? "animate-spin" : ""}`} />
              {syncingPlan ? "Syncing Plan..." : "Sync Study Plan"}
            </button>
          )}
          {currentView === "overview" ? (
            <Link
              href="/my-plan"
              className="px-3 py-1.5 rounded-xl border border-[#e3cfd4] hover:bg-[#fdf2f4] text-[#7a0d27] text-xs font-bold inline-flex items-center gap-1"
            >
              Open My Study Plan →
            </Link>
          ) : (
            <Link
              href="/dashboard"
              className="px-3 py-1.5 rounded-xl border border-[#e3cfd4] hover:bg-[#fdf2f4] text-[#7a0d27] text-xs font-bold inline-flex items-center gap-1"
            >
              Back to Overview →
            </Link>
          )}
        </div>
      </div>

      {/* 5 Summary KPI Tiles (Till Current Date) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 text-xs">
        <div className="p-3 rounded-xl bg-gradient-to-br from-[#7a0d27] to-[#4c0717] text-white space-y-0.5">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#f8d77d]">
            Total Study Till Date
          </div>
          <div className="text-xl font-extrabold">
            {studySummary.totalStudyHoursTillDate}h
          </div>
          <div className="text-[11px] text-[#f5dce2]">
            {formatMinutes(studySummary.totalStudyMinutesTillDate)} &bull;{" "}
            {studySummary.activeStudyDaysCount} active day(s)
          </div>
        </div>

        <div className="p-3 rounded-xl bg-[#faf6f2] border border-[#eadcdf] space-y-0.5">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#6e5a60]">
            Today / 7d / 30d
          </div>
          <div className="text-base font-extrabold text-[#1f1216]">
            {formatMinutes(studySummary.todayStudyMinutes)} today
          </div>
          <div className="text-[11px] text-[#5d4249]">
            7d: <b>{formatMinutes(studySummary.weekStudyMinutes)}</b> &bull; 30d:{" "}
            <b>{formatMinutes(studySummary.monthStudyMinutes)}</b>
          </div>
        </div>

        <div className="p-3 rounded-xl bg-[#faf6f2] border border-[#eadcdf] space-y-0.5">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#6e5a60]">
            Plan Pace &amp; Blocks
          </div>
          <div className="text-base font-extrabold text-[#7a0d27]">
            {studySummary.planStats.planAdherencePct}% pace
          </div>
          <div className="text-[11px] text-[#5d4249]">
            {studySummary.planStats.totalScheduledSessions > 0
              ? `${studySummary.planStats.completedScheduledSessions}/${studySummary.planStats.totalScheduledSessions} plan blocks`
              : `${studySummary.dailyTasksTillDate.completed}/${studySummary.dailyTasksTillDate.total} tasks`}{" "}
            &bull; Avg {formatMinutes(studySummary.avgMinutesPerActiveDay)}/day
          </div>
        </div>

        <div className="p-3 rounded-xl bg-[#faf6f2] border border-[#eadcdf] space-y-0.5">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#6e5a60]">
            Daily Tasks Till Date
          </div>
          <div className="text-base font-extrabold text-emerald-800">
            {studySummary.dailyTasksTillDate.completed}/{studySummary.dailyTasksTillDate.total} done
          </div>
          <div className="text-[11px] text-[#5d4249]">
            Today: {studySummary.dailyTasksTillDate.todayCompleted}/
            {studySummary.dailyTasksTillDate.todayTotal} &bull;{" "}
            {studySummary.dailyTasksTillDate.inProgress} live
          </div>
        </div>

        <div className="p-3 rounded-xl bg-[#faf6f2] border border-[#eadcdf] space-y-0.5">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#6e5a60]">
            MCQs &amp; Remaining Hrs
          </div>
          <div className="text-base font-extrabold text-[#1f1216]">
            {studySummary.totalMcqsAttemptedTillDate} MCQs ({studySummary.overallAccuracyPct}%)
          </div>
          <div className="text-[11px] text-[#5d4249]">
            {planOverview
              ? `${planOverview.estimatedRemainingHours}h left of ${studySummary.planStats.estimatedRequiredHours || planOverview.estimatedRemainingHours}h`
              : `${studySummary.planStats.remainingHoursTillTarget}h left`}
          </div>
        </div>
      </div>

      {/* Subject-wise Total Hours Breakdown */}
      {studySummary.subjectHoursTillDate.length > 0 && (
        <div className="p-3.5 rounded-xl bg-[#faf6f2] border border-[#eadcdf] space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-extrabold text-[#1f1216] flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-[#7a0d27]" />
              Subject-Wise Study Hours Logged (Till Date)
            </span>
            <span className="text-[11px] text-[#6e5a60]">
              Across {studySummary.subjectHoursTillDate.length} subject(s)
            </span>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {studySummary.subjectHoursTillDate.slice(0, 6).map((sh) => {
              const pct = Math.min(100, Math.round((sh.totalMinutes / maxSubjectMins) * 100));
              return (
                <div
                  key={sh.subjectId}
                  className="p-2.5 rounded-lg bg-white border border-[#eadcdf] space-y-1 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#1f1216] truncate">{sh.subjectName}</span>
                    <span className="font-extrabold text-[#7a0d27] shrink-0">
                      {sh.totalMinutes > 0 ? formatMinutes(sh.totalMinutes) : `${sh.tasksCompletedCount} task`}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#f4e8eb] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#7a0d27]"
                      style={{ width: `${Math.max(8, pct)}%` }}
                    />
                  </div>
                  <div className="text-[10px] text-[#6e5a60]">
                    {sh.sessionsCount} session(s) &bull; {sh.tasksCompletedCount} daily task(s) done
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Day-by-Day Study History */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-extrabold text-[#1f1216] flex items-center gap-1.5">
            <CalendarDays className="w-4 h-4 text-[#7a0d27]" />
            Daily Study History ({visibleDays.length} day{visibleDays.length === 1 ? "" : "s"})
          </div>
          <div className="flex items-center gap-1.5 text-[11px]">
            <button
              type="button"
              onClick={() => setHistoryFilter("7D")}
              className={`px-2.5 py-1 rounded-lg font-bold border ${
                historyFilter === "7D"
                  ? "bg-[#7a0d27] text-white border-[#7a0d27]"
                  : "bg-[#faf6f2] text-[#4b383d] border-[#e3cfd4]"
              }`}
            >
              Recent 7 Days
            </button>
            <button
              type="button"
              onClick={() => setHistoryFilter("ALL")}
              className={`px-2.5 py-1 rounded-lg font-bold border ${
                historyFilter === "ALL"
                  ? "bg-[#7a0d27] text-white border-[#7a0d27]"
                  : "bg-[#faf6f2] text-[#4b383d] border-[#e3cfd4]"
              }`}
            >
              All Days ({studySummary.dailyHistory.length})
            </button>
            <Link
              href="/calendar"
              className="px-2.5 py-1 rounded-lg border border-[#e3cfd4] text-[#7a0d27] font-bold hover:bg-[#fdf2f4]"
            >
              Calendar →
            </Link>
            <Link
              href="/timesheet"
              className="px-2.5 py-1 rounded-lg border border-[#e3cfd4] text-[#7a0d27] font-bold hover:bg-[#fdf2f4]"
            >
              IST Timesheet →
            </Link>
          </div>
        </div>

        {visibleDays.length === 0 ? (
          <div className="p-6 rounded-xl bg-[#faf6f2] border border-dashed border-[#d9bcc4] text-center text-xs text-[#6e5a60]">
            No daily study sessions logged yet. Start any task in Today&apos;s Study or Calendar Timer to begin building your cumulative history.
          </div>
        ) : (
          <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
            {visibleDays.map((day) => (
              <div
                key={day.date}
                className={`p-3.5 rounded-xl border space-y-2 ${
                  day.isToday
                    ? "border-[#7a0d27]/40 bg-[#fdf8f9]"
                    : "border-[#eadcdf] bg-[#faf6f2]/60"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-extrabold text-[#1f1216]">{day.date}</span>
                    {day.isToday && <Badge tone="maroon">Today</Badge>}
                    {day.subjects.slice(0, 3).map((sub) => (
                      <span
                        key={sub}
                        className="px-2 py-0.5 rounded-full bg-white border border-[#e3cfd4] text-[10px] font-bold text-[#5e2937]"
                      >
                        {sub}
                      </span>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="font-extrabold text-emerald-800 inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {formatMinutes(day.totalMinutesStudied)} studied
                    </span>
                    {day.plannedMinutes > 0 && (
                      <span className="text-[#6e5a60]">
                        / {formatMinutes(day.plannedMinutes)} planned ({day.goalCompletionPct}%)
                      </span>
                    )}
                    <Badge
                      tone={
                        day.tasksCompletedCount > 0 && day.tasksCompletedCount >= day.tasksTotalCount
                          ? "green"
                          : day.totalMinutesStudied > 0
                          ? "blue"
                          : "amber"
                      }
                    >
                      {day.tasksCompletedCount}/{day.tasksTotalCount} tasks
                    </Badge>
                    {day.mcqsAttempted > 0 && (
                      <span className="text-[#7a0d27] font-bold inline-flex items-center gap-0.5">
                        <Target className="w-3 h-3" /> {day.mcqsAttempted} MCQs
                      </span>
                    )}
                  </div>
                </div>

                {day.items.length > 0 ? (
                  <div className="grid sm:grid-cols-2 gap-1.5">
                    {day.items.map((item) => {
                      const badge = KIND_BADGE[item.kind];
                      const isDone = item.status === "COMPLETED";
                      return (
                        <div
                          key={`${item.kind}-${item.id}`}
                          className="p-2 rounded-lg bg-white border border-[#eadcdf] flex items-center justify-between gap-2 text-[11px]"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              {isDone ? (
                                <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                              ) : (
                                <BookOpen className="w-3 h-3 text-amber-600 shrink-0" />
                              )}
                              <span className="font-bold text-[#1f1216] truncate">
                                {item.title}
                              </span>
                            </div>
                            <div className="text-[10px] text-[#6e5a60] truncate pl-4">
                              {item.subjectName} &bull; {badge.label}
                              {item.mcqsAttempted > 0 ? ` • ${item.mcqsAttempted} MCQs` : ""}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="font-extrabold text-[#7a0d27]">
                              {item.minutes > 0 ? formatMinutes(item.minutes) : `${item.plannedMinutes}m`}
                            </div>
                            <div className="text-[9px] text-[#6e5a60]">
                              {isDone ? "Completed" : item.status === "IN_PROGRESS" ? "In Progress" : "Planned"}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-[11px] text-[#6e5a60]">
                    No sessions or tasks recorded on {day.date} yet.
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
