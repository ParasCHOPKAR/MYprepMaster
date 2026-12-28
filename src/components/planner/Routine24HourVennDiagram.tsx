"use client";

import { useState } from "react";
import Link from "next/link";
import { Clock, Edit3, Sparkles } from "lucide-react";
import {
  ALL_DAY_KEYS,
  compute24hVennMetrics,
  computeFreeStudyWindowsFrom24h,
  hmToMinutes,
  type Day24hVennMetrics,
} from "@/services/availability.service";
import { formatDurationHuman, formatHm12h } from "@/lib/utils/routine-ui";
import type { DayKey, StudentCommitment } from "@/types/domain";

const DAY_SHORT: Record<DayKey, string> = {
  mon: "Mon",
  tue: "Tue",
  wed: "Wed",
  thu: "Thu",
  fri: "Fri",
  sat: "Sat",
  sun: "Sun",
};

const DAY_FULL: Record<DayKey, string> = {
  mon: "Monday",
  tue: "Tuesday",
  wed: "Wednesday",
  thu: "Thursday",
  fri: "Friday",
  sat: "Saturday",
  sun: "Sunday",
};

export type { Day24hVennMetrics };
export { compute24hVennMetrics };

export function formatMinutesToHrsText(mins: number): string {
  const rounded = Math.round(mins);
  if (rounded <= 0) return "0h";
  const hrs = rounded / 60;
  return Number.isInteger(hrs) ? `${hrs}h` : `${hrs.toFixed(1)}h`;
}

interface Routine24HourVennDiagramProps {
  commitments?: StudentCommitment[];
  weeklyHolidays?: DayKey[];
  maxDailyHours?: number;
  unallocatedUsagePct?: number;
  initialDay?: DayKey;
  controlledDay?: DayKey;
  onDayChange?: (day: DayKey) => void;
  precomputedDay?: Day24hVennMetrics;
  precomputedWeek?: Record<DayKey, Day24hVennMetrics>;
  onEditClick?: () => void;
  editHref?: string;
  compact?: boolean;
  title?: string;
}

