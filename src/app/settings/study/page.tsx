"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CalendarDays, CheckCircle2, Loader2, RefreshCw, SlidersHorizontal, Sparkles } from "lucide-react";
import { StudentShell } from "@/components/layout/StudentShell";
import { Routine24HourBuilder, type RoutineBuilderState } from "@/components/planner/Routine24HourBuilder";
import { RoutineTemplatesPicker } from "@/components/planner/RoutineTemplatesPicker";
import { instantiateTemplateRoutineForUser } from "@/services/routine-templates";
import type { LanguagePref, RoutineMode, RoutineTemplate, RoutineTemplateId, UserGoal } from "@/types/domain";
import { useAppStore } from "@/stores/app-store";

export default function StudyPreferencesPage() {
  const { setLang } = useAppStore();
  const [goal, setGoal] = useState<UserGoal | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [routineMode, setRoutineMode] = useState<RoutineMode>("DETAILED_24H");
  const [selectedTemplateId, setSelectedTemplateId] = useState<RoutineTemplateId | undefined>(undefined);
  const [routineState, setRoutineState] = useState<RoutineBuilderState>({
    commitments: [],
    weeklyHolidays: [],
    unavailableDates: [],
    preferredSessionMinutes: 45,
    breakMinutes: 10,
    maxDailyHours: 7,
    unallocatedUsagePct: 70,
  });
  const [preferredLanguage, setPreferredLanguage] = useState<LanguagePref>("BOTH");
  const [dailyMcqTarget, setDailyMcqTarget] = useState(30);
  const [targetScoreBenchmark, setTargetScoreBenchmark] = useState(75);
  const [showTemplates, setShowTemplates] = useState(false);
  const [holidayDate, setHolidayDate] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [busyTemplateId, setBusyTemplateId] = useState<RoutineTemplateId | null>(null);

  function applyHydratedRoutine(
    aData: Record<string, unknown>,
    gData: Record<string, unknown> | null,
    todayStr: string
  ) {
    setHolidayDate((prev) => prev || todayStr);
    const activeGoal = gData?.activeGoal as UserGoal | undefined;
    if (activeGoal) {
      setGoal(activeGoal);
      setPreferredLanguage(activeGoal.preferredLanguage);
      if (activeGoal.architectProfile?.dailyMcqTarget) {
        setDailyMcqTarget(activeGoal.architectProfile.dailyMcqTarget);
      }
      if (typeof activeGoal.targetAccuracyPct === "number") {
        setTargetScoreBenchmark(activeGoal.targetAccuracyPct);
      } else if (activeGoal.architectProfile?.targetScoreBenchmark) {
        setTargetScoreBenchmark(activeGoal.architectProfile.targetScoreBenchmark);
      }
    }
    const avail = aData?.availability as
      | (RoutineBuilderState & {
          routineMode?: RoutineMode;
          selectedTemplateId?: RoutineTemplateId;
        })
      | undefined;
    if (avail) {
      setRoutineMode(avail.routineMode ?? "DETAILED_24H");
      setSelectedTemplateId(avail.selectedTemplateId);
      setRoutineState({
        commitments: Array.isArray(aData.commitments) ? aData.commitments : [],
        weeklyHolidays: avail.weeklyHolidays || [],
        unavailableDates: avail.unavailableDates || [],
        preferredSessionMinutes: avail.preferredSessionMinutes || 45,
        breakMinutes: avail.breakMinutes || 10,
        maxDailyHours: avail.maxDailyHours || 7,
        unallocatedUsagePct: avail.unallocatedUsagePct ?? 70,
      });
    }
  }

  const loadRoutineData = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    const todayStr = new Date().toISOString().slice(0, 10);
    try {
      const [gRes, aRes] = await Promise.all([fetch("/api/goals"), fetch("/api/availability")]);
      if (!aRes.ok) {
        const errBody = await aRes.json().catch(() => ({}));
        setLoadError(errBody.error || "Could not load your saved weekly routine.");
        return;
      }
      const aData = await aRes.json();
      const gData = gRes.ok ? await gRes.json() : null;
      applyHydratedRoutine(aData, gData, todayStr);
    } catch {
      setLoadError("Network error while loading your saved routine.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const todayStr = new Date().toISOString().slice(0, 10);
    Promise.all([fetch("/api/goals"), fetch("/api/availability")])
      .then(async ([gRes, aRes]) => {
        if (!active) return;
        if (!aRes.ok) {
          const errBody = await aRes.json().catch(() => ({}));
          setLoadError(errBody.error || "Could not load your saved weekly routine.");
          return;
        }
        const aData = await aRes.json();
        const gData = gRes.ok ? await gRes.json() : null;
        if (active) applyHydratedRoutine(aData, gData, todayStr);
      })
      .catch(() => {
        if (active) setLoadError("Network error while loading your saved routine.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function saveUpdatedRoutine(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");

    try {
      const res = await fetch("/api/availability", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          routineMode,
          selectedTemplateId,
          autoDeriveSlotsFromRoutine: true,
          ...routineState,
          preferredLanguage,
          recalculatePlan: false,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not update weekly routine.");
        setSaving(false);
        return;
      }

      setLang(preferredLanguage);
      setMessage(
        `Saved! Your Monday–Sunday weekly routine (${data.commitments?.length ?? routineState.commitments.length} blocks) is now updated.`
      );
    } catch {
      setError("Network error while saving routine changes.");
    } finally {
      setSaving(false);
    }
  }

  async function handleTakeHoliday() {
    if (!holidayDate) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const res = await fetch("/api/availability", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "take-holiday",
          date: holidayDate,
          recalculatePlan: false,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not mark holiday off-day.");
        setSaving(false);
        return;
      }
      setRoutineState((prev) => ({
        ...prev,
        unavailableDates: data.availability?.unavailableDates ?? [...prev.unavailableDates, holidayDate],
      }));
      setMessage(`Marked ${holidayDate} as an unavailable off-day in your saved routine.`);
    } catch {
      setError("Failed to save holiday date.");
    } finally {
      setSaving(false);
    }
  }

  async function handleSelectTemplate(tpl: RoutineTemplate) {
    setSelectedTemplateId(tpl.id);
    setRoutineMode("QUICK_CURATED");
    setSaving(true);
    setBusyTemplateId(tpl.id);
    setError("");
    setMessage("");
    try {
      const res = await fetch("/api/availability", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "apply-template",
          templateId: tpl.id,
          preferredLanguage,
          recalculatePlan: false,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not apply routine template.");
        return;
      }
      setRoutineState({
        commitments: data.commitments || [],
        weeklyHolidays: data.availability?.weeklyHolidays || [],
        unavailableDates: data.availability?.unavailableDates || [],
        preferredSessionMinutes: data.availability?.preferredSessionMinutes || 45,
        breakMinutes: data.availability?.breakMinutes || 10,
        maxDailyHours: data.availability?.maxDailyHours || 7,
        unallocatedUsagePct: data.availability?.unallocatedUsagePct ?? 70,
      });
      setShowTemplates(false);
      setMessage(`Applied & saved "${tpl.name}" to your weekly routine.`);
    } catch {
      setError("Failed to apply routine template.");
    } finally {
      setSaving(false);
      setBusyTemplateId(null);
    }
  }

  function handleCustomizeTemplate(tpl: RoutineTemplate) {
    setSelectedTemplateId(tpl.id);
    const instantiated = instantiateTemplateRoutineForUser(goal?.userId || "student", tpl.id);
    setRoutineMode("DETAILED_24H");
    setRoutineState({
      commitments: instantiated.commitments,
      weeklyHolidays: instantiated.availability.weeklyHolidays,
      unavailableDates: instantiated.availability.unavailableDates,
      preferredSessionMinutes: instantiated.availability.preferredSessionMinutes,
      breakMinutes: instantiated.availability.breakMinutes,
      maxDailyHours: instantiated.availability.maxDailyHours,
      unallocatedUsagePct: instantiated.availability.unallocatedUsagePct,
    });
    setShowTemplates(false);
    setMessage(
      `Loaded "${tpl.name}" blocks into the 24-hour editor below. Adjust any hours and click Save Routine Changes.`
    );
  }

  return (
    <StudentShell>
      <div className="space-y-6 max-w-5xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-[#1f1216] flex items-center gap-2">
              <SlidersHorizontal className="w-5 h-5 text-[#7a0d27]" />
              My Daily Routine &amp; Study Settings
            </h1>
            <p className="text-xs text-[#6e5a60] mt-0.5">
              Update your sleep, meals, work or college, exercise, and personal hours anytime across Monday to Sunday.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/onboarding/templates"
              className="px-3.5 py-2 rounded-xl border border-[#e3cfd4] bg-white hover:bg-[#faf6f2] text-[#7a0d27] text-xs font-bold"
            >
              Browse 5 Ready-Made Routines
            </Link>
            <Link
              href="/onboarding"
              className="px-4 py-2 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white text-xs font-bold"
            >
              Open Setup Guide →
            </Link>
          </div>
        </div>

        {loading && (
          <div className="p-8 rounded-2xl bg-white border border-[#eadcdf] flex items-center justify-center gap-2 text-xs font-bold text-[#7a0d27]">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading your saved Monday–Sunday routine...
          </div>
        )}

        {loadError && !loading && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 font-semibold flex flex-wrap items-center justify-between gap-2">
            <span>{loadError}</span>
            <button
              type="button"
              onClick={loadRoutineData}
              className="px-3 py-1.5 rounded-lg bg-rose-700 text-white font-bold inline-flex items-center gap-1"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Retry
            </button>
          </div>
        )}

        {message && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {message}
          </div>
        )}
        {error && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 font-semibold">
            {error}
          </div>
        )}

        {!loading && !loadError && (
          <form onSubmit={saveUpdatedRoutine} className="space-y-5">
            {/* Quick Switcher for Ready-Made Templates */}
            <div className="p-4 rounded-2xl bg-white border border-[#eadcdf] shadow-xs space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-extrabold text-[#1f1216]">Want to Switch to a Ready-Made Schedule?</div>
                  <div className="text-[11px] text-[#5d4249]">
                    Load a preset like Early Bird, Night Owl, or Working Professional and edit individual blocks below.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowTemplates((v) => !v)}
                  className="px-3.5 py-2 rounded-xl font-extrabold border border-[#7a0d27] text-[#7a0d27] hover:bg-[#fdf4f6] inline-flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {showTemplates ? "Hide Ready-Made Templates" : "Load a Ready-Made Template"}
                </button>
              </div>

              {showTemplates && (
                <div className="pt-2 border-t border-[#f0e3e6]">
                  <RoutineTemplatesPicker
                    selectedTemplateId={selectedTemplateId}
                    onSelectTemplate={handleSelectTemplate}
                    onCustomizeTemplate={handleCustomizeTemplate}
                    busy={saving}
                    busyTemplateId={busyTemplateId}
                  />
                </div>
              )}
            </div>

            <Routine24HourBuilder state={routineState} onChange={setRoutineState} />

            {/* Quick Holiday / Off-Day Marker */}
            <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div>
                <div className="font-extrabold text-amber-950">Mark Temporary Holiday Off-Day</div>
                <div className="text-[11px] text-amber-900">
                  Exclude a specific date from your active availability without changing your recurring Mon–Sun template.
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={holidayDate}
                  onChange={(e) => setHolidayDate(e.target.value)}
                  className="px-3 py-1.5 rounded-xl border border-amber-300 bg-white font-semibold text-[#1f1216]"
                />
                <button
                  type="button"
                  disabled={saving || !holidayDate}
                  onClick={handleTakeHoliday}
                  className="px-3.5 py-1.5 rounded-xl bg-amber-700 hover:bg-amber-800 disabled:opacity-60 text-white font-extrabold"
                >
                  Mark Holiday Off-Day
                </button>
              </div>
            </div>

            {/* Study Preferences & Language Controls */}
            <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-sm grid sm:grid-cols-3 gap-4 text-xs">
              <label className="space-y-1">
                <span className="font-bold text-[#1f1216]">Daily MCQ Practice Target</span>
                <input
                  type="number"
                  min={5}
                  max={200}
                  value={dailyMcqTarget}
                  onChange={(e) => setDailyMcqTarget(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-[#e3cfd4]"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-[#1f1216]">Target Score Benchmark (%)</span>
                <input
                  type="number"
                  min={40}
                  max={95}
                  value={targetScoreBenchmark}
                  onChange={(e) => setTargetScoreBenchmark(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-[#e3cfd4]"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-[#1f1216]">Preferred Language</span>
                <select
                  value={preferredLanguage}
                  onChange={(e) => setPreferredLanguage(e.target.value as LanguagePref)}
                  className="w-full px-3 py-2 rounded-xl border border-[#e3cfd4] bg-white"
                >
                  <option value="BOTH">Multilingual (English + मराठी + हिंदी)</option>
                  <option value="EN">English</option>
                  <option value="HI">हिंदी (Hindi)</option>
                  <option value="MR">मराठी (Marathi)</option>
                </select>
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <Link
                href="/dashboard"
                className="text-xs font-bold text-[#7a0d27] hover:underline flex items-center gap-1"
              >
                <CalendarDays className="w-3.5 h-3.5" /> Back to Dashboard →
              </Link>
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] disabled:opacity-60 text-white text-xs font-extrabold inline-flex items-center gap-1.5"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Saving Routine...
                  </>
                ) : (
                  "Save Routine Changes"
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </StudentShell>
  );
}
