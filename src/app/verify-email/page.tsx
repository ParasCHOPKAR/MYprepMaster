"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

function VerifyEmailInner() {
  const params = useSearchParams();
  const router = useRouter();
  const [email, setEmail] = useState(params.get("email") || "");
  const [otp, setOtp] = useState(params.get("devOtp") || "");
  const [devOtp, setDevOtp] = useState(params.get("devOtp") || "");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [cooldown, setCooldown] = useState(0);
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
    router.push("/onboarding");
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
    setInfo("New 6-digit OTP generated.");
    if (data.devOtpPreview) {
      setDevOtp(data.devOtpPreview);
      setOtp(data.devOtpPreview);
    }
  }

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-sm p-8 space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Verify Email OTP</h1>
          <p className="text-xs text-slate-600 mt-1">
            Enter the 6-digit verification code sent to your email address.
          </p>
        </div>

        {devOtp && (
          <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 text-xs text-blue-800">
            <strong>Dev Mode OTP Preview:</strong> <code className="font-mono font-bold">{devOtp}</code>
            <div className="text-[11px] mt-0.5 text-blue-700">
              (In production, configure EMAIL_API_KEY to dispatch via SMTP/Resend.)
            </div>
          </div>
        )}

        {error && (
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
            {error}
          </div>
        )}
        {info && (
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">
            {info}
          </div>
        )}

        <form onSubmit={handleVerify} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">6-Digit OTP</label>
            <input
              type="text"
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              required
              placeholder="123456"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono tracking-widest"
            />
          </div>

          <button
            disabled={loading}
            type="submit"
            className="w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2.5 rounded-xl text-sm"
          >
            {loading ? "Verifying..." : "Verify & Continue to Onboarding"}
          </button>
        </form>

        <div className="flex items-center justify-between text-xs">
          <button
            type="button"
            disabled={cooldown > 0}
            onClick={handleResend}
            className="text-blue-700 font-semibold hover:underline disabled:text-slate-400"
          >
            {cooldown > 0 ? `Resend OTP in ${cooldown}s` : "Resend OTP"}
          </button>
          <Link href="/login" className="text-slate-600 hover:underline">
            Back to Login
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
