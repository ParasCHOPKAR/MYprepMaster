"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Layers,
  ListChecks,
  PlayCircle,
  RotateCcw,
  Target,
} from "lucide-react";
import { StudentShell } from "@/components/layout/StudentShell";
import { Badge } from "@/components/ui/Badge";
import { DailyStudyTaskPlanner } from "@/components/planner/DailyStudyTaskPlanner";
import {
  clearGlobalStudyTimerIfMatches,
  launchGlobalStudyTimer,
  notifyStudyHistoryUpdated,
  STUDY_HISTORY_SYNC_EVENT,
  syncGlobalStudyTimerFromServerEntry,
} from "@/lib/utils/timer";
import { getIstDateKey } from "@/lib/utils/ist-time";
import { formatTimeSlotRange } from "@/lib/utils/routine-ui";
import type { StudentCommandCentrePayload, TodayTaskItem } from "@/services/command-centre.service";

const STATUS_BADGE: Record<
  TodayTaskItem["status"],
  { label: string; tone: "green" | "blue" | "amber" | "slate" }
> = {
  NOT_STARTED: { label: "Not Started", tone: "slate" },
  IN_PROGRESS: { label: "Studying Now", tone: "blue" },
  LEARNING_COMPLETED: { label: "Reading Done", tone: "amber" },
  PRACTICE_COMPLETED: { label: "Practice Done", tone: "green" },
  MASTERED: { label: "Mastered", tone: "green" },
};

const SESSION_TYPE_LABEL: Record<TodayTaskItem["sessionType"], string> = {
  STUDY: "Concept Study",
  REVISION: "Revision",
  PRACTICE: "MCQ Practice",
  MOCK: "Mock Test",
};

