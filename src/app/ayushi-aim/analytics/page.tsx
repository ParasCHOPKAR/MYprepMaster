"use client";

import React, { useCallback, useEffect, useState } from "react";
import { BarChart3, CheckCircle2, Flame, Layers } from "lucide-react";
import { AyushiAimShell } from "@/components/ayushi/AyushiAimShell";
import { addDaysIso } from "@/lib/utils/format";
import { formatTrackedDurationHuman, getIstDateKey } from "@/lib/utils/ist-time";
import type { AyushiExam } from "@/types/domain";

interface AnalyticsReport {
  range: { startDate: string; endDate: string; spanDays: number };
  totals: {
    totalActualSeconds: number;
    totalActualHours: number;
    totalPlannedMinutes: number;
    totalPlannedHours: number;
    weeklyActualHours: number;
    monthlyActualHours: number;
    activeStudyDays: number;
    consistencyPct: number;
    currentStreakDays: number;
    totalTopics: number;
    completedTopics: number;
    remainingTopics: number;
  };
  dailySeries: Array<{
    date: string;
    plannedMinutes: number;
    actualMinutes: number;
    plannedHours: number;
    actualHours: number;
  }>;
  weeklySeries: Array<{ weekStart: string; plannedHours: number; actualHours: number }>;
  monthlySeries: Array<{ month: string; plannedHours: number; actualHours: number }>;
  examHours: Array<{ examId: string; examCode: string; plannedHours: number; actualHours: number }>;
  subjectHours: Array<{
    subjectId: string;
    subjectName: string;
    plannedHours: number;
    actualHours: number;
  }>;
  chapterCompletion: Array<{
    chapterId: string;
    chapterName: string;
    totalTopics: number;
    completedTopics: number;
    completionPct: number;
  }>;
  studyMethods: Array<{ method: string; actualHours: number }>;
}

