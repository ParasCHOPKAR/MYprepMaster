"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CalendarDays,
  CalendarOff,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Edit3,
  Plus,
  ShieldCheck,
  Sliders,
  Trash2,
} from "lucide-react";
import {
  ALL_DAY_KEYS,
  applyCommitmentWithAutoShift,
  computeFreeStudyWindowsFrom24h,
  expandCommitmentToDayIntervals,
  findCommitmentOverlaps,
  hmToMinutes,
  minutesToHm,
  ROUTINE_CATEGORY_META,
  validateAvailabilityConflicts,
} from "@/services/availability.service";
import {
  formatDurationHuman,
  formatHm12h,
  formatMinutesAsHmLabel,
  getFriendlyCategory,
} from "@/lib/utils/routine-ui";
import { Routine24HourPieChart } from "@/components/planner/Routine24HourPieChart";
import type { DayKey, RoutineActivityCategory, StudentCommitment } from "@/types/domain";

const DAY_LABELS: Record<DayKey, string> = {
  mon: "Mon",
  tue: "Tue",
  wed: "Wed",
  thu: "Thu",
  fri: "Fri",
  sat: "Sat",
  sun: "Sun",
};

const FULL_DAY_LABELS: Record<DayKey, string> = {
  mon: "Monday",
  tue: "Tuesday",
  wed: "Wednesday",
  thu: "Thursday",
  fri: "Friday",
  sat: "Saturday",
  sun: "Sunday",
};

export interface RoutineBuilderState {
  commitments: StudentCommitment[];
  weeklyHolidays: DayKey[];
  unavailableDates: string[];
  preferredSessionMinutes: number;
  breakMinutes: number;
  maxDailyHours: number;
  unallocatedUsagePct?: number;
}

function getCommitmentMinutes(startHm: string, endHm: string): number {
  const ivs = expandCommitmentToDayIntervals(startHm, endHm);
  return ivs.reduce((acc, iv) => acc + (iv.end - iv.start), 0);
}

