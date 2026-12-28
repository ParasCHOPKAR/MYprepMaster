"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import { OnboardingHeaderNav } from "@/components/planner/OnboardingHeaderNav";
import { Routine24HourBuilder, type RoutineBuilderState } from "@/components/planner/Routine24HourBuilder";
import { validateAvailabilityConflicts } from "@/services/availability.service";
import { instantiateTemplateRoutineForUser } from "@/services/routine-templates";
import {
  clearRoutineDraftFromSession,
  loadRoutineDraftFromSession,
  saveRoutineDraftToSession,
} from "@/lib/utils/routine-ui";
import type { LanguagePref, RoutineTemplateId } from "@/types/domain";

function CustomRoutineContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const templateParam = searchParams.get("template") as RoutineTemplateId | null;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isSignedIn, setIsSignedIn] = useState<boolean | null>(null);
  const [authPrompt, setAuthPrompt] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState<RoutineTemplateId | undefined>(
    templateParam || undefined
  );
  const [preferredLanguage, setPreferredLanguage] = useState<LanguagePref>("BOTH");
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [routineState, setRoutineState] = useState<RoutineBuilderState>({
    commitments: [],
    weeklyHolidays: [],
    unavailableDates: [],
    preferredSessionMinutes: 45,
    breakMinutes: 10,
    maxDailyHours: 24,
    unallocatedUsagePct: 70,
  });

  useEffect(() => {
    let active = true;

    async function hydrate() {
      let userId = "student_draft";
      try {
        const meRes = await fetch("/api/users/me");
        if (meRes.status === 401) {
          if (active) setIsSignedIn(false);
        } else if (meRes.ok) {
          const meData = await meRes.json();
          if (active) {
            setIsSignedIn(true);
            if (meData?.user?.id) userId = meData.user.id;
            if (meData?.user?.preferredLanguage) setPreferredLanguage(meData.user.preferredLanguage);
          }
        }
      } catch {
        // Ignore auth check error in preview mode
      }

      if (templateParam) {
        const inst = instantiateTemplateRoutineForUser(userId, templateParam);
        const tplState: RoutineBuilderState = {
          commitments: inst.commitments,
          weeklyHolidays: inst.availability.weeklyHolidays,
          unavailableDates: inst.availability.unavailableDates,
          preferredSessionMinutes: inst.availability.preferredSessionMinutes,
          breakMinutes: inst.availability.breakMinutes,
          maxDailyHours: inst.availability.maxDailyHours,
          unallocatedUsagePct: inst.availability.unallocatedUsagePct,
        };
        if (active) {
          setSelectedTemplateId(templateParam);
          setRoutineState(tplState);
          saveRoutineDraftToSession({
            routineMode: "DETAILED_24H",
            selectedTemplateId: templateParam,
            ...tplState,
          });
          setLoading(false);
        }
        return;
      }

      const draft = loadRoutineDraftFromSession();
      if (draft && Array.isArray(draft.commitments) && draft.commitments.length > 0) {
        if (active) {
          setSelectedTemplateId(draft.selectedTemplateId);
          setRoutineState({
            commitments: draft.commitments,
            weeklyHolidays: draft.weeklyHolidays || [],
            unavailableDates: draft.unavailableDates || [],
            preferredSessionMinutes: draft.preferredSessionMinutes || 45,
            breakMinutes: draft.breakMinutes || 10,
            maxDailyHours: draft.maxDailyHours || 24,
            unallocatedUsagePct: draft.unallocatedUsagePct ?? 70,
          });
          setLoading(false);
        }
        return;
      }

      try {
        const availRes = await fetch("/api/availability");
        if (availRes.ok) {
          const d = await availRes.json();
          if (active && d?.availability && (d.hasSavedRoutine || d.commitments?.length > 0)) {
            setSelectedTemplateId(d.availability.selectedTemplateId);
            setRoutineState({
              commitments: d.commitments || [],
              weeklyHolidays: d.availability.weeklyHolidays || [],
              unavailableDates: d.availability.unavailableDates || [],
              preferredSessionMinutes: d.availability.preferredSessionMinutes || 45,
              breakMinutes: d.availability.breakMinutes || 10,
              // For unsaved initial routines, allow full un-capped custom calculation (up to 24h)
              // so every user routine & slider adjustment reflects live instead of capping at 7h or 14h.
              maxDailyHours: d.hasSavedRoutine
                ? d.availability.maxDailyHours || 24
                : 24,
              unallocatedUsagePct: d.availability.unallocatedUsagePct ?? 70,
            });
          }
        }
      } catch {
        if (active) setError("Could not load your saved routine.");
      } finally {
        if (active) setLoading(false);
      }
    }

    hydrate();
    return () => {
      active = false;
    };
  }, [templateParam]);

  function handleRoutineChange(next: RoutineBuilderState) {
    setRoutineState(next);
    saveRoutineDraftToSession({
      routineMode: "DETAILED_24H",
      selectedTemplateId,
      ...next,
    });
  }

  async function saveRoutine(goNextStep: boolean) {
    setError("");
    setSuccessMsg("");
    setAuthPrompt(false);

    const conflictErr = validateAvailabilityConflicts({ commitments: routineState.commitments });
    if (conflictErr) {
      setError(conflictErr);
      return;
    }

    saveRoutineDraftToSession({
      routineMode: "DETAILED_24H",
      selectedTemplateId,
      ...routineState,
    });

    setSaving(true);
    try {
      const res = await fetch("/api/availability", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          routineMode: "DETAILED_24H",
          selectedTemplateId,
          autoDeriveSlotsFromRoutine: true,
          ...routineState,
          preferredLanguage,
          recalculatePlan: false,
        }),
      });
      const data = await res.json();
      if (res.status === 401) {
        setIsSignedIn(false);
        setAuthPrompt(true);
        setError("Your weekly routine draft is safely stored in this browser. Sign in or create a free account to save it to your profile.");
        return;
      }
      if (!res.ok) {
        setError(data.error || "Could not save your weekly routine.");
        return;
      }
      clearRoutineDraftFromSession();
      if (goNextStep) {
        router.push("/onboarding/exam-setup");
        return;
      }
      setSuccessMsg(
        `Saved your Monday–Sunday routine (${data.commitments?.length ?? routineState.commitments.length} daily blocks). Ready for Step 3!`
      );
    } catch {
      setError("Network error while saving your routine. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#faf6f2] py-6 sm:py-8 px-4">
      <div className="max-w-5xl mx-auto space-y-5">
        <OnboardingHeaderNav
          activeStep="ROUTINE"
          optionLabel="Option A"
          title="Option A: Build Your Own Weekly Routine"
          subtitle="Enter your sleep, meals, job/college, gym, travel, and personal time across Monday to Sunday. We automatically find your best study windows."
          backHref="/onboarding"
          backLabel="Change Option (A / B)"
          secondaryActionHref="/onboarding/templates"
          secondaryActionLabel="Switch to Option B (Ready-Made)"
        />

        {(isSignedIn === false || authPrompt) && (
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-3">
            <span>
              <strong>Preview Mode:</strong> Try adding your routine below. Sign in or register for free to save it to your account.
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <Link
                href="/auth?next=%2Fonboarding%2Fcustom-routine"
                className="px-4 py-1.5 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white font-bold"
              >
                Sign In / Get Started
              </Link>
            </div>
          </div>
        )}

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 font-semibold">
            {error}
          </div>
        )}

        {successMsg && (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 font-semibold flex flex-wrap items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              {successMsg}
            </span>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/onboarding/exam-setup"
                className="px-3.5 py-1.5 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white font-extrabold inline-flex items-center gap-1"
              >
                Next: Set Exam Goal <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                href="/dashboard"
                className="px-3.5 py-1.5 rounded-xl border border-emerald-600 bg-white text-emerald-900 font-bold"
              >
                Go to Dashboard
              </Link>
            </div>
          </div>
        )}

        <div className="bg-white rounded-2xl border border-[#eadcdf] p-4 sm:p-6 shadow-sm space-y-5">
          {loading ? (
            <div className="p-10 flex items-center justify-center gap-2 text-xs font-bold text-[#7a0d27]">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading your weekly schedule...
            </div>
          ) : (
            <Routine24HourBuilder state={routineState} onChange={handleRoutineChange} />
          )}

          {/* Simple Action Bar */}
          <div className="pt-4 border-t border-[#f1e5e8] flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/onboarding"
              className="px-4 py-2.5 rounded-xl border border-[#e3cfd4] bg-[#faf6f2] hover:bg-white text-xs font-bold text-[#5e2937]"
            >
              ← Back to Option A / Option B
            </Link>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={saving || loading}
                onClick={() => saveRoutine(false)}
                className="px-4 py-2.5 rounded-xl border border-[#7a0d27] text-[#7a0d27] hover:bg-[#fdf2f4] disabled:opacity-60 text-xs font-extrabold"
              >
                {saving ? "Saving..." : "Save Routine Only"}
              </button>
              <button
                type="button"
                disabled={saving || loading}
                onClick={() => saveRoutine(true)}
                className="px-5 py-2.5 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] disabled:opacity-60 text-white text-xs font-extrabold inline-flex items-center gap-1.5"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Saving...
                  </>
                ) : (
                  <>
                    Save &amp; Continue to Exam Goal <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CustomRoutineOptionAPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#faf6f2] flex items-center justify-center text-xs font-bold text-[#7a0d27]">
          Loading Custom Routine Builder...
        </div>
      }
    >
      <CustomRoutineContent />
    </Suspense>
  );
}
