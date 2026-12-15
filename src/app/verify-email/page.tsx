"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { useAppStore } from "@/stores/app-store";

function VerifyEmailInner() {
  const params = useSearchParams();
  const router = useRouter();
  const { setUser, setLang } = useAppStore();
  const [email, setEmail] = useState(params.get("email") || "");
  const [otp, setOtp] = useState(params.get("devOtp") || "");
  const [devOtp, setDevOtp] = useState(params.get("devOtp") || "");
  const emailSent = params.get("sent") === "1";
  const [error, setError] = useState("");
  const [info, setInfo] = useState(
    emailSent
      ? "We sent a 6-digit verification code to your email inbox. Also check Spam or Promotions if not seen within 1 minute."
      : ""
  );
  const [cooldown, setCooldown] = useState(emailSent ? 60 : 0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const res = await fetch("/api/auth/verify-otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, otp, purpose: "verify_email" }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(data.error || "OTP verification failed");
      return;
    }
    if (data.user) {
      setUser(data.user);
      setLang(data.user.preferredLanguage || "BOTH", { persistUser: false });
    }
    const onboardingDone = Boolean(data.onboardingCompleted ?? data.hasGoal);
    router.push(onboardingDone ? "/dashboard" : "/onboarding");
    router.refresh();
  }

  async function handleResend() {
    setError("");
    setInfo("");
    const res = await fetch("/api/auth/resend-otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, purpose: "verify_email" }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not resend OTP");
      return;
    }
    setCooldown(60);
    setInfo(
      data.emailSent
        ? `New 6-digit verification code sent to ${email}. Check Inbox or Spam folder.`
        : "New 6-digit OTP generated."
    );
    if (data.devOtpPreview) {
      setDevOtp(data.devOtpPreview);
      setOtp(data.devOtpPreview);
    }
  }

  return (
    <div className="min-h-screen bg-[#faf6f2] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl border border-[#eadcdf] shadow-sm p-8 space-y-5">
        <div className="text-center space-y-2">
          <Link href="/" className="inline-flex justify-center">
            <BrandLogo variant="full" />
          </Link>
          <h1 className="text-2xl font-bold text-[#1f1216] pt-2">Verify Your Email</h1>
          <p className="text-xs text-[#6e5a60]">
            Enter the 6-digit verification code sent to your registered email address to activate your account.
          </p>
        </div>

        {devOtp && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
            <strong>Development Preview OTP:</strong>{" "}
            <code className="font-mono font-bold">{devOtp}</code>
            <div className="text-[11px] mt-0.5 text-amber-800">
              Preview mode is active in non-production without a mail provider key.
            </div>
          </div>
        )}

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
            {error}
          </div>
        )}
        {info && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium">
            {info}
          </div>
        )}

        <form onSubmit={handleVerify} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#3b2329] mb-1">Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#e3cfd4] text-sm focus:outline-none focus:ring-2 focus:ring-[#7a0d27]/20 focus:border-[#7a0d27]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3b2329] mb-1">6-Digit OTP</label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
              required
              placeholder="123456"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#e3cfd4] text-sm font-mono tracking-widest focus:outline-none focus:ring-2 focus:ring-[#7a0d27]/20 focus:border-[#7a0d27]"
            />
          </div>

          <button
            disabled={loading}
            type="submit"
            className="w-full bg-[#7a0d27] hover:bg-[#5e091e] disabled:opacity-60 text-white font-semibold py-2.5 rounded-xl text-sm transition-colors"
          >
            {loading ? "Verifying..." : "Verify & Continue to Routine Setup"}
          </button>
        </form>

        <div className="flex items-center justify-between text-xs pt-1">
          <button
            type="button"
            disabled={cooldown > 0}
            onClick={handleResend}
            className="text-[#7a0d27] font-semibold hover:underline disabled:text-slate-400"
          >
            {cooldown > 0 ? `Resend OTP in ${cooldown}s` : "Resend OTP"}
          </button>
          <Link href="/login" className="text-[#6e5a60] hover:underline">
            Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm">Loading verification...</div>}>
      <VerifyEmailInner />
    </Suspense>
  );
}