export function Routine24HourBuilder({
  state,
  onChange,
}: {
  state: RoutineBuilderState;
  onChange: (next: RoutineBuilderState) => void;
}) {
  const [activeDay, setActiveDay] = useState<DayKey>("mon");
  const [viewMode, setViewMode] = useState<"DAY_TIMELINE" | "WEEKLY_CALENDAR">("DAY_TIMELINE");
  const [copyTargetDay, setCopyTargetDay] = useState<DayKey>("tue");
  const [unavailDateInput, setUnavailDateInput] = useState("");
  const [conflictMsg, setConflictMsg] = useState("");
  const [modalError, setModalError] = useState("");
  const [autoShiftOverlaps, setAutoShiftOverlaps] = useState(true);
  const [validationOkMsg, setValidationOkMsg] = useState("");
  const [dragActivityId, setDragActivityId] = useState<string | null>(null);
  const [showAllCategories, setShowAllCategories] = useState(false);
  const [showHourlyGrid, setShowHourlyGrid] = useState(false);

  // Add / Edit Popup Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [actCategory, setActCategory] = useState<RoutineActivityCategory>("BREAKFAST");
  const [actCustomCategory, setActCustomCategory] = useState("");
  const [actTitle, setActTitle] = useState("Breakfast");
  const [actStart, setActStart] = useState("08:30");
  const [actEnd, setActEnd] = useState("09:00");
  const [actFlexibility, setActFlexibility] = useState<"FIXED" | "FLEXIBLE">("FIXED");
  const [actRecurrence, setActRecurrence] = useState<"DAILY" | "WEEKDAYS" | "WEEKENDS" | "CUSTOM">("DAILY");
  const [actDays, setActDays] = useState<DayKey[]>(["mon"]);
  const [actDescription, setActDescription] = useState("");

  const unallocPct = state.unallocatedUsagePct ?? 70;
  const dayCommitments = state.commitments.filter((c) => c.days.includes(activeDay));
  const isHoliday = state.weeklyHolidays.includes(activeDay);
  const calc = computeFreeStudyWindowsFrom24h(
    activeDay,
    state.commitments,
    state.maxDailyHours,
    unallocPct
  );

  // Split cross-midnight blocks ONLY for accurate 00:00–24:00 bar rendering
  const timelineSlices = dayCommitments
    .flatMap((c) =>
      expandCommitmentToDayIntervals(c.startHm, c.endHm).map((iv) => ({
        raw: c,
        id: c.id,
        title: c.title,
        category: c.category,
        startMin: iv.start,
        endMin: iv.end,
      }))
    )
    .sort((a, b) => a.startMin - b.startMin);

  // Render ONE clean card per commitment in the activity list (no duplicate overnight cards!)
  const dayActivitiesUnique = [...dayCommitments].sort(
    (a, b) => hmToMinutes(a.startHm) - hmToMinutes(b.startHm)
  );

  function openNewModal(presetCat: RoutineActivityCategory) {
    const meta = ROUTINE_CATEGORY_META.find((m) => m.category === presetCat);
    setEditingId(null);
    setActCategory(presetCat);
    setActCustomCategory("");
    setActTitle(meta?.defaultTitle || "Activity");
    setActStart(meta?.defaultStart || "09:00");
    setActEnd(meta?.defaultEnd || "10:00");
    setActFlexibility(meta?.defaultFlexibility || "FIXED");
    setActRecurrence("CUSTOM");
    setActDays([activeDay]);
    setActDescription("");
    setModalError("");
    setAutoShiftOverlaps(true);
    setModalOpen(true);
  }

  function openEditModal(c: StudentCommitment) {
    setEditingId(c.id);
    setActCategory(c.category);
    setActCustomCategory(c.customCategory || "");
    setActTitle(c.title);
    setActStart(c.startHm);
    setActEnd(c.endHm);
    setActFlexibility(c.flexibility ?? "FIXED");
    setActRecurrence(c.recurrence ?? "CUSTOM");
    setActDays([...c.days]);
    setActDescription(c.description || "");
    setModalError("");
    setAutoShiftOverlaps(true);
    setModalOpen(true);
  }

  function closeModal() {
    setModalError("");
    setModalOpen(false);
  }

  function setModalDurationMinutes(durMins: number) {
    const startMin = hmToMinutes(actStart, 0);
    const wrappedEnd = (startMin + durMins) % 1440;
    setActEnd(minutesToHm(wrappedEnd));
  }

  function nudgeModalEndMinutes(deltaMins: number) {
    const startMin = hmToMinutes(actStart, 0);
    const curDur = getCommitmentMinutes(actStart, actEnd) || 60;
    const nextDur = Math.max(15, Math.min(23 * 60 + 45, curDur + deltaMins));
    setActEnd(minutesToHm((startMin + nextDur) % 1440));
  }

  function handleRecurrenceChange(rec: typeof actRecurrence) {
    setActRecurrence(rec);
    if (rec === "DAILY") setActDays([...ALL_DAY_KEYS]);
    else if (rec === "WEEKDAYS") setActDays(["mon", "tue", "wed", "thu", "fri"]);
    else if (rec === "WEEKENDS") setActDays(["sat", "sun"]);
  }

  function saveModalActivity() {
    setModalError("");
    setConflictMsg("");
    if (actTitle.trim().length < 2) {
      setModalError("Please give this activity a short name (e.g., Sleep, Office, Lunch).");
      return;
    }
    if (hmToMinutes(actStart, -1) === hmToMinutes(actEnd, -2)) {
      setModalError(
        "Start time and end time cannot be the same. For overnight sleep (e.g., 11:00 PM to 7:00 AM), pick 11:00 PM start and 7:00 AM end."
      );
      return;
    }
    if (actDays.length === 0) {
      setModalError("Please select at least one day of the week.");
      return;
    }
    const candidate: StudentCommitment = {
      id: editingId || `cmt_${actCategory}_${actStart}_${actDays.join("")}_${state.commitments.length + 1}`,
      userId: "current",
      title: actTitle.trim(),
      category: actCategory,
      customCategory: actCategory === "OTHER" && actCustomCategory.trim() ? actCustomCategory.trim() : undefined,
      days: [...actDays],
      startHm: actStart,
      endHm: actEnd,
      flexibility: actFlexibility,
      recurrence: actRecurrence,
      description: actDescription.trim() || undefined,
      isRecurring: actRecurrence !== "CUSTOM" || actDays.length > 1,
      createdAt: "2026-01-01T00:00:00.000Z",
    };

    if (autoShiftOverlaps) {
      const resolved = applyCommitmentWithAutoShift(state.commitments, candidate, editingId);
      if (!resolved.ok) {
        setModalError(resolved.error);
        return;
      }
      onChange({ ...state, commitments: resolved.commitments });
      setModalOpen(false);
      setValidationOkMsg(
        resolved.shiftedSummary.length > 0
          ? `Updated "${candidate.title}" and automatically adjusted overlapping task(s): ${resolved.shiftedSummary.slice(0, 3).join(", ")}${resolved.shiftedSummary.length > 3 ? "…" : ""}`
          : `Saved "${candidate.title}" (${formatHm12h(candidate.startHm)} – ${formatHm12h(candidate.endHm)}).`
      );
      return;
    }

    const nextCommitments = editingId
      ? state.commitments.map((c) => (c.id === editingId ? candidate : c))
      : [...state.commitments, candidate];

    const err = validateAvailabilityConflicts({ commitments: nextCommitments });
    if (err) {
      setModalError(err);
      return;
    }

    onChange({ ...state, commitments: nextCommitments });
    setModalOpen(false);
    setValidationOkMsg(`Saved "${candidate.title}".`);
  }

  const draftCandidateForPreview: StudentCommitment = {
    id: editingId || "__draft_preview__",
    userId: "current",
    title: actTitle.trim() || "Activity",
    category: actCategory,
    days: actDays,
    startHm: actStart,
    endHm: actEnd,
    flexibility: actFlexibility,
    recurrence: actRecurrence,
    isRecurring: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  };
  const liveModalOverlaps =
    modalOpen && hmToMinutes(actStart, -1) !== hmToMinutes(actEnd, -2)
      ? findCommitmentOverlaps(state.commitments, draftCandidateForPreview, editingId)
      : [];

  function duplicateActivity(c: StudentCommitment) {
    setConflictMsg("");
    const otherDay = ALL_DAY_KEYS.find((d) => !c.days.includes(d)) || copyTargetDay;
    const candidate: StudentCommitment = {
      ...c,
      id: `cmt_dup_${c.id}_${otherDay}_${state.commitments.length + 1}`,
      days: [otherDay],
      title: `${c.title} (Copy)`,
    };
    const next = [...state.commitments, candidate];
    const err = validateAvailabilityConflicts({ commitments: next });
    if (err) {
      setConflictMsg(err);
      return;
    }
    setValidationOkMsg(`Copied "${c.title}" to ${FULL_DAY_LABELS[otherDay]}.`);
    onChange({ ...state, commitments: next });
  }

  function copyActivityToDayOnDrop(actId: string, targetDay: DayKey) {
    setConflictMsg("");
    const src = state.commitments.find((c) => c.id === actId);
    if (!src || src.days.includes(targetDay)) return;
    const next = state.commitments.map((c) =>
      c.id === actId ? { ...c, days: [...c.days, targetDay] } : c
    );
    const err = validateAvailabilityConflicts({ commitments: next });
    if (err) {
      setConflictMsg(err);
      return;
    }
    setValidationOkMsg(`Copied "${src.title}" to ${FULL_DAY_LABELS[targetDay]}.`);
    onChange({ ...state, commitments: next });
  }

  function removeActivityFromDay(id: string) {
    setConflictMsg("");
    const next = state.commitments
      .map((c) => (c.id === id ? { ...c, days: c.days.filter((d) => d !== activeDay) } : c))
      .filter((c) => c.days.length > 0);
    onChange({ ...state, commitments: next });
  }

  function copyActiveDayRoutineTo(targets: DayKey[]) {
    setConflictMsg("");
    const cleanTargets = targets.filter((d) => d !== activeDay);
    if (cleanTargets.length === 0) return;

    const next = state.commitments
      .map((c) => ({ ...c, days: c.days.filter((d) => !cleanTargets.includes(d)) }))
      .filter((c) => c.days.length > 0);

    for (const c of dayCommitments) {
      const idx = next.findIndex((x) => x.id === c.id);
      if (idx >= 0) {
        next[idx] = { ...next[idx], days: Array.from(new Set([...next[idx].days, ...cleanTargets])) };
      } else {
        next.push({
          ...c,
          id: `cmt_cp_${activeDay}_${cleanTargets.join("")}_${next.length}`,
          days: Array.from(new Set([activeDay, ...cleanTargets])),
        });
      }
    }
    const err = validateAvailabilityConflicts({ commitments: next });
    if (err) {
      setConflictMsg(err);
      return;
    }
    setValidationOkMsg(
      `Copied ${FULL_DAY_LABELS[activeDay]}'s schedule to ${cleanTargets.map((d) => DAY_LABELS[d]).join(", ")} with zero overlaps.`
    );
    onChange({ ...state, commitments: next });
  }

  function runRoutineValidation() {
    setConflictMsg("");
    const err = validateAvailabilityConflicts({ commitments: state.commitments });
    if (err) {
      setValidationOkMsg("");
      setConflictMsg(err);
      return;
    }
    setValidationOkMsg(
      `All 7 days look great! Zero time overlaps found — your weekly routine gives you ${totalWeeklyStudyHours} hrs of study time.`
    );
  }

  const totalWeeklyStudyHours = Number(
    ALL_DAY_KEYS.reduce((acc, day) => {
      if (state.weeklyHolidays.includes(day)) return acc;
      return (
        acc +
        computeFreeStudyWindowsFrom24h(day, state.commitments, state.maxDailyHours, unallocPct)
          .cappedStudyMinutes /
          60
      );
    }, 0).toFixed(1)
  );

  return (
    <div className="space-y-5 text-xs">
      {/* Friendly Weekly Summary Bar */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[#faf6f2] border border-[#eadcdf] flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="text-sm font-extrabold text-[#1f1216]">
            Your Weekly Schedule Overview (Monday to Sunday)
          </div>
          <p className="text-xs text-[#5d4249]">
            Add your daily commitments below (Sleep, Meals, Job/College, Gym). We keep those hours safe and calculate your free study time.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="px-3.5 py-2 rounded-xl bg-white border border-[#eadcdf] text-xs font-bold text-[#1f1216]">
            {FULL_DAY_LABELS[activeDay]}:{" "}
            {isHoliday ? "Off Day (0 min)" : `${formatDurationHuman(calc.cappedStudyMinutes)} study`}
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-[#7a0d27] text-white text-xs font-extrabold">
            Weekly Study Time: {totalWeeklyStudyHours} hrs/week
          </div>
        </div>
      </div>

      {/* View Toggle + Easy Check Button */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-xl bg-[#f3e9ec] p-1 gap-1">
          <button
            type="button"
            onClick={() => setViewMode("DAY_TIMELINE")}
            className={`px-3.5 py-1.5 rounded-lg font-bold transition ${
              viewMode === "DAY_TIMELINE"
                ? "bg-white text-[#7a0d27] shadow-xs"
                : "text-[#5e2937] hover:text-[#1f1216]"
            }`}
          >
            Day-by-Day Editor
          </button>
          <button
            type="button"
            onClick={() => setViewMode("WEEKLY_CALENDAR")}
            className={`px-3.5 py-1.5 rounded-lg font-bold flex items-center gap-1 transition ${
              viewMode === "WEEKLY_CALENDAR"
                ? "bg-white text-[#7a0d27] shadow-xs"
                : "text-[#5e2937] hover:text-[#1f1216]"
            }`}
          >
            <CalendarDays className="w-3.5 h-3.5" /> Full Week Board (Drag &amp; Drop)
          </button>
        </div>

        <button
          type="button"
          onClick={runRoutineValidation}
          className="px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 text-emerald-800 font-bold flex items-center gap-1.5 transition"
        >
          <ShieldCheck className="w-4 h-4" /> Check for Time Conflicts
        </button>
      </div>

      {validationOkMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{validationOkMsg}</span>
        </div>
      )}

      {conflictMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 font-semibold flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{conflictMsg}</span>
        </div>
      )}

      {/* Clean Day Picker */}
      <div className="grid grid-cols-2 min-[360px]:grid-cols-4 sm:grid-cols-7 gap-2">
        {ALL_DAY_KEYS.map((day) => {
          const holiday = state.weeklyHolidays.includes(day);
          const dayCalc = computeFreeStudyWindowsFrom24h(
            day,
            state.commitments,
            state.maxDailyHours,
            unallocPct
          );
          const hrsLabel = holiday ? "Off Day" : formatDurationHuman(dayCalc.cappedStudyMinutes);
          const active = activeDay === day;
          return (
            <button
              key={day}
              type="button"
              onClick={() => setActiveDay(day)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (dragActivityId) {
                  copyActivityToDayOnDrop(dragActivityId, day);
                  setDragActivityId(null);
                }
              }}
              className={`p-2.5 rounded-xl border text-center transition ${
                active
                  ? "bg-[#7a0d27] text-white border-[#7a0d27] shadow-sm"
                  : "bg-white text-[#1f1216] border-[#eadcdf] hover:border-[#cda3ae] hover:bg-[#faf6f2]"
              }`}
            >
              <div className="text-xs font-extrabold">{DAY_LABELS[day]}</div>
              <div className={`text-[11px] font-bold mt-0.5 ${active ? "text-[#f8d77d]" : holiday ? "text-amber-700" : "text-emerald-700"}`}>
                {holiday ? "Off Day" : `${hrsLabel} study`}
              </div>
            </button>
          );
        })}
      </div>

      {/* WEEKLY CALENDAR VIEW (7-column drag-and-drop board) */}
      {viewMode === "WEEKLY_CALENDAR" && (
        <div className="bg-white rounded-2xl border border-[#eadcdf] p-3.5 sm:p-4 space-y-3 overflow-x-auto">
          <div className="text-xs text-[#5d4249]">
            Drag any activity card into another day column to copy it there, or click any card to change its time.
          </div>
          <div className="text-[11px] font-bold text-[#7a0d27] sm:hidden">
            ← Swipe horizontally to view all 7 days →
          </div>
          <div className="grid grid-cols-7 gap-2 min-w-[780px]">
            {ALL_DAY_KEYS.map((day) => {
              const items = state.commitments
                .filter((c) => c.days.includes(day))
                .sort((a, b) => hmToMinutes(a.startHm) - hmToMinutes(b.startHm));
              const dHoliday = state.weeklyHolidays.includes(day);
              const dCalc = computeFreeStudyWindowsFrom24h(day, state.commitments, state.maxDailyHours, unallocPct);
              return (
                <div
                  key={day}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (dragActivityId) {
                      copyActivityToDayOnDrop(dragActivityId, day);
                      setDragActivityId(null);
                    }
                  }}
                  className="p-2.5 rounded-xl bg-[#faf6f2] border border-[#eadcdf] space-y-2 min-h-[260px]"
                >
                  <div className="flex items-center justify-between border-b border-[#e3cfd4] pb-1">
                    <span className="font-extrabold text-[#7a0d27]">{DAY_LABELS[day]}</span>
                    <span className="text-[11px] font-bold text-emerald-700">
                      {dHoliday ? "Off Day" : `${formatDurationHuman(dCalc.cappedStudyMinutes)}`}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {items.map((item) => {
                      const catInfo = getFriendlyCategory(item.category, item.customCategory);
                      return (
                        <div
                          key={`${day}-${item.id}`}
                          draggable
                          onDragStart={() => setDragActivityId(item.id)}
                          onClick={() => openEditModal(item)}
                          className={`p-2 rounded-lg border text-[11px] cursor-grab space-y-0.5 ${
                            item.category === "STUDY_LEARNING"
                              ? "bg-emerald-50 border-emerald-300 text-emerald-950"
                              : "bg-white border-[#dfd0d4] text-[#1f1216] hover:border-[#7a0d27]"
                          }`}
                        >
                          <div className="font-bold truncate">
                            {catInfo.icon} {item.title}
                          </div>
                          <div className="text-[10px] text-[#6e5a60]">
                            {formatHm12h(item.startHm)} – {formatHm12h(item.endHm)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 24-HOUR VISUAL TIMELINE + PLAIN SUMMARY */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#eadcdf] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-[#1f1216] flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#7a0d27]" />
              {FULL_DAY_LABELS[activeDay]} — Visual 24-Hour Day
            </h3>
            <p className="text-[11px] text-[#6e5a60]">
              Click any colored bar below to edit that block. Amber gaps represent leftover free time.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <select
              value={copyTargetDay}
              onChange={(e) => setCopyTargetDay(e.target.value as DayKey)}
              className="px-2.5 py-1.5 rounded-lg border border-[#e3cfd4] bg-white text-[11px] font-bold"
            >
              {ALL_DAY_KEYS.filter((d) => d !== activeDay).map((d) => (
                <option key={d} value={d}>
                  Copy to {DAY_LABELS[d]}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => copyActiveDayRoutineTo([copyTargetDay])}
              className="px-2.5 py-1.5 rounded-lg border border-[#e3cfd4] bg-[#faf6f2] hover:bg-[#fdf2f4] text-[11px] font-bold text-[#7a0d27]"
            >
              Copy Day
            </button>
            <button
              type="button"
              onClick={() => copyActiveDayRoutineTo(["mon", "tue", "wed", "thu", "fri"])}
              className="px-2.5 py-1.5 rounded-lg border border-[#e3cfd4] bg-[#faf6f2] hover:bg-[#fdf2f4] text-[11px] font-bold text-[#7a0d27] flex items-center gap-1"
            >
              <Copy className="w-3 h-3" /> Use for Mon–Fri
            </button>
            <button
              type="button"
              onClick={() => copyActiveDayRoutineTo([...ALL_DAY_KEYS])}
              className="px-2.5 py-1.5 rounded-lg border border-[#e3cfd4] bg-[#faf6f2] hover:bg-[#fdf2f4] text-[11px] font-bold text-[#7a0d27]"
            >
              Use for All Days
            </button>
          </div>
        </div>

        {/* 5 Friendly Time Summary Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
          <div className="p-3 rounded-xl bg-[#faf6f2] border border-[#eadcdf]">
            <div className="text-[#6e5a60] text-[11px]">🔒 Fixed Commitments</div>
            <div className="font-extrabold text-[#1f1216] text-sm mt-0.5">
              {formatDurationHuman(calc.fixedMinutes)}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-[#faf6f2] border border-[#eadcdf]">
            <div className="text-[#6e5a60] text-[11px]">🔄 Flexible Tasks</div>
            <div className="font-extrabold text-[#1f1216] text-sm mt-0.5">
              {formatDurationHuman(calc.flexibleMinutes)}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
            <div className="text-emerald-800 text-[11px]">📚 Study Blocks Set</div>
            <div className="font-extrabold text-emerald-900 text-sm mt-0.5">
              {formatDurationHuman(calc.confirmedStudyMinutes)}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
            <div className="text-amber-800 text-[11px]">☀️ Free Time Left</div>
            <div className="font-extrabold text-amber-900 text-sm mt-0.5">
              {formatDurationHuman(calc.unallocatedMinutes)}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-[#7a0d27] text-white flex flex-col justify-between">
            <div>
              <div className="text-[#f8d77d] text-[11px]">🎯 Study Capacity</div>
              <div className="font-extrabold text-sm mt-0.5">
                {isHoliday ? "0 min (Off Day)" : formatDurationHuman(calc.cappedStudyMinutes)}
              </div>
            </div>
            {!isHoliday && calc.freeStudyMinutes > Math.round(state.maxDailyHours * 60) && (
              <button
                type="button"
                onClick={() => onChange({ ...state, maxDailyHours: 24 })}
                className="mt-1 text-left text-[10px] font-bold text-[#f8d77d] underline hover:text-white"
              >
                Capped at {state.maxDailyHours}h ({formatDurationHuman(calc.freeStudyMinutes)} open) — Unlock →
              </button>
            )}
          </div>
        </div>

        {/* Clean 24-Hour Timeline Bar (Proportional 0%–100% Ruler: 12 AM to 12 AM) */}
        <div className="space-y-1.5">
          <div className="relative h-10 rounded-xl bg-amber-50 border border-amber-200 overflow-hidden">
            {/* Exact proportional dashed reference ticks at 6 AM (25%), 12 PM (50%), 6 PM (75%) */}
            {[25, 50, 75].map((pct) => (
              <div
                key={`guide-${pct}`}
                style={{ left: `${pct}%` }}
                className="pointer-events-none absolute top-0 bottom-0 z-10 border-l border-dashed border-[#7a0d27]/30"
              />
            ))}
            {timelineSlices.map((act, idx) => {
              const leftPct = (act.startMin / 1440) * 100;
              const sliceMins = Math.max(1, act.endMin - act.startMin);
              const widthPct = Math.max(1.2, (sliceMins / 1440) * 100);
              const isStudy = act.category === "STUDY_LEARNING";
              const barLabel =
                widthPct >= 16
                  ? `${act.title} • ${formatDurationHuman(sliceMins)}`
                  : widthPct >= 7
                  ? act.title
                  : "";
              return (
                <button
                  key={`bar-${act.id}-${act.startMin}-${idx}`}
                  type="button"
                  onClick={() => openEditModal(act.raw)}
                  title={`${act.title} • ${formatMinutesAsHmLabel(act.startMin)}–${formatMinutesAsHmLabel(act.endMin)} (${formatDurationHuman(sliceMins)})`}
                  style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                  className={`absolute top-0 bottom-0 z-20 border-r border-white/70 text-[10px] font-bold truncate px-1.5 transition hover:brightness-95 ${
                    isStudy
                      ? "bg-emerald-500 text-white"
                      : act.raw.flexibility === "FLEXIBLE"
                      ? "bg-violet-200 text-violet-950"
                      : "bg-[#dfc0c8] text-[#2b1016]"
                  }`}
                >
                  {barLabel}
                </button>
              );
            })}
          </div>
          {/* True Proportional Time Axis */}
          <div className="relative h-6 text-[10px] font-bold text-[#6e5a60] select-none">
            <span className="absolute left-0 top-0 flex flex-col items-start">
              <span className="w-px h-1.5 bg-[#b897a0]" />
              <span>12:00 AM</span>
            </span>
            <span className="hidden sm:flex absolute left-[12.5%] -translate-x-1/2 top-0 flex-col items-center text-[9px] text-[#8d767c]">
              <span className="w-px h-1 bg-[#d8c1c7]" />
              <span>3 AM</span>
            </span>
            <span className="absolute left-[25%] -translate-x-1/2 top-0 flex flex-col items-center">
              <span className="w-px h-1.5 bg-[#7a0d27]" />
              <span className="text-[#7a0d27]">6:00 AM</span>
            </span>
            <span className="hidden sm:flex absolute left-[37.5%] -translate-x-1/2 top-0 flex-col items-center text-[9px] text-[#8d767c]">
              <span className="w-px h-1 bg-[#d8c1c7]" />
              <span>9 AM</span>
            </span>
            <span className="absolute left-[50%] -translate-x-1/2 top-0 flex flex-col items-center">
              <span className="w-px h-1.5 bg-[#7a0d27]" />
              <span className="text-[#7a0d27]">12:00 PM</span>
            </span>
            <span className="hidden sm:flex absolute left-[62.5%] -translate-x-1/2 top-0 flex-col items-center text-[9px] text-[#8d767c]">
              <span className="w-px h-1 bg-[#d8c1c7]" />
              <span>3 PM</span>
            </span>
            <span className="absolute left-[75%] -translate-x-1/2 top-0 flex flex-col items-center">
              <span className="w-px h-1.5 bg-[#7a0d27]" />
              <span className="text-[#7a0d27]">6:00 PM</span>
            </span>
            <span className="hidden sm:flex absolute left-[87.5%] -translate-x-1/2 top-0 flex-col items-center text-[9px] text-[#8d767c]">
              <span className="w-px h-1 bg-[#d8c1c7]" />
              <span>9 PM</span>
            </span>
            <span className="absolute right-0 top-0 flex flex-col items-end">
              <span className="w-px h-1.5 bg-[#b897a0]" />
              <span>12:00 AM</span>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap gap-3 text-[11px] text-[#5d4249]">
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-emerald-500 inline-block" /> Study Time
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-[#dfc0c8] inline-block" /> Fixed Routine
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-violet-200 inline-block" /> Flexible Activity
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-amber-100 border border-amber-300 inline-block" /> Free / Rest Gap
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowHourlyGrid((v) => !v)}
            className="text-[11px] font-bold text-[#7a0d27] hover:underline inline-flex items-center gap-1"
          >
            {showHourlyGrid ? (
              <>
                Hide Hour-by-Hour Grid <ChevronUp className="w-3.5 h-3.5" />
              </>
            ) : (
              <>
                Show Hour-by-Hour Grid <ChevronDown className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </div>

        {showHourlyGrid && (
          <div className="grid grid-cols-6 min-[360px]:grid-cols-8 sm:grid-cols-12 lg:grid-cols-[repeat(24,minmax(0,1fr))] gap-1 pt-2 border-t border-[#f3e8eb]">
            {Array.from({ length: 24 }, (_, hr) => {
              const mid = hr * 60 + 30;
              const hit = timelineSlices.find((a) => mid >= a.startMin && mid < a.endMin);
              const inStudySlot =
                !isHoliday &&
                calc.freeSlots.some((s) => mid >= hmToMinutes(s.startHm) && mid < hmToMinutes(s.endHm));
              return (
                <div
                  key={hr}
                  title={`${hr === 0 ? "12 AM" : hr < 12 ? `${hr} AM` : hr === 12 ? "12 PM" : `${hr - 12} PM`} — ${
                    hit ? hit.title : isHoliday ? "Off Day" : inStudySlot ? "Open Study Slot" : "Personal Free Time"
                  }`}
                  className={`h-8 rounded-md flex items-center justify-center text-[10px] font-bold border ${
                    hit?.category === "STUDY_LEARNING" || inStudySlot
                      ? "bg-emerald-500 border-emerald-600 text-white"
                      : hit
                      ? "bg-[#eadcdf] border-[#c8a8b1] text-[#3b1e26]"
                      : isHoliday
                      ? "bg-amber-100 border-amber-300 text-amber-900"
                      : "bg-amber-50 border-amber-200 text-amber-800"
                  }`}
                >
                  {hr}
                </div>
              );
            })}
          </div>
        )}

        {/* Friendly Leftover Free Time & Daily Limit Control */}
        <div className="p-4 rounded-xl bg-[#faf6f2] border border-[#eadcdf] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5 max-w-md">
              <div className="font-bold text-[#1f1216] flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-[#7a0d27]" />
                How much free time should be used for studying? ({unallocPct}%)
              </div>
              <p className="text-[11px] text-[#6e5a60]">
                Adjusting your activities or this slider updates every day&rsquo;s study hours automatically.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {[
                { label: "Light (40%)", val: 40 },
                { label: "Balanced (70%)", val: 70 },
                { label: "Focused (90%)", val: 90 },
              ].map((preset) => (
                <button
                  key={preset.val}
                  type="button"
                  onClick={() => onChange({ ...state, unallocatedUsagePct: preset.val })}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition ${
                    unallocPct === preset.val
                      ? "bg-[#7a0d27] text-white border-[#7a0d27]"
                      : "bg-white text-[#4b232d] border-[#e3cfd4] hover:border-[#7a0d27]"
                  }`}
                >
                  {preset.label}
                </button>
              ))}
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={unallocPct}
                onChange={(e) => onChange({ ...state, unallocatedUsagePct: Number(e.target.value) })}
                className="w-28 accent-[#7a0d27]"
                aria-label="Free time used for study percentage"
              />
            </div>
          </div>

          <div className="pt-2.5 border-t border-[#ebd9de] flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-[#4b232d]">
              Daily Study Cap:{" "}
              <span className="text-[#7a0d27]">
                {state.maxDailyHours >= 24
                  ? "Auto (No cap — uses all allocated study time)"
                  : `Max ${state.maxDailyHours} hrs/day`}
              </span>
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { label: "4h", val: 4 },
                { label: "6h", val: 6 },
                { label: "8h", val: 8 },
                { label: "10h", val: 10 },
                { label: "12h", val: 12 },
                { label: "14h", val: 14 },
                { label: "Auto (Full)", val: 24 },
              ].map((capOpt) => (
                <button
                  key={capOpt.val}
                  type="button"
                  onClick={() => onChange({ ...state, maxDailyHours: capOpt.val })}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition ${
                    state.maxDailyHours === capOpt.val
                      ? "bg-[#7a0d27] text-white border-[#7a0d27]"
                      : "bg-white text-[#4b232d] border-[#e3cfd4] hover:border-[#7a0d27]"
                  }`}
                >
                  {capOpt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 24-Hour Pie Chart Summary (Fixed vs Study vs Flexible vs Rest Buffer = 24 hrs) */}
        <Routine24HourPieChart
          commitments={state.commitments}
          weeklyHolidays={state.weeklyHolidays}
          maxDailyHours={state.maxDailyHours}
          unallocatedUsagePct={unallocPct}
          controlledDay={activeDay}
          onDayChange={setActiveDay}
          title={`${FULL_DAY_LABELS[activeDay]} — 24-Hour Pie Chart`}
        />
      </div>

      {/* Add & Edit Activities for Selected Day */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#eadcdf] shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-extrabold text-[#1f1216] text-sm">
              {FULL_DAY_LABELS[activeDay]} Activities ({dayActivitiesUnique.length})
            </h3>
            <p className="text-[11px] text-[#6e5a60]">
              Tap any quick button below to add an activity to {FULL_DAY_LABELS[activeDay]}, or edit any card in your schedule.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAllCategories((v) => !v)}
              className="px-3 py-1.5 rounded-xl border border-[#e3cfd4] bg-[#faf6f2] hover:bg-[#fdf2f4] text-[#4b232d] text-xs font-bold"
            >
              {showAllCategories ? "Show Common Only" : "Show All 22 Activities"}
            </button>
            <button
              type="button"
              onClick={() => openNewModal("OTHER")}
              className="px-3.5 py-2 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white text-xs font-extrabold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add Custom Activity
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {(showAllCategories
            ? ROUTINE_CATEGORY_META
            : ROUTINE_CATEGORY_META.filter((m) =>
                [
                  "SLEEP",
                  "BREAKFAST",
                  "LUNCH",
                  "DINNER",
                  "WORK",
                  "COLLEGE",
                  "GYM",
                  "COMMUTE",
                  "STUDY_LEARNING",
                ].includes(m.category)
              )
          ).map((meta) => {
            const friendly = getFriendlyCategory(meta.category);
            return (
              <button
                key={meta.category}
                type="button"
                onClick={() => openNewModal(meta.category)}
                className="px-3 py-1.5 rounded-xl border border-[#e3cfd4] bg-[#faf6f2] hover:border-[#7a0d27] hover:bg-[#fdf2f4] text-[#3b2329] text-xs font-semibold transition flex items-center gap-1"
              >
                <span>{friendly.icon}</span>
                <span>+ {friendly.label}</span>
              </button>
            );
          })}
        </div>

        {/* Clean Activity Cards (One card per activity, readable AM/PM times, zero raw enum jargon) */}
        {dayActivitiesUnique.length === 0 ? (
          <div className="p-6 rounded-xl bg-[#faf6f2] border border-dashed border-[#d9bcc4] text-center space-y-2">
            <div className="text-sm font-bold text-[#1f1216]">
              No activities added for {FULL_DAY_LABELS[activeDay]} yet
            </div>
            <p className="text-xs text-[#6e5a60]">
              Click any quick button above (like Sleep, Breakfast, Work/College) or use &ldquo;Use for All Days&rdquo; from another day.
            </p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-3 pt-1">
            {dayActivitiesUnique.map((act) => {
              const durationMins = getCommitmentMinutes(act.startHm, act.endHm);
              const isOvernight = hmToMinutes(act.endHm) < hmToMinutes(act.startHm);
              const catInfo = getFriendlyCategory(act.category, act.customCategory);
              const isStudy = act.category === "STUDY_LEARNING";
              const isFlexible = act.flexibility === "FLEXIBLE";

              return (
                <div
                  key={act.id}
                  draggable
                  onDragStart={() => setDragActivityId(act.id)}
                  className={`p-3.5 rounded-xl border flex items-center justify-between gap-2 cursor-grab transition ${
                    isStudy
                      ? "bg-emerald-50/70 border-emerald-200 hover:border-emerald-400"
                      : "bg-[#faf6f2]/70 border-[#eadcdf] hover:border-[#c9a2ad]"
                  }`}
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm" aria-hidden="true">{catInfo.icon}</span>
                      <span className="font-extrabold text-[#1f1216] text-xs truncate">{act.title}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          isFlexible
                            ? "bg-violet-100 text-violet-800"
                            : "bg-slate-200/70 text-slate-700"
                        }`}
                      >
                        {isFlexible ? "Flexible" : "Fixed"}
                      </span>
                      {isOvernight && (
                        <span className="px-2 py-0.5 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-800 text-[10px] font-bold">
                          Overnight
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-[#5d4249] font-medium">
                      {formatHm12h(act.startHm)} – {formatHm12h(act.endHm)} ({formatDurationHuman(durationMins)}) &bull;{" "}
                      {catInfo.label}
                    </div>
                    {act.description && (
                      <div className="text-[11px] text-[#6e5a60] italic truncate">{act.description}</div>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditModal(act)}
                      title="Edit this activity"
                      className="p-1.5 rounded-lg text-[#7a0d27] hover:bg-[#fdf2f4]"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => duplicateActivity(act)}
                      title="Copy to another day"
                      className="p-1.5 rounded-lg text-slate-700 hover:bg-slate-100"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeActivityFromDay(act.id)}
                      title={`Remove from ${FULL_DAY_LABELS[activeDay]}`}
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add / Edit Activity Modal Popup */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-3 sm:p-4">
          <div className="w-full max-w-lg bg-white rounded-2xl border border-[#eadcdf] p-4 sm:p-6 shadow-2xl space-y-4 text-xs max-h-[90dvh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#f1e5e8] pb-3">
              <h3 className="font-extrabold text-[#7a0d27] text-base">
                {editingId ? "Edit Daily Activity" : "Add an Activity to Your Day"}
              </h3>
              <button
                type="button"
                onClick={closeModal}
                className="px-2.5 py-1 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 font-bold"
              >
                Close ✕
              </button>
            </div>

            {modalError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 font-semibold">
                {modalError}
              </div>
            )}

            {!modalError && liveModalOverlaps.length > 0 && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 space-y-1.5">
                <div className="font-extrabold flex items-center gap-1.5 text-[11px]">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                  <span>
                    Touches &ldquo;{liveModalOverlaps[0].conflictTitle}&rdquo; (
                    {formatHm12h(liveModalOverlaps[0].conflictStartHm)} –{" "}
                    {formatHm12h(liveModalOverlaps[0].conflictEndHm)})
                  </span>
                </div>
                <p className="text-[11px] text-amber-900">
                  {autoShiftOverlaps
                    ? `With Auto-Adjust enabled, saving will cleanly move "${liveModalOverlaps[0].conflictTitle}" to start at ${formatHm12h(liveModalOverlaps[0].suggestedStartHm)} with zero overlaps.`
                    : "Turn on Auto-Adjust below or pick a non-overlapping end time."}
                </p>
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="font-bold text-[#1f1216]">Activity Name</span>
                <input
                  value={actTitle}
                  onChange={(e) => setActTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#e3cfd4]"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-[#1f1216]">Type of Activity</span>
                <select
                  value={actCategory}
                  onChange={(e) => setActCategory(e.target.value as RoutineActivityCategory)}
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
              {actCategory === "OTHER" && (
                <label className="space-y-1 sm:col-span-2">
                  <span className="font-bold text-[#1f1216]">Custom Activity Label (Optional)</span>
                  <input
                    value={actCustomCategory}
                    onChange={(e) => setActCustomCategory(e.target.value)}
                    placeholder="e.g., Coaching Class, Evening Walk, Hostel Chores"
                    className="w-full px-3 py-2 rounded-xl border border-[#e3cfd4]"
                  />
                </label>
              )}
              <label className="space-y-1">
                <span className="font-bold text-[#1f1216]">
                  Start Time ({formatHm12h(actStart)})
                </span>
                <input
                  type="time"
                  value={actStart}
                  onChange={(e) => setActStart(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#e3cfd4]"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-[#1f1216]">
                  End Time ({formatHm12h(actEnd)} • {formatDurationHuman(getCommitmentMinutes(actStart, actEnd))})
                </span>
                <input
                  type="time"
                  value={actEnd}
                  onChange={(e) => setActEnd(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#e3cfd4]"
                />
              </label>

              {/* Easy 1-Click Duration & Nudge Shortcuts */}
              <div className="sm:col-span-2 p-2.5 rounded-xl bg-[#faf6f2] border border-[#eadcdf] space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[#4b232d]">
                    Quick Duration Presets:
                  </span>
                  <div className="flex flex-wrap items-center gap-1">
                    {[-60, -30, 30, 60].map((delta) => (
                      <button
                        key={delta}
                        type="button"
                        onClick={() => nudgeModalEndMinutes(delta)}
                        className="px-2 py-0.5 rounded-md border border-[#d9bcc4] bg-white hover:bg-[#fdf2f4] text-[10px] font-extrabold text-[#7a0d27]"
                      >
                        {delta > 0 ? `+${delta === 60 ? "1h" : "30m"}` : delta === -60 ? "-1h" : "-30m"}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { label: "30m", mins: 30 },
                    { label: "45m", mins: 45 },
                    { label: "1 hr", mins: 60 },
                    { label: "2 hrs", mins: 120 },
                    { label: "4 hrs", mins: 240 },
                    { label: "7 hrs", mins: 420 },
                    { label: "8 hrs", mins: 480 },
                  ].map((dPreset) => {
                    const isMatch = getCommitmentMinutes(actStart, actEnd) === dPreset.mins;
                    return (
                      <button
                        key={dPreset.mins}
                        type="button"
                        onClick={() => setModalDurationMinutes(dPreset.mins)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition ${
                          isMatch
                            ? "bg-[#7a0d27] text-white border-[#7a0d27]"
                            : "bg-white text-[#3b2329] border-[#e3cfd4] hover:border-[#7a0d27]"
                        }`}
                      >
                        {dPreset.label}
                      </button>
                    );
                  })}
                </div>
              </div>
              <label className="space-y-1">
                <span className="font-bold text-[#1f1216]">Can this time move if needed?</span>
                <select
                  value={actFlexibility}
                  onChange={(e) => setActFlexibility(e.target.value as "FIXED" | "FLEXIBLE")}
                  className="w-full px-3 py-2 rounded-xl border border-[#e3cfd4] bg-white"
                >
                  <option value="FIXED">No — Fixed time (Sleep, Office, Meals)</option>
                  <option value="FLEXIBLE">Yes — Flexible (Gym, Chores, Hobbies)</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-bold text-[#1f1216]">Repeat on</span>
                <select
                  value={actRecurrence}
                  onChange={(e) => handleRecurrenceChange(e.target.value as typeof actRecurrence)}
                  className="w-full px-3 py-2 rounded-xl border border-[#e3cfd4] bg-white"
                >
                  <option value="DAILY">Every Day (Mon–Sun)</option>
                  <option value="WEEKDAYS">Weekdays Only (Mon–Fri)</option>
                  <option value="WEEKENDS">Weekends Only (Sat–Sun)</option>
                  <option value="CUSTOM">Selected Days Below</option>
                </select>
              </label>
            </div>

            <div>
              <span className="font-bold text-[#1f1216] block mb-1.5">Which Days?</span>
              <div className="flex flex-wrap gap-1.5">
                {ALL_DAY_KEYS.map((d) => {
                  const selected = actDays.includes(d);
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() =>
                        setActDays((prev) =>
                          prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]
                        )
                      }
                      className={`px-3 py-1.5 rounded-lg border font-bold ${
                        selected
                          ? "bg-[#7a0d27] text-white border-[#7a0d27]"
                          : "bg-[#faf6f2] text-[#4b232d] border-[#e3cfd4]"
                      }`}
                    >
                      {DAY_LABELS[d]}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="space-y-1 block">
              <span className="font-bold text-[#1f1216]">Short Note (Optional)</span>
              <input
                value={actDescription}
                onChange={(e) => setActDescription(e.target.value)}
                placeholder="Any extra reminder for yourself..."
                className="w-full px-3 py-2 rounded-xl border border-[#e3cfd4]"
              />
            </label>

            <label className="flex items-center gap-2 text-[11px] font-semibold text-[#3b2329] pt-1">
              <input
                type="checkbox"
                checked={autoShiftOverlaps}
                onChange={(e) => setAutoShiftOverlaps(e.target.checked)}
                className="rounded accent-[#7a0d27]"
              />
              <span>Automatically shift any overlapping next tasks cleanly (Recommended)</span>
            </label>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#f1e5e8]">
              <button
                type="button"
                onClick={closeModal}
                className="px-4 py-2 rounded-xl border border-[#e3cfd4] font-bold text-[#5e2937]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={saveModalActivity}
                className="px-5 py-2 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white font-extrabold"
              >
                {editingId
                  ? autoShiftOverlaps && liveModalOverlaps.length > 0
                    ? "Update & Auto-Adjust"
                    : "Update Activity"
                  : autoShiftOverlaps && liveModalOverlaps.length > 0
                  ? "Save & Auto-Adjust"
                  : "Save Activity"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Study Pace, Breaks & Off-Days */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-[#eadcdf] space-y-4">
        <div>
          <h3 className="text-sm font-extrabold text-[#1f1216]">
            Study Pace, Break Length &amp; Weekly Holidays
          </h3>
          <p className="text-[11px] text-[#6e5a60]">
            Tell us your comfortable daily study limit and any rest days or upcoming dates you are unavailable.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <label className="space-y-1">
            <span className="font-bold text-[#1f1216]">Max Study Hours / Day</span>
            <input
              type="number"
              min={1}
              max={24}
              step={0.5}
              value={state.maxDailyHours}
              onChange={(e) =>
                onChange({
                  ...state,
                  maxDailyHours: Math.max(1, Math.min(24, Number(e.target.value) || 4)),
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-[#e3cfd4]"
            />
          </label>
          <label className="space-y-1">
            <span className="font-bold text-[#1f1216]">Preferred Study Session</span>
            <select
              value={state.preferredSessionMinutes}
              onChange={(e) => onChange({ ...state, preferredSessionMinutes: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl border border-[#e3cfd4] bg-white"
            >
              <option value={25}>25 min (Pomodoro Focus)</option>
              <option value={45}>45 min (Standard Block)</option>
              <option value={60}>60 min (Deep Study)</option>
              <option value={90}>90 min (Long Session)</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-bold text-[#1f1216]">Short Break Between Blocks</span>
            <select
              value={state.breakMinutes}
              onChange={(e) => onChange({ ...state, breakMinutes: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl border border-[#e3cfd4] bg-white"
            >
              <option value={5}>5 min</option>
              <option value={10}>10 min</option>
              <option value={15}>15 min</option>
              <option value={20}>20 min</option>
            </select>
          </label>
          <div className="space-y-1">
            <span className="font-bold text-[#1f1216]">Weekly Off-Days (No Study)</span>
            <div className="flex flex-wrap gap-1 pt-0.5">
              {ALL_DAY_KEYS.map((day) => {
                const checked = state.weeklyHolidays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() =>
                      onChange({
                        ...state,
                        weeklyHolidays: checked
                          ? state.weeklyHolidays.filter((d) => d !== day)
                          : [...state.weeklyHolidays, day],
                      })
                    }
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition ${
                      checked
                        ? "bg-amber-600 text-white border-amber-600"
                        : "bg-[#faf6f2] text-[#4a373c] border-[#e3cfd4] hover:border-[#7a0d27]"
                    }`}
                  >
                    {DAY_LABELS[day]}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-[#f3e8eb] flex flex-wrap items-center gap-3">
          <span className="font-bold text-[#1f1216] flex items-center gap-1.5">
            <CalendarOff className="w-4 h-4 text-[#7a0d27]" />
            Upcoming Busy Dates (Exams, Family Events):
          </span>
          <input
            type="date"
            value={unavailDateInput}
            onChange={(e) => setUnavailDateInput(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-[#e3cfd4]"
          />
          <button
            type="button"
            onClick={() => {
              if (unavailDateInput && !state.unavailableDates.includes(unavailDateInput)) {
                onChange({
                  ...state,
                  unavailableDates: [...state.unavailableDates, unavailDateInput].sort(),
                });
                setUnavailDateInput("");
              }
            }}
            className="px-3.5 py-1.5 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white font-bold"
          >
            Add Off-Date
          </button>
          <div className="flex flex-wrap gap-1.5">
            {state.unavailableDates.map((dt) => (
              <span
                key={dt}
                className="px-2.5 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-800 text-[11px] font-bold flex items-center gap-1.5"
              >
                {dt}
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...state,
                      unavailableDates: state.unavailableDates.filter((d) => d !== dt),
                    })
                  }
                  className="text-rose-700 hover:text-rose-950 font-extrabold"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
