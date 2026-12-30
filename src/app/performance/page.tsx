"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Info,
  ShieldCheck,
  Sparkles,
  Target,
} from "lucide-react";
import { StudentShell } from "@/components/layout/StudentShell";
import { Badge } from "@/components/ui/Badge";

export default function PerformancePage() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [analytics, setAnalytics] = useState<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [commandCentre, setCommandCentre] = useState<any>(null);
  const [reportTab, setReportTab] = useState<"WEEKLY" | "MONTHLY">("WEEKLY");

  useEffect(() => {
    fetch("/api/analytics")
      .then((r) => r.json())
      .then((d) => {
        setAnalytics(d.analytics);
        setCommandCentre(d.commandCentre || null);
      });
  }, []);

  if (!analytics) {
    return (
      <StudentShell>
        <div className="space-y-4 animate-pulse" aria-busy="true">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-24 rounded-2xl bg-white border border-[#eadcdf]" />
            ))}
          </div>
          <div className="h-44 rounded-2xl bg-white border border-[#eadcdf]" />
        </div>
      </StudentShell>
    );
  }

  const r = analytics.readiness;
  const weekly = analytics.weeklyReport;
  const monthly = analytics.monthlyReport;
  const assessment = analytics.latestAssessment;
  const deep = commandCentre?.performanceDeepDive;

  function downloadSummaryReport() {
    const lines = [
      "MyPrepMaster — Weekly & Monthly Preparation Report",
      `Generated: ${new Date().toISOString().slice(0, 10)}`,
      `Readiness Score: ${r.score}/100 (${r.formula})`,
      `Weekly Hours: ${weekly?.actualHours ?? 0}h actual vs ${weekly?.plannedHours ?? 0}h planned`,
      monthly
        ? `30-Day Monthly Summary: ${monthly.actualHours}h logged, ${monthly.sessionsCompleted} sessions, ${monthly.testsTaken} tests, ${monthly.avgAccuracyPct}% avg accuracy`
        : "",
      monthly ? `Strongest Subject: ${monthly.strongestSubject} | Focus Needed: ${monthly.weakestSubject}` : "",
      `Coach Assessment: ${analytics.honestCoachMessage || ""}`,
      "",
      "Subject Calibration:",
      ...(weekly?.subjects || []).map(
        (s: { subjectName: string; accuracyPct: number; coveragePct: number; recommendation: string }) =>
          `- ${s.subjectName}: ${s.accuracyPct}% accuracy, ${s.coveragePct}% coverage -> ${s.recommendation}`
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `myprepmaster-report-${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <StudentShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-[#1f1216]">
              My Performance &amp; Learning Analytics
            </h1>
            <p className="text-xs text-[#6e5a60] mt-0.5">
              Effort vs. learning performance, subject/chapter accuracy, speed per question, revision effectiveness, and honest readiness.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href="/api/users/me/export"
              download
              className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" /> Export JSON Report
            </a>
            <Link
              href="/practice"
              className="px-4 py-2 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white text-xs font-bold"
            >
              Practise Weak Topics →
            </Link>
          </div>
        </div>

        {/* 4 Core Performance Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-[#eadcdf] p-4 shadow-sm">
            <div className="text-[11px] font-semibold text-[#6e5a60]">Total Study Hours</div>
            <div className="text-2xl font-extrabold text-[#1f1216] mt-1">
              {deep?.totalStudyHours ?? analytics.study.totalStudyHours}h
            </div>
            <div className="text-[11px] text-[#7a0d27] mt-0.5">Effort metric (separate from accuracy)</div>
          </div>
          <div className="bg-white rounded-2xl border border-[#eadcdf] p-4 shadow-sm">
            <div className="text-[11px] font-semibold text-[#6e5a60]">Questions Attempted</div>
            <div className="text-2xl font-extrabold text-[#1f1216] mt-1">
              {deep?.totalQuestionsAttempted ?? analytics.tests.totalQuestionAttempts}
            </div>
            <div className="text-[11px] text-[#5d4249] mt-0.5">
              Avg speed:{" "}
              {deep?.avgSecondsPerQuestion
                ? `${deep.avgSecondsPerQuestion}s / question`
                : "No timed questions logged yet"}
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-[#eadcdf] p-4 shadow-sm">
            <div className="text-[11px] font-semibold text-[#6e5a60]">Overall Accuracy</div>
            <div className="text-2xl font-extrabold text-[#1f1216] mt-1">
              {deep?.overallAccuracyPct ?? analytics.tests.averageAccuracy}%
            </div>
            <div className="text-[11px] text-[#5d4249] mt-0.5">
              Revision effectiveness: {deep?.revisionEffectivenessPct ?? analytics.revisions.consistencyPct}%
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-[#eadcdf] p-4 shadow-sm">
            <div className="text-[11px] font-semibold text-[#6e5a60]">Syllabus Coverage</div>
            <div className="text-2xl font-extrabold text-[#1f1216] mt-1">
              {deep?.syllabusCoveragePct ?? analytics.syllabus.coveragePct}%
            </div>
            <div className="text-[11px] text-[#5d4249] mt-0.5">
              Unresolved mistakes: {deep?.unresolvedMistakesCount ?? 0}
            </div>
          </div>
        </div>

        {deep?.effortVsPerformanceNote && (
          <div className="p-4 rounded-2xl bg-[#faf6f2] border border-[#eadcdf] text-xs text-[#3b2329] space-y-2">
            <div>
              <b className="text-[#7a0d27]">Effort vs. Learning Performance:</b> {deep.effortVsPerformanceNote}
            </div>
            <div className="grid sm:grid-cols-4 gap-2 pt-1 text-[11px]">
              <div className="p-2.5 rounded-xl bg-white border border-[#eadcdf]">
                <div className="font-bold text-[#6e5a60]">1. Task Completion</div>
                <div className="font-extrabold text-[#1f1216] mt-0.5">
                  {commandCentre?.studySummary?.dailyTasksTillDate?.completed ?? 0}/
                  {commandCentre?.studySummary?.dailyTasksTillDate?.total ?? 0} daily tasks
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-white border border-[#eadcdf]">
                <div className="font-bold text-[#6e5a60]">2. Spaced Revision</div>
                <div className="font-extrabold text-amber-800 mt-0.5">
                  {analytics.revisions.consistencyPct}% on-time ({analytics.revisions.totalTracked} tracked)
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-white border border-[#eadcdf]">
                <div className="font-bold text-[#6e5a60]">3. Practice Accuracy</div>
                <div className="font-extrabold text-[#7a0d27] mt-0.5">
                  {analytics.tests.averageAccuracy}% ({analytics.tests.totalQuestionAttempts} MCQs)
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-white border border-[#eadcdf]">
                <div className="font-bold text-[#6e5a60]">4. Topic Mastery</div>
                <div className="font-extrabold text-emerald-800 mt-0.5">
                  {analytics.syllabus.completedTopics}/{analytics.syllabus.totalTopics} topics verified
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Explainable Readiness Banner */}
        <div className="bg-gradient-to-r from-[#5a081c] via-[#7a0d27] to-[#490616] text-white rounded-2xl p-4 sm:p-6 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-bold uppercase tracking-wider text-[#e5b339]">
                Explainable Readiness Profile ({r.formulaVersion || "v1.1"} •{" "}
                {r.dataWindow || "Last 30 days"})
              </div>
              <div className="text-3xl sm:text-4xl font-extrabold">{r.score} / 100</div>
              <div className="text-xs text-slate-300">Formula: {r.formula}</div>
              <div className="text-xs text-slate-400">
                Evidence Volume: {r.evidenceVolume} data points • WMPD: {analytics.study.wmpd}/7 days
              </div>
            </div>
            <div className="max-w-sm text-xs bg-white/10 border border-white/15 rounded-xl p-3.5 text-slate-200 space-y-1.5">
              <div className="font-bold text-white flex items-center gap-1.5">
                <Info className="w-4 h-4 text-sky-400" /> Uncertainty &amp; Scope
              </div>
              <div>{r.uncertaintyNote}</div>
              <div className="text-[11px] text-slate-400 pt-1 border-t border-white/10">
                {r.disclaimer}
              </div>
            </div>
          </div>

          {r.isLowSample && (
            <div className="p-3 rounded-xl bg-amber-500/20 border border-amber-400/40 text-xs text-amber-200">
              Low Evidence Threshold Warning: Complete at least 2 full/sectional tests and 10+
              questions for higher statistical confidence.
            </div>
          )}

          {r.components && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-white/10">
              {[
                { label: "Syllabus Coverage (30%)", val: r.components.coveragePct },
                { label: "Practice Accuracy (35%)", val: r.components.practiceAccuracyPct },
                { label: "Recall Recency (20%)", val: r.components.recallRecencyPct },
                { label: "Weekly Consistency (15%)", val: r.components.consistencyPct },
              ].map((c) => (
                <div key={c.label} className="p-3 rounded-xl bg-white/5 border border-white/10">
                  <div className="text-[11px] text-slate-300">{c.label}</div>
                  <div className="text-lg font-extrabold mt-0.5">{c.val}%</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Honest AI Coach Diagnosis */}
        {analytics.honestCoachMessage && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-[#7a0d27] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="text-xs font-extrabold uppercase tracking-wider text-[#7a0d27]">
                Honest Evidence Assessment (No Selection Guarantees)
              </div>
              <p className="text-xs text-slate-800 leading-relaxed">
                {analytics.honestCoachMessage}
              </p>
            </div>
          </div>
        )}

        {/* Weekly & Monthly Reports Center */}
        {(weekly || monthly) && (
          <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <ClipboardCheck className="w-4 h-4 text-[#7a0d27]" />
                  Weekly &amp; Monthly Preparation Reports
                </h2>
                <p className="text-[11px] text-slate-500">
                  {reportTab === "WEEKLY" && weekly
                    ? `Last 7 days: Planned ${weekly.plannedHours}h vs Actual ${weekly.actualHours}h • Missed sessions: ${weekly.missedSessionsCount}`
                    : monthly
                    ? `30-Day Window (${monthly.windowLabel}): ${monthly.actualHours}h studied • ${monthly.testsTaken} test(s)`
                    : ""}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex bg-[#faf6f2] p-1 rounded-xl border border-[#eadcdf] text-xs">
                  <button
                    type="button"
                    onClick={() => setReportTab("WEEKLY")}
                    className={`px-3 py-1 rounded-lg font-bold ${
                      reportTab === "WEEKLY" ? "bg-[#7a0d27] text-white" : "text-[#5d4249]"
                    }`}
                  >
                    Weekly Report
                  </button>
                  <button
                    type="button"
                    onClick={() => setReportTab("MONTHLY")}
                    className={`px-3 py-1 rounded-lg font-bold ${
                      reportTab === "MONTHLY" ? "bg-[#7a0d27] text-white" : "text-[#5d4249]"
                    }`}
                  >
                    Monthly Report
                  </button>
                </div>
                <button
                  type="button"
                  onClick={downloadSummaryReport}
                  className="px-3 py-1.5 rounded-xl border border-[#e3cfd4] bg-white hover:bg-[#faf6f2] text-xs font-bold text-[#7a0d27] flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" /> Summary (.txt)
                </button>
                <Link
                  href="/ai-coach"
                  className="px-3 py-1.5 rounded-xl bg-[#e5b339] hover:bg-[#d49a24] text-[#2b1016] text-xs font-extrabold flex items-center gap-1"
                >
                  <Sparkles className="w-3.5 h-3.5" /> AI Study Coach
                </Link>
              </div>
            </div>

            {reportTab === "MONTHLY" && monthly ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-[#faf6f2] border border-[#eadcdf]">
                    <div className="text-[10px] font-bold text-[#6e5a60] uppercase">30-Day Hours</div>
                    <div className="text-lg font-extrabold text-[#1f1216] mt-0.5">
                      {monthly.actualHours}h{" "}
                      <span className="text-xs font-normal text-slate-500">/ {monthly.plannedHours}h</span>
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-[#faf6f2] border border-[#eadcdf]">
                    <div className="text-[10px] font-bold text-[#6e5a60] uppercase">Completed Blocks</div>
                    <div className="text-lg font-extrabold text-[#1f1216] mt-0.5">{monthly.sessionsCompleted}</div>
                  </div>
                  <div className="p-3 rounded-xl bg-[#faf6f2] border border-[#eadcdf]">
                    <div className="text-[10px] font-bold text-[#6e5a60] uppercase">Tests &amp; Accuracy</div>
                    <div className="text-lg font-extrabold text-[#7a0d27] mt-0.5">
                      {monthly.testsTaken} tests ({monthly.avgAccuracyPct}%)
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-[#faf6f2] border border-[#eadcdf]">
                    <div className="text-[10px] font-bold text-[#6e5a60] uppercase">Topics Mastered</div>
                    <div className="text-lg font-extrabold text-emerald-700 mt-0.5">{monthly.topicsMastered}</div>
                  </div>
                </div>

                <div className="grid sm:grid-cols-4 gap-3 text-xs">
                  {monthly.weeklyBreakdown.map((wb: { label: string; range: string; hours: number }) => (
                    <div key={wb.label} className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 space-y-1.5">
                      <div className="flex justify-between font-bold text-slate-900">
                        <span>{wb.label}</span>
                        <span className="text-[#7a0d27]">{wb.hours}h</span>
                      </div>
                      <div className="text-[10px] text-slate-500">{wb.range}</div>
                      <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                        <div
                          className="h-full bg-[#7a0d27] rounded-full"
                          style={{ width: `${Math.min(100, Math.round((wb.hours / 35) * 100))}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CalendarDays className="w-4 h-4 inline mr-1.5 text-emerald-700" />
                    <b>Strongest:</b> {monthly.strongestSubject} &bull; <b>Needs Focus:</b> {monthly.weakestSubject}
                  </div>
                  <span className="text-[11px]">{monthly.summaryNote}</span>
                </div>
              </div>
            ) : weekly ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-3 font-semibold">Subject</th>
                      <th className="py-2 pr-3 font-semibold">MCQs Tried</th>
                      <th className="py-2 pr-3 font-semibold">Measured Accuracy</th>
                      <th className="py-2 pr-3 font-semibold">Syllabus Coverage</th>
                      <th className="py-2 pr-3 font-semibold">Self-Confidence</th>
                      <th className="py-2 font-semibold">Next Action Rule</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {weekly.subjects.map(
                      (row: {
                        subjectId: string;
                        subjectName: string;
                        questionsAttempted: number;
                        accuracyPct: number;
                        coveragePct: number;
                        selfConfidenceRating: number;
                        selfRating: string;
                        recommendation: string;
                      }) => {
                        const tone =
                          row.recommendation === "Continue" || row.recommendation === "Maintain"
                            ? "green"
                            : row.recommendation === "Revise"
                            ? "amber"
                            : "red";
                        return (
                          <tr key={row.subjectId}>
                            <td className="py-2.5 pr-3 font-bold text-slate-900">
                              {row.subjectName}
                            </td>
                            <td className="py-2.5 pr-3 text-slate-700">{row.questionsAttempted}</td>
                            <td className="py-2.5 pr-3 font-semibold text-slate-900">
                              {row.questionsAttempted > 0 ? `${row.accuracyPct}%` : "No data"}
                            </td>
                            <td className="py-2.5 pr-3 text-slate-700">{row.coveragePct}%</td>
                            <td className="py-2.5 pr-3 text-slate-600">
                              {row.selfConfidenceRating}/5 ({row.selfRating})
                            </td>
                            <td className="py-2.5">
                              <Badge tone={tone}>{row.recommendation}</Badge>
                            </td>
                          </tr>
                        );
                      }
                    )}
                  </tbody>
                </table>
              </div>
            ) : null}
          </div>
        )}

        {/* Baseline Diagnostic Calibration Card */}
        {assessment && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-bold text-slate-900 text-sm">
                  Diagnostic Baseline vs Confidence Calibration
                </h2>
                <p className="text-[11px] text-slate-500">
                  Completed {new Date(assessment.createdAt).toLocaleDateString()} • Baseline{" "}
                  {assessment.correctAnswers}/{assessment.totalQuestions} ({assessment.accuracyPct}%) •{" "}
                  {Math.max(1, Math.round((assessment.timeSpentSeconds || 60) / 60))} min
                </p>
              </div>
              <Link
                href="/onboarding"
                className="text-xs font-semibold text-[#7a0d27] hover:underline"
              >
                Recalibrate Baseline →
              </Link>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              {assessment.subjectBreakdown.map(
                (sb: {
                  subjectId: string;
                  subjectName: string;
                  correct: number;
                  total: number;
                  accuracyPct: number;
                  selfConfidenceRating: number;
                  confidenceGapNote: string;
                }) => (
                  <div
                    key={sb.subjectId}
                    className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-1"
                  >
                    <div className="font-bold text-slate-900">{sb.subjectName}</div>
                    <div className="text-[11px] text-slate-600">
                      Diagnostic: <b>{sb.correct}/{sb.total} ({sb.accuracyPct}%)</b> • Rated:{" "}
                      <b>{sb.selfConfidenceRating}/5</b>
                    </div>
                    <div className="text-[11px] text-amber-800">{sb.confidenceGapNote}</div>
                  </div>
                )
              )}
            </div>
          </div>
        )}

        {/* Subject Accuracy & Score Trend */}
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
            <h2 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <Target className="w-4 h-4 text-blue-700" /> Subject-Wise Test Accuracy
            </h2>
            {analytics.tests.subjectAccuracy.length === 0 ? (
              <p className="text-xs text-slate-500">
                Attempt a mock test to unlock subject accuracy metrics.
              </p>
            ) : (
              <div className="space-y-3">
                {analytics.tests.subjectAccuracy.map(
                  (sa: {
                    subjectId: string;
                    subjectName: string;
                    accuracy: number;
                    attempts: number;
                  }) => (
                    <div key={sa.subjectId}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-semibold text-slate-800">{sa.subjectName}</span>
                        <span className="text-slate-600">
                          {sa.accuracy}% ({sa.attempts} Qs)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            sa.accuracy >= 70
                              ? "bg-emerald-600"
                              : sa.accuracy >= 50
                              ? "bg-amber-500"
                              : "bg-rose-600"
                          }`}
                          style={{ width: `${sa.accuracy}%` }}
                        />
                      </div>
                    </div>
                  )
                )}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
            <h2 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-blue-700" /> Recent Mock Score Trend
            </h2>
            {analytics.tests.scoreTrend.length === 0 ? (
              <p className="text-xs text-slate-500">No submitted tests yet.</p>
            ) : (
              <div className="space-y-2.5">
                {analytics.tests.scoreTrend.map(
                  (st: {
                    attemptId: string;
                    label: string;
                    score: number;
                    maxScore: number;
                    accuracy: number;
                    date: string;
                  }) => (
                    <Link
                      key={st.attemptId}
                      href={`/results/${st.attemptId}`}
                      className="flex items-center justify-between p-3 rounded-xl border border-slate-200 hover:bg-slate-50"
                    >
                      <div>
                        <div className="text-xs font-bold text-slate-900">{st.label}</div>
                        <div className="text-[11px] text-slate-500">{st.date}</div>
                      </div>
                      <Badge tone="blue">
                        {st.score}/{st.maxScore} ({st.accuracy}%)
                      </Badge>
                    </Link>
                  )
                )}
              </div>
            )}
          </div>
        </div>

        {/* Weak Topics */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
          <h2 className="font-bold text-slate-900 text-sm flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600" /> Weak Topics &amp; Next Actions
          </h2>
          {analytics.weakTopics.length === 0 ? (
            <div className="flex items-center gap-2 text-xs text-emerald-700 font-medium">
              <CheckCircle2 className="w-4 h-4" /> No weak topics flagged at the moment.
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {analytics.weakTopics.map(
                (wt: { topicId: string; titleEn: string; subjectName: string; reason: string }) => (
                  <div
                    key={wt.topicId}
                    className="p-4 rounded-xl border border-amber-200 bg-amber-50/70 space-y-2"
                  >
                    <div className="text-xs font-bold text-slate-900">{wt.titleEn}</div>
                    <div className="text-[11px] text-amber-800">{wt.reason}</div>
                    <div className="flex gap-2 pt-1">
                      <Link
                        href={`/study/${wt.topicId}`}
                        className="text-[11px] font-semibold text-blue-700 hover:underline"
                      >
                        Revise Topic
                      </Link>
                      <Link
                        href={`/practice?topicId=${wt.topicId}`}
                        className="text-[11px] font-semibold text-slate-800 hover:underline"
                      >
                        Practise Quiz
                      </Link>
                    </div>
                  </div>
                )
              )}
            </div>
          )}
        </div>
      </div>
    </StudentShell>
  );
}
