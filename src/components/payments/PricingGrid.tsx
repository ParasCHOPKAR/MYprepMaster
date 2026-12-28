"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Crown, Sparkles } from "lucide-react";
import { normalizePlanCode } from "@/lib/permissions/entitlements";
import type { SubscriptionPlan } from "@/types/domain";

interface PricingGridProps {
  plans: SubscriptionPlan[];
  isAuthenticated: boolean;
  activePlanCode?: string | null;
  workspaceHref?: string;
}

export function PricingGrid({
  plans,
  isAuthenticated,
  activePlanCode,
  workspaceHref = "/dashboard",
}: PricingGridProps) {
  const [billingCycle, setBillingCycle] = useState<"MONTHLY" | "ANNUAL">("MONTHLY");
  const normalizedActive = activePlanCode ? normalizePlanCode(activePlanCode) : null;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 max-w-2xl mx-auto text-center sm:text-left">
        <div className="text-xs text-[#5d4249]">
          <strong className="text-[#1f1216]">Simple, transparent pricing:</strong> switch billing cycles before checkout anytime.
        </div>
        <div className="inline-flex flex-wrap justify-center items-center self-center sm:self-auto gap-1 bg-white p-1 rounded-xl border border-[#eadcdf] shadow-xs max-w-full">
          {(["MONTHLY", "ANNUAL"] as const).map((cycle) => (
            <button
              key={cycle}
              type="button"
              onClick={() => setBillingCycle(cycle)}
              className={`px-2.5 sm:px-3.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold transition ${
                billingCycle === cycle
                  ? "bg-[#7a0d27] text-white"
                  : "text-[#5d4249] hover:text-[#1f1216]"
              }`}
            >
              {cycle === "MONTHLY" ? "Monthly" : "Annual (Save up to 44%)"}
            </button>
          ))}
        </div>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
        {plans.map((plan) => {
          const normCode = normalizePlanCode(plan.code);
          const isFeatured = normCode === "PRO";
          const displayPrice =
            billingCycle === "ANNUAL" && plan.annualPriceInr > 0
              ? plan.annualPriceInr
              : plan.monthlyPriceInr;
          const periodLabel =
            displayPrice === 0 ? "forever" : billingCycle === "ANNUAL" ? "year" : "month";
          const isCurrentPlan = Boolean(isAuthenticated && normalizedActive === normCode);

          const loggedOutHref =
            normCode === "FREE"
              ? "/auth?next=%2Fsubscription"
              : `/auth?plan=${normCode}&billing=${billingCycle}&next=${encodeURIComponent(
                  `/subscription?upgrade=${normCode}&billing=${billingCycle}`
                )}`;
          const loggedInHref = `/subscription?upgrade=${normCode}&billing=${billingCycle}&checkout=1`;

          return (
            <div
              key={plan.id}
              className={`rounded-2xl p-4 sm:p-6 flex flex-col border transition-all ${
                isFeatured
                  ? "bg-gradient-to-b from-[#7a0d27] to-[#4d0718] text-white border-[#7a0d27] shadow-xl shadow-[#7a0d27]/15"
                  : "bg-white text-[#1f1216] border-[#eadcdf] shadow-sm"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div
                  className={`text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1 ${
                    isFeatured ? "text-[#e5b339]" : "text-[#7a0d27]"
                  }`}
                >
                  {normCode === "PRO" ? (
                    <Crown className="w-3.5 h-3.5" />
                  ) : normCode === "AI_COACH" ? (
                    <Sparkles className="w-3.5 h-3.5" />
                  ) : null}
                  {normCode.replace("_", " ")}
                </div>
                {isFeatured && (
                  <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-[#e5b339] text-[#2b1016]">
                    Most Popular
                  </span>
                )}
              </div>

              <h3 className="text-xl font-bold mt-1">{plan.name}</h3>
              <p className={`text-xs mt-1 ${isFeatured ? "text-[#f4d8df]" : "text-[#6e5a60]"}`}>
                {plan.tagline}
              </p>

              <div className="my-5">
                <span className="text-2xl sm:text-3xl font-extrabold">₹{displayPrice}</span>
                <span className="text-xs opacity-75"> / {periodLabel}</span>
                {plan.monthlyPriceInr > 0 && billingCycle === "MONTHLY" && plan.annualPriceInr > 0 && (
                  <div className="text-[11px] opacity-80 mt-1">
                    or ₹{plan.annualPriceInr}/year annually
                  </div>
                )}
                {plan.monthlyPriceInr > 0 && billingCycle === "ANNUAL" && (
                  <div className="text-[11px] opacity-80 mt-1">
                    ₹{plan.monthlyPriceInr}/month equivalent billing
                  </div>
                )}
              </div>

              <div
                className={`text-[11px] font-semibold px-2.5 py-1.5 rounded-lg mb-4 ${
                  isFeatured
                    ? "bg-white/10 text-[#fbe8ed]"
                    : "bg-[#faf6f2] border border-[#f0e3e6] text-[#4b232d]"
                }`}
              >
                {plan.dailyQuestionLimit} questions/day • {plan.aiMonthlyQuota} AI requests/mo
              </div>

              <ul className="space-y-2 text-xs flex-1 mb-6">
                {plan.features.map((feat) => (
                  <li key={feat} className="flex items-start gap-2">
                    <CheckCircle2
                      className={`w-4 h-4 shrink-0 mt-0.5 ${
                        isFeatured ? "text-[#e5b339]" : "text-[#7a0d27]"
                      }`}
                    />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>

              {isCurrentPlan ? (
                <Link
                  href={workspaceHref}
                  className={`w-full text-center py-2.5 rounded-xl text-sm font-bold transition-colors ${
                    isFeatured
                      ? "bg-[#e5b339] hover:bg-[#d49a24] text-[#2b1016]"
                      : "bg-emerald-700 hover:bg-emerald-800 text-white"
                  }`}
                >
                  Active Plan &bull; Open Dashboard
                </Link>
              ) : isAuthenticated ? (
                <Link
                  href={loggedInHref}
                  className={`w-full text-center py-2.5 rounded-xl text-sm font-bold transition-colors ${
                    isFeatured
                      ? "bg-[#e5b339] hover:bg-[#d49a24] text-[#2b1016]"
                      : "bg-[#7a0d27] hover:bg-[#5e091e] text-white"
                  }`}
                >
                  {normCode === "FREE" ? "Switch to Free" : `Upgrade to ${plan.name} (₹${displayPrice})`}
                </Link>
              ) : (
                <Link
                  href={loggedOutHref}
                  className={`w-full text-center py-2.5 rounded-xl text-sm font-bold transition-colors ${
                    isFeatured
                      ? "bg-[#e5b339] hover:bg-[#d49a24] text-[#2b1016]"
                      : "bg-[#7a0d27] hover:bg-[#5e091e] text-white"
                  }`}
                >
                  {normCode === "FREE"
                    ? "Sign In to Select Free"
                    : `Sign In to Select ${plan.name}`}
                </Link>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
