"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, CheckCircle2, Info, Sparkles, TrendingUp } from "lucide-react";
import {
  MAINS_PATTERN_400_MARKS,
  PRELIMS_VERIFIED_TAGGED_TOTAL,
  PRELIMS_WEIGHTAGE_2023_2025,
  STUDY_TIME_PRIORITY_2027,
  type PrelimsWeightageRow,
} from "@/lib/content/mpsc-weightage-analysis";

export interface SubjectCoverageMetric {
  subjectId: string;
  progressPct: number;
  completedTopics: number;
  totalTopics: number;
}

/**
 * Interactive SVG Donut Diagram for the 296 verified Group C / Combined Prelims questions (2023–2025).
 */
export function PrelimsDonutDiagram() {
  const [activeId, setActiveId] = useState<string>(PRELIMS_WEIGHTAGE_2023_2025[0].id);

  const totalQ = PRELIMS_VERIFIED_TAGGED_TOTAL.total;
  const radius = 78;
  const circumference = 2 * Math.PI * radius;

  const slices = PRELIMS_WEIGHTAGE_2023_2025.reduce<
    Array<
      PrelimsWeightageRow & {
        fraction: number;
        dashLen: number;
        gapLen: number;
        offset: number;
      }
    >
  >((acc, row) => {
    const prevUsed = acc.reduce((sum, item) => sum + item.dashLen, 0);
    const fraction = row.totalQuestions / totalQ;
    const dashLen = fraction * circumference;
    const gapLen = Math.max(0, circumference - dashLen);
    acc.push({
      ...row,
      fraction,
      dashLen,
      gapLen,
      offset: -prevUsed,
    });
    return acc;
  }, []);

  const activeRow =
    PRELIMS_WEIGHTAGE_2023_2025.find((r) => r.id === activeId) ?? PRELIMS_WEIGHTAGE_2023_2025[0];

  return (
    <div className="bg-white rounded-2xl border border-[#eadcdf] p-4 sm:p-6 shadow-xs space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#f3e8eb] pb-3">
        <div>
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#fdf2f4] border border-[#e7c5ce] text-[#7a0d27] text-[10px] font-extrabold uppercase tracking-wider">
            Verified PYQ Distribution &bull; 2023–2025
          </span>
          <h2 className="text-base sm:text-lg font-extrabold text-[#1f1216] mt-1">
            Prelims Question Share (296 Tagged Questions)
          </h2>
          <p className="text-xs text-[#6e5a60]">
            Tap any slice or subject card to inspect its 2023–2025 question counts &amp; top scoring chapters.
          </p>
        </div>
        <div className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] font-extrabold text-amber-900">
          Top 5 Subjects = 81.4% (241/296 Qs)
        </div>
      </div>

      <div className="grid md:grid-cols-12 gap-5 items-center">
        {/* Donut SVG */}
        <div className="md:col-span-5 flex flex-col items-center gap-3">
          <div className="relative w-full max-w-[225px] sm:max-w-[250px] aspect-square flex items-center justify-center">
            <svg viewBox="0 0 220 220" className="w-full h-full -rotate-90 overflow-visible">
              <circle
                cx="110"
                cy="110"
                r={radius}
                fill="none"
                stroke="#f5ecee"
                strokeWidth="34"
              />
              {slices.map((s) => {
                const isSelected = s.id === activeRow.id;
                return (
                  <circle
                    key={s.id}
                    cx="110"
                    cy="110"
                    r={radius}
                    fill="none"
                    stroke={s.color}
                    strokeWidth={isSelected ? 40 : 33}
                    strokeDasharray={`${s.dashLen} ${s.gapLen}`}
                    strokeDashoffset={s.offset}
                    className="cursor-pointer transition-all duration-200 hover:opacity-90"
                    onClick={() => setActiveId(s.id)}
                    onMouseEnter={() => setActiveId(s.id)}
                  >
                    <title>
                      {s.subjectEn}: {s.totalQuestions} Qs ({s.weightagePct}%)
                    </title>
                  </circle>
                );
              })}
            </svg>

            {/* Center Focal Readout */}
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-6">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#6e5a60]">
                {activeRow.weightagePct}% Share
              </span>
              <span
                className="text-2xl sm:text-3xl font-extrabold leading-tight"
                style={{ color: activeRow.color }}
              >
                {activeRow.totalQuestions} Qs
              </span>
              <span className="text-[11px] font-bold text-[#1f1216] leading-tight line-clamp-2 mt-0.5">
                {activeRow.subjectEn}
              </span>
            </div>
          </div>

          {/* Selected Subject Detail Card */}
          <div className="w-full p-3.5 rounded-xl bg-[#faf6f2] border border-[#eadcdf] space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="font-extrabold text-[#1f1216]">
                {activeRow.subjectEn} ({activeRow.subjectMr})
              </div>
              <span
                className="px-2 py-0.5 rounded-full text-[10px] font-extrabold text-white shrink-0"
                style={{ backgroundColor: activeRow.color }}
              >
                Rank #{activeRow.priorityRank}
              </span>
            </div>
            <div className="text-[11px] text-[#5d4249]">
              <b>Yearly split:</b> 2023: {activeRow.y2023} Qs &bull; 2024: {activeRow.y2024} Qs &bull; 2025:{" "}
              {activeRow.y2025} Qs
            </div>
            <div className="text-[11px] text-[#6e5a60]">{activeRow.trendNote}</div>
            <div className="pt-1 border-t border-[#eadcdf]">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#7a0d27] mb-1">
                High-Priority Focus Areas
              </div>
              <ul className="space-y-0.5 text-[11px] text-[#3b2329]">
                {activeRow.highYieldChapters.slice(0, 3).map((ch) => (
                  <li key={ch} className="flex items-start gap-1.5">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{ch}</span>
                  </li>
                ))}
              </ul>
            </div>
            <Link
              href={activeRow.href}
              className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#7a0d27] hover:underline pt-1"
            >
              Open {activeRow.subjectEn} Module <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>

        {/* Visual Horizontal Bar Ranking */}
        <div className="md:col-span-7 space-y-2.5">
          {PRELIMS_WEIGHTAGE_2023_2025.map((row) => {
            const active = row.id === activeRow.id;
            const barWidthPct = Math.round((row.totalQuestions / 60) * 100);
            return (
              <button
                key={row.id}
                type="button"
                onClick={() => setActiveId(row.id)}
                className={`w-full text-left p-2.5 sm:p-3 rounded-xl border transition space-y-1.5 ${
                  active
                    ? "bg-[#fdf4f6] border-[#7a0d27] shadow-xs"
                    : "bg-[#faf6f2]/65 border-[#eadcdf] hover:border-[#cfaab4]"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: row.color }}
                    />
                    <span className="font-extrabold text-[#1f1216] truncate">
                      {row.subjectEn}
                    </span>
                    <span className="text-[11px] text-[#6e5a60] hidden sm:inline">
                      ({row.subjectMr})
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 text-[11px] sm:text-xs font-extrabold">
                    <span className="text-[#1f1216]">{row.totalQuestions} Qs</span>
                    <span
                      className="px-2 py-0.5 rounded-full text-white text-[10px]"
                      style={{ backgroundColor: row.color }}
                    >
                      {row.weightagePct}%
                    </span>
                  </div>
                </div>
                <div className="h-2.5 rounded-full bg-white border border-[#eadcdf] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${barWidthPct}%`, backgroundColor: row.color }}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-[#6e5a60]">
                  <span>
                    2023: <b className="text-[#1f1216]">{row.y2023}</b> &bull; 2024:{" "}
                    <b className="text-[#1f1216]">{row.y2024}</b> &bull; 2025:{" "}
                    <b className="text-[#1f1216]">{row.y2025}</b>
                  </span>
                  <span className="font-semibold text-[#7a0d27]">
                    Suggested time: {row.recommendedStudyPct}%
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/**
 * Side-by-side Year Trend Chart (2023 vs 2024 vs 2025) showing shifts per subject cleanly.
 */
export function PrelimsYearlyComparisonChart() {
  const maxYearQ = 22;

  return (
    <div className="bg-white rounded-2xl border border-[#eadcdf] p-4 sm:p-6 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-extrabold text-[#1f1216] flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-[#7a0d27]" />
            Year-by-Year Comparison (2023 vs 2024 vs 2025)
          </h2>
          <p className="text-xs text-[#6e5a60]">
            Spot shifting weightage trends directly: Polity &amp; Economics climbed in 2025 while Maths/Reasoning stayed flat at 20 Qs/yr.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[11px] font-bold">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#cbd5e1]" /> 2023 (98 Qs)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#d97706]" /> 2024 (99 Qs)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#7a0d27]" /> 2025 (99 Qs)
          </span>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-7 gap-3">
        {PRELIMS_WEIGHTAGE_2023_2025.map((row) => {
          const delta = row.y2025 - row.y2023;
          return (
            <div
              key={row.id}
              className="p-3 rounded-xl bg-[#faf6f2]/80 border border-[#eadcdf] flex flex-col justify-between gap-3"
            >
              <div className="space-y-0.5">
                <div className="text-xs font-extrabold text-[#1f1216] leading-snug">
                  {row.subjectEn}
                </div>
                <div className="text-[10px] font-bold text-[#6e5a60]">
                  Total: {row.totalQuestions} Qs ({row.weightagePct}%)
                </div>
              </div>

              {/* 3 mini vertical bars */}
              <div className="grid grid-cols-3 gap-1.5 items-end h-28 pt-2">
                {[
                  { yr: "23", val: row.y2023, barClass: "bg-slate-400" },
                  { yr: "24", val: row.y2024, barClass: "bg-amber-600" },
                  { yr: "25", val: row.y2025, barClass: "bg-[#7a0d27]" },
                ].map((bar) => (
                  <div key={bar.yr} className="flex flex-col items-center justify-end h-full gap-1">
                    <span className="text-[10px] font-extrabold text-[#1f1216]">{bar.val}</span>
                    <div
                      className={`w-full rounded-t-md ${bar.barClass} min-h-[8px] transition-all`}
                      style={{ height: `${Math.round((bar.val / maxYearQ) * 100)}%` }}
                    />
                    <span className="text-[9px] font-bold text-[#6e5a60]">&lsquo;{bar.yr}</span>
                  </div>
                ))}
              </div>

              <div
                className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full text-center ${
                  delta > 0
                    ? "bg-emerald-100 text-emerald-800"
                    : delta < 0
                    ? "bg-amber-100 text-amber-800"
                    : "bg-slate-200/80 text-slate-700"
                }`}
              >
                {delta > 0 ? `+${delta} vs 2023` : delta < 0 ? `${delta} vs 2023` : "Steady 20/yr"}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Proportional Visual Diagram for Current Common Group B & C Mains (200 Questions • 400 Marks).
 */
export function Mains400MarksDiagram() {
  return (
    <div className="bg-white rounded-2xl border border-[#eadcdf] p-4 sm:p-6 shadow-xs space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-blue-800 text-[10px] font-extrabold uppercase tracking-wider">
            Current Common Mains Structure
          </span>
          <h2 className="text-base sm:text-lg font-extrabold text-[#1f1216] mt-1">
            Group B &amp; Group C Mains Mark Split (200 Questions &bull; 400 Marks)
          </h2>
          <p className="text-xs text-[#6e5a60]">
            Half of total Mains marks come from Marathi + English (Paper 1), and half from GS &amp; Intelligence (Paper 2).
          </p>
        </div>
        <Link
          href="/mains"
          className="px-3 py-1.5 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white text-xs font-bold shrink-0"
        >
          Open Mains Practice →
        </Link>
      </div>

      {/* Stacked 400-Mark Proportion Visual Bar */}
      <div className="space-y-2">
        <div className="h-10 sm:h-12 w-full rounded-xl overflow-hidden flex border border-[#eadcdf] shadow-2xs text-white text-[11px] sm:text-xs font-extrabold">
          {MAINS_PATTERN_400_MARKS.map((item) => (
            <div
              key={item.subjectEn}
              style={{ width: `${item.sharePct}%`, backgroundColor: item.color }}
              className="h-full flex items-center justify-center px-2 text-center border-r border-white/20 last:border-r-0 truncate"
              title={`${item.subjectEn}: ${item.questions} Qs, ${item.marks} Marks (${item.sharePct}%)`}
            >
              <span className="truncate">
                {item.subjectEn === "General Studies & Intelligence Test"
                  ? "Paper 2: GS & Intelligence (200M • 50%)"
                  : `${item.subjectEn} (${item.marks}M • ${item.sharePct}%)`}
              </span>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6e5a60]">
          <span>Paper 1 Total: 100 Questions &bull; 200 Marks (50%)</span>
          <span>Paper 2 Total: 100 Questions &bull; 200 Marks (50%)</span>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-3.5">
        {MAINS_PATTERN_400_MARKS.map((paper) => (
          <div
            key={paper.subjectEn}
            className="p-4 rounded-xl bg-[#faf6f2]/80 border border-[#eadcdf] flex flex-col justify-between gap-3"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span
                  className="px-2 py-0.5 rounded-full text-[10px] font-extrabold text-white"
                  style={{ backgroundColor: paper.color }}
                >
                  {paper.marks} Marks ({paper.sharePct}%)
                </span>
                <span className="text-[11px] font-bold text-[#6e5a60]">{paper.questions} Questions</span>
              </div>
              <div>
                <h3 className="font-extrabold text-sm text-[#1f1216]">{paper.subjectEn}</h3>
                <div className="text-[11px] text-[#6e5a60]">{paper.subjectMr}</div>
              </div>
              <ul className="space-y-1 text-[11px] text-[#3b2329] pt-1">
                {paper.areas.map((area) => (
                  <li key={area} className="flex items-start gap-1.5">
                    <span
                      className="w-1.5 h-1.5 rounded-full shrink-0 mt-1.5"
                      style={{ backgroundColor: paper.color }}
                    />
                    <span>{area}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-2 pt-2 border-t border-[#eadcdf]">
              <p className="text-[10px] text-[#6e5a60] leading-relaxed">{paper.schemeNote}</p>
              <Link
                href={paper.href}
                className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#7a0d27] hover:underline"
              >
                <BookOpen className="w-3.5 h-3.5" /> Study {paper.subjectEn} →
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Dual-bar diagram comparing Recommended 2027 Study-Time Share vs Student's Actual Syllabus Completion.
 */
export function PriorityVsProgressDiagram({
  subjectProgress = [],
}: {
  subjectProgress?: SubjectCoverageMetric[];
}) {
  function getStudentProgressForIds(ids: string[]): number | null {
    const matched = subjectProgress.filter((s) => ids.includes(s.subjectId));
    if (matched.length === 0) return null;
    const total = matched.reduce((sum, item) => sum + item.totalTopics, 0);
    const done = matched.reduce((sum, item) => sum + item.completedTopics, 0);
    if (total === 0) return 0;
    return Math.round((done / total) * 100);
  }

  return (
    <div className="bg-white rounded-2xl border border-[#eadcdf] p-4 sm:p-6 shadow-xs space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#fef7e5] border border-[#edd086] text-[#8a5d07] text-[10px] font-extrabold uppercase tracking-wider">
            <Sparkles className="w-3 h-3" /> 2027 Study-Time Priority &amp; Live Readiness
          </span>
          <h2 className="text-base sm:text-lg font-extrabold text-[#1f1216] mt-1">
            MyPrepMaster Recommended Allocation (100%) vs Your Progress
          </h2>
          <p className="text-xs text-[#6e5a60]">
            These percentages are recommended preparation time allocations (not official MPSC weights), compared alongside your live syllabus progress.
          </p>
        </div>
        <Link
          href="/my-plan"
          className="px-3 py-1.5 rounded-xl border border-[#e3cfd4] hover:bg-[#fdf2f4] text-[#7a0d27] text-xs font-extrabold shrink-0"
        >
          Apply in My Study Plan →
        </Link>
      </div>

      <div className="space-y-3">
        {STUDY_TIME_PRIORITY_2027.map((item) => {
          const matchingWeightage = PRELIMS_WEIGHTAGE_2023_2025.find((w) => w.id === item.subjectId);
          const actualPct = matchingWeightage ? getStudentProgressForIds(matchingWeightage.subjectIds) : null;
          const isGapAlert = actualPct !== null && item.recommendedPct >= 13 && actualPct < 35;

          return (
            <div
              key={item.subjectId}
              className={`p-3.5 rounded-xl border space-y-2 ${
                isGapAlert ? "bg-amber-50/55 border-amber-300" : "bg-[#faf6f2]/65 border-[#eadcdf]"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <span
                    className="w-5 h-5 rounded-full text-white text-[10px] font-extrabold inline-flex items-center justify-center shrink-0"
                    style={{ backgroundColor: item.color }}
                  >
                    {item.rank}
                  </span>
                  <Link href={item.href} className="font-extrabold text-[#1f1216] hover:text-[#7a0d27]">
                    {item.subjectEn}
                  </Link>
                  <span className="text-[11px] text-[#6e5a60]">({item.subjectMr})</span>
                  {isGapAlert && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-200 text-amber-950 text-[10px] font-extrabold">
                      High-ROI Gap
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3 text-[11px] font-bold shrink-0">
                  <span className="text-[#7a0d27]">Time Share: {item.recommendedPct}%</span>
                  {actualPct !== null && (
                    <span className="text-emerald-800">Your Coverage: {actualPct}%</span>
                  )}
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-2">
                <div>
                  <div className="flex justify-between text-[10px] text-[#6e5a60] mb-0.5">
                    <span>Suggested Study Share ({item.recommendedPct}%)</span>
                    <span>Prelims Share: {item.prelimsSharePct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-white border border-[#eadcdf] overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.min(100, item.recommendedPct * 4)}%`,
                        backgroundColor: item.color,
                      }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-[10px] text-[#6e5a60] mb-0.5">
                    <span>Your Completed Topics</span>
                    <span>{actualPct !== null ? `${actualPct}%` : "Sign in to sync"}</span>
                  </div>
                  <div className="h-2 rounded-full bg-white border border-[#eadcdf] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-600 transition-all"
                      style={{ width: `${actualPct ?? 0}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5d4249]">
                <span className="flex items-center gap-1">
                  <Info className="w-3 h-3 text-[#7a0d27] shrink-0" />
                  {item.rationale}
                </span>
                <div className="flex items-center gap-2 shrink-0 font-bold">
                  <Link href={item.href} className="text-[#7a0d27] hover:underline">
                    Study
                  </Link>
                  <span>&bull;</span>
                  <Link href="/practice" className="text-[#7a0d27] hover:underline">
                    Practice MCQs
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
