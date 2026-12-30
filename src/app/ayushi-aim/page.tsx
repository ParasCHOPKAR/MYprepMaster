"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertCircle,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Layers,
  Plus,
  Settings2,
  Target,
} from "lucide-react";
import { AyushiAimShell, type AyushiActiveTimerState } from "@/components/ayushi/AyushiAimShell";
import { AyushiExamOnboardingPanel } from "@/components/ayushi/AyushiExamOnboardingPanel";
import { AyushiTimerControls } from "@/components/ayushi/AyushiTimerBar";
import { formatMinutes, cn } from "@/lib/utils/format";
import { formatTrackedDurationHuman, getIstDateKey } from "@/lib/utils/ist-time";
import type {
  AyushiExam,
  AyushiExamVariant,
  AyushiStudyRecord,
  AyushiUserExam,
} from "@/types/domain";

interface DashboardPayload {
  date: string;
  kpis: {
    plannedMinutesToday: number;
    plannedHoursToday: number;
    actualSecondsToday: number;
    actualMinutesToday: number;
    actualHoursToday: number;
    sessionsCountToday: number;
    totalTopicsToday: number;
    completedTopicsToday: number;
    pendingTopicsToday: number;
    activeSessionsCount: number;
    dailyCompletionPct: number;
  };
  activeTimer: AyushiActiveTimerState | null;
  records: AyushiStudyRecord[];
  examsState: {
    exams: AyushiExam[];
    variants: AyushiExamVariant[];
    selectedExams: AyushiUserExam[];
    recordsByExam: Record<string, number>;
    hasCompletedOnboarding: boolean;
  };
}

const STATUS_BADGES: Record<string, string> = {
  PLANNED: "bg-slate-100 text-slate-800 border-slate-200",
  IN_PROGRESS: "bg-amber-50 text-amber-800 border-amber-200",
  STUDIED: "bg-sky-50 text-sky-800 border-sky-200",
  REVISED: "bg-indigo-50 text-indigo-800 border-indigo-200",
  COMPLETED: "bg-emerald-50 text-emerald-800 border-emerald-200",
};

