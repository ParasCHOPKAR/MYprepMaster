"use client";

import { AlertTriangle, CheckCircle2, Clock, Layers, ShieldAlert, TrendingUp } from "lucide-react";
import type { FeasibilityReport, PreparationTimeBreakdown } from "@/types/domain";

export function FeasibilityBreakdownPanel({
  breakdown,
  feasibility,
}: {
  breakdown?: PreparationTimeBreakdown | null;
  feasibility?: FeasibilityReport | null;
}) {
  if (!breakdown && !feasibility) return null;

  const isAchievable = feasibility?.status === "ACHIEVABLE";
  const isRisk = feasibility?.status === "AT_RISK" || feasibility?.status === "NOT_CURRENTLY_FEASIBLE";

  const categories = breakdown
    ? [
        { label: "1. Concept Learning", hrs: breakdown.conceptLearningHours },
        { label: "2. Chapter Completion", hrs: breakdown.chapterCompletionHours },
        { label: "3. Practice Questions", hrs: breakdown.practiceQuestionsHours },
        { label: "4. Previous-Year Qs (PYQs)", hrs: breakdown.previousYearQuestionsHours },
        { label: "5. Spaced Revision", hrs: breakdown.revisionHours },
        { label: "6. Full Mock Tests", hrs: breakdown.mockTestsHours },
        { label: "7. Mock-Test Analysis", hrs: breakdown.mockTestAnalysisHours },
        { label: "8. Weak-Topic Improvement", hrs: breakdown.weakTopicImprovementHours },
        { label: "9. Buffer & Contingency", hrs: breakdown.bufferHours },
      ]
    : [];

  return (
    <div className="space-y-4 text-xs">
      {/* 4-Tier Feasibility Alert Banner */}
      {feasibility && (
        <div
          className={`p-4 rounded-2xl border space-y-3 ${
            isAchievable
              ? "bg-emerald-50/80 border-emerald-200 text-emerald-950"
              : isRisk
              ? "bg-rose-50 border-rose-300 text-rose-950"
              : "bg-amber-50 border-amber-300 text-amber-950"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-extrabold text-sm">
              {isAchievable ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-700" />
              ) : isRisk ? (
                <ShieldAlert className="w-5 h-5 text-rose-700" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-amber-700" />
              )}
              <span>Plan Feasibility: {feasibility.label}</span>
            </div>
            <div className="flex flex-wrap gap-2 text-[11px] font-bold">
              <span className="px-2.5 py-1 rounded-lg bg-white border border-black/10">
                Required: {feasibility.totalRequiredHours}h
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-white border border-black/10">
                Available ({feasibility.activeStudyDays}d): {feasibility.totalAvailableHours}h
              </span>
              {feasibility.timeDeficitHours > 0 && (
                <span className="px-2.5 py-1 rounded-lg bg-rose-700 text-white">
                  Deficit: {feasibility.timeDeficitHours}h (+{feasibility.additionalHoursNeededPerWeek}h/wk needed)
                </span>
              )}
            </div>
          </div>

          <p className="leading-relaxed">{feasibility.honestSummary}</p>

          {feasibility.alternativeStrategies.length > 0 && (
            <div className="p-3 rounded-xl bg-white/80 border border-black/10 space-y-1">
              <div className="font-extrabold flex items-center gap-1.5 text-[11px]">
                <TrendingUp className="w-3.5 h-3.5 text-[#7a0d27]" />
                {feasibility.timeDeficitHours > 0 ? "Alternative Preparation Strategies" : "Schedule Outlook"}
              </div>
              <ul className="list-disc pl-4 space-y-0.5 text-[11px]">
                {feasibility.alternativeStrategies.map((st) => (
                  <li key={st}>{st}</li>
                ))}
              </ul>
            </div>
          )}

          {feasibility.timeDeficitHours > 0 && feasibility.priorityTopicsToFocus.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
              <span className="font-bold">Top Priority Topics to Protect First:</span>
              {feasibility.priorityTopicsToFocus.map((pt) => (
                <span key={pt.topicId} className="px-2 py-0.5 rounded-full bg-white border border-rose-200 font-semibold">
                  {pt.title} ({pt.hoursNeeded}h)
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 9-Category Preparation Time Breakdown */}
      {breakdown && (
        <div className="p-4 rounded-2xl bg-white border border-[#eadcdf] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-extrabold text-[#1f1216] text-sm flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#7a0d27]" />
              Estimated Study Time Breakdown ({breakdown.totalEstimatedHours} Total Hours)
            </div>
            <span className="text-[11px] font-bold text-[#7a0d27] flex items-center gap-1">
              <Layers className="w-3.5 h-3.5" /> {breakdown.remainingTopicsCount} Topics Remaining
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
            {categories.map((cat) => (
              <div key={cat.label} className="p-2.5 rounded-xl bg-[#faf6f2] border border-[#eadcdf]">
                <div className="text-[10px] font-semibold text-[#5d4249]">{cat.label}</div>
                <div className="text-base font-extrabold text-[#1f1216] mt-0.5">{cat.hrs}h</div>
              </div>
            ))}
            <div className="p-2.5 rounded-xl bg-[#7a0d27] text-white">
              <div className="text-[10px] font-bold text-[#f8d77d]">Total Estimate</div>
              <div className="text-base font-extrabold mt-0.5">{breakdown.totalEstimatedHours}h</div>
            </div>
          </div>

          <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-[#5d4249]">
            {breakdown.explanationNotes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
