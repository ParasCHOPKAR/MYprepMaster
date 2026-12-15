"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { useAppStore } from "@/stores/app-store";

const ALLOW_DEMO_QUICK_ACCOUNTS =
  process.env.NODE_ENV !== "production" ||
  process.env.NEXT_PUBLIC_ENABLE_DEMO_LOGIN === "true";

const STUDENT_PLAN_DEMOS = [
  { plan: "FREE", label: "Student — Free (₹0)", email: "free@mpscmaster.in", pass: "Student@123" },
  { plan: "STARTER", label: "Student — Starter (₹99)", email: "starter@mpscmaster.in", pass: "Student@123" },
  { plan: "AI_COACH", label: "Student — AI Coach (₹199)", email: "coach@mpscmaster.in", pass: "Student@123" },
  { plan: "PRO", label: "Student — Pro (₹299)", email: "student@mpscmaster.in", pass: "Student@123" },
];

const STAFF_DEMOS = [
  { label: "Super Admin", email: "admin@mpscmaster.in", pass: "Admin@123", dest: "/admin" },
  { label: "Content Editor", email: "editor@mpscmaster.in", pass: "Editor@123", dest: "/admin/syllabus" },
  { label: "AI Reviewer", email: "reviewer@mpscmaster.in", pass: "Reviewer@123", dest: "/admin/ai-review" },
];

