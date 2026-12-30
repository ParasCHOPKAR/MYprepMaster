"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  History,
  Pause,
  Play,
  Plus,
  Square,
  Trash2,
} from "lucide-react";
import { StudentShell } from "@/components/layout/StudentShell";
import { Badge } from "@/components/ui/Badge";
import { LiveIndianClock } from "@/components/timesheet/LiveIndianClock";
import { ROUTINE_CATEGORY_META } from "@/services/availability.service";
import {
  formatElapsedHms,
  formatIstTimeFromIso,
  formatTrackedDurationHuman,
  getIstDateKey,
} from "@/lib/utils/ist-time";
import { formatDurationHuman, getFriendlyCategory } from "@/lib/utils/routine-ui";
import {
  clearGlobalStudyTimerIfMatches,
  launchGlobalStudyTimer,
  notifyStudyHistoryUpdated,
  STUDY_HISTORY_SYNC_EVENT,
  syncGlobalStudyTimerFromServerEntry,
} from "@/lib/utils/timer";
import type { DailyTimesheetPayload, TimesheetPresetTask } from "@/services/timesheet.service";
import type { DailyTimeEntry, RoutineActivityCategory } from "@/types/domain";

function addDaysIstIso(dateIso: string, delta: number): string {
  const dt = new Date(`${dateIso}T06:00:00.000Z`);
  dt.setUTCDate(dt.getUTCDate() + delta);
  return getIstDateKey(dt);
}

