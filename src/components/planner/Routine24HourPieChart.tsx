"use client";

import { useState } from "react";
import Link from "next/link";
import { Clock, Edit3, PieChart } from "lucide-react";
import {
  ALL_DAY_KEYS,
  compute24hPieMetrics,
  computeFreeStudyWindowsFrom24h,
  hmToMinutes,
  type Day24hBreakdownMetrics,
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

export type { Day24hBreakdownMetrics };
export { compute24hPieMetrics };

export function formatMinutesToHrsText(mins: number): string {
  const rounded = Math.round(mins);
  if (rounded <= 0) return "0h";
  const hrs = rounded / 60;
  return Number.isInteger(hrs) ? `${hrs}h` : `${hrs.toFixed(1)}h`;
}

interface PieSliceSpec {
  key: string;
  label: string;
  minutes: number;
  pct: number;
  color: string;
  cardBg: string;
  cardBorder: string;
  textColor: string;
  subtext: string;
}

function describePieWedgePath(
  cx: number,
  cy: number,
  r: number,
  startDeg: number,
  endDeg: number
): string {
  const startRad = ((startDeg - 90) * Math.PI) / 180;
  const endRad = ((endDeg - 90) * Math.PI) / 180;
  const x1 = cx + r * Math.cos(startRad);
  const y1 = cy + r * Math.sin(startRad);
  const x2 = cx + r * Math.cos(endRad);
  const y2 = cy + r * Math.sin(endRad);
  const largeArc = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;
}

interface Routine24HourPieChartProps {
  commitments?: StudentCommitment[];
  weeklyHolidays?: DayKey[];
  maxDailyHours?: number;
  unallocatedUsagePct?: number;
  initialDay?: DayKey;
  controlledDay?: DayKey;
  onDayChange?: (day: DayKey) => void;
  precomputedDay?: Day24hBreakdownMetrics;
  precomputedWeek?: Record<DayKey, Day24hBreakdownMetrics>;
  onEditClick?: () => void;
  editHref?: string;
  compact?: boolean;
  title?: string;
}

export function Routine24HourPieChart({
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
}: Routine24HourPieChartProps) {
  const [internalDay, setInternalDay] = useState<DayKey>(initialDay);
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const activeDay = controlledDay ?? internalDay;

  const setDay = (d: DayKey) => {
    if (onDayChange) onDayChange(d);
    if (!controlledDay) setInternalDay(d);
  };

  const metrics: Day24hBreakdownMetrics =
    precomputedWeek?.[activeDay] ??
    (precomputedDay && precomputedDay.dayKey === activeDay
      ? precomputedDay
      : compute24hPieMetrics({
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

  const studySlices: PieSliceSpec[] =
    !metrics.isHoliday && metrics.confirmedStudyMinutes > 0 && metrics.adaptiveGapStudyMinutes > 0
      ? [
          {
            key: "confirmed_study",
            label: "Scheduled Study Blocks",
            minutes: metrics.confirmedStudyMinutes,
            pct: Math.round((metrics.confirmedStudyMinutes / 1440) * 100),
            color: "#047857",
            cardBg: "bg-emerald-50",
            cardBorder: "border-emerald-300",
            textColor: "text-emerald-950",
            subtext: "Explicit study sessions set",
          },
          {
            key: "open_study",
            label: "Free Time for Study",
            minutes: metrics.adaptiveGapStudyMinutes,
            pct: Math.round((metrics.adaptiveGapStudyMinutes / 1440) * 100),
            color: "#10b981",
            cardBg: "bg-emerald-50/70",
            cardBorder: "border-emerald-200",
            textColor: "text-emerald-900",
            subtext: "Allocated open study windows",
          },
        ]
      : [
          {
            key: "study",
            label: "Study Allocation",
            minutes: metrics.studyTotalMinutes,
            pct: Math.round((metrics.studyTotalMinutes / 1440) * 100),
            color: "#10b981",
            cardBg: "bg-emerald-50",
            cardBorder: "border-emerald-200",
            textColor: "text-emerald-950",
            subtext: metrics.isHoliday ? "Marked rest day" : "Usable daily study hours",
          },
        ];

  const allSlices: PieSliceSpec[] = [
    {
      key: "fixed",
      label: "Sleep & Fixed Routine",
      minutes: metrics.fixedMinutes,
      pct: Math.round((metrics.fixedMinutes / 1440) * 100),
      color: "#7a0d27",
      cardBg: "bg-[#fdf4f6]",
      cardBorder: "border-[#e6ccd3]",
      textColor: "text-[#5a081c]",
      subtext: "Sleep, meals, work, commute",
    },
    ...studySlices,
    {
      key: "flexible",
      label: "Flexible Activities",
      minutes: metrics.flexibleMinutes,
      pct: Math.round((metrics.flexibleMinutes / 1440) * 100),
      color: "#8b5cf6",
      cardBg: "bg-violet-50",
      cardBorder: "border-violet-200",
      textColor: "text-violet-950",
      subtext: "Gym, hobbies & shiftable tasks",
    },
    {
      key: "rest",
      label: "Rest & Recovery Buffer",
      minutes: metrics.restBufferMinutes,
      pct: Math.round((metrics.restBufferMinutes / 1440) * 100),
      color: "#f59e0b",
      cardBg: "bg-amber-50",
      cardBorder: "border-amber-200",
      textColor: "text-amber-950",
      subtext: "Unscheduled cushion protected",
    },
  ];

  const activePieSlices = allSlices.filter((s) => s.minutes > 0);
  const totalMins = activePieSlices.reduce((acc, s) => acc + s.minutes, 0) || 1440;

  let cursorDeg = 0;
  const computedWedges = activePieSlices.map((sl) => {
    const sweep = (sl.minutes / totalMins) * 360;
    const startDeg = cursorDeg;
    const endDeg = cursorDeg + sweep;
    const midDeg = startDeg + sweep / 2;
    cursorDeg = endDeg;
    return {
      ...sl,
      startDeg,
      endDeg,
      sweep,
      midDeg,
    };
  });

  const cx = 150;
  const cy = 150;
  const radius = 122;
  const activeSliceInfo =
    computedWedges.find((w) => w.key === hoveredKey) ??
    computedWedges.find((w) => w.key.includes("study") || w.key === "study") ??
    computedWedges[0];

  return (
    <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-[#fffdfb] to-[#faf4f5] border border-[#eadcdf] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#7a0d27] flex items-center gap-1.5">
            <PieChart className="w-3.5 h-3.5" />
            {title || `${DAY_FULL[activeDay]} — 24-Hour Routine Pie Chart`}
          </div>
          <p className="text-[11px] text-[#5d4249]">
            Full 24-hour distribution across sleep &amp; fixed commitments, study time, flexible activities, and rest cushion.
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

      {/* Day Pills when standalone (Dashboard / Exam Setup) */}
      {!controlledDay && (
        <div className="flex flex-wrap gap-1.5">
          {ALL_DAY_KEYS.map((d) => {
            const dMin =
              precomputedWeek?.[d]?.studyTotalMinutes ??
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

      <div className={`grid ${compact ? "lg:grid-cols-12" : "md:grid-cols-12"} gap-4 items-center`}>
        {/* Responsive Classic 24-Hour SVG Pie Chart */}
        <div className="md:col-span-5 lg:col-span-5 flex flex-col items-center justify-center bg-white rounded-2xl border border-[#eadcdf] p-4 space-y-2">
          <svg
            viewBox="0 0 300 300"
            className="w-full max-w-[210px] sm:max-w-[260px] h-auto select-none overflow-visible"
            role="img"
            aria-label={`24-hour pie chart for ${DAY_FULL[activeDay]} showing ${formatDurationHuman(metrics.fixedMinutes)} fixed routine, ${formatDurationHuman(metrics.flexibleMinutes)} flexible tasks, ${formatDurationHuman(metrics.studyTotalMinutes)} study allocation, and ${formatDurationHuman(metrics.restBufferMinutes)} rest cushion`}
          >
            {computedWedges.length === 1 ? (
              <circle
                cx={cx}
                cy={cy}
                r={radius}
                fill={computedWedges[0].color}
                stroke="#ffffff"
                strokeWidth="2.5"
              />
            ) : (
              computedWedges.map((w) => {
                const isHovered = hoveredKey === w.key;
                const midRad = ((w.midDeg - 90) * Math.PI) / 180;
                const offset = isHovered ? 5 : 0;
                const dx = offset * Math.cos(midRad);
                const dy = offset * Math.sin(midRad);
                const labelR = radius * 0.62;
                const lx = cx + labelR * Math.cos(midRad);
                const ly = cy + labelR * Math.sin(midRad);

                return (
                  <g
                    key={w.key}
                    transform={`translate(${dx.toFixed(2)}, ${dy.toFixed(2)})`}
                    onMouseEnter={() => setHoveredKey(w.key)}
                    onMouseLeave={() => setHoveredKey(null)}
                    className="cursor-pointer transition-transform duration-150"
                  >
                    <path
                      d={describePieWedgePath(cx, cy, radius, w.startDeg, w.endDeg)}
                      fill={w.color}
                      fillOpacity={hoveredKey && !isHovered ? 0.78 : 1}
                      stroke="#ffffff"
                      strokeWidth="2.5"
                    />
                    <title>
                      {w.label}: {formatDurationHuman(w.minutes)} ({w.pct}%)
                    </title>
                    {w.sweep >= 26 && (
                      <g pointerEvents="none">
                        <text
                          x={lx}
                          y={ly - 3}
                          textAnchor="middle"
                          fontSize="12"
                          fontWeight="900"
                          fill="#ffffff"
                        >
                          {w.pct}%
                        </text>
                        <text
                          x={lx}
                          y={ly + 11}
                          textAnchor="middle"
                          fontSize="9.5"
                          fontWeight="700"
                          fill="#ffffff"
                        >
                          {formatMinutesToHrsText(w.minutes)}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })
            )}

            {/* Center 24h Day Hub Badge */}
            <circle cx={cx} cy={cy} r="25" fill="#ffffff" stroke="#eadcdf" strokeWidth="2" />
            <text x={cx} y={cy - 1} textAnchor="middle" fontSize="11" fontWeight="900" fill="#7a0d27">
              24h
            </text>
            <text x={cx} y={cy + 10} textAnchor="middle" fontSize="8" fontWeight="800" fill="#6e5a60">
              {DAY_SHORT[activeDay].toUpperCase()}
            </text>
          </svg>

          {activeSliceInfo && (
            <div className="w-full px-3 py-2 rounded-xl bg-[#faf6f2] border border-[#eadcdf] flex items-center justify-between gap-2 text-[11px]">
              <span className="flex items-center gap-1.5 font-bold text-[#1f1216] truncate">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: activeSliceInfo.color }}
                />
                {activeSliceInfo.label}
              </span>
              <span className="font-extrabold text-[#7a0d27] shrink-0">
                {formatDurationHuman(activeSliceInfo.minutes)} ({activeSliceInfo.pct}%)
              </span>
            </div>
          )}
        </div>

        {/* Exact Reconciled Legend Cards & Active Study Windows */}
        <div className="md:col-span-7 lg:col-span-7 space-y-2.5 text-xs">
          <div className="grid sm:grid-cols-2 gap-2">
            {allSlices.map((sl) => (
              <div
                key={sl.key}
                onMouseEnter={() => setHoveredKey(sl.key)}
                onMouseLeave={() => setHoveredKey(null)}
                className={`p-2.5 rounded-xl border transition cursor-default ${sl.cardBg} ${
                  hoveredKey === sl.key ? "ring-2 ring-[#7a0d27]/40 border-[#7a0d27]" : sl.cardBorder
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className={`text-[11px] font-bold flex items-center gap-1.5 ${sl.textColor}`}>
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: sl.color }}
                    />
                    {sl.label}
                  </span>
                  <span className={`text-[11px] font-extrabold ${sl.textColor}`}>{sl.pct}%</span>
                </div>
                <div className={`text-sm font-extrabold mt-0.5 ${sl.textColor}`}>
                  {formatDurationHuman(sl.minutes)}
                </div>
                <div className="text-[10px] text-[#5d4249]">{sl.subtext}</div>
              </div>
            ))}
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
