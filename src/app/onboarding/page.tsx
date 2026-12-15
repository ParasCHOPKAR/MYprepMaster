"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, CalendarClock, CheckCircle2, Sparkles } from "lucide-react";
import { OnboardingHeaderNav } from "@/components/planner/OnboardingHeaderNav";

function MethodSelectionContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [hasSavedRoutine, setHasSavedRoutine] = useState(false);
  const [onboardingCompleted, setOnboardingCompleted] = useState(false);

  useEffect(() => {
    const view = searchParams.get("view") || searchParams.get("mode");
    if (view === "architect" || view === "exam-setup") {
      router.replace("/onboarding/exam-setup");
      return;
    }

    fetch("/api/users/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.onboardingCompleted) {
          setOnboardingCompleted(true);
        }
      })
      .catch(() => undefined);

    fetch("/api/availability")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.hasSavedRoutine || (d?.commitments && d.commitments.length > 0)) {
          setHasSavedRoutine(true);
        }
      })
      .catch(() => undefined);
  }, [router, searchParams]);

  return (
    <div className="min-h-screen bg-[#faf6f2] py-6 sm:py-8 px-4">
      <div className="max-w-4xl mx-auto space-y-6">
        <OnboardingHeaderNav
          activeStep="METHOD"
          title="How would you like to set up your daily routine?"
          subtitle="Pick one of the two simple options below. Each opens on its own clean page — you can always change it later."
        />

        {hasSavedRoutine && (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-3 text-xs text-emerald-950">
            <span className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              {onboardingCompleted
                ? "Your onboarding & study plan are already active. Update your routine below or return to your dashboard."
                : "You already have a saved weekly routine. You can update it below or go straight to Step 3."}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {onboardingCompleted && (
                <Link
                  href="/dashboard"
                  className="px-4 py-2 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white font-extrabold inline-flex items-center gap-1.5"
                >
                  Open My Dashboard <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              )}
              <Link
                href="/onboarding/exam-setup"
                className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold inline-flex items-center gap-1.5"
              >
                Go to Exam Goal &amp; 5 Study Plans <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        )}

        {/* Two Dedicated Separate-Page Option Cards ONLY (Clean, Calm, Zero Clutter) */}
        <div className="grid md:grid-cols-2 gap-5">
          {/* Option A Card -> Opens /onboarding/custom-routine */}
          <Link
            href="/onboarding/custom-routine"
            className="group bg-white rounded-3xl border-2 border-[#eadcdf] hover:border-[#7a0d27] p-6 sm:p-7 shadow-sm hover:shadow-md transition flex flex-col justify-between gap-6"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#fdf2f4] border border-[#e7c5ce] text-[#7a0d27] text-xs font-extrabold">
                  Option A • Custom Builder
                </span>
                <span className="text-[11px] font-bold text-[#6e5a60]">Takes ~2 mins</span>
              </div>

              <div className="w-12 h-12 rounded-2xl bg-[#fdf2f4] text-[#7a0d27] flex items-center justify-center">
                <CalendarClock className="w-6 h-6" />
              </div>

              <div>
                <h2 className="text-xl font-extrabold text-[#1f1216] group-hover:text-[#7a0d27] transition">
                  Create My Own Weekly Routine
                </h2>
                <p className="text-xs sm:text-sm text-[#5d4249] mt-1.5 leading-relaxed">
                  Tell us your real daily schedule from Monday to Sunday so we protect your rest and never book study during work or college.
                </p>
              </div>

              <ul className="space-y-2 text-xs text-[#3b2329]">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  Add Sleep, Meals, Office/College, Gym, Travel &amp; Family Time
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  Copy weekdays in one click &amp; set weekly off-days
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  Automatically finds safe free hours for your study plan
                </li>
              </ul>
            </div>

            <div className="w-full py-3 px-4 rounded-xl bg-[#7a0d27] group-hover:bg-[#5e091e] text-white text-sm font-extrabold flex items-center justify-center gap-2 transition">
              Open Custom Routine Page <ArrowRight className="w-4 h-4" />
            </div>
          </Link>

          {/* Option B Card -> Opens /onboarding/templates */}
          <Link
            href="/onboarding/templates"
            className="group bg-white rounded-3xl border-2 border-[#eadcdf] hover:border-[#7a0d27] p-6 sm:p-7 shadow-sm hover:shadow-md transition flex flex-col justify-between gap-6"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#fff8e6] border border-[#f2d68b] text-[#7a5006] text-xs font-extrabold">
                  Option B • Ready-Made Presets
                </span>
                <span className="text-[11px] font-bold text-[#6e5a60]">Takes ~20 sec</span>
              </div>

              <div className="w-12 h-12 rounded-2xl bg-[#fff8e6] text-[#9b680b] flex items-center justify-center">
                <Sparkles className="w-6 h-6" />
              </div>

              <div>
                <h2 className="text-xl font-extrabold text-[#1f1216] group-hover:text-[#7a0d27] transition">
                  Choose a Ready-Made Routine
                </h2>
                <p className="text-xs sm:text-sm text-[#5d4249] mt-1.5 leading-relaxed">
                  Want a quick start without entering every hour? Pick one of 5 proven MPSC schedules and tweak any timing anytime.
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-1">
                {[
                  "🌅 Early Bird",
                  "🌙 Night Owl",
                  "💼 Working Pro",
                  "🎓 College Student",
                  "🎯 Full-Time Aspirant",
                ].map((tag) => (
                  <span
                    key={tag}
                    className="px-2.5 py-1 rounded-lg bg-[#faf6f2] border border-[#eadcdf] text-[11px] font-bold text-[#4b232d]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <div className="w-full py-3 px-4 rounded-xl bg-[#e5b339] group-hover:bg-[#d49a24] text-[#2b1016] text-sm font-extrabold flex items-center justify-center gap-2 transition">
              Browse 5 Ready-Made Routines <ArrowRight className="w-4 h-4" />
            </div>
          </Link>
        </div>

        {/* Bottom Helpful Footer */}
        <div className="bg-white rounded-2xl border border-[#eadcdf] px-5 py-4 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="text-[#5d4249]">
            Already set your daily hours before? Jump straight to choosing your exam target &amp; 5-plan blueprint.
          </span>
          <div className="flex items-center gap-3">
            <Link
              href="/onboarding/exam-setup"
              className="font-extrabold text-[#7a0d27] hover:underline inline-flex items-center gap-1"
            >
              Go to Step 3: Exam Goal &amp; Plans <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function OnboardingMethodChoicePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#faf6f2] flex items-center justify-center text-xs font-bold text-[#7a0d27]">
          Loading routine setup...
        </div>
      }
    >
      <MethodSelectionContent />
    </Suspense>
  );
}