export default function AyushiAimDashboardPage() {
  const [dateFilter, setDateFilter] = useState(() => getIstDateKey());
  const [examFilter, setExamFilter] = useState<string>("ALL");
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showExamManager, setShowExamManager] = useState(false);
  const [liveSec, setLiveSec] = useState(0);

  const loadDashboard = useCallback(async () => {
    try {
      const qs = new URLSearchParams({ date: dateFilter, examId: examFilter });
      const res = await fetch(`/api/ayushi-aim/dashboard?${qs.toString()}`, {
        cache: "no-store",
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setError(body.error || "Unable to load Ayushi Aim dashboard");
        return;
      }
      const payload = (await res.json()) as DashboardPayload;
      setData(payload);
      setLiveSec(payload.activeTimer?.elapsedSeconds ?? 0);
      setError("");
    } catch {
      setError("Network error loading dashboard");
    } finally {
      setLoading(false);
    }
  }, [dateFilter, examFilter]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadDashboard();
    }, 0);
    const onSync = () => void loadDashboard();
    window.addEventListener("ayushi_timer_sync", onSync);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener("ayushi_timer_sync", onSync);
    };
  }, [loadDashboard]);

  useEffect(() => {
    const id = window.setInterval(() => {
      if (data?.activeTimer?.log.status === "RUNNING") {
        const base = data.activeTimer.log.accumulatedSeconds || 0;
        const resumedMs = data.activeTimer.log.lastResumedAt
          ? Date.parse(data.activeTimer.log.lastResumedAt)
          : Date.now();
        setLiveSec(base + Math.max(0, Math.floor((Date.now() - resumedMs) / 1000)));
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [data?.activeTimer]);

  const showOnboarding = Boolean(data && !data.examsState.hasCompletedOnboarding);
  const plannedMin = data?.kpis.plannedMinutesToday ?? 0;
  const actualMin = data?.kpis.actualMinutesToday ?? 0;
  const timeRatioPct =
    plannedMin > 0 ? Math.min(100, Math.round((actualMin / plannedMin) * 100)) : 0;

  return (
    <AyushiAimShell>
      {loading && !data ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-28 rounded-2xl bg-white border border-[#eadcdf]" />
          ))}
        </div>
      ) : showOnboarding && data ? (
        <AyushiExamOnboardingPanel
          exams={data.examsState.exams}
          variants={data.examsState.variants}
          initialSelected={data.examsState.selectedExams}
          recordsByExam={data.examsState.recordsByExam}
          onSaved={loadDashboard}
        />
      ) : (
        <>
          {/* Header Banner & Selected Exams Strip */}
          <div className="rounded-2xl bg-white border border-[#eadcdf] p-4 sm:p-5 shadow-xs space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h1 className="text-xl sm:text-2xl font-extrabold text-[#1f1216]">
                  Ayushi Aim Daily Dashboard
                </h1>
                <p className="text-xs sm:text-sm text-[#634f55] mt-0.5">
                  Plan today&apos;s exact study topics yourself and track every active study minute cleanly.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowExamManager((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#dcc3c8] hover:bg-[#fdf2f4] text-xs font-bold text-[#7a0d27]"
                >
                  <Settings2 className="w-3.5 h-3.5" />
                  {showExamManager ? "Hide Exam Manager" : "Switch / Edit Exams"}
                </button>
                <Link
                  href="/ayushi-aim/timesheet"
                  className="inline-flex items-center gap-1.5 bg-[#7a0d27] hover:bg-[#5e091e] text-white font-bold px-4 py-2 rounded-xl text-xs sm:text-sm shadow-xs"
                >
                  <Plus className="w-4 h-4 text-[#e5b339]" />
                  Add Daily Study Entry
                </Link>
              </div>
            </div>

            {data && (
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#f0e4e7]">
                <span className="text-[11px] font-bold text-[#6e5a60] uppercase tracking-wider">
                  Your Exams:
                </span>
                {data.examsState.selectedExams.map((ue) => {
                  const ex = data.examsState.exams.find((e) => e.id === ue.examId);
                  const vr = ue.variantId
                    ? data.examsState.variants.find((v) => v.id === ue.variantId)
                    : null;
                  if (!ex) return null;
                  return (
                    <span
                      key={ue.id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#fdf2f4] border border-[#ebd0d6] text-xs font-bold text-[#7a0d27]"
                    >
                      <span>{ex.code}</span>
                      {vr && <span className="text-[#5a464c] font-semibold">• {vr.name}</span>}
                    </span>
                  );
                })}
              </div>
            )}
          </div>

          {showExamManager && data && (
            <AyushiExamOnboardingPanel
              compactMode
              exams={data.examsState.exams}
              variants={data.examsState.variants}
              initialSelected={data.examsState.selectedExams}
              recordsByExam={data.examsState.recordsByExam}
              onSaved={async () => {
                setShowExamManager(false);
                await loadDashboard();
              }}
            />
          )}

          {/* Filters Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-[#eadcdf] p-3.5 shadow-xs">
            <div className="flex flex-wrap items-center gap-2.5">
              <label className="flex items-center gap-1.5 text-xs font-bold text-[#523d43]">
                <Calendar className="w-4 h-4 text-[#7a0d27]" />
                <span>Date:</span>
                <input
                  type="date"
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  className="rounded-xl border border-[#dec6cb] px-2.5 py-1.5 text-xs font-semibold bg-[#faf6f2]"
                />
              </label>

              <label className="flex items-center gap-1.5 text-xs font-bold text-[#523d43]">
                <Layers className="w-4 h-4 text-[#7a0d27]" />
                <span>Exam Filter:</span>
                <select
                  value={examFilter}
                  onChange={(e) => setExamFilter(e.target.value)}
                  className="rounded-xl border border-[#dec6cb] px-2.5 py-1.5 text-xs font-semibold bg-[#faf6f2]"
                >
                  <option value="ALL">All Selected Exams</option>
                  {data?.examsState.exams.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {ex.code} — {ex.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <Link
              href="/ayushi-aim/syllabus"
              className="text-xs font-bold text-[#7a0d27] hover:underline inline-flex items-center gap-1"
            >
              <BookOpen className="w-3.5 h-3.5" />
              Open Syllabus Progress →
            </Link>
          </div>

          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-semibold text-red-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* 6 Real KPI Cards */}
          {data && (
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3.5">
              <div className="rounded-2xl bg-white border border-[#eadcdf] p-4 shadow-xs space-y-1">
                <div className="flex items-center justify-between text-xs font-bold text-[#6e5a60]">
                  <span>Planned Study Time</span>
                  <Target className="w-4 h-4 text-[#7a0d27]" />
                </div>
                <div className="text-2xl font-extrabold text-[#1f1216]">
                  {formatMinutes(data.kpis.plannedMinutesToday)}
                </div>
                <div className="text-[11px] text-[#6e5a60]">
                  {data.kpis.plannedHoursToday} hrs scheduled on {data.date}
                </div>
              </div>

              <div className="rounded-2xl bg-gradient-to-br from-[#7a0d27] to-[#57081c] text-white p-4 shadow-sm space-y-1">
                <div className="flex items-center justify-between text-xs font-bold text-[#f7dce2]">
                  <span>Actual Study Time</span>
                  <Clock className="w-4 h-4 text-[#e5b339]" />
                </div>
                <div className="text-2xl font-extrabold text-white">
                  {formatTrackedDurationHuman(data.kpis.actualSecondsToday)}
                </div>
                <div className="text-[11px] text-[#f3ced6]">
                  {data.kpis.actualHoursToday} hrs tracked (excludes pauses)
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-[#eadcdf] p-4 shadow-xs space-y-1">
                <div className="flex items-center justify-between text-xs font-bold text-[#6e5a60]">
                  <span>Study Sessions</span>
                  <Activity className="w-4 h-4 text-[#7a0d27]" />
                </div>
                <div className="text-2xl font-extrabold text-[#1f1216]">
                  {data.kpis.sessionsCountToday}
                </div>
                <div className="text-[11px] text-[#6e5a60]">
                  {data.kpis.activeSessionsCount > 0
                    ? "1 active session running/paused"
                    : "No currently active timer"}
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-[#eadcdf] p-4 shadow-xs space-y-1">
                <div className="flex items-center justify-between text-xs font-bold text-[#6e5a60]">
                  <span>Completed Topics</span>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="text-2xl font-extrabold text-emerald-700">
                  {data.kpis.completedTopicsToday} / {data.kpis.totalTopicsToday}
                </div>
                <div className="text-[11px] text-[#6e5a60]">
                  {data.kpis.pendingTopicsToday} pending study item(s)
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-[#eadcdf] p-4 shadow-xs space-y-2 col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#523d43]">
                  <span>Planned vs Actual Time &amp; Daily Completion</span>
                  <span className="text-[#7a0d27]">
                    Topic Completion: {data.kpis.dailyCompletionPct}% • Time Execution: {timeRatioPct}%
                  </span>
                </div>
                <div className="w-full h-3 rounded-full bg-[#f4e9ec] overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#7a0d27] to-[#e5b339] transition-all"
                    style={{ width: `${Math.max(4, timeRatioPct)}%` }}
                  />
                </div>
                <div className="flex justify-between text-[11px] text-[#6e5a60]">
                  <span>Planned: {formatMinutes(plannedMin)}</span>
                  <span>Actual: {formatTrackedDurationHuman(data.kpis.actualSecondsToday)}</span>
                </div>
              </div>
            </div>
          )}

          {/* Saved Activity Cards */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-extrabold text-[#1f1216]">
                Saved Study Records ({data?.records.length ?? 0})
              </h2>
              <Link
                href="/ayushi-aim/history"
                className="text-xs font-bold text-[#7a0d27] hover:underline"
              >
                View Full Study History →
              </Link>
            </div>

            {data && data.records.length === 0 ? (
              <div className="rounded-2xl bg-white border border-dashed border-[#d9bbc2] p-8 text-center space-y-3">
                <div className="text-sm font-bold text-[#1f1216]">
                  No study records saved for {dateFilter} yet.
                </div>
                <p className="text-xs text-[#6e5a60] max-w-md mx-auto">
                  Create a planned entry in Daily Timesheet to decide what you want to study and start your live timer or log actual hours.
                </p>
                <Link
                  href="/ayushi-aim/timesheet"
                  className="inline-flex items-center gap-1.5 bg-[#7a0d27] hover:bg-[#5e091e] text-white font-bold px-4 py-2 rounded-xl text-xs"
                >
                  <Plus className="w-4 h-4 text-[#e5b339]" />
                  Create Planned Study Entry
                </Link>
              </div>
            ) : (
              <div className="grid gap-3">
                {data?.records.map((rec) => (
                  <div
                    key={rec.id}
                    className="rounded-2xl bg-white border border-[#eadcdf] p-4 sm:p-5 shadow-xs space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2 py-0.5 rounded-md bg-[#7a0d27] text-[#e5b339] text-[10px] font-extrabold">
                            {rec.examName}
                          </span>
                          {rec.variantName && (
                            <span className="px-2 py-0.5 rounded-md bg-[#faf6f2] border border-[#e3d2d6] text-[10px] font-bold text-[#523d43]">
                              {rec.variantName}
                            </span>
                          )}
                          <span className="text-xs font-bold text-[#7a0d27]">{rec.subjectName}</span>
                          <span className="text-xs text-[#6e5a60]">/ {rec.chapterName}</span>
                        </div>
                        <div className="text-base font-extrabold text-[#1f1216]">{rec.topicName}</div>
                        <div className="text-xs text-[#6e5a60] flex flex-wrap gap-3">
                          <span>Date: {rec.studyDate}</span>
                          <span>
                            Planned: <strong>{formatMinutes(rec.plannedMinutes)}</strong>
                            {rec.plannedStartHm && rec.plannedEndHm
                              ? ` (${rec.plannedStartHm}–${rec.plannedEndHm})`
                              : ""}
                          </span>
                          <span>Method: {rec.studyMethod.replace("_", " ")}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            "px-2.5 py-1 rounded-full border text-[11px] font-bold",
                            STATUS_BADGES[rec.completionStatus] || STATUS_BADGES.PLANNED
                          )}
                        >
                          {rec.completionStatus.replace("_", " ")}
                        </span>
                        <Link
                          href="/ayushi-aim/timesheet"
                          className="text-xs font-bold text-[#7a0d27] hover:underline px-2 py-1"
                        >
                          Manage
                        </Link>
                      </div>
                    </div>

                    {rec.notes && (
                      <p className="text-xs text-[#543d43] bg-[#faf6f2] rounded-xl px-3 py-2 border border-[#efe2e5]">
                        {rec.notes}
                      </p>
                    )}

                    <AyushiTimerControls
                      record={rec}
                      activeTimer={data.activeTimer}
                      liveSeconds={liveSec}
                      onMutated={loadDashboard}
                      onError={(msg) => setError(msg)}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </AyushiAimShell>
  );
}
