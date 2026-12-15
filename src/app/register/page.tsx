"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { registerSchema } from "@/validators/schemas";
import { BrandLogo } from "@/components/ui/BrandLogo";

type RegisterValues = z.infer<typeof registerSchema>;

const PLAN_OPTIONS = [
  { code: "FREE", name: "Free", price: "₹0", desc: "Syllabus, basic planner, 15 Qs/day & sample tests" },
  { code: "STARTER", name: "Starter", price: "₹99/mo", desc: "Full planner, adaptive recovery & spaced revision" },
  { code: "AI_COACH", name: "AI Coach", price: "₹199/mo", desc: "Starter + Grounded AI Tutor, Quiz Gen & Memory" },
  { code: "PRO", name: "Pro", price: "₹299/mo", desc: "All mocks, PYQs, Readiness & Mains evaluation" },
] as const;

type ValidPlan = "FREE" | "STARTER" | "AI_COACH" | "PRO";

function parsePlanParam(raw: string | null): ValidPlan {
  if (raw === "STARTER" || raw === "AI_COACH" || raw === "PRO" || raw === "FREE") return raw;
  return "FREE";
}

function RegisterInner() {
  const router = useRouter();
  const params = useSearchParams();
  const initialPlan = parsePlanParam(params.get("plan"));

  const [manualPlanChoice, setManualPlanChoice] = useState<{
    fromParam: ValidPlan;
    chosen: ValidPlan;
  } | null>(null);
  const selectedPlan =
    manualPlanChoice && manualPlanChoice.fromParam === initialPlan
      ? manualPlanChoice.chosen
      : initialPlan;
  const [serverError, setServerError] = useState("");
  const [retryVerifyEmail, setRetryVerifyEmail] = useState("");
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema) as never,
    defaultValues: {
      planCode: initialPlan,
    },
  });

  function choosePlan(code: ValidPlan) {
    setManualPlanChoice({ fromParam: initialPlan, chosen: code });
    setValue("planCode", code);
  }

  async function onSubmit(values: RegisterValues) {
    setServerError("");
    setRetryVerifyEmail("");
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...values, planCode: selectedPlan }),
    });
    const data = await res.json();
    if (!res.ok) {
      setServerError(data.error || "Registration failed");
      if (data.canRetryResend && data.email) {
        setRetryVerifyEmail(String(data.email));
      }
      return;
    }
    const query = new URLSearchParams({
      email: values.email,
      ...(data.emailSent ? { sent: "1" } : {}),
      ...(data.devOtpPreview ? { devOtp: data.devOtpPreview } : {}),
    });
    router.push(`/verify-email?${query.toString()}`);
  }

  return (
    <div className="min-h-screen bg-[#faf6f2] flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-white rounded-2xl border border-[#eadcdf] shadow-sm p-8 space-y-6">
        <div className="text-center">
          <Link href="/" className="inline-flex justify-center">
            <BrandLogo variant="full" />
          </Link>
          <h1 className="text-2xl font-bold text-[#1f1216] mt-4">Create Your Student Account</h1>
          <p className="text-xs text-[#6e5a60] mt-1">
            After login, your workspace will display only the features of your selected plan.
          </p>
        </div>

        {serverError && (
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium space-y-1.5">
            <p>{serverError}</p>
            {retryVerifyEmail && (
              <Link
                href={`/verify-email?email=${encodeURIComponent(retryVerifyEmail)}`}
                className="inline-block font-bold underline text-[#7a0d27]"
              >
                Open Email Verification Page &amp; Retry OTP →
              </Link>
            )}
          </div>
        )}

        <div className="space-y-2">
          <label className="block text-xs font-bold text-slate-700">
            Selected Plan
          </label>
          <div className="grid grid-cols-2 gap-2">
            {PLAN_OPTIONS.map((p) => {
              const active = selectedPlan === p.code;
              return (
                <button
                  key={p.code}
                  type="button"
                  onClick={() => choosePlan(p.code)}
                  className={`p-3 rounded-xl border text-left transition-colors ${
                    active
                      ? "bg-[#fdf2f4] border-[#7a0d27] ring-1 ring-[#7a0d27]"
                      : "border-[#eadcdf] hover:bg-[#faf6f2]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#1f1216]">{p.name}</span>
                    <span className="text-xs font-bold text-[#7a0d27]">{p.price}</span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">{p.desc}</div>
                </button>
              );
            })}
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <input type="hidden" {...register("planCode")} value={selectedPlan} />
          <div>
            <label className="block text-xs font-semibold text-[#3b2329] mb-1">Full Name</label>
            <input
              {...register("fullName")}
              placeholder="e.g. Aarav Deshmukh"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#e3cfd4] text-sm focus:outline-none focus:ring-2 focus:ring-[#7a0d27]/20 focus:border-[#7a0d27]"
            />
            {errors.fullName && (
              <p className="text-xs text-rose-600 mt-1">{errors.fullName.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3b2329] mb-1">Email Address</label>
            <input
              type="email"
              {...register("email")}
              placeholder="aspirant@example.com"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#e3cfd4] text-sm focus:outline-none focus:ring-2 focus:ring-[#7a0d27]/20 focus:border-[#7a0d27]"
            />
            {errors.email && (
              <p className="text-xs text-rose-600 mt-1">{errors.email.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3b2329] mb-1">
              Mobile Number <span className="text-[#6e5a60] font-normal">(Optional — enables Phone OTP login)</span>
            </label>
            <input
              type="tel"
              {...register("phone")}
              placeholder="e.g. +91 98220 00001"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#e3cfd4] text-sm focus:outline-none focus:ring-2 focus:ring-[#7a0d27]/20 focus:border-[#7a0d27]"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#3b2329] mb-1">Password</label>
              <input
                type="password"
                {...register("password")}
                placeholder="Min 8 chars"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#e3cfd4] text-sm focus:outline-none focus:ring-2 focus:ring-[#7a0d27]/20 focus:border-[#7a0d27]"
              />
              {errors.password && (
                <p className="text-xs text-rose-600 mt-1">{errors.password.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3b2329] mb-1">
                Confirm Password
              </label>
              <input
                type="password"
                {...register("confirmPassword")}
                placeholder="Re-enter"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#e3cfd4] text-sm focus:outline-none focus:ring-2 focus:ring-[#7a0d27]/20 focus:border-[#7a0d27]"
              />
              {errors.confirmPassword && (
                <p className="text-xs text-rose-600 mt-1">{errors.confirmPassword.message}</p>
              )}
            </div>
          </div>

          <label className="flex items-start gap-2 text-xs text-[#5e464c]">
            <input type="checkbox" {...register("acceptedTerms")} className="mt-0.5 rounded accent-[#7a0d27]" />
            <span>
              I accept the Terms &amp; Conditions and understand MyPrepMaster is an independent
              preparation platform that does not guarantee selection.
            </span>
          </label>
          {errors.acceptedTerms && (
            <p className="text-xs text-rose-600">{errors.acceptedTerms.message}</p>
          )}

          <button
            disabled={isSubmitting}
            type="submit"
            className="w-full bg-[#7a0d27] hover:bg-[#5e091e] disabled:opacity-60 text-white font-semibold py-2.5 rounded-xl text-sm transition-colors"
          >
            {isSubmitting
              ? "Sending Verification OTP..."
              : `Continue with ${PLAN_OPTIONS.find((p) => p.code === selectedPlan)?.name} Plan`}
          </button>
        </form>

        <p className="text-center text-xs text-[#6e5a60]">
          Already have an account?{" "}
          <Link
            href={`/login?plan=${selectedPlan}`}
            className="text-[#7a0d27] font-semibold hover:underline"
          >
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm">Loading registration...</div>}>
      <RegisterInner />
    </Suspense>
  );
}