export default function TodayStudyPage() {
  const [data, setData] = useState<StudentCommandCentrePayload | null>(null);
  const [busyId, setBusyId] = useState<string>("");
  const [message, setMessage] = useState<string>("");
  const [plannerSectionTab, setPlannerSectionTab] = useState<"CUSTOM_PLANNER" | "GUIDED_SYLLABUS">("CUSTOM_PLANNER");

  async function loadToday() {
    const res = await fetch("/api/today", { cache: "no-store" });
    if (res.ok) {
      const json = await res.json();
      setData(json.commandCentre);
    }
  }

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/today", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)),
      fetch("/api/timesheet", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)),
    ]).then(([json, ts]) => {
      if (!active) return;
      if (json?.commandCentre) setData(json.commandCentre);
      if (ts?.timesheet) {
        syncGlobalStudyTimerFromServerEntry(ts.timesheet.activeTimerEntry ?? ts.timesheet.activeRunningEntry);
      }
    });
    function handleSync() {
      void loadToday();
    }
    window.addEventListener(STUDY_HISTORY_SYNC_EVENT, handleSync);
    return () => {
      active = false;
      window.removeEventListener(STUDY_HISTORY_SYNC_EVENT, handleSync);
    };
  }, []);

  async function runTaskAction(
    action: "start-task" | "complete-learning" | "complete-practice" | "mark-mastered",
    task: TodayTaskItem
  ) {
    setBusyId(task.sessionId);
    setMessage("");

    if (action === "start-task") {
      let startedEntryId: string | undefined;
      try {
        const tsRes = await fetch("/api/timesheet", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "start",
            taskTitle: `${task.subjectName}: ${task.topicTitle}`,
            category: "STUDY_LEARNING",
            sourceType: "STUDY_PLAN",
            sourceRefId: task.sessionId,
            plannedMinutes: task.plannedMinutes,
            date: getIstDateKey(),
          }),
        });
        if (tsRes.ok) {
          const tsJson = await tsRes.json().catch(() => null);
          startedEntryId = tsJson?.startedEntry?.id;
        }
      } catch {
        // Non-blocking fallback: still start browser timer
      }
      launchGlobalStudyTimer({
        title: task.topicTitle,
        subjectId: task.subjectId,
        chapterLabel: task.chapterName,
        sessionId: task.sessionId,
        timesheetEntryId: startedEntryId,
        plannedMinutes: task.plannedMinutes,
        source: "TODAY_GUIDED",
      });
    }

    const res = await fetch("/api/today", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action,
        sessionId: task.sessionId,
        topicId: task.topicId,
        addMinutes: action === "start-task" ? 10 : 20,
        mcqsAttempted:
          action === "complete-practice" || action === "mark-mastered"
            ? task.practiceTargetMcqs
            : 0,
        correctAnswers:
          action === "complete-practice" || action === "mark-mastered"
            ? Math.round(task.practiceTargetMcqs * 0.8)
            : 0,
        understandingRating: action === "mark-mastered" ? 5 : 4,
      }),
    });
    setBusyId("");
    if (res.ok) {
      const json = await res.json();
      setData(json.commandCentre);
      if (action === "complete-practice" || action === "mark-mastered") {
        clearGlobalStudyTimerIfMatches({ sessionId: task.sessionId });
      }
      notifyStudyHistoryUpdated();
      setMessage(
        action === "complete-learning"
          ? `Lesson completed for "${task.topicTitle}". Next step: solve ${task.practiceTargetMcqs} MCQs to complete practice criteria!`
          : action === "complete-practice"
          ? `Practice completed & spaced revision queued for "${task.topicTitle}"!`
          : action === "mark-mastered"
          ? `Marked "${task.topicTitle}" as Mastered across Today, Syllabus Explorer, Overview & History!`
          : `Started "${task.topicTitle}" — synced to Global Focus Timer, IST Daily Timesheet & Calendar!`
      );
    } else {
      loadToday();
    }
  }

  const fq = data?.fiveQuestions;
  const tasks = data?.todayTasks ?? [];

  return (
    <StudentShell>
      <div className="space-y-6">
        {/* Hero & A. Unified Daily Summary Strip */}
        <div className="bg-gradient-to-r from-[#5a081c] via-[#7a0d27] to-[#490616] text-white rounded-2xl p-5 sm:p-6 shadow-md space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-[#e5b339] text-[#2b1016] text-[10px] font-extrabold uppercase tracking-wider">
                Today&apos;s Study &bull; {fq?.tasksTotalCount ?? tasks.length} Task
                {(fq?.tasksTotalCount ?? tasks.length) === 1 ? "" : "s"}
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold">
                Your Study Tasks for Today ({fq?.tasksCompletedCount ?? 0}/{fq?.tasksTotalCount ?? 0} Completed &bull; {fq?.tasksCompletionPct ?? 0}%)
              </h1>
              <p className="text-xs text-[#f6dce2]">
                {fq?.tasksInProgressCount ?? 0} in progress &bull; {fq?.tasksPendingCount ?? 0} pending &bull;{" "}
                {Math.round((fq?.studyTimeTodayMinutes ?? 0) / 60 * 10) / 10}h actual studied today
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/calendar"
                className="px-4 py-2 rounded-xl bg-[#e5b339] hover:bg-[#d49a24] text-[#2b1016] text-xs font-extrabold flex items-center gap-1.5"
              >
                <Clock className="w-4 h-4" /> Study Timer &amp; Calendar
              </Link>
              <Link
                href="/timesheet"
                className="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold"
              >
                Daily Timesheet
              </Link>
              <Link
                href="/my-plan"
                className="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold"
              >
                Full Study Plan →
              </Link>
            </div>
          </div>
        </div>

        {message && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-semibold">
            {message}
          </div>
        )}

        {/* Section Toggle: Personalized Daily Study Task Planner vs Guided Syllabus Checklists */}
        <div className="flex flex-wrap items-center gap-2 bg-white p-2 rounded-2xl border border-[#eadcdf] shadow-2xs">
          <button
            type="button"
            onClick={() => setPlannerSectionTab("CUSTOM_PLANNER")}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold transition ${
              plannerSectionTab === "CUSTOM_PLANNER"
                ? "bg-[#7a0d27] text-white shadow-xs"
                : "text-[#4b383d] hover:bg-[#faf6f2]"
            }`}
          >
            My Personalized Daily Study Tasks (Own + Suggested)
          </button>
          <button
            type="button"
            onClick={() => setPlannerSectionTab("GUIDED_SYLLABUS")}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold transition ${
              plannerSectionTab === "GUIDED_SYLLABUS"
                ? "bg-[#7a0d27] text-white shadow-xs"
                : "text-[#4b383d] hover:bg-[#faf6f2]"
            }`}
          >
            Guided Lesson &amp; MCQ Roadmap ({tasks.length})
          </button>
        </div>

        {plannerSectionTab === "CUSTOM_PLANNER" && (
          <DailyStudyTaskPlanner variant="full" onTasksChanged={() => void loadToday()} />
        )}

        {plannerSectionTab === "GUIDED_SYLLABUS" && (
          <>
        {/* Guidance Alerts */}
        {data && data.guidanceActions.length > 0 && (
          <div className="grid md:grid-cols-2 gap-3">
            {data.guidanceActions.slice(0, 2).map((ga) => (
              <div
                key={ga.id}
                className="bg-white rounded-2xl border border-[#eadcdf] p-4 shadow-sm flex items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#7a0d27]">
                    Automatic Guidance • {ga.trigger}
                  </div>
                  <div className="text-xs font-bold text-[#1f1216]">{ga.title}</div>
                  <div className="text-[11px] text-[#6e5a60]">{ga.description}</div>
                </div>
                <Link
                  href={ga.href}
                  className="px-3 py-1.5 rounded-lg bg-[#fdf2f4] border border-[#e7c5ce] text-[#7a0d27] text-xs font-bold shrink-0 hover:bg-[#7a0d27] hover:text-white transition"
                >
                  {ga.actionLabel} →
                </Link>
              </div>
            ))}
          </div>
        )}

        {/* Actionable Daily Tasks List */}
        {tasks.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#eadcdf] p-8 text-center space-y-3">
            <ListChecks className="w-8 h-8 text-[#7a0d27] mx-auto" />
            <h2 className="text-base font-bold text-[#1f1216]">No tasks scheduled for today yet</h2>
            <p className="text-xs text-[#6e5a60]">
              Generate or regenerate your AI Study Architect schedule to populate today&apos;s step-by-step tasks.
            </p>
            <Link
              href="/onboarding"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#7a0d27] text-white text-xs font-bold"
            >
              Configure Study Plan <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : (
          <div className="space-y-5">
            {tasks.map((task, idx) => {
              const badge = STATUS_BADGE[task.status];
              const isBusy = busyId === task.sessionId;
              return (
                <div
                  key={task.sessionId}
                  className="bg-white rounded-2xl border border-[#eadcdf] p-6 shadow-sm space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#f3e8eb] pb-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-extrabold text-[#7a0d27] uppercase">
                          Task {idx + 1} – {task.subjectName}
                        </span>
                        <Badge tone={badge.tone}>{badge.label}</Badge>
                        <span className="text-[11px] font-semibold text-[#6e5a60]">
                          {formatTimeSlotRange(task.timeSlotLabel)}
                        </span>
                      </div>
                      <h2 className="text-lg font-extrabold text-[#1f1216]">{task.topicTitle}</h2>
                      <div className="text-xs text-[#6e5a60]">
                        {task.chapterName} &bull; {SESSION_TYPE_LABEL[task.sessionType] ?? task.sessionType}
                      </div>
                    </div>

                    <div className="text-right text-xs">
                      <div className="font-bold text-[#1f1216]">
                        Planned: {task.plannedMinutes} min
                      </div>
                      <div className="text-[#6e5a60]">Completed: {task.completedMinutes} min</div>
                    </div>
                  </div>

                  {/* Checklist ("What you need to do") */}
                  <div className="grid lg:grid-cols-12 gap-4">
                    <div className="lg:col-span-6 p-4 rounded-xl bg-[#faf6f2] border border-[#eadcdf] space-y-2">
                      <div className="text-xs font-extrabold text-[#7a0d27] flex items-center gap-1.5">
                        <ListChecks className="w-4 h-4" /> What you need to do
                      </div>
                      <ul className="space-y-1.5 text-xs text-[#3b2329] list-disc pl-4">
                        {task.checklistSteps.map((stepTxt) => (
                          <li key={stepTxt}>{stepTxt}</li>
                        ))}
                      </ul>
                    </div>

                    {/* Structured 11-Field Specification Table */}
                    <div className="lg:col-span-6 grid sm:grid-cols-2 gap-2 text-xs">
                      <div className="p-2.5 rounded-lg border border-[#eadcdf]">
                        <div className="text-[10px] font-bold text-[#6e5a60] uppercase">
                          Learning Objective
                        </div>
                        <div className="text-[#1f1216] font-medium mt-0.5">
                          {task.learningObjective}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-lg border border-[#eadcdf]">
                        <div className="text-[10px] font-bold text-[#6e5a60] uppercase">
                          Study Material
                        </div>
                        <div className="text-[#1f1216] font-medium mt-0.5">
                          {task.studyMaterial.length > 0
                            ? task.studyMaterial.join(", ")
                            : "MyPrepMaster Lesson Notes & Syllabus"}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-lg border border-[#eadcdf]">
                        <div className="text-[10px] font-bold text-[#6e5a60] uppercase">
                          Practice Target &amp; Revision
                        </div>
                        <div className="text-[#1f1216] font-medium mt-0.5">
                          {task.practiceTargetMcqs} MCQs &bull; {task.revisionNote}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-lg border border-[#eadcdf]">
                        <div className="text-[10px] font-bold text-[#6e5a60] uppercase">
                          Performance &amp; Criteria
                        </div>
                        <div className="text-[#1f1216] font-medium mt-0.5">
                          {task.performanceSummary}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Action Controls */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#f3e8eb]">
                    <div className="text-[11px] font-semibold text-[#5d4249]">
                      <Layers className="w-3.5 h-3.5 inline mr-1 text-[#7a0d27]" />
                      Next Action: <b className="text-[#1f1216]">{task.nextAction}</b>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {task.topicId && (
                        <Link
                          href={`/study/${task.topicId}`}
                          className="px-3 py-1.5 rounded-lg border border-[#e3cfd4] bg-white hover:bg-[#faf6f2] text-xs font-bold text-[#1f1216] flex items-center gap-1"
                        >
                          <BookOpen className="w-3.5 h-3.5 text-[#7a0d27]" /> View Lesson Details
                        </Link>
                      )}
                      {task.status === "NOT_STARTED" && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => runTaskAction("start-task", task)}
                          className="px-3.5 py-1.5 rounded-lg bg-[#7a0d27] hover:bg-[#5e091e] text-white text-xs font-bold flex items-center gap-1"
                        >
                          <PlayCircle className="w-3.5 h-3.5" /> Start This Task
                        </button>
                      )}
                      {(task.status === "NOT_STARTED" || task.status === "IN_PROGRESS") && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => runTaskAction("complete-learning", task)}
                          className="px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold"
                        >
                          Mark Learning Completed
                        </button>
                      )}
                      <Link
                        href={task.topicId ? `/practice?topicId=${task.topicId}` : "/practice"}
                        className="px-3.5 py-1.5 rounded-xl bg-[#4a0717] hover:bg-[#7a0d27] text-white text-xs font-bold flex items-center gap-1 transition-colors"
                      >
                        <Target className="w-3.5 h-3.5" /> Solve {task.practiceTargetMcqs} MCQs
                      </Link>
                      {task.status !== "PRACTICE_COMPLETED" && task.status !== "MASTERED" && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => runTaskAction("complete-practice", task)}
                          className="px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Complete Practice
                        </button>
                      )}
                      {task.status === "PRACTICE_COMPLETED" && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => runTaskAction("mark-mastered", task)}
                          className="px-3.5 py-1.5 rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold flex items-center gap-1"
                        >
                          <RotateCcw className="w-3.5 h-3.5" /> Mark Mastered
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
          </>
        )}
        {/* F. Daily Review & Next Steps */}
        {data && (
          <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f1e5e8] pb-2.5">
              <div>
                <h2 className="text-sm font-extrabold text-[#1f1216]">Daily Review &amp; Next Steps</h2>
                <p className="text-[11px] text-[#6e5a60]">
                  End-of-day check across completed work, pending tasks, due revisions, and backlog safety.
                </p>
              </div>
              <Link
                href="/my-plan"
                className="text-xs font-bold text-[#7a0d27] hover:underline"
              >
                Open My Study Plan →
              </Link>
            </div>
            <div className="grid sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-[#faf6f2] border border-[#eadcdf]">
                <div className="text-[10px] font-bold uppercase text-[#6e5a60]">Today Summary</div>
                <div className="font-extrabold text-[#1f1216] mt-0.5">
                  {fq?.tasksCompletedCount ?? 0} done &bull; {(fq?.tasksInProgressCount ?? 0) + (fq?.tasksPendingCount ?? 0)} remaining
                </div>
                <div className="text-[11px] text-[#5d4249] mt-0.5">
                  {Math.round((fq?.studyTimeTodayMinutes ?? 0) / 60 * 10) / 10}h tracked
                </div>
              </div>
              <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200">
                <div className="text-[10px] font-bold uppercase text-amber-900">Revision Queue</div>
                <div className="font-extrabold text-[#1f1216] mt-0.5">
                  {fq?.dueRevisionsCount ?? 0} item(s) due today
                </div>
                <Link href="/revision" className="text-[11px] font-bold text-[#7a0d27] hover:underline">
                  Review Spaced Recall →
                </Link>
              </div>
              <div className="p-3 rounded-xl bg-[#faf6f2] border border-[#eadcdf]">
                <div className="text-[10px] font-bold uppercase text-[#6e5a60]">Next Recommended</div>
                <div className="font-extrabold text-[#1f1216] mt-0.5 truncate">
                  {fq?.nextTaskTitle || "Plan tomorrow's subjects"}
                </div>
                <Link href="/dashboard" className="text-[11px] font-bold text-[#7a0d27] hover:underline">
                  View Overview &amp; Check-in →
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </StudentShell>
  );
}