export function Routine24HourVennDiagram({
  commitments = [],
  weeklyHolidays = [],
  maxDailyHours = 24,
  unallocatedUsagePct = 70,
  initialDay = "mon",
  controlledDay,
  onDayChange,
  precomputedDay,
  precomputedWeek,
  onEditClick,
  editHref,
  compact = false,
  title,
}: Routine24HourVennDiagramProps) {
  const [internalDay, setInternalDay] = useState<DayKey>(initialDay);
  const activeDay = controlledDay ?? internalDay;

  const setDay = (d: DayKey) => {
    if (onDayChange) onDayChange(d);
    if (!controlledDay) setInternalDay(d);
  };

  const metrics: Day24hVennMetrics =
    precomputedWeek?.[activeDay] ??
    (precomputedDay && precomputedDay.dayKey === activeDay
      ? precomputedDay
      : compute24hVennMetrics({
          dayKey: activeDay,
          commitments,
          maxDailyHours,
          unallocatedUsagePct,
          isHoliday: weeklyHolidays.includes(activeDay),
        }));

  const weeklyTotalMins = ALL_DAY_KEYS.reduce((sum, d) => {
    if (precomputedWeek?.[d]) return sum + precomputedWeek[d].studyTotalMinutes;
    if (weeklyHolidays.includes(d)) return sum;
    return (
      sum +
      computeFreeStudyWindowsFrom24h(d, commitments, maxDailyHours, unallocatedUsagePct)
        .cappedStudyMinutes
    );
  }, 0);

  // Proportional circle radii gently clamped so all three circles & intersections read cleanly
  const pctRoutine = Math.max(0.18, metrics.routineTotalMinutes / 1440);
  const pctStudy = Math.max(0.18, metrics.studyTotalMinutes / 1440);
  const pctRest = Math.max(0.18, (metrics.restBufferMinutes + metrics.flexibleMinutes) / 1440);

  const rRoutine = Math.round(70 + pctRoutine * 34);
  const rStudy = Math.round(70 + pctStudy * 34);
  const rRest = Math.round(66 + pctRest * 32);

  return (
    <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-[#fffdfb] to-[#faf4f5] border border-[#eadcdf] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#7a0d27] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            {title || `${DAY_FULL[activeDay]} — 24-Hour Venn Balance`}
          </div>
          <p className="text-[11px] text-[#5d4249]">
            See how your fixed commitments, study time, and protected rest share all 24 hours of your day.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="px-3 py-1.5 rounded-xl bg-[#7a0d27] text-white text-[11px] font-extrabold">
            Weekly Study: {formatDurationHuman(weeklyTotalMins)}/wk
          </div>
          {onEditClick ? (
            <button
              type="button"
              onClick={onEditClick}
              className="px-3 py-1.5 rounded-xl bg-white border border-[#7a0d27] text-[#7a0d27] hover:bg-[#fdf2f4] text-[11px] font-extrabold inline-flex items-center gap-1 transition"
            >
              <Edit3 className="w-3.5 h-3.5" /> Edit 24h Routine
            </button>
          ) : (
            editHref && (
              <Link
                href={editHref}
                className="px-3 py-1.5 rounded-xl bg-white border border-[#7a0d27] text-[#7a0d27] hover:bg-[#fdf2f4] text-[11px] font-extrabold inline-flex items-center gap-1 transition"
              >
                <Edit3 className="w-3.5 h-3.5" /> Edit 24h Routine
              </Link>
            )
          )}
        </div>
      </div>

      {/* Day Pills if interactive (e.g. dashboard or exam-setup summary) */}
      {!controlledDay && (
        <div className="flex flex-wrap gap-1.5">
          {ALL_DAY_KEYS.map((d) => {
            const dMin = precomputedWeek?.[d]?.studyTotalMinutes ??
              (weeklyHolidays.includes(d)
                ? 0
                : computeFreeStudyWindowsFrom24h(d, commitments, maxDailyHours, unallocatedUsagePct)
                    .cappedStudyMinutes);
            const active = activeDay === d;
            return (
              <button
                key={d}
                type="button"
                onClick={() => setDay(d)}
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold transition ${
                  active
                    ? "bg-[#7a0d27] text-white border-[#7a0d27]"
                    : "bg-white text-[#4b232d] border-[#e3cfd4] hover:border-[#7a0d27]"
                }`}
              >
                {DAY_SHORT[d]} &bull; {dMin === 0 ? "Off" : formatMinutesToHrsText(dMin)}
              </button>
            );
          })}
        </div>
      )}

      <div className={`grid ${compact ? "lg:grid-cols-2" : "md:grid-cols-12"} gap-4 items-center`}>
        {/* 3-Set SVG Venn Diagram */}
        <div className={`${compact ? "" : "md:col-span-6"} flex flex-col items-center justify-center bg-white rounded-2xl border border-[#eadcdf] p-3`}>
          <svg
            viewBox="0 0 420 310"
            className="w-full max-w-[380px] h-auto select-none"
            role="img"
            aria-label={`24-hour Venn diagram for ${DAY_FULL[activeDay]} showing ${formatDurationHuman(metrics.routineTotalMinutes)} routine, ${formatDurationHuman(metrics.studyTotalMinutes)} study capacity, and ${formatDurationHuman(metrics.restBufferMinutes)} rest cushion`}
          >
            {/* Outer 24-Hour Universe Box */}
            <rect
              x="8"
              y="8"
              width="404"
              height="294"
              rx="20"
              fill="#fcf9fa"
              stroke="#eadcdf"
              strokeWidth="1.5"
            />
            <text
              x="22"
              y="28"
              fontSize="10"
              fontWeight="800"
              fill="#7a0d27"
            >
              24 HOURS TOTAL ({DAY_SHORT[activeDay].toUpperCase()})
            </text>

            {/* Circle 1: Sleep & Daily Routine (Top-Left Maroon) */}
            <circle
              cx="154"
              cy="126"
              r={rRoutine}
              fill="#7a0d27"
              fillOpacity="0.16"
              stroke="#7a0d27"
              strokeWidth="2.2"
            />

            {/* Circle 2: Study & Exam Prep (Top-Right Emerald) */}
            <circle
              cx="266"
              cy="126"
              r={rStudy}
              fill="#10b981"
              fillOpacity="0.18"
              stroke="#047857"
              strokeWidth="2.2"
            />

            {/* Circle 3: Flexible & Protected Rest Buffer (Bottom-Center Amber Gold) */}
            <circle
              cx="210"
              cy="206"
              r={rRest}
              fill="#f59e0b"
              fillOpacity="0.18"
              stroke="#b45309"
              strokeWidth="2.2"
            />

            {/* Left Pure Routine Label */}
            <text x="108" y="96" textAnchor="middle" fontSize="11" fontWeight="800" fill="#5a081c">
              Sleep &amp; Routine
            </text>
            <text x="108" y="114" textAnchor="middle" fontSize="16" fontWeight="900" fill="#7a0d27">
              {formatMinutesToHrsText(metrics.fixedMinutes)}
            </text>
            <text x="108" y="129" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#6e5a60">
              Fixed Commitments
            </text>

            {/* Right Pure Study Label */}
            <text x="312" y="96" textAnchor="middle" fontSize="11" fontWeight="800" fill="#065f46">
              Study Target
            </text>
            <text x="312" y="114" textAnchor="middle" fontSize="16" fontWeight="900" fill="#047857">
              {metrics.isHoliday ? "Off Day" : formatMinutesToHrsText(metrics.studyTotalMinutes)}
            </text>
            <text x="312" y="129" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#047857">
              {metrics.isHoliday ? "Holiday" : "Usable Study"}
            </text>

            {/* Top Intersection: Routine ∩ Study (Explicit Study Blocks Set) */}
            <text x="210" y="92" textAnchor="middle" fontSize="9" fontWeight="800" fill="#3f2a30">
              Set Study
            </text>
            <text x="210" y="106" textAnchor="middle" fontSize="11" fontWeight="900" fill="#1f1216">
              {formatMinutesToHrsText(metrics.confirmedStudyMinutes)}
            </text>

            {/* Bottom-Left Intersection: Routine ∩ Rest (Flexible Routine Tasks) */}
            <text x="148" y="182" textAnchor="middle" fontSize="9" fontWeight="800" fill="#5e3942">
              Flex Tasks
            </text>
            <text x="148" y="196" textAnchor="middle" fontSize="11" fontWeight="900" fill="#4b232d">
              {formatMinutesToHrsText(metrics.flexibleMinutes)}
            </text>

            {/* Bottom-Right Intersection: Study ∩ Buffer (Open Free Slots Allocated) */}
            <text x="272" y="182" textAnchor="middle" fontSize="9" fontWeight="800" fill="#065f46">
              Open Slots
            </text>
            <text x="272" y="196" textAnchor="middle" fontSize="11" fontWeight="900" fill="#047857">
              {formatMinutesToHrsText(metrics.adaptiveGapStudyMinutes)}
            </text>

            {/* Bottom Pure Rest & Cushion Circle */}
            <text x="210" y="246" textAnchor="middle" fontSize="11" fontWeight="800" fill="#92400e">
              Protected Rest &amp; Buffer
            </text>
            <text x="210" y="264" textAnchor="middle" fontSize="15" fontWeight="900" fill="#b45309">
              {formatMinutesToHrsText(metrics.restBufferMinutes)}
            </text>

            {/* Center Triple Intersection Badge */}
            <circle cx="210" cy="152" r="24" fill="#ffffff" stroke="#7a0d27" strokeWidth="1.8" />
            <text x="210" y="149" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#7a0d27">
              24h
            </text>
            <text x="210" y="162" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#047857">
              {Math.round((metrics.studyTotalMinutes / 1440) * 100)}% Study
            </text>
          </svg>
        </div>

        {/* Exact Reconciled Hours Legend & Active Study Slots */}
        <div className={`${compact ? "" : "md:col-span-6"} space-y-2.5 text-xs`}>
          <div className="grid grid-cols-2 gap-2">
            <div className="p-2.5 rounded-xl bg-white border border-[#eadcdf]">
              <div className="text-[11px] font-bold text-[#7a0d27]">Sleep &amp; Fixed Routine</div>
              <div className="text-sm font-extrabold text-[#1f1216]">
                {formatDurationHuman(metrics.fixedMinutes)}
              </div>
              <div className="text-[10px] text-[#6e5a60]">
                {Math.round((metrics.fixedMinutes / 1440) * 100)}% of 24h day
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200">
              <div className="text-[11px] font-bold text-emerald-800">Study Allocation</div>
              <div className="text-sm font-extrabold text-emerald-950">
                {metrics.isHoliday ? "0 min (Off Day)" : formatDurationHuman(metrics.studyTotalMinutes)}
              </div>
              <div className="text-[10px] text-emerald-800">
                {metrics.isHoliday
                  ? "Marked weekly rest day"
                  : `${Math.round((metrics.studyTotalMinutes / 1440) * 100)}% of 24h day`}
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-violet-50 border border-violet-200">
              <div className="text-[11px] font-bold text-violet-900">Flexible Activities</div>
              <div className="text-sm font-extrabold text-violet-950">
                {formatDurationHuman(metrics.flexibleMinutes)}
              </div>
              <div className="text-[10px] text-violet-800">Can shift for backlog/mocks</div>
            </div>

            <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200">
              <div className="text-[11px] font-bold text-amber-900">Rest &amp; Recovery Buffer</div>
              <div className="text-sm font-extrabold text-amber-950">
                {formatDurationHuman(metrics.restBufferMinutes)}
              </div>
              <div className="text-[10px] text-amber-800">Unscheduled downtime protected</div>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-white border border-[#eadcdf] space-y-1.5">
            <div className="font-bold text-[#1f1216] flex items-center justify-between text-[11px]">
              <span className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#7a0d27]" />
                Conflict-Free Study Windows on {DAY_FULL[activeDay]}
              </span>
              <span className="text-emerald-700 font-extrabold">24h Accounted</span>
            </div>
            {metrics.isHoliday ? (
              <div className="text-[11px] text-amber-800">
                No study slots placed — {DAY_FULL[activeDay]} is marked as a rest day.
              </div>
            ) : metrics.freeSlots.length === 0 ? (
              <div className="text-[11px] text-[#6e5a60]">
                No free study windows left on {DAY_FULL[activeDay]}. Reduce commitments or raise free-time slider.
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {metrics.freeSlots.map((sl, idx) => {
                  const mins = Math.max(0, hmToMinutes(sl.endHm) - hmToMinutes(sl.startHm));
                  return (
                    <span
                      key={`${sl.startHm}-${sl.endHm}-${idx}`}
                      className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-[11px] font-bold"
                    >
                      {formatHm12h(sl.startHm)} – {formatHm12h(sl.endHm)} ({formatDurationHuman(mins)})
                    </span>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