function escapeCsvCell(val: unknown): string {
  const raw = String(val ?? "");
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export default function DailyTimesheetPage() {
  const [selectedDate, setSelectedDate] = useState<string>(() => getIstDateKey());
  const [data, setData] = useState<DailyTimesheetPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState("");
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [feedback, setFeedback] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [stopNotes, setStopNotes] = useState("");
  const [markTaskCompletedOnStop, setMarkTaskCompletedOnStop] = useState(false);

  // Quick Task / Manual Log Form
  const [logMode, setLogMode] = useState<"LIVE" | "MANUAL">("LIVE");
  const [customTitle, setCustomTitle] = useState("");
  const [customCategory, setCustomCategory] = useState<RoutineActivityCategory>("OTHER");
  const [customCategoryLabel, setCustomCategoryLabel] = useState("");
  const [customNotes, setCustomNotes] = useState("");
  const [manualStartHm, setManualStartHm] = useState("06:00");
  const [manualEndHm, setManualEndHm] = useState("06:45");

  // Inline Edit Modal for completed entries
  const [editingEntry, setEditingEntry] = useState<DailyTimeEntry | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editMinutes, setEditMinutes] = useState(30);
  const [editNotes, setEditNotes] = useState("");

  // Update ticking live stopwatch smoothly every second
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    let active = true;
    async function loadTs() {
      try {
        const res = await fetch(`/api/timesheet?date=${encodeURIComponent(selectedDate)}`, {
          cache: "no-store",
        });
        if (!active) return;
        if (res.ok) {
          const json = await res.json();
          if (active) {
            setData(json.timesheet || null);
            syncGlobalStudyTimerFromServerEntry(
              json?.timesheet?.activeTimerEntry ?? json?.timesheet?.activeRunningEntry
            );
            setErrorMsg("");
          }
        } else {
          setErrorMsg("Could not load your daily timesheet.");
        }
      } catch {
        if (active) setErrorMsg("Network error loading daily timesheet.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadTs();
    function handleExternalSync() {
      if (active) void loadTs();
    }
    window.addEventListener(STUDY_HISTORY_SYNC_EVENT, handleExternalSync);
    return () => {
      active = false;
      window.removeEventListener(STUDY_HISTORY_SYNC_EVENT, handleExternalSync);
    };
  }, [selectedDate]);

  function switchSelectedDate(nextDate: string) {
    if (!nextDate || nextDate === selectedDate) return;
    setLoading(true);
    setErrorMsg("");
    setSelectedDate(nextDate);
  }

  async function startPresetTask(task: TimesheetPresetTask) {
    setBusyKey(task.key);
    setErrorMsg("");
    setFeedback("");
    try {
      const res = await fetch("/api/timesheet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "start",
          taskTitle: task.title,
          category: task.category,
          customCategory: task.customCategory,
          sourceType: task.sourceType,
          sourceRefId: task.sourceRefId,
          plannedMinutes: task.plannedMinutes,
          date: getIstDateKey(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "Could not start task timer.");
        return;
      }
      setStopNotes("");
      setMarkTaskCompletedOnStop(false);
      const todayIst = getIstDateKey();
      if (selectedDate !== todayIst) setSelectedDate(todayIst);
      setData(json.timesheet);

      if (task.category === "STUDY_LEARNING" || task.sourceType === "STUDY_PLAN") {
        launchGlobalStudyTimer({
          title: json.startedEntry.taskTitle,
          dailyTaskId: task.sourceRefId?.startsWith("dtk_") ? task.sourceRefId : undefined,
          sessionId:
            task.sourceRefId && !task.sourceRefId.startsWith("dtk_") ? task.sourceRefId : undefined,
          timesheetEntryId: json.startedEntry.id,
          plannedMinutes: task.plannedMinutes,
          source: "TIMESHEET",
        });
      }
      notifyStudyHistoryUpdated();

      setFeedback(
        json.autoStoppedEntry
          ? `Stopped "${json.autoStoppedEntry.taskTitle}" (${formatTrackedDurationHuman(
              json.autoStoppedEntry.durationSeconds
            )}) and started "${json.startedEntry.taskTitle}" at ${formatIstTimeFromIso(
              json.startedEntry.startedAtIso
            )} IST.`
          : `Started "${json.startedEntry.taskTitle}" at ${formatIstTimeFromIso(
              json.startedEntry.startedAtIso
            )} IST.`
      );
    } catch {
      setErrorMsg("Network error while starting timer.");
    } finally {
      setBusyKey("");
    }
  }

  async function stopRunningTimer() {
    const targetEntry = data?.activeTimerEntry ?? data?.activeRunningEntry;
    if (!targetEntry) return;
    setBusyKey("stop_active");
    setErrorMsg("");
    setFeedback("");
    try {
      const stoppedId = targetEntry.id;
      const res = await fetch("/api/timesheet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "stop",
          entryId: stoppedId,
          notes: stopNotes,
          markTaskCompleted: markTaskCompletedOnStop,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "Could not stop timer.");
        return;
      }
      setStopNotes("");
      setMarkTaskCompletedOnStop(false);
      setData(json.timesheet);
      clearGlobalStudyTimerIfMatches({ timesheetEntryId: stoppedId });
      notifyStudyHistoryUpdated();
      setFeedback(
        `Saved "${json.stoppedEntry.taskTitle}" — ${formatTrackedDurationHuman(
          json.stoppedEntry.durationSeconds
        )} logged (${formatIstTimeFromIso(json.stoppedEntry.startedAtIso)} – ${formatIstTimeFromIso(
          json.stoppedEntry.endedAtIso
        )} IST) & synced to Calendar History + Overview.`
      );
    } catch {
      setErrorMsg("Network error while stopping timer.");
    } finally {
      setBusyKey("");
    }
  }

  async function pauseOrResumeActiveTimer() {
    const targetEntry = data?.activeTimerEntry ?? data?.activeRunningEntry;
    if (!targetEntry) return;
    const isPaused = targetEntry.status === "PAUSED";
    setBusyKey("pause_resume_active");
    setErrorMsg("");
    try {
      const res = await fetch("/api/timesheet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: isPaused ? "resume" : "pause",
          entryId: targetEntry.id,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "Could not update active timer.");
        return;
      }
      setData(json.timesheet);
      const updated = json.timesheet?.activeTimerEntry ?? json.pausedEntry ?? json.resumedEntry;
      syncGlobalStudyTimerFromServerEntry(updated);
      notifyStudyHistoryUpdated();
      setFeedback(
        isPaused
          ? `Resumed "${targetEntry.taskTitle}" cleanly.`
          : `Paused "${targetEntry.taskTitle}" — accumulated elapsed time preserved across browser refreshes.`
      );
    } catch {
      setErrorMsg("Network error toggling timer.");
    } finally {
      setBusyKey("");
    }
  }

  async function deleteEntry(entryId: string, label?: string) {
    setBusyKey(entryId);
    setErrorMsg("");
    try {
      const res = await fetch(
        `/api/timesheet?id=${encodeURIComponent(entryId)}&date=${encodeURIComponent(selectedDate)}`,
        { method: "DELETE" }
      );
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "Could not remove entry.");
        return;
      }
      setData(json.timesheet);
      clearGlobalStudyTimerIfMatches({ timesheetEntryId: entryId });
      notifyStudyHistoryUpdated();
      if (label) setFeedback(`Removed "${label}" from timesheet.`);
    } catch {
      setErrorMsg("Failed to delete entry.");
    } finally {
      setBusyKey("");
    }
  }

  async function handleCustomSubmit(e: React.FormEvent) {
    e.preventDefault();
    const friendly = getFriendlyCategory(customCategory, customCategoryLabel);
    const titleToUse = customTitle.trim() || friendly.label;
    setBusyKey("custom_submit");
    setErrorMsg("");
    setFeedback("");

    try {
      const payload =
        logMode === "LIVE"
          ? {
              action: "start",
              taskTitle: titleToUse,
              category: customCategory,
              customCategory:
                customCategory === "OTHER" && customCategoryLabel.trim()
                  ? customCategoryLabel.trim()
                  : undefined,
              sourceType: "CUSTOM",
              date: getIstDateKey(),
              notes: customNotes.trim() || undefined,
            }
          : {
              action: "log-manual",
              taskTitle: titleToUse,
              category: customCategory,
              customCategory:
                customCategory === "OTHER" && customCategoryLabel.trim()
                  ? customCategoryLabel.trim()
                  : undefined,
              sourceType: "CUSTOM",
              date: selectedDate,
              startHm: manualStartHm,
              endHm: manualEndHm,
              notes: customNotes.trim() || undefined,
            };

      const res = await fetch("/api/timesheet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "Could not save task.");
        return;
      }
      setData(json.timesheet);
      setCustomTitle("");
      setCustomNotes("");
      if (logMode === "LIVE") {
        const todayIst = getIstDateKey();
        if (selectedDate !== todayIst) setSelectedDate(todayIst);
        if (json.startedEntry?.category === "STUDY_LEARNING") {
          launchGlobalStudyTimer({
            title: json.startedEntry.taskTitle,
            timesheetEntryId: json.startedEntry.id,
            source: "TIMESHEET",
          });
        }
        notifyStudyHistoryUpdated();
        setFeedback(
          json.autoStoppedEntry
            ? `Stopped "${json.autoStoppedEntry.taskTitle}" and started "${json.startedEntry.taskTitle}" live.`
            : `Started "${json.startedEntry.taskTitle}" live in IST.`
        );
      } else {
        notifyStudyHistoryUpdated();
        setFeedback(
          `Logged "${json.createdEntry.taskTitle}" (${formatTrackedDurationHuman(
            json.createdEntry.durationSeconds
          )}) to ${selectedDate}.`
        );
      }
    } catch {
      setErrorMsg("Network error saving task.");
    } finally {
      setBusyKey("");
    }
  }

  async function saveEntryEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingEntry) return;
    setBusyKey(editingEntry.id);
    try {
      const res = await fetch("/api/timesheet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update-entry",
          entryId: editingEntry.id,
          taskTitle: editTitle.trim() || editingEntry.taskTitle,
          notes: editNotes,
          durationMinutes: Math.max(1, Number(editMinutes) || 1),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "Could not update entry.");
        return;
      }
      setData(json.timesheet);
      setEditingEntry(null);
      setFeedback("Updated timesheet entry cleanly.");
    } catch {
      setErrorMsg("Network error updating entry.");
    } finally {
      setBusyKey("");
    }
  }

  function exportDayCsv() {
    if (!data || data.entries.length === 0) return;
    const rows = [
      ["Date (IST)", "Task", "Category", "Source", "Start (IST)", "End (IST)", "Duration (min)", "Status", "Notes"],
      ...data.entries.map((entry) => [
        entry.date,
        entry.taskTitle,
        getFriendlyCategory(entry.category, entry.customCategory).label,
        entry.sourceType,
        formatIstTimeFromIso(entry.startedAtIso, true),
        entry.endedAtIso ? formatIstTimeFromIso(entry.endedAtIso, true) : "Running",
        String(Math.round(entry.durationSeconds / 60)),
        entry.status,
        entry.notes || "",
      ]),
    ];
    const csv = rows.map((r) => r.map(escapeCsvCell).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `myprepmaster-timesheet-${data.date}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const todayIstDate = getIstDateKey(nowMs);
  const activeEntry = data?.activeTimerEntry ?? data?.activeRunningEntry ?? null;
  const activeIsPaused = activeEntry?.status === "PAUSED";
  const activeElapsedSec = activeEntry
    ? activeIsPaused
      ? Math.max(0, activeEntry.accumulatedSeconds ?? activeEntry.durationSeconds ?? 0)
      : Math.max(0, activeEntry.accumulatedSeconds ?? 0) +
        Math.max(0, Math.floor((nowMs - Date.parse(activeEntry.startedAtIso)) / 1000))
    : 0;
  const summary = data?.summary;
  const routineTasks = data?.routineTasks ?? [];
  const studyPlanTasks = data?.studyPlanTasks ?? [];

  return (
    <StudentShell>
      <div className="space-y-6">
        {/* Hero Header + Live Indian Standard Time Clock */}
        <div className="bg-gradient-to-br from-[#5a081c] via-[#7a0d27] to-[#420514] text-white rounded-2xl p-3.5 sm:p-6 shadow-md flex flex-col lg:flex-row lg:items-center justify-between gap-4 sm:gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-0.5 rounded-full bg-[#e5b339] text-[#2b1016] text-[10px] font-extrabold uppercase tracking-wider">
              <History className="w-3 h-3" /> Real-Time Daily Activity Tracker
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Daily Task Timesheet &amp; IST Stopwatch
            </h1>
            <p className="text-xs sm:text-sm text-[#f6dce2] leading-relaxed">
              Tap <strong>Start Timer</strong> when you wake up, hit <strong>Gym</strong>, eat, commute, or study — tap <strong>Stop</strong> when done, and review your complete end-of-day time log pulled straight from your saved 24h Routine &amp; Study Plan.
            </p>
            <div className="flex flex-wrap gap-2 pt-1 text-xs">
              <Link
                href="/settings/study"
                className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 font-semibold"
              >
                Edit Saved 24h Routine
              </Link>
              <Link
                href="/today"
                className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 font-semibold"
              >
                Today&apos;s Study Tasks
              </Link>
              <Link
                href="/study-history"
                className="px-3 py-1.5 rounded-xl bg-[#e5b339] hover:bg-[#d49a24] text-[#2b1016] font-extrabold"
              >
                Study History (Excel Sheet) →
              </Link>
            </div>
          </div>

          <LiveIndianClock />
        </div>

        {/* Date Filter & Quick Export Bar */}
        <div className="bg-white rounded-2xl border border-[#eadcdf] p-3.5 sm:p-4 shadow-2xs flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-extrabold text-[#1f1216] flex items-center gap-1.5">
              <CalendarDays className="w-4 h-4 text-[#7a0d27]" />
              Viewing Date (IST):
            </span>
            <button
              type="button"
              onClick={() => switchSelectedDate(todayIstDate)}
              className={`px-3 py-1.5 rounded-xl border font-bold transition ${
                selectedDate === todayIstDate
                  ? "bg-[#7a0d27] text-white border-[#7a0d27]"
                  : "bg-[#faf6f2] text-[#4b232d] border-[#e3cfd4] hover:border-[#7a0d27]"
              }`}
            >
              Today ({todayIstDate})
            </button>
            <button
              type="button"
              onClick={() => switchSelectedDate(addDaysIstIso(todayIstDate, -1))}
              className={`px-3 py-1.5 rounded-xl border font-bold transition ${
                selectedDate === addDaysIstIso(todayIstDate, -1)
                  ? "bg-[#7a0d27] text-white border-[#7a0d27]"
                  : "bg-[#faf6f2] text-[#4b232d] border-[#e3cfd4] hover:border-[#7a0d27]"
              }`}
            >
              Yesterday
            </button>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => e.target.value && switchSelectedDate(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-[#e3cfd4] bg-white font-semibold"
              aria-label="Select timesheet date"
            />
          </div>

          <button
            type="button"
            disabled={!data || data.entries.length === 0}
            onClick={exportDayCsv}
            className="px-3.5 py-2 rounded-xl border border-[#7a0d27] text-[#7a0d27] hover:bg-[#fdf2f4] disabled:opacity-45 font-extrabold inline-flex items-center gap-1.5 transition"
          >
            <Download className="w-3.5 h-3.5" /> Export Day CSV
          </button>
        </div>

        {feedback && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>{feedback}</span>
          </div>
        )}
        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 font-semibold">
            {errorMsg}
          </div>
        )}

        {/* Active Live Running / Paused Task Banner */}
        {activeEntry && (
          <div className={`p-4 sm:p-5 rounded-2xl text-white shadow-lg flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
            activeIsPaused
              ? "bg-gradient-to-r from-amber-800 to-amber-700"
              : "bg-gradient-to-r from-emerald-800 to-emerald-700"
          }`}>
            <div className="space-y-1 min-w-0">
              <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-white/20 text-[10px] font-extrabold uppercase tracking-wider">
                <span
                  className={`w-2 h-2 rounded-full ${
                    activeIsPaused ? "bg-white" : "bg-amber-300 animate-ping"
                  }`}
                />
                {activeIsPaused ? "Paused Timer (Elapsed Saved)" : "Live Running Task"} &bull; Started {formatIstTimeFromIso(activeEntry.startedAtIso, true)} IST
              </div>
              <div className="text-lg sm:text-xl font-extrabold flex items-center gap-2 truncate">
                <span>{getFriendlyCategory(activeEntry.category, activeEntry.customCategory).icon}</span>
                <span className="truncate">{activeEntry.taskTitle}</span>
              </div>
              <div className="text-xs text-emerald-100">
                Switch anytime by tapping Start on your next activity (e.g. Gym or Study), or click Stop when finished.
              </div>
              {activeEntry.category === "STUDY_LEARNING" && (
                <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px]">
                  {activeEntry.sourceRefId?.startsWith("dtk_") && (
                    <label className="inline-flex items-center gap-1.5 font-semibold text-amber-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={markTaskCompletedOnStop}
                        onChange={(e) => setMarkTaskCompletedOnStop(e.target.checked)}
                        className="rounded border-white/40"
                      />
                      Mark Today&apos;s Task Completed on Stop
                    </label>
                  )}
                  <Link href="/calendar" className="underline text-white font-bold">
                    Open Calendar Timer →
                  </Link>
                  <Link href="/today" className="underline text-white font-bold">
                    Today&apos;s Tasks →
                  </Link>
                  <Link href="/dashboard" className="underline text-white font-bold">
                    Overview →
                  </Link>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 w-full lg:w-auto">
              <div className="px-3 sm:px-4 py-2 rounded-xl bg-black/25 font-mono text-xl sm:text-3xl font-extrabold tabular-nums">
                {formatElapsedHms(activeElapsedSec)}
              </div>
              <input
                value={stopNotes}
                onChange={(e) => setStopNotes(e.target.value)}
                placeholder="Optional note..."
                className="px-3 py-2 rounded-xl bg-white/95 text-[#1f1216] text-xs w-full sm:w-44 placeholder:text-slate-500"
              />
              <button
                type="button"
                disabled={busyKey === "pause_resume_active"}
                onClick={pauseOrResumeActiveTimer}
                className="px-3.5 py-2.5 rounded-xl bg-white text-[#7a0d27] hover:bg-[#fdf2f4] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-sm transition"
              >
                {activeIsPaused ? (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" /> Resume
                  </>
                ) : (
                  <>
                    <Pause className="w-3.5 h-3.5" /> Pause
                  </>
                )}
              </button>
              <button
                type="button"
                disabled={busyKey === "stop_active"}
                onClick={stopRunningTimer}
                className="px-3.5 sm:px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-sm transition"
              >
                <Square className="w-3.5 h-3.5 fill-current" /> Stop &amp; Log
              </button>
              <button
                type="button"
                disabled={busyKey === activeEntry.id}
                onClick={() => deleteEntry(activeEntry.id, activeEntry.taskTitle)}
                className="px-3 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold"
                title="Discard running timer"
              >
                Discard
              </button>
            </div>
          </div>
        )}

        {/* End-of-Day Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-white rounded-2xl border border-[#eadcdf] p-4 shadow-2xs space-y-1">
            <div className="text-[11px] font-bold text-[#6e5a60]">Total Tracked ({selectedDate})</div>
            <div className="text-2xl font-extrabold text-[#7a0d27]">
              {formatTrackedDurationHuman(summary?.totalTrackedSeconds ?? 0)}
            </div>
            <div className="text-[11px] text-[#5d4249]">
              {Math.min(100, Math.round(((summary?.totalTrackedSeconds ?? 0) / 86400) * 100))}% of 24 hours accounted
            </div>
          </div>

          <div className="bg-emerald-50/70 rounded-2xl border border-emerald-200 p-4 shadow-2xs space-y-1">
            <div className="text-[11px] font-bold text-emerald-900">Study Time Tracked</div>
            <div className="text-2xl font-extrabold text-emerald-950">
              {formatTrackedDurationHuman(summary?.studyTrackedSeconds ?? 0)}
            </div>
            <div className="text-[11px] text-emerald-800">
              Planned Study: {formatDurationHuman(summary?.plannedStudyMinutes ?? 0)}
            </div>
          </div>

          <div className="bg-violet-50/70 rounded-2xl border border-violet-200 p-4 shadow-2xs space-y-1">
            <div className="text-[11px] font-bold text-violet-900">Gym, Sleep &amp; Routine</div>
            <div className="text-2xl font-extrabold text-violet-950">
              {formatTrackedDurationHuman(
                (summary?.fitnessHealthTrackedSeconds ?? 0) +
                  (summary?.routineEssentialTrackedSeconds ?? 0) +
                  (summary?.workCommuteTrackedSeconds ?? 0)
              )}
            </div>
            <div className="text-[11px] text-violet-800">
              Fitness: {formatTrackedDurationHuman(summary?.fitnessHealthTrackedSeconds ?? 0)} &bull; Work:{" "}
              {formatTrackedDurationHuman(summary?.workCommuteTrackedSeconds ?? 0)}
            </div>
          </div>

          <div className="bg-[#faf6f2] rounded-2xl border border-[#eadcdf] p-4 shadow-2xs space-y-1">
            <div className="text-[11px] font-bold text-[#6e5a60]">Completed Entries</div>
            <div className="text-2xl font-extrabold text-[#1f1216]">
              {summary?.completedEntriesCount ?? 0}
            </div>
            <div className="text-[11px] text-[#5d4249]">
              Top:{" "}
              {summary?.categoryBreakdown[0]
                ? `${summary.categoryBreakdown[0].icon} ${summary.categoryBreakdown[0].label} (${summary.categoryBreakdown[0].pctOfTracked}%)`
                : "Start your first timer below"}
            </div>
          </div>
        </div>

        {/* Category Breakdown Pills */}
        {summary && summary.categoryBreakdown.length > 0 && (
          <div className="bg-white rounded-2xl border border-[#eadcdf] p-4 shadow-2xs space-y-2.5">
            <div className="text-xs font-extrabold text-[#1f1216]">
              End-of-Day Category Breakdown ({selectedDate})
            </div>
            <div className="flex flex-wrap gap-2">
              {summary.categoryBreakdown.map((item) => (
                <div
                  key={item.category}
                  className="px-3 py-1.5 rounded-xl bg-[#faf6f2] border border-[#eadcdf] text-xs font-semibold flex items-center gap-2"
                >
                  <span>{item.icon}</span>
                  <span className="text-[#1f1216] font-bold">{item.label}:</span>
                  <span className="text-[#7a0d27] font-extrabold">
                    {formatTrackedDurationHuman(item.seconds)}
                  </span>
                  <span className="text-[10px] text-[#6e5a60]">({item.pctOfTracked}%)</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Main 2-Column Workspace: Launch from Saved Data + Chronological Timesheet Log */}
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* LEFT: Tasks From Saved 24h Routine + Study Plan + Custom Timer Launcher */}
          <div className="lg:col-span-6 space-y-5">
            {/* 1. Saved 24-Hour Routine Tasks */}
            <div className="bg-white rounded-2xl border border-[#eadcdf] p-3.5 sm:p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-extrabold text-[#1f1216]">
                    From Your Saved 24h Routine ({routineTasks.length})
                  </h2>
                  <p className="text-[11px] text-[#6e5a60]">
                    Every commitment you added earlier (Wake up, Bath, Gym, Work, Meals) ready to start in 1 click.
                  </p>
                </div>
                <Link href="/settings/study" className="text-[11px] font-bold text-[#7a0d27] hover:underline shrink-0">
                  Edit Routine →
                </Link>
              </div>

              {loading ? (
                <div className="py-6 text-center text-xs text-[#6e5a60]">Loading saved routine tasks...</div>
              ) : routineTasks.length === 0 ? (
                <div className="p-4 rounded-xl bg-[#faf6f2] border border-dashed border-[#d9bcc4] text-xs text-[#5d4249] space-y-2">
                  <div>No 24h routine blocks found for this weekday yet.</div>
                  <Link href="/onboarding/custom-routine" className="inline-block font-bold text-[#7a0d27] underline">
                    Set up your 24h Routine →
                  </Link>
                </div>
              ) : (
                <div className="space-y-2">
                  {routineTasks.map((task) => {
                    const cat = getFriendlyCategory(task.category, task.customCategory);
                    const isThisRunning = Boolean(task.runningEntryId && activeEntry?.id === task.runningEntryId);
                    return (
                      <div
                        key={task.key}
                        className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2 transition ${
                          isThisRunning
                            ? "bg-emerald-50 border-emerald-400"
                            : "bg-[#faf6f2]/70 border-[#eadcdf] hover:border-[#cda3ae]"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold text-[#1f1216] flex items-center gap-1.5">
                            <span>{cat.icon}</span>
                            <span className="truncate">{task.title}</span>
                            {task.trackedSecondsToday > 0 && (
                              <Badge tone="green">
                                Tracked {formatTrackedDurationHuman(task.trackedSecondsToday)}
                              </Badge>
                            )}
                          </div>
                          <div className="text-[11px] text-[#6e5a60] mt-0.5">
                            Planned: {task.plannedSlotLabel}
                          </div>
                        </div>

                        {isThisRunning ? (
                          <button
                            type="button"
                            onClick={stopRunningTimer}
                            className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-extrabold inline-flex items-center gap-1 shrink-0"
                          >
                            <Square className="w-3 h-3 fill-current" /> Stop ({formatElapsedHms(activeElapsedSec)})
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={busyKey === task.key}
                            onClick={() => startPresetTask(task)}
                            className="px-3 py-1.5 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white text-[11px] font-extrabold inline-flex items-center gap-1 shrink-0"
                          >
                            <Play className="w-3 h-3 fill-current" /> Start Timer
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 2. Today's Study Plan Tasks */}
            <div className="bg-white rounded-2xl border border-[#eadcdf] p-3.5 sm:p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-extrabold text-[#1f1216]">
                    From Today&apos;s Study Plan ({studyPlanTasks.length})
                  </h2>
                  <p className="text-[11px] text-[#6e5a60]">
                    Stopping a Study Plan timer logs both your daily timesheet and your study progress.
                  </p>
                </div>
                <Link href="/today" className="text-[11px] font-bold text-[#7a0d27] hover:underline shrink-0">
                  Today&apos;s Study →
                </Link>
              </div>

              {studyPlanTasks.length === 0 ? (
                <div className="p-4 rounded-xl bg-[#faf6f2] border border-dashed border-[#d9bcc4] text-xs text-[#5d4249]">
                  No study sessions generated for {selectedDate} yet.
                </div>
              ) : (
                <div className="space-y-2">
                  {studyPlanTasks.map((task) => {
                    const isThisRunning = Boolean(task.runningEntryId && activeEntry?.id === task.runningEntryId);
                    return (
                      <div
                        key={task.key}
                        className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2 transition ${
                          isThisRunning
                            ? "bg-emerald-50 border-emerald-400"
                            : "bg-emerald-50/40 border-emerald-200 hover:border-emerald-400"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold text-[#1f1216] truncate flex items-center gap-1.5">
                            <span>📚</span>
                            <span className="truncate">{task.title}</span>
                          </div>
                          <div className="text-[11px] text-emerald-900 mt-0.5">
                            {task.plannedSlotLabel}
                            {task.trackedSecondsToday > 0 &&
                              ` • Tracked ${formatTrackedDurationHuman(task.trackedSecondsToday)}`}
                          </div>
                        </div>

                        {isThisRunning ? (
                          <button
                            type="button"
                            onClick={stopRunningTimer}
                            className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-extrabold inline-flex items-center gap-1 shrink-0"
                          >
                            <Square className="w-3 h-3 fill-current" /> Stop ({formatElapsedHms(activeElapsedSec)})
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={busyKey === task.key}
                            onClick={() => startPresetTask(task)}
                            className="px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-extrabold inline-flex items-center gap-1 shrink-0"
                          >
                            <Play className="w-3 h-3 fill-current" /> Start Study
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 3. Custom Task Launcher (Live Start OR Manual Past Time) */}
            <form
              onSubmit={handleCustomSubmit}
              className="bg-white rounded-2xl border border-[#eadcdf] p-3.5 sm:p-5 shadow-xs space-y-3.5 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-extrabold text-[#1f1216] flex items-center gap-1.5">
                    <Plus className="w-4 h-4 text-[#7a0d27]" /> Add or Start Any Daily Activity
                  </h2>
                  <p className="text-[11px] text-[#6e5a60]">
                    Start a live stopwatch right now or backfill an activity you already finished today.
                  </p>
                </div>

                <div className="inline-flex rounded-xl border border-[#e3cfd4] bg-[#faf6f2] p-0.5 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setLogMode("LIVE")}
                    className={`px-2.5 py-1 rounded-lg ${
                      logMode === "LIVE" ? "bg-[#7a0d27] text-white" : "text-[#5d4249]"
                    }`}
                  >
                    ▶ Start Live Now
                  </button>
                  <button
                    type="button"
                    onClick={() => setLogMode("MANUAL")}
                    className={`px-2.5 py-1 rounded-lg ${
                      logMode === "MANUAL" ? "bg-[#7a0d27] text-white" : "text-[#5d4249]"
                    }`}
                  >
                    + Log Manual Time
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ["WAKE_UP", "Morning Wake Up"],
                    ["FRESH_BATH", "Fresh & Bath"],
                    ["GYM", "Gym Workout"],
                    ["BREAKFAST", "Breakfast"],
                    ["WORK", "Office Work"],
                    ["COMMUTE", "Travel / Commute"],
                    ["STUDY_LEARNING", "Focused Self Study"],
                    ["DINNER", "Dinner"],
                  ] as const
                ).map(([catKey, labelTxt]) => {
                  const info = getFriendlyCategory(catKey);
                  return (
                    <button
                      key={catKey}
                      type="button"
                      onClick={() => {
                        setCustomCategory(catKey);
                        setCustomTitle(labelTxt);
                      }}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold transition ${
                        customCategory === catKey && customTitle === labelTxt
                          ? "bg-[#7a0d27] text-white border-[#7a0d27]"
                          : "bg-[#faf6f2] border-[#e3cfd4] text-[#4b232d] hover:border-[#7a0d27]"
                      }`}
                    >
                      {info.icon} {labelTxt}
                    </button>
                  );
                })}
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="font-bold text-[#1f1216]">Task / Activity Name</span>
                  <input
                    value={customTitle}
                    onChange={(e) => setCustomTitle(e.target.value)}
                    placeholder="e.g. Evening Gym Workout"
                    className="w-full px-3 py-2 rounded-xl border border-[#e3cfd4]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-[#1f1216]">Category</span>
                  <select
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value as RoutineActivityCategory)}
                    className="w-full px-3 py-2 rounded-xl border border-[#e3cfd4] bg-white"
                  >
                    {ROUTINE_CATEGORY_META.map((m) => {
                      const fr = getFriendlyCategory(m.category);
                      return (
                        <option key={m.category} value={m.category}>
                          {fr.icon} {fr.label}
                        </option>
                      );
                    })}
                  </select>
                </label>
                {customCategory === "OTHER" && (
                  <label className="space-y-1 sm:col-span-2">
                    <span className="font-bold text-[#1f1216]">Custom Category Label (Optional)</span>
                    <input
                      value={customCategoryLabel}
                      onChange={(e) => setCustomCategoryLabel(e.target.value)}
                      placeholder="e.g. Meditation, Reading Newspaper"
                      className="w-full px-3 py-2 rounded-xl border border-[#e3cfd4]"
                    />
                  </label>
                )}

                {logMode === "MANUAL" && (
                  <>
                    <label className="space-y-1">
                      <span className="font-bold text-[#1f1216]">Start Time (IST)</span>
                      <input
                        type="time"
                        value={manualStartHm}
                        onChange={(e) => setManualStartHm(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-[#e3cfd4]"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-bold text-[#1f1216]">End Time (IST)</span>
                      <input
                        type="time"
                        value={manualEndHm}
                        onChange={(e) => setManualEndHm(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-[#e3cfd4]"
                      />
                    </label>
                  </>
                )}

                <label className="space-y-1 sm:col-span-2">
                  <span className="font-bold text-[#1f1216]">Short Note (Optional)</span>
                  <input
                    value={customNotes}
                    onChange={(e) => setCustomNotes(e.target.value)}
                    placeholder="e.g. Chest & cardio 45m / Polity Articles 12-18"
                    className="w-full px-3 py-2 rounded-xl border border-[#e3cfd4]"
                  />
                </label>
              </div>

              <button
                type="submit"
                disabled={busyKey === "custom_submit"}
                className="w-full py-2.5 px-4 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white font-extrabold flex items-center justify-center gap-2 transition"
              >
                {logMode === "LIVE" ? (
                  <>
                    <Play className="w-4 h-4 fill-current" /> Start Task Timer Now (IST)
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4" /> Save Entry to {selectedDate} Timesheet
                  </>
                )}
              </button>
            </form>
          </div>

          {/* RIGHT: End-of-Day Chronological Timesheet Log */}
          <div className="lg:col-span-6 bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f1e5e8] pb-3">
              <div>
                <h2 className="text-base font-extrabold text-[#1f1216] flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-[#7a0d27]" />
                  End-of-Day Time Log ({selectedDate})
                </h2>
                <p className="text-[11px] text-[#6e5a60]">
                  Every timer you started and stopped today with exact IST start/end times.
                </p>
              </div>
              <Badge tone="maroon">{data?.entries.length ?? 0} entries</Badge>
            </div>

            {!data || data.entries.length === 0 ? (
              <div className="p-8 rounded-xl bg-[#faf6f2] border border-dashed border-[#d9bcc4] text-center space-y-2 text-xs">
                <div className="font-bold text-[#1f1216]">
                  No activities tracked on {selectedDate} yet
                </div>
                <p className="text-[#6e5a60]">
                  Click <strong>Start Timer</strong> next to any activity on the left (like Morning Wake Up or Gym Workout), or log a completed task manually.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {data.entries.map((entry) => {
                  const cat = getFriendlyCategory(entry.category, entry.customCategory);
                  const isRunning = entry.status === "RUNNING";
                  const shownSec = isRunning
                    ? Math.max(0, Math.floor((nowMs - Date.parse(entry.startedAtIso)) / 1000))
                    : entry.durationSeconds;

                  return (
                    <div
                      key={entry.id}
                      className={`p-3.5 rounded-xl border transition space-y-1.5 ${
                        isRunning
                          ? "bg-emerald-50 border-emerald-400"
                          : "bg-[#faf6f2]/65 border-[#eadcdf]"
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-sm">{cat.icon}</span>
                            <span className="text-xs sm:text-sm font-extrabold text-[#1f1216]">
                              {entry.taskTitle}
                            </span>
                            <Badge tone={isRunning ? "green" : entry.sourceType === "STUDY_PLAN" ? "blue" : "gold"}>
                              {isRunning
                                ? "Running Live"
                                : entry.sourceType === "ROUTINE"
                                ? "24h Routine"
                                : entry.sourceType === "STUDY_PLAN"
                                ? "Study Plan"
                                : "Custom"}
                            </Badge>
                          </div>
                          <div className="text-[11px] text-[#5d4249] mt-1 font-medium">
                            {formatIstTimeFromIso(entry.startedAtIso, true)} &rarr;{" "}
                            {isRunning ? "Now (IST)" : `${formatIstTimeFromIso(entry.endedAtIso, true)} IST`}
                            {" • "}
                            <strong className="text-[#7a0d27]">
                              {isRunning ? formatElapsedHms(shownSec) : formatTrackedDurationHuman(shownSec)}
                            </strong>
                            {entry.plannedMinutes && entry.plannedMinutes > 0
                              ? ` (Planned ${formatDurationHuman(entry.plannedMinutes)})`
                              : ""}
                          </div>
                          {entry.notes && (
                            <div className="text-[11px] text-[#6e5a60] italic mt-0.5">{entry.notes}</div>
                          )}
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {isRunning ? (
                            <button
                              type="button"
                              onClick={stopRunningTimer}
                              className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold inline-flex items-center gap-1"
                            >
                              <Square className="w-3 h-3 fill-current" /> Stop
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingEntry(entry);
                                setEditTitle(entry.taskTitle);
                                setEditMinutes(Math.max(1, Math.round(entry.durationSeconds / 60)));
                                setEditNotes(entry.notes || "");
                              }}
                              title="Edit entry"
                              className="p-1.5 rounded-lg text-[#7a0d27] hover:bg-[#fdf2f4]"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => deleteEntry(entry.id, entry.taskTitle)}
                            title="Delete entry"
                            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Inline Edit Timesheet Entry Modal */}
        {editingEntry && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <form
              onSubmit={saveEntryEdit}
              className="w-full max-w-md bg-white rounded-2xl border border-[#eadcdf] p-4 sm:p-5 shadow-2xl space-y-3.5 text-xs"
            >
              <div className="flex items-center justify-between border-b border-[#f1e5e8] pb-2.5">
                <h3 className="text-sm font-extrabold text-[#7a0d27]">Edit Timesheet Entry</h3>
                <button
                  type="button"
                  onClick={() => setEditingEntry(null)}
                  className="text-slate-500 hover:text-slate-800 font-bold"
                >
                  ✕
                </button>
              </div>
              <label className="block space-y-1">
                <span className="font-bold text-[#1f1216]">Activity Name</span>
                <input
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#e3cfd4]"
                  required
                />
              </label>
              <label className="block space-y-1">
                <span className="font-bold text-[#1f1216]">Actual Duration (Minutes)</span>
                <input
                  type="number"
                  min={1}
                  max={1440}
                  value={editMinutes}
                  onChange={(e) => setEditMinutes(Number(e.target.value) || 1)}
                  className="w-full px-3 py-2 rounded-xl border border-[#e3cfd4]"
                  required
                />
              </label>
              <label className="block space-y-1">
                <span className="font-bold text-[#1f1216]">Notes</span>
                <input
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#e3cfd4]"
                />
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingEntry(null)}
                  className="px-3.5 py-2 rounded-xl border border-[#e3cfd4] font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyKey === editingEntry.id}
                  className="px-4 py-2 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white font-extrabold"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </StudentShell>
  );
}
