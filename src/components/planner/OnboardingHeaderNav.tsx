"use client";

import Link from "next/link";
import { ArrowLeft, Check } from "lucide-react";
import { LanguageSwitcher } from "@/components/i18n/SoftwareTranslator";
import { SiteBreadcrumb } from "@/components/layout/SiteBreadcrumb";
import { BrandLogo } from "@/components/ui/BrandLogo";

export type OnboardingStepKey = "METHOD" | "ROUTINE" | "EXAM_PLAN";

export function OnboardingHeaderNav({
  activeStep,
  subtitle,
  title,
  optionLabel,
  backHref,
  backLabel,
  secondaryActionHref,
  secondaryActionLabel,
}: {
  activeStep: OnboardingStepKey;
  title: string;
  subtitle: string;
  optionLabel?: string;
  backHref?: string;
  backLabel?: string;
  secondaryActionHref?: string;
  secondaryActionLabel?: string;
}) {
  const steps: Array<{
    key: OnboardingStepKey;
    num: number;
    label: string;
    mobileLabel: string;
    href: string;
  }> = [
    { key: "METHOD", num: 1, label: "Choose Method", mobileLabel: "Method", href: "/onboarding" },
    {
      key: "ROUTINE",
      num: 2,
      label: optionLabel ? `Routine (${optionLabel})` : "Daily Routine",
      mobileLabel: "Routine",
      href: optionLabel === "Option B" ? "/onboarding/templates" : "/onboarding/custom-routine",
    },
    {
      key: "EXAM_PLAN",
      num: 3,
      label: optionLabel === "Option B" ? "Exam & 5 Plans" : "Exam & Study Plan",
      mobileLabel: "Goal & Plan",
      href: "/onboarding/exam-setup",
    },
  ];

  const activeIdx = steps.findIndex((s) => s.key === activeStep);

  return (
    <div className="space-y-4">
      <SiteBreadcrumb />

      {/* Clean, Calm Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 bg-white border border-[#eadcdf] rounded-2xl px-3 sm:px-4 py-2.5 sm:py-3 shadow-xs">
        <div className="flex items-center gap-2 sm:gap-3">
          <Link href="/" className="shrink-0" title="Go to Home">
            <BrandLogo className="!h-10 sm:!h-14" />
          </Link>
          {backHref && (
            <Link
              href={backHref}
              className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-[#faf6f2] hover:bg-[#fdf2f4] border border-[#e3cfd4] text-[11px] sm:text-xs font-bold text-[#7a0d27] transition"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate max-w-[120px] sm:max-w-none">{backLabel || "Back"}</span>
            </Link>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {secondaryActionHref && secondaryActionLabel && (
            <Link
              href={secondaryActionHref}
              className="px-2.5 sm:px-3 py-1.5 rounded-xl border border-[#e3cfd4] bg-[#faf6f2] hover:bg-white text-[11px] sm:text-xs font-bold text-[#5e2937] transition"
            >
              {secondaryActionLabel}
            </Link>
          )}
          <LanguageSwitcher variant="dropdown" />
          <Link
            href="/dashboard"
            className="px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-bold text-[#6e5a60] hover:text-[#7a0d27] hover:bg-[#faf6f2] transition"
          >
            Dashboard
          </Link>
        </div>
      </div>

      {/* Friendly Progress Stepper + Title */}
      <div className="bg-gradient-to-r from-[#7a0d27] to-[#4c0717] text-white rounded-2xl p-4 sm:p-6 shadow-md space-y-4">
        <div className="grid grid-cols-3 gap-1.5 sm:gap-2 text-[11px] sm:text-xs">
          {steps.map((st, idx) => {
            const isCurrent = st.key === activeStep;
            const isDone = idx < activeIdx;
            return (
              <Link
                key={st.key}
                href={st.href}
                className={`flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 px-2 sm:px-3 py-2 rounded-xl border transition ${
                  isCurrent
                    ? "bg-[#e5b339] text-[#2b1016] border-[#f0c966] font-extrabold shadow-xs"
                    : isDone
                    ? "bg-white/15 text-white border-white/25 font-bold hover:bg-white/25"
                    : "bg-white/5 text-white/75 border-white/10 font-semibold hover:bg-white/15"
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] sm:text-[11px] font-extrabold shrink-0 ${
                    isCurrent
                      ? "bg-[#2b1016] text-[#e5b339]"
                      : isDone
                      ? "bg-emerald-400 text-[#102616]"
                      : "bg-white/15 text-white"
                  }`}
                >
                  {isDone ? <Check className="w-3 h-3" /> : st.num}
                </span>
                <span className="sm:hidden truncate">{st.mobileLabel}</span>
                <span className="hidden sm:inline truncate">{st.label}</span>
              </Link>
            );
          })}
        </div>

        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">{title}</h1>
          <p className="text-xs sm:text-sm text-[#f6dce2] mt-1">{subtitle}</p>
        </div>
      </div>
    </div>
  );
}