export default function AyushiAnalyticsPage() {
  const [endDate, setEndDate] = useState(() => getIstDateKey());
  const [startDate, setStartDate] = useState(() => addDaysIso(getIstDateKey(), -13));
  const [examId, setExamId] = useState("ALL");
  const [exams, setExams] = useState<AyushiExam[]>([]);
  const [report, setReport] = useState<AnalyticsReport | null>(null);

  useEffect(() => {
    fetch("/api/ayushi-aim/exams", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.exams) setExams(d.exams);
      });
  }, []);

  const loadAnalytics = useCallback(async () => {
    const qs = new URLSearchParams({ startDate, endDate, examId });
    const res = await fetch(`/api/ayushi-aim/analytics?${qs.toString()}`, {
      cache: "no-store",
    });
    if (res.ok) setReport(await res.json());
  }, [endDate, examId, startDate]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadAnalytics();
    }, 0);
    return () => window.clearTimeout(id);
  }, [loadAnalytics]);

  const maxDailyHrs = Math.max(
    1,
    ...(report?.dailySeries.map((d) => Math.max(d.plannedHours, d.actualHours)) || [1])
  );

  return (
    <AyushiAimShell>
      <div className="space-y-5">
        {/* Header & Range Filters */}
        <div className="rounded-2xl bg-white border border-[#eadcdf] p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#1f1216]">
                Ayushi Aim Analytics &amp; Reports
              </h1>
              <p className="text-xs sm:text-sm text-[#634f55]">
                100% live metrics computed strictly from your recorded study logs, planned timesheets, and explicit syllabus topic statuses.
              </p>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <label className="space-y-1">
              <span className="text-xs font-bold text-[#523d43]">From Date</span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-xl border border-[#dec6cb] px-3 py-2 text-xs font-semibold"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-bold text-[#523d43]">To Date</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full rounded-xl border border-[#dec6cb] px-3 py-2 text-xs font-semibold"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-bold text-[#523d43]">Exam Filter</span>
              <select
                value={examId}
                onChange={(e) => setExamId(e.target.value)}
                className="w-full rounded-xl border border-[#dec6cb] px-3 py-2 text-xs font-semibold bg-white"
              >
                <option value="ALL">All Selected Exams</option>
                {exams.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.code} — {ex.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {report && (
          <>
            {/* Key Metric Summary Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="rounded-2xl bg-[#7a0d27] text-white p-4 shadow-xs space-y-1">
                <div className="text-xs font-bold text-[#f7dce2]">Total Actual Hours</div>
                <div className="text-2xl font-extrabold">{report.totals.totalActualHours}h</div>
                <div className="text-[11px] text-[#f3ced6]">
                  Planned: {report.totals.totalPlannedHours}h ({formatTrackedDurationHuman(report.totals.totalActualSeconds)} tracked)
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-[#eadcdf] p-4 shadow-xs space-y-1">
                <div className="text-xs font-bold text-[#6e5a60]">7-Day / Month Hours</div>
                <div className="text-2xl font-extrabold text-[#1f1216]">
                  {report.totals.weeklyActualHours}h{" "}
                  <span className="text-sm font-semibold text-[#6e5a60]">
                    / {report.totals.monthlyActualHours}h
                  </span>
                </div>
                <div className="text-[11px] text-[#6e5a60]">Weekly vs current month actuals</div>
              </div>

              <div className="rounded-2xl bg-white border border-[#eadcdf] p-4 shadow-xs space-y-1">
                <div className="flex items-center justify-between text-xs font-bold text-[#6e5a60]">
                  <span>Study Consistency</span>
                  <Flame className="w-4 h-4 text-amber-600" />
                </div>
                <div className="text-2xl font-extrabold text-[#1f1216]">
                  {report.totals.consistencyPct}%
                </div>
                <div className="text-[11px] text-[#6e5a60]">
                  {report.totals.activeStudyDays} / {report.range.spanDays} days • Streak:{" "}
                  {report.totals.currentStreakDays}d
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-[#eadcdf] p-4 shadow-xs space-y-1">
                <div className="flex items-center justify-between text-xs font-bold text-[#6e5a60]">
                  <span>Syllabus Completion</span>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="text-2xl font-extrabold text-emerald-700">
                  {report.totals.completedTopics}{" "}
                  <span className="text-sm font-semibold text-[#6e5a60]">
                    / {report.totals.totalTopics}
                  </span>
                </div>
                <div className="text-[11px] text-[#6e5a60]">
                  Remaining Topics: {report.totals.remainingTopics}
                </div>
              </div>
            </div>

            {/* Daily Planned vs Actual Bar Chart */}
            <div className="rounded-2xl bg-white border border-[#eadcdf] p-4 sm:p-5 shadow-xs space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-extrabold text-[#1f1216] flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-[#7a0d27]" />
                  Daily Study Hours — Planned vs Actual
                </h2>
                <div className="flex items-center gap-3 text-[11px] font-bold">
                  <span className="inline-flex items-center gap-1 text-[#8f6a74]">
                    <span className="w-2.5 h-2.5 rounded-xs bg-[#e5b339]" /> Planned
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#7a0d27]">
                    <span className="w-2.5 h-2.5 rounded-xs bg-[#7a0d27]" /> Actual
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto pb-2">
                <div className="flex items-end gap-2 min-w-[420px] h-48 pt-6 border-b border-[#eadcdf]">
                  {report.dailySeries.map((d) => {
                    const pHeight = Math.round((d.plannedHours / maxDailyHrs) * 100);
                    const aHeight = Math.round((d.actualHours / maxDailyHrs) * 100);
                    return (
                      <div key={d.date} className="flex-1 min-w-[26px] flex flex-col items-center gap-1">
                        <div className="w-full h-36 flex items-end justify-center gap-0.5">
                          <div
                            title={`${d.date} Planned: ${d.plannedHours}h`}
                            className="w-2.5 bg-[#e5b339] rounded-t-sm transition-all"
                            style={{ height: `${Math.max(2, pHeight)}%` }}
                          />
                          <div
                            title={`${d.date} Actual: ${d.actualHours}h`}
                            className="w-2.5 bg-[#7a0d27] rounded-t-sm transition-all"
                            style={{ height: `${Math.max(2, aHeight)}%` }}
                          />
                        </div>
                        <span className="text-[9px] font-bold text-[#6e5a60] whitespace-nowrap">
                          {d.date.slice(5)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Exam-wise & Subject-wise Breakdown */}
            <div className="grid md:grid-cols-2 gap-4">
              <div className="rounded-2xl bg-white border border-[#eadcdf] p-4 sm:p-5 shadow-xs space-y-3">
                <h3 className="text-sm font-extrabold text-[#1f1216] flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#7a0d27]" />
                  Exam-Wise Study Hours
                </h3>
                {report.examHours.length === 0 ? (
                  <p className="text-xs text-[#6e5a60]">No recorded study data across exams yet.</p>
                ) : (
                  <div className="space-y-2.5">
                    {report.examHours.map((ex) => {
                      const pct =
                        report.totals.totalActualHours > 0
                          ? Math.round((ex.actualHours / report.totals.totalActualHours) * 100)
                          : 0;
                      return (
                        <div key={ex.examId} className="space-y-1">
                          <div className="flex justify-between text-xs font-bold">
                            <span>{ex.examCode}</span>
                            <span className="text-[#7a0d27]">
                              {ex.actualHours}h actual (planned {ex.plannedHours}h)
                            </span>
                          </div>
                          <div className="w-full h-2.5 rounded-full bg-[#f4e9ec] overflow-hidden">
                            <div
                              className="h-full bg-[#7a0d27]"
                              style={{ width: `${Math.max(4, pct)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="rounded-2xl bg-white border border-[#eadcdf] p-4 sm:p-5 shadow-xs space-y-3">
                <h3 className="text-sm font-extrabold text-[#1f1216]">Subject-Wise Study Hours</h3>
                {report.subjectHours.length === 0 ? (
                  <p className="text-xs text-[#6e5a60]">No recorded subject hours yet.</p>
                ) : (
                  <div className="space-y-2.5">
                    {report.subjectHours.map((sub) => {
                      const maxSub = Math.max(1, ...report.subjectHours.map((s) => s.actualHours));
                      const pct = Math.round((sub.actualHours / maxSub) * 100);
                      return (
                        <div key={sub.subjectId} className="space-y-1">
                          <div className="flex justify-between text-xs font-bold">
                            <span className="truncate pr-2">{sub.subjectName}</span>
                            <span className="text-[#7a0d27] shrink-0">
                              {sub.actualHours}h / {sub.plannedHours}h
                            </span>
                          </div>
                          <div className="w-full h-2.5 rounded-full bg-[#f4e9ec] overflow-hidden">
                            <div
                              className="h-full bg-[#e5b339]"
                              style={{ width: `${Math.max(4, pct)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Weekly / Monthly Rollups & Chapter Topic Completion */}
            <div className="grid md:grid-cols-2 gap-4">
              <div className="rounded-2xl bg-white border border-[#eadcdf] p-4 sm:p-5 shadow-xs space-y-3">
                <h3 className="text-sm font-extrabold text-[#1f1216]">Weekly &amp; Monthly Totals</h3>
                <div className="space-y-2 text-xs">
                  {report.weeklySeries.map((w) => (
                    <div
                      key={w.weekStart}
                      className="flex justify-between px-3 py-2 rounded-xl bg-[#faf6f2] border border-[#efe2e5]"
                    >
                      <span className="font-bold">Week of {w.weekStart}</span>
                      <span>
                        Actual: <strong>{w.actualHours}h</strong> • Planned: {w.plannedHours}h
                      </span>
                    </div>
                  ))}
                  {report.monthlySeries.map((m) => (
                    <div
                      key={m.month}
                      className="flex justify-between px-3 py-2 rounded-xl bg-[#fdf2f4] border border-[#ecd3d8]"
                    >
                      <span className="font-bold">Month {m.month}</span>
                      <span>
                        Actual: <strong>{m.actualHours}h</strong> • Planned: {m.plannedHours}h
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-[#eadcdf] p-4 sm:p-5 shadow-xs space-y-3">
                <h3 className="text-sm font-extrabold text-[#1f1216]">Chapter-Wise Topic Completion</h3>
                {report.chapterCompletion.length === 0 ? (
                  <p className="text-xs text-[#6e5a60]">No syllabus topics loaded for selected scope.</p>
                ) : (
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                    {report.chapterCompletion.map((ch) => (
                      <div key={ch.chapterId} className="space-y-1">
                        <div className="flex justify-between text-xs font-bold">
                          <span className="truncate">{ch.chapterName}</span>
                          <span>
                            {ch.completedTopics}/{ch.totalTopics} ({ch.completionPct}%)
                          </span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-[#f4e9ec] overflow-hidden">
                          <div
                            className="h-full bg-emerald-600"
                            style={{ width: `${ch.completionPct}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </AyushiAimShell>
  );
}