function LoginInner() {
  const router = useRouter();
  const params = useSearchParams();
  const highlightedPlan = params.get("plan") || "";
  const { setUser, setActivePlan, setUnreadNotifications } = useAppStore();

  const [mode, setMode] = useState<"PASSWORD" | "OTP">("PASSWORD");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otpChannel, setOtpChannel] = useState<"EMAIL" | "PHONE">("EMAIL");
  const [otpIdentifier, setOtpIdentifier] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpInfo, setOtpInfo] = useState("");
  const [otpCooldown, setOtpCooldown] = useState(0);
  const [devOtpPreview, setDevOtpPreview] = useState("");
  const [showDemoAccounts, setShowDemoAccounts] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (otpCooldown <= 0) return;
    const t = setTimeout(() => setOtpCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [otpCooldown]);

  async function doLogin(targetEmail: string, targetPass: string, preferredDest?: string) {
    setError("");
    setLoading(true);
    setUser(null);
    setActivePlan(null);
    setUnreadNotifications(0);
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: targetEmail, password: targetPass }),
    });
    const data = await res.json();
    setLoading(false);

    if (!res.ok) {
      if (data.requiresVerification) {
        router.push(`/verify-email?email=${encodeURIComponent(targetEmail)}`);
        return;
      }
      setError(data.error || "Invalid login credentials");
      return;
    }

    if (data.user) setUser(data.user);

    if (preferredDest) {
      router.push(preferredDest);
      router.refresh();
      return;
    }

    if (data.user?.role !== "student") {
      router.push("/admin");
    } else if (!data.hasGoal) {
      router.push("/onboarding");
    } else {
      router.push("/dashboard");
    }
    router.refresh();
  }

  async function requestOtp(e?: React.FormEvent) {
    if (e) e.preventDefault();
    setError("");
    setOtpInfo("");
    setLoading(true);
    const res = await fetch("/api/auth/otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "request",
        channel: otpChannel,
        identifier: otpIdentifier,
      }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(data.error || "Could not send OTP");
      return;
    }
    setOtpSent(true);
    setOtpCooldown(60);
    setOtpInfo(data.message || "6-digit OTP sent to your registered email inbox.");
    setDevOtpPreview(data.devOtpPreview || "");
  }

  async function verifyOtpLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    setUser(null);
    setActivePlan(null);
    setUnreadNotifications(0);
    const res = await fetch("/api/auth/otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "verify",
        channel: otpChannel,
        identifier: otpIdentifier,
        otp: otpCode,
      }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(data.error || "OTP verification failed");
      return;
    }
    if (data.user) setUser(data.user);
    if (data.user?.role !== "student") {
      router.push("/admin");
    } else if (!data.hasGoal) {
      router.push("/onboarding");
    } else {
      router.push("/dashboard");
    }
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-[#faf6f2] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl border border-[#eadcdf] shadow-sm p-8 space-y-6">
        <div className="text-center">
          <Link href="/" className="inline-flex justify-center">
            <BrandLogo variant="full" />
          </Link>
          <h1 className="text-2xl font-bold text-[#1f1216] mt-4">Welcome Back</h1>
          <p className="text-xs text-[#6e5a60] mt-1">
            Sign in with password or Email/Phone OTP.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => {
              setMode("PASSWORD");
              setError("");
            }}
            className={`py-2 rounded-lg text-xs font-semibold ${
              mode === "PASSWORD" ? "bg-white shadow-sm text-slate-900" : "text-slate-600"
            }`}
          >
            Password Login
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("OTP");
              setError("");
            }}
            className={`py-2 rounded-lg text-xs font-semibold ${
              mode === "OTP" ? "bg-white shadow-sm text-slate-900" : "text-slate-600"
            }`}
          >
            Phone / Email OTP
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
            {error}
          </div>
        )}

        {mode === "PASSWORD" ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              doLogin(email, password);
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="student@mpscmaster.in"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#e3cfd4] text-sm focus:outline-none focus:ring-2 focus:ring-[#7a0d27]/20 focus:border-[#7a0d27]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-[#3b2329]">Password</label>
                <Link href="/forgot-password" className="text-xs text-[#7a0d27] font-semibold hover:underline">
                  Forgot password?
                </Link>
              </div>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#e3cfd4] text-sm focus:outline-none focus:ring-2 focus:ring-[#7a0d27]/20 focus:border-[#7a0d27]"
              />
            </div>

            <button
              disabled={loading}
              type="submit"
              className="w-full bg-[#7a0d27] hover:bg-[#5e091e] disabled:opacity-60 text-white font-semibold py-2.5 rounded-xl text-sm transition-colors"
            >
              {loading ? "Signing In..." : "Sign In"}
            </button>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="flex gap-2">
              {(["EMAIL", "PHONE"] as const).map((ch) => (
                <button
                  key={ch}
                  type="button"
                  onClick={() => {
                    setOtpChannel(ch);
                    setOtpSent(false);
                    setOtpIdentifier("");
                  }}
                  className={`flex-1 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                    otpChannel === ch
                      ? "bg-[#fdf2f4] border-[#7a0d27] text-[#7a0d27]"
                      : "border-[#e3cfd4] text-[#5e464c] hover:bg-[#faf6f2]"
                  }`}
                >
                  {ch === "EMAIL" ? "Email OTP" : "Phone OTP"}
                </button>
              ))}
            </div>

            <form onSubmit={otpSent ? verifyOtpLogin : requestOtp} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {otpChannel === "EMAIL" ? "Registered Email" : "Registered Phone"}
                </label>
                <input
                  type={otpChannel === "EMAIL" ? "email" : "tel"}
                  value={otpIdentifier}
                  onChange={(e) => setOtpIdentifier(e.target.value)}
                  required
                  placeholder={
                    otpChannel === "EMAIL" ? "student@mpscmaster.in" : "+91 98220 00001"
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              {otpInfo && (
                <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
                  {otpInfo}
                </div>
              )}

              {devOtpPreview && (
                <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
                  Local Dev OTP Preview: <span className="font-bold">{devOtpPreview}</span>
                </div>
              )}

              {otpSent && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold text-slate-700">
                      6-Digit OTP
                    </label>
                    <button
                      type="button"
                      disabled={otpCooldown > 0 || loading}
                      onClick={() => requestOtp()}
                      className="text-[11px] font-semibold text-[#7a0d27] hover:underline disabled:text-slate-400"
                    >
                      {otpCooldown > 0 ? `Resend in ${otpCooldown}s` : "Resend OTP"}
                    </button>
                  </div>
                  <input
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    maxLength={6}
                    required
                    placeholder="123456"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono tracking-widest"
                  />
                </div>
              )}

              <button
                disabled={loading}
                type="submit"
                className="w-full bg-[#7a0d27] hover:bg-[#5e091e] disabled:opacity-60 text-white font-semibold py-2.5 rounded-xl text-sm"
              >
                {loading ? "Processing..." : otpSent ? "Verify & Sign In" : "Send 6-Digit OTP"}
              </button>
            </form>
          </div>
        )}

        {ALLOW_DEMO_QUICK_ACCOUNTS && (
          <div className="border-t border-slate-200 pt-4 space-y-3">
            <button
              type="button"
              onClick={() => setShowDemoAccounts((v) => !v)}
              className="w-full text-[11px] font-bold uppercase tracking-wider text-slate-500 hover:text-[#7a0d27] text-center py-1 transition"
            >
              {showDemoAccounts ? "Hide Demo Quick Accounts ▲" : "Try Demo Student / Admin Accounts ▾"}
            </button>

            {showDemoAccounts && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  {STUDENT_PLAN_DEMOS.map((acc) => (
                    <button
                      key={acc.email}
                      type="button"
                      disabled={loading}
                      onClick={() => doLogin(acc.email, acc.pass, "/dashboard")}
                      className={`px-3 py-2 rounded-xl border text-left transition-colors ${
                        highlightedPlan === acc.plan
                          ? "border-[#7a0d27] bg-[#fdf2f4] ring-1 ring-[#7a0d27]"
                          : "border-[#eadcdf] bg-[#faf6f2] hover:bg-[#fdf2f4] hover:border-[#cda3ae]"
                      }`}
                    >
                      <div className="text-xs font-semibold text-[#1f1216]">{acc.label}</div>
                      <div className="text-[11px] text-[#6e5a60] truncate">{acc.email}</div>
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  {STAFF_DEMOS.map((acc) => (
                    <button
                      key={acc.email}
                      type="button"
                      disabled={loading}
                      onClick={() => doLogin(acc.email, acc.pass, acc.dest)}
                      className="px-2.5 py-1.5 rounded-xl border border-[#eadcdf] bg-white hover:bg-[#faf6f2] text-left transition-colors"
                    >
                      <div className="text-[11px] font-semibold text-[#3b2329] truncate">{acc.label}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        <p className="text-center text-xs text-[#6e5a60]">
          New aspirant?{" "}
          <Link
            href={highlightedPlan ? `/register?plan=${highlightedPlan}` : "/register"}
            className="text-[#7a0d27] font-semibold hover:underline"
          >
            Register with Email OTP
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm">Loading sign in...</div>}>
      <LoginInner />
    </Suspense>
  );
}
