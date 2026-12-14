"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { OnboardingHeaderNav } from "@/components/planner/OnboardingHeaderNav";
import { RoutineTemplatesPicker } from "@/components/planner/RoutineTemplatesPicker";
import { instantiateTemplateRoutineForUser } from "@/services/routine-templates";
import {
  clearRoutineDraftFromSession,
  saveRoutineDraftToSession,
} from "@/lib/utils/routine-ui";
import type { LanguagePref, RoutineTemplate, RoutineTemplateId } from "@/types/domain";

export default function ReadyMadeTemplatesOptionBPage() {
  const router = useRouter();
  const [selectedTemplateId, setSelectedTemplateId] = useState<RoutineTemplateId | undefined>(undefined);
  const [preferredLanguage, setPreferredLanguage] = useState<LanguagePref>("BOTH");
  const [currentUserId, setCurrentUserId] = useState("student_draft");
  const [isSignedIn, setIsSignedIn] = useState<boolean | null>(null);
  const [authPrompt, setAuthPrompt] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyTemplateId, setBusyTemplateId] = useState<RoutineTemplateId | null>(null);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    fetch("/api/users/me")
      .then(async (r) => {
        if (r.status === 401) {
          setIsSignedIn(false);
          return null;
        }
        setIsSignedIn(r.ok);
        return r.ok ? r.json() : null;
      })
      .then((d) => {
        if (d?.user?.id) setCurrentUserId(d.user.id);
        if (d?.user?.preferredLanguage) setPreferredLanguage(d.user.preferredLanguage);
      })
      .catch(() => undefined);

    fetch("/api/availability")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.availability?.selectedTemplateId) {
          setSelectedTemplateId(d.availability.selectedTemplateId);
        }
      })
      .catch(() => undefined);
  }, []);

  async function handleSelectTemplate(tpl: RoutineTemplate) {
    setError("");
    setSuccessMsg("");
    setAuthPrompt(false);
    setSelectedTemplateId(tpl.id);
    setSaving(true);
    setBusyTemplateId(tpl.id);

    const inst = instantiateTemplateRoutineForUser(currentUserId, tpl.id);
    saveRoutineDraftToSession({
      routineMode: "QUICK_CURATED",
      selectedTemplateId: tpl.id,
      commitments: inst.commitments,
      weeklyHolidays: inst.availability.weeklyHolidays,
      unavailableDates: inst.availability.unavailableDates,
      preferredSessionMinutes: inst.availability.preferredSessionMinutes,
      breakMinutes: inst.availability.breakMinutes,
      maxDailyHours: inst.availability.maxDailyHours,
      unallocatedUsagePct: inst.availability.unallocatedUsagePct,
    });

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
      if (res.status === 401) {
        setIsSignedIn(false);
        setAuthPrompt(true);
        setError("Template selected in preview! Sign in or create a free account to save it to your profile.");
        return;
      }
      if (!res.ok) {
        setError(data.error || "Could not save selected routine template.");
        return;
      }
      clearRoutineDraftFromSession();
      const cleanName = tpl.name.replace(/^Template \d+\s*[–-]\s*/i, "");
      setSuccessMsg(`"${cleanName}" is now saved as your weekly routine (${tpl.studyHoursPerDay} hrs/day).`);
    } catch {
      setError("Network error while saving template. Please try again.");
    } finally {
      setSaving(false);
      setBusyTemplateId(null);
    }
  }

  function handleCustomizeTemplate(tpl: RoutineTemplate) {
    const inst = instantiateTemplateRoutineForUser(currentUserId, tpl.id);
    saveRoutineDraftToSession({
      routineMode: "DETAILED_24H",
      selectedTemplateId: tpl.id,
      commitments: inst.commitments,
      weeklyHolidays: inst.availability.weeklyHolidays,
      unavailableDates: inst.availability.unavailableDates,
      preferredSessionMinutes: inst.availability.preferredSessionMinutes,
      breakMinutes: inst.availability.breakMinutes,
      maxDailyHours: inst.availability.maxDailyHours,
      unallocatedUsagePct: inst.availability.unallocatedUsagePct,
    });
    router.push(`/onboarding/custom-routine?template=${tpl.id}`);
  }

  return (
    <div className="min-h-screen bg-[#faf6f2] py-6 sm:py-8 px-4">
      <div className="max-w-5xl mx-auto space-y-5">
        <OnboardingHeaderNav
          activeStep="ROUTINE"
          optionLabel="Option B"
          title="Option B: Pick a Ready-Made Daily Routine"
          subtitle="Start quickly with one of 5 realistic routines built for MPSC students, working professionals, and college aspirants."
          backHref="/onboarding"
          backLabel="Change Option (A / B)"
          secondaryActionHref="/onboarding/custom-routine"
          secondaryActionLabel="Switch to Option A (Build Custom)"
        />

        {(isSignedIn === false || authPrompt) && (
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-3">
            <span>
              <strong>Preview Mode:</strong> Explore all 5 routines freely. Sign in or create a free account to save your chosen schedule.
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <Link
                href="/login"
                className="px-3.5 py-1.5 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white font-bold"
              >
                Sign In
              </Link>
              <Link
                href="/register"
                className="px-3.5 py-1.5 rounded-xl border border-amber-400 bg-white text-amber-950 font-bold"
              >
                Create Free Account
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
              <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
              <span>{successMsg}</span>
            </span>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/onboarding/exam-setup"
                className="px-4 py-2 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white font-extrabold inline-flex items-center gap-1"
              >
                Continue to Step 3: Exam Goal <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/dashboard"
                className="px-4 py-2 rounded-xl border border-emerald-600 bg-white text-emerald-900 font-bold"
              >
                Go to Dashboard
              </Link>
            </div>
          </div>
        )}

        <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 sm:p-6 shadow-sm space-y-5">
          <RoutineTemplatesPicker
            selectedTemplateId={selectedTemplateId}
            onSelectTemplate={handleSelectTemplate}
            onCustomizeTemplate={handleCustomizeTemplate}
            busy={saving}
            busyTemplateId={busyTemplateId}
          />

          <div className="pt-4 border-t border-[#f1e5e8] flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/onboarding"
              className="px-4 py-2.5 rounded-xl border border-[#e3cfd4] bg-[#faf6f2] hover:bg-white text-xs font-bold text-[#5e2937]"
            >
              ← Back to Option A / Option B
            </Link>

            <Link
              href="/onboarding/exam-setup"
              className="px-5 py-2.5 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white text-xs font-extrabold inline-flex items-center gap-1.5"
            >
              Continue to Step 3: Exam Goal &amp; Plan <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
