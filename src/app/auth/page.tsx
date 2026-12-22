"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Crown,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { PublicHeaderNav } from "@/components/layout/PublicHeaderNav";
import { normalizePlanCode } from "@/lib/permissions/entitlements";
import { useAppStore, type ClientUser } from "@/stores/app-store";

type AuthStep = "EMAIL" | "LOGIN" | "REGISTER" | "VERIFY_OTP" | "FORGOT";
type LoginTab = "PASSWORD" | "OTP";
type ValidPlan = "FREE" | "STARTER" | "AI_COACH" | "PRO";

const ALLOW_DEMO_QUICK_ACCOUNTS =
  process.env.NODE_ENV !== "production" ||
  process.env.NEXT_PUBLIC_ENABLE_DEMO_LOGIN === "true";

const PLAN_OPTIONS = [
  {
    code: "FREE" as const,
    name: "Free",
    price: "₹0",
    annualLabel: "Free forever",
    limits: "15 Qs/day • 5 AI/mo",
    desc: "Syllabus, basic planner, 15 Qs/day & sample tests",
    features: [
      "Group B & C multi-exam syllabus explorer",
      "Basic personalised study planner & streak tracker",
      "Selected sample PYQs & mock tests",
    ],
  },
  {
    code: "STARTER" as const,
    name: "Starter",
    price: "₹99/mo",
    annualLabel: "₹999/year",
    limits: "100 Qs/day • 25 AI/mo",
    desc: "Full planner, adaptive recovery & spaced revision",
    features: [
      "Full weekly routine & adaptive recovery planner",
      "1/3/7/15/30/60-day Spaced Repetition & Flashcards",
      "Offline notes & 100 daily practice MCQs (EN + MR)",
    ],
  },
  {
    code: "AI_COACH" as const,
    name: "AI Coach",
    price: "₹199/mo",
    annualLabel: "₹1,799/year",
    limits: "250 Qs/day • 150 AI/mo",
    desc: "Starter + Grounded AI Tutor, Quiz Gen & Memory",
    features: [
      "Everything in Starter included",
      "Bilingual AI Tutor grounded in MPSC notes",
      "AI Notes Summariser, Flashcard Gen & Plan Coach",
    ],
  },
  {
    code: "PRO" as const,
    name: "Pro",
    price: "₹299/mo",
    annualLabel: "₹1,999/year",
    limits: "1,000 Qs/day • 500 AI/mo",
    desc: "All mocks, PYQs, Readiness & Mains evaluation",
    features: [
      "Everything in AI Coach included",
      "Unlimited Prelims & post-specific Mains mocks",
      "Complete PYQ archive, Readiness & Mains rubric feedback",
    ],
  },
] as const;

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

function parsePlanParam(raw: string | null): ValidPlan {
  if (raw === "STARTER" || raw === "AI_COACH" || raw === "PRO" || raw === "FREE") return raw;
  return "FREE";
}

function resolveSafeNextUrl(rawNext: string | null): string | null {
  if (!rawNext) return null;
  if (
    !rawNext.startsWith("/") ||
    rawNext.startsWith("//") ||
    rawNext.startsWith("/auth") ||
    rawNext.startsWith("/login") ||
    rawNext.startsWith("/register")
  ) {
    return null;
  }
  return rawNext;
}

function getNextDestinationLabel(rawNext: string | null): string | null {
  if (!rawNext) return null;
  if (rawNext.startsWith("/tests")) return "Mock Tests & Examination Engine";
  if (rawNext.startsWith("/my-plan")) return "My Study Plan";
  if (rawNext.startsWith("/today")) return "Today's Study Checklist";
  if (rawNext.startsWith("/ai-tutor") || rawNext.startsWith("/ai-coach")) return "AI Study Coach";
  if (rawNext.startsWith("/onboarding")) return "Routine & Study Plan Setup";
  if (rawNext.startsWith("/subscription")) return "Subscription & Billing";
  if (rawNext.startsWith("/syllabus")) return "Interactive Syllabus";
  if (rawNext.startsWith("/admin")) return "Admin Console";
  if (rawNext.startsWith("/dashboard")) return "Student Dashboard";
  return "your requested workspace page";
}

function UnifiedAuthInner() {
  const router = useRouter();
  const params = useSearchParams();
  const initialPlan = parsePlanParam(params.get("plan"));
  const billingParam = params.get("billing")?.toUpperCase() === "ANNUAL" ? "ANNUAL" : "MONTHLY";
  const hasCheckoutIntent = params.get("checkout") === "1" || Boolean(params.get("plan"));
  const initialEmail = params.get("email")?.trim() || "";
  const initialMode = params.get("mode");
  const nextParam = resolveSafeNextUrl(params.get("next"));

  const { setUser, setLang, setActivePlan, setUnreadNotifications } = useAppStore();

  const [step, setStep] = useState<AuthStep>(() => {
    if (initialMode === "forgot") return "FORGOT";
    if (initialMode === "verify" && initialEmail) return "VERIFY_OTP";
    return "EMAIL";
  });
  const [loginTab, setLoginTab] = useState<LoginTab>("PASSWORD");

  // Core shared identity state
  const [email, setEmail] = useState(initialEmail);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);
  const [devOtpPreview, setDevOtpPreview] = useState("");

  // Existing account login state
  const [password, setPassword] = useState("");
  const [loginOtpCode, setLoginOtpCode] = useState("");
  const [loginOtpSent, setLoginOtpSent] = useState(false);
  const [loginOtpCooldown, setLoginOtpCooldown] = useState(0);

  // New user registration & upgrade checkout selection state
  const [selectedPlan, setSelectedPlan] = useState<ValidPlan>(initialPlan);
  const [selectedBilling, setSelectedBilling] = useState<"MONTHLY" | "ANNUAL">(billingParam);
  const [checkoutSelected, setCheckoutSelected] = useState<boolean>(hasCheckoutIntent);
  const [fullName, setFullName] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  // Registration email verification OTP state
  const [verifyOtpCode, setVerifyOtpCode] = useState(params.get("devOtp") || "");
  const [verifyCooldown, setVerifyCooldown] = useState(0);

  // Forgot-password state
  const [forgotSent, setForgotSent] = useState(false);
  const [forgotOtp, setForgotOtp] = useState("");
  const [forgotNewPassword, setForgotNewPassword] = useState("");
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState("");
  const [forgotCooldown, setForgotCooldown] = useState(0);

  const [showDemoAccounts, setShowDemoAccounts] = useState(false);
  const [serverDemoMode, setServerDemoMode] = useState(false);
  const [alreadySignedInUser, setAlreadySignedInUser] = useState<ClientUser | null>(null);
  const [alreadyDoneOnboarding, setAlreadyDoneOnboarding] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/v1/health", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && d) setServerDemoMode(Boolean(d.demoMode));
      })
      .catch(() => {});

    if (params.get("switch") !== "1") {
      fetch("/api/users/me", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (!active || !d?.user) return;
          const u: ClientUser = d.user;
          setAlreadySignedInUser(u);
          setAlreadyDoneOnboarding(Boolean(d.onboardingCompleted));
          setUser(u);
          setActivePlan(d.activePlan ?? null);
          const reqPaidPlan = parsePlanParam(params.get("plan"));
          if (
            u.role === "student" &&
            reqPaidPlan !== "FREE" &&
            params.get("checkout") === "1" &&
            normalizePlanCode(u.planCode) !== reqPaidPlan
          ) {
            router.replace(`/subscription?upgrade=${reqPaidPlan}&billing=${billingParam}&checkout=1`);
          }
        })
        .catch(() => {});
    }

    return () => {
      active = false;
    };
  }, [billingParam, params, router, setActivePlan, setUser]);

  useEffect(() => {
    if (loginOtpCooldown <= 0 && verifyCooldown <= 0 && forgotCooldown <= 0) return;
    const t = setTimeout(() => {
      setLoginOtpCooldown((c) => Math.max(0, c - 1));
      setVerifyCooldown((c) => Math.max(0, c - 1));
      setForgotCooldown((c) => Math.max(0, c - 1));
    }, 1000);
    return () => clearTimeout(t);
  }, [loginOtpCooldown, verifyCooldown, forgotCooldown]);

  function clearFeedback() {
    setError("");
    setInfo("");
  }

  function choosePlan(code: ValidPlan) {
    setSelectedPlan(code);
    setCheckoutSelected(code !== "FREE");
  }

  function finishAuthenticatedRedirect(
    data: {
      user?: ClientUser;
      onboardingCompleted?: boolean;
      hasGoal?: boolean;
      intendedPlan?: string;
    },
    preferredDest?: string
  ) {
    if (data.user) {
      setUser(data.user);
      setLang(data.user.preferredLanguage || "BOTH", { persistUser: false });
    }

    if (preferredDest) {
      router.push(preferredDest);
      router.refresh();
      return;
    }

    if (data.user?.role !== "student") {
      router.push("/admin");
      router.refresh();
      return;
    }

    const doneOnboarding = Boolean(data.onboardingCompleted ?? data.hasGoal);
    const candidatePaidPlan = parsePlanParam(
      data.intendedPlan || (checkoutSelected || hasCheckoutIntent ? selectedPlan : null)
    );
    const activeNormPlan = normalizePlanCode(data.user?.planCode);

    if (candidatePaidPlan !== "FREE" && activeNormPlan !== candidatePaidPlan) {
      const afterSuffix = !doneOnboarding ? "&after=onboarding" : "";
      router.push(
        `/subscription?upgrade=${candidatePaidPlan}&billing=${selectedBilling}&checkout=1${afterSuffix}`
      );
      router.refresh();
      return;
    }

    if (nextParam && nextParam.startsWith("/onboarding")) {
      router.push(nextParam);
      router.refresh();
      return;
    }

    if (!doneOnboarding) {
      router.push("/onboarding");
    } else {
      router.push(nextParam || "/dashboard");
    }
    router.refresh();
  }

  async function handleSignOutSwitch() {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    setUser(null);
    setActivePlan(null);
    setUnreadNotifications(0);
    setAlreadySignedInUser(null);
  }

  function switchEmail() {
    clearFeedback();
    setStep("EMAIL");
    setPassword("");
    setLoginOtpCode("");
    setLoginOtpSent(false);
    setVerifyOtpCode("");
    setForgotSent(false);
    setForgotOtp("");
    setDevOtpPreview("");
  }

  // Step 1: Identify whether email belongs to an existing verified account or a new user
  async function handleEmailContinue(e: React.FormEvent) {
    e.preventDefault();
    clearFeedback();
    const normalized = email.trim().toLowerCase();
    if (!normalized) return;

    setLoading(true);
    try {
      const res = await fetch("/api/auth/check-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: normalized }),
      });
      const data = await res.json();
      setLoading(false);

      if (!res.ok) {
        setError(data.error || "Please enter a valid email address");
        return;
      }

      setEmail(normalized);
      setDevOtpPreview("");
      if (data.mode === "login") {
        setLoginTab("PASSWORD");
        setStep("LOGIN");
      } else {
        setStep("REGISTER");
      }
    } catch {
      setLoading(false);
      setError("Network error while checking email. Please try again.");
    }
  }

  // Step 2A: Password login
  async function handlePasswordLogin(
    targetEmail: string,
    targetPassword: string,
    preferredDest?: string
  ) {
    clearFeedback();
    setLoading(true);
    setUser(null);
    setActivePlan(null);
    setUnreadNotifications(0);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail, password: targetPassword }),
      });
      const data = await res.json();
      setLoading(false);

      if (!res.ok) {
        if (data.requiresVerification) {
          setEmail(targetEmail);
          setStep("REGISTER");
          setError("Please verify your email to finish creating your account.");
          return;
        }
        setError(data.error || "Invalid email or password");
        return;
      }

      finishAuthenticatedRedirect(data, preferredDest);
    } catch {
      setLoading(false);
      setError("Sign in failed. Please try again.");
    }
  }

  // Step 2B: Email OTP login (request + verify)
  async function handleRequestLoginOtp(e?: React.FormEvent) {
    if (e) e.preventDefault();
    clearFeedback();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "request", email }),
      });
      const data = await res.json();
      setLoading(false);

      if (!res.ok) {
        setError(data.error || "Could not send login OTP");
        return;
      }

      setLoginOtpSent(true);
      setLoginOtpCooldown(60);
      setInfo(data.message || `6-digit sign-in OTP sent to ${email}.`);
      setDevOtpPreview(data.devOtpPreview || "");
      if (data.devOtpPreview) setLoginOtpCode(data.devOtpPreview);
    } catch {
      setLoading(false);
      setError("Could not send login OTP");
    }
  }

  async function handleVerifyLoginOtp(e: React.FormEvent) {
    e.preventDefault();
    clearFeedback();
    setLoading(true);
    setUser(null);
    setActivePlan(null);
    setUnreadNotifications(0);

    try {
      const res = await fetch("/api/auth/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "verify", email, otp: loginOtpCode }),
      });
      const data = await res.json();
      setLoading(false);

      if (!res.ok) {
        setError(data.error || "OTP verification failed");
        return;
      }

      finishAuthenticatedRedirect(data);
    } catch {
      setLoading(false);
      setError("OTP sign-in failed");
    }
  }

  // Step 3: Submit New User Registration -> sends 6-digit Email OTP (account created ONLY after verify)
  async function handleRegisterSubmit(e: React.FormEvent) {
    e.preventDefault();
    clearFeedback();

    if (regPassword !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    if (!acceptedTerms) {
      setError("You must accept Terms and Conditions");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email,
          password: regPassword,
          confirmPassword,
          planCode: selectedPlan,
          acceptedTerms: true,
        }),
      });
      const data = await res.json();
      setLoading(false);

      if (!res.ok) {
        setError(data.error || "Registration failed");
        if (data.canRetryResend) {
          setStep("VERIFY_OTP");
        }
        return;
      }

      setVerifyCooldown(data.emailSent ? 60 : 0);
      setInfo(
        data.message ||
          `We sent a 6-digit verification code to ${email}. Check Inbox or Spam folder.`
      );
      setDevOtpPreview(data.devOtpPreview || "");
      setVerifyOtpCode(data.devOtpPreview || "");
      setStep("VERIFY_OTP");
    } catch {
      setLoading(false);
      setError("Registration failed. Please try again.");
    }
  }

  // Step 3B: Verify Email OTP -> activates/creates user in MongoDB -> redirect to /onboarding
  async function handleVerifySignupOtp(e: React.FormEvent) {
    e.preventDefault();
    clearFeedback();
    setLoading(true);

    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp: verifyOtpCode, purpose: "verify_email" }),
      });
      const data = await res.json();
      setLoading(false);

      if (!res.ok) {
        setError(data.error || "OTP verification failed");
        return;
      }

      finishAuthenticatedRedirect(data);
    } catch {
      setLoading(false);
      setError("Verification failed. Please try again.");
    }
  }

  async function handleResendSignupOtp() {
    clearFeedback();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/resend-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, purpose: "verify_email" }),
      });
      const data = await res.json();
      setLoading(false);

      if (!res.ok) {
        setError(data.error || "Could not resend OTP");
        return;
      }

      setVerifyCooldown(60);
      setInfo(
        data.emailSent
          ? `New 6-digit verification code sent to ${email}.`
          : "New 6-digit verification code generated."
      );
      if (data.devOtpPreview) {
        setDevOtpPreview(data.devOtpPreview);
        setVerifyOtpCode(data.devOtpPreview);
      }
    } catch {
      setLoading(false);
      setError("Could not resend OTP");
    }
  }

  // Step 5: Forgot Password & Reset on /auth
  async function handleRequestResetOtp(e?: React.FormEvent) {
    if (e) e.preventDefault();
    clearFeedback();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      setLoading(false);

      if (!res.ok) {
        setError(data.error || "Could not send reset code");
        return;
      }

      setForgotSent(true);
      setForgotCooldown(60);
      setInfo(data.message || "If an account exists for that email, a 6-digit reset OTP was sent.");
      if (data.devOtpPreview) {
        setDevOtpPreview(data.devOtpPreview);
        setForgotOtp(data.devOtpPreview);
      }
    } catch {
      setLoading(false);
      setError("Failed to request password reset");
    }
  }

  async function handleSubmitResetPassword(e: React.FormEvent) {
    e.preventDefault();
    clearFeedback();

    if (forgotNewPassword !== forgotConfirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          otp: forgotOtp,
          newPassword: forgotNewPassword,
        }),
      });
      const data = await res.json();
      setLoading(false);

      if (!res.ok) {
        setError(data.error || "Password reset failed");
        return;
      }

      setForgotSent(false);
      setForgotOtp("");
      setForgotNewPassword("");
      setForgotConfirmPassword("");
      setDevOtpPreview("");
      setPassword("");
      setLoginTab("PASSWORD");
      setStep("LOGIN");
      setInfo(data.message || "Password updated successfully. You may now sign in.");
    } catch {
      setLoading(false);
      setError("Password reset failed");
    }
  }

  const activePlanObj =
    PLAN_OPTIONS.find((p) => p.code === selectedPlan) || PLAN_OPTIONS[0];
  const activePriceLabel =
    selectedBilling === "ANNUAL" && activePlanObj.annualLabel !== "Free forever"
      ? activePlanObj.annualLabel
      : activePlanObj.price;

  return (
    <div className="min-h-screen flex flex-col bg-[#faf6f2]">
      <PublicHeaderNav activeNav="auth" />
      <main className="flex-1 py-6 sm:py-10 px-4 flex items-center justify-center">
      <div className="w-full max-w-5xl grid lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Unified Auth Flow */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#eadcdf] shadow-sm p-6 sm:p-7 space-y-5">
          <div className="text-center space-y-1.5">
            <Link href="/" className="inline-flex justify-center">
              <BrandLogo variant="full" />
            </Link>
            <h1 className="text-2xl font-bold text-[#1f1216] pt-2">
              {step === "EMAIL" && "Sign In or Get Started"}
              {step === "LOGIN" && "Welcome Back"}
              {step === "REGISTER" && "Create Your Student Account"}
              {step === "VERIFY_OTP" && "Verify Your Email"}
              {step === "FORGOT" && "Reset Your Password"}
            </h1>
            <p className="text-xs text-[#6e5a60]">
              {step === "EMAIL" &&
                "Enter your email address — existing users go to Sign In, and new users go straight to Registration."}
              {step === "LOGIN" &&
                "Sign in securely with your password or a 6-digit email OTP."}
              {step === "REGISTER" &&
                "Complete your details below and verify your email OTP to activate your account."}
              {step === "VERIFY_OTP" &&
                "Enter the 6-digit code sent to your email inbox to activate your account."}
              {step === "FORGOT" &&
                "Reset your password securely using a single-use 6-digit email OTP."}
            </p>
          </div>

        {/* Email indicator bar for steps beyond EMAIL */}
        {step !== "EMAIL" && email && (
          <div className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-[#faf6f2] border border-[#eadcdf] text-xs">
            <span className="flex items-center gap-2 font-semibold text-[#3b2329] truncate">
              <Mail className="w-3.5 h-3.5 text-[#7a0d27] shrink-0" />
              <span className="truncate">{email}</span>
            </span>
            <button
              type="button"
              onClick={switchEmail}
              className="text-[#7a0d27] font-bold hover:underline shrink-0 ml-2"
            >
              Change
            </button>
          </div>
        )}

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
            {error}
          </div>
        )}

        {info && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            <span>{info}</span>
          </div>
        )}

        {devOtpPreview && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
            <strong>Development Preview OTP:</strong>{" "}
            <code className="font-mono font-bold">{devOtpPreview}</code>
          </div>
        )}

        {alreadySignedInUser ? (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 space-y-1">
              <div className="font-extrabold text-sm">
                Signed in as {alreadySignedInUser.fullName}
              </div>
              <div className="text-emerald-800">
                {alreadySignedInUser.email} &bull;{" "}
                {alreadySignedInUser.role !== "student"
                  ? alreadySignedInUser.role.replace("_", " ").toUpperCase()
                  : `${normalizePlanCode(alreadySignedInUser.planCode).replace("_", " ")} Plan`}
              </div>
            </div>

            <Link
              href={
                nextParam ||
                (alreadySignedInUser.role !== "student"
                  ? "/admin"
                  : alreadyDoneOnboarding
                  ? "/dashboard"
                  : "/onboarding")
              }
              className="w-full bg-[#7a0d27] hover:bg-[#5e091e] text-white font-semibold py-2.5 px-4 rounded-xl text-sm transition-colors flex items-center justify-center"
            >
              {nextParam
                ? `Continue to ${getNextDestinationLabel(nextParam)}`
                : alreadySignedInUser.role !== "student"
                ? "Open Admin Console →"
                : alreadyDoneOnboarding
                ? "Open Student Dashboard →"
                : "Continue Routine Setup →"}
            </Link>

            {alreadySignedInUser.role === "student" &&
              selectedPlan !== "FREE" &&
              normalizePlanCode(alreadySignedInUser.planCode) !== selectedPlan && (
                <Link
                  href={`/subscription?upgrade=${selectedPlan}&billing=${selectedBilling}&checkout=1`}
                  className="w-full bg-[#e5b339] hover:bg-[#d49a24] text-[#2b1016] font-bold py-2.5 px-4 rounded-xl text-xs transition-colors flex items-center justify-center"
                >
                  Proceed to {activePlanObj.name} Checkout ({activePriceLabel}) →
                </Link>
              )}

            <button
              type="button"
              onClick={handleSignOutSwitch}
              className="w-full py-2.5 rounded-xl border border-[#e3cfd4] hover:bg-[#faf6f2] text-xs font-bold text-[#7a0d27] transition"
            >
              Sign Out &amp; Switch Account
            </button>
          </div>
        ) : (
        <>
        {nextParam && step === "EMAIL" && (
          <div className="p-2.5 rounded-xl bg-[#fdf2f4] border border-[#e7c5ce] text-[11px] text-[#611528] font-semibold">
            Sign in or create a free account to open{" "}
            <strong className="text-[#7a0d27]">{getNextDestinationLabel(nextParam)}</strong>.
          </div>
        )}

        {/* 1. INITIAL EMAIL CHECK */}
        {step === "EMAIL" && (
          <form onSubmit={handleEmailContinue} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#3b2329] mb-1">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoFocus
                placeholder="aspirant@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#e3cfd4] text-sm focus:outline-none focus:ring-2 focus:ring-[#7a0d27]/20 focus:border-[#7a0d27]"
              />
            </div>

            <button
              disabled={loading}
              type="submit"
              className="w-full bg-[#7a0d27] hover:bg-[#5e091e] disabled:opacity-60 text-white font-semibold py-2.5 rounded-xl text-sm transition-colors"
            >
              {loading ? "Checking..." : "Continue"}
            </button>

            <div className="p-3 rounded-xl bg-[#faf6f2] border border-[#eadcdf] text-[11px] text-[#4b2d35] flex items-center justify-between gap-2">
              <span>
                Selected Plan for New Signup:{" "}
                <strong className="text-[#7a0d27]">
                  {activePlanObj.name} ({activePlanObj.price})
                </strong>
              </span>
              <a href="#auth-plan-cards" className="text-[#7a0d27] font-bold hover:underline shrink-0">
                Change plan →
              </a>
            </div>

            <div className="flex items-center justify-center gap-4 text-[11px] text-[#6e5a60] pt-1">
              <span className="inline-flex items-center gap-1">
                <Lock className="w-3 h-3 text-[#7a0d27]" /> Password &amp; Email OTP
              </span>
              <span className="inline-flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-[#d49a24]" /> Saves to MongoDB
              </span>
            </div>
          </form>
        )}

        {/* 2. EXISTING USER LOGIN (Password OR Email OTP) */}
        {step === "LOGIN" && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setLoginTab("PASSWORD");
                  clearFeedback();
                }}
                className={`py-2 rounded-lg text-xs font-semibold transition ${
                  loginTab === "PASSWORD" ? "bg-white shadow-sm text-slate-900" : "text-slate-600"
                }`}
              >
                Password Login
              </button>
              <button
                type="button"
                onClick={() => {
                  setLoginTab("OTP");
                  clearFeedback();
                }}
                className={`py-2 rounded-lg text-xs font-semibold transition ${
                  loginTab === "OTP" ? "bg-white shadow-sm text-slate-900" : "text-slate-600"
                }`}
              >
                Email OTP Login
              </button>
            </div>

            {loginTab === "PASSWORD" ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handlePasswordLogin(email, password);
                }}
                className="space-y-4"
              >
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-[#3b2329]">Password</label>
                    <button
                      type="button"
                      onClick={() => {
                        clearFeedback();
                        setForgotSent(false);
                        setForgotOtp("");
                        setDevOtpPreview("");
                        setStep("FORGOT");
                      }}
                      className="text-xs text-[#7a0d27] font-semibold hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    autoFocus
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#e3cfd4] text-sm focus:outline-none focus:ring-2 focus:ring-[#7a0d27]/20 focus:border-[#7a0d27]"
                  />
                </div>

                {checkoutSelected && selectedPlan !== "FREE" && (
                  <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-950">
                    <strong>Upgrade Queued ({activePlanObj.name} • {activePriceLabel}):</strong>{" "}
                    Razorpay Checkout will open immediately after sign-in.
                  </div>
                )}

                <button
                  disabled={loading}
                  type="submit"
                  className="w-full bg-[#7a0d27] hover:bg-[#5e091e] disabled:opacity-60 text-white font-semibold py-2.5 rounded-xl text-sm transition-colors"
                >
                  {loading
                    ? "Signing In..."
                    : checkoutSelected && selectedPlan !== "FREE"
                    ? `Sign In & Proceed to Payment (${activePriceLabel})`
                    : "Sign In"}
                </button>
              </form>
            ) : (
              <form
                onSubmit={loginOtpSent ? handleVerifyLoginOtp : handleRequestLoginOtp}
                className="space-y-4"
              >
                {loginOtpSent && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-semibold text-slate-700">
                        6-Digit Email OTP
                      </label>
                      <button
                        type="button"
                        disabled={loginOtpCooldown > 0 || loading}
                        onClick={() => handleRequestLoginOtp()}
                        className="text-[11px] font-semibold text-[#7a0d27] hover:underline disabled:text-slate-400"
                      >
                        {loginOtpCooldown > 0 ? `Resend in ${loginOtpCooldown}s` : "Resend OTP"}
                      </button>
                    </div>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={loginOtpCode}
                      onChange={(e) =>
                        setLoginOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                      }
                      maxLength={6}
                      required
                      autoFocus
                      placeholder="123456"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#e3cfd4] text-sm font-mono tracking-widest focus:outline-none focus:ring-2 focus:ring-[#7a0d27]/20 focus:border-[#7a0d27]"
                    />
                  </div>
                )}

                <button
                  disabled={loading}
                  type="submit"
                  className="w-full bg-[#7a0d27] hover:bg-[#5e091e] disabled:opacity-60 text-white font-semibold py-2.5 rounded-xl text-sm transition-colors"
                >
                  {loading
                    ? "Processing..."
                    : loginOtpSent
                    ? "Verify OTP & Sign In"
                    : "Send 6-Digit Email OTP"}
                </button>
              </form>
            )}
          </div>
        )}

        {/* 3. NEW USER REGISTRATION */}
        {step === "REGISTER" && (
          <form onSubmit={handleRegisterSubmit} className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="block text-xs font-bold text-slate-700">Subscription Plan</label>
                <div className="inline-flex rounded-lg border border-[#eadcdf] bg-[#faf6f2] p-0.5 text-[10px] font-bold">
                  {(["MONTHLY", "ANNUAL"] as const).map((cycle) => (
                    <button
                      key={cycle}
                      type="button"
                      onClick={() => setSelectedBilling(cycle)}
                      className={`px-2 py-0.5 rounded-md ${
                        selectedBilling === cycle
                          ? "bg-[#7a0d27] text-white"
                          : "text-[#5d4249]"
                      }`}
                    >
                      {cycle === "MONTHLY" ? "Monthly" : "Annual"}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {PLAN_OPTIONS.map((p) => {
                  const active = selectedPlan === p.code;
                  const cardPrice =
                    selectedBilling === "ANNUAL" && p.annualLabel !== "Free forever"
                      ? p.annualLabel
                      : p.price;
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
                        <span className="text-xs font-bold text-[#7a0d27]">{cardPrice}</span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                        {p.desc}
                      </div>
                    </button>
                  );
                })}
              </div>
              {selectedPlan !== "FREE" && (
                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-950">
                  <strong>Next after Email OTP:</strong> Razorpay Checkout opens immediately for{" "}
                  <strong>{activePlanObj.name} ({activePriceLabel})</strong>. Accounts stay on Free until paid.
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3b2329] mb-1">Full Name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                minLength={2}
                autoFocus
                placeholder="e.g. Aarav Deshmukh"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#e3cfd4] text-sm focus:outline-none focus:ring-2 focus:ring-[#7a0d27]/20 focus:border-[#7a0d27]"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#3b2329] mb-1">
                  Password (min 8 chars)
                </label>
                <input
                  type="password"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  required
                  minLength={8}
                  placeholder="Min 8 chars"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#e3cfd4] text-sm focus:outline-none focus:ring-2 focus:ring-[#7a0d27]/20 focus:border-[#7a0d27]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3b2329] mb-1">
                  Confirm Password
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  minLength={8}
                  placeholder="Re-enter"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#e3cfd4] text-sm focus:outline-none focus:ring-2 focus:ring-[#7a0d27]/20 focus:border-[#7a0d27]"
                />
              </div>
            </div>

            <label className="flex items-start gap-2 text-xs text-[#5e464c]">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-0.5 rounded accent-[#7a0d27]"
              />
              <span>
                I accept the{" "}
                <Link href="/terms" className="underline text-[#7a0d27]">
                  Terms &amp; Conditions
                </Link>{" "}
                and understand MyPrepMaster is an independent preparation platform that does not
                guarantee selection.
              </span>
            </label>

            <button
              disabled={loading}
              type="submit"
              className="w-full bg-[#7a0d27] hover:bg-[#5e091e] disabled:opacity-60 text-white font-semibold py-2.5 rounded-xl text-sm transition-colors"
            >
              {loading
                ? "Sending Verification OTP..."
                : `Send Email OTP & Continue (${PLAN_OPTIONS.find((p) => p.code === selectedPlan)?.name} Plan)`}
            </button>
          </form>
        )}

        {/* 4. EMAIL OTP VERIFICATION FOR NEW REGISTRATION */}
        {step === "VERIFY_OTP" && (
          <form onSubmit={handleVerifySignupOtp} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#3b2329] mb-1">
                6-Digit Verification OTP
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={verifyOtpCode}
                onChange={(e) => setVerifyOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                required
                autoFocus
                placeholder="123456"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#e3cfd4] text-sm font-mono tracking-widest focus:outline-none focus:ring-2 focus:ring-[#7a0d27]/20 focus:border-[#7a0d27]"
              />
            </div>

            <button
              disabled={loading}
              type="submit"
              className="w-full bg-[#7a0d27] hover:bg-[#5e091e] disabled:opacity-60 text-white font-semibold py-2.5 rounded-xl text-sm transition-colors"
            >
              {loading
                ? "Verifying & Creating Account..."
                : selectedPlan !== "FREE"
                ? `Verify Email & Open Payment (${activePriceLabel}) →`
                : "Verify Email & Start Onboarding"}
            </button>

            <div className="flex items-center justify-between text-xs pt-1">
              <button
                type="button"
                disabled={verifyCooldown > 0 || loading}
                onClick={handleResendSignupOtp}
                className="text-[#7a0d27] font-semibold hover:underline disabled:text-slate-400"
              >
                {verifyCooldown > 0 ? `Resend OTP in ${verifyCooldown}s` : "Resend OTP"}
              </button>
              <button
                type="button"
                onClick={() => {
                  clearFeedback();
                  setStep("REGISTER");
                }}
                className="text-[#6e5a60] hover:underline inline-flex items-center gap-1"
              >
                <ArrowLeft className="w-3 h-3" /> Edit registration details
              </button>
            </div>
          </form>
        )}

        {/* 5. FORGOT PASSWORD ON SAME AUTH ROUTE */}
        {step === "FORGOT" && (
          <div className="space-y-4">
            {!forgotSent ? (
              <form onSubmit={handleRequestResetOtp} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#3b2329] mb-1">
                    Registered Email
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    placeholder="you@example.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#e3cfd4] text-sm focus:outline-none focus:ring-2 focus:ring-[#7a0d27]/20 focus:border-[#7a0d27]"
                  />
                </div>
                <button
                  disabled={loading}
                  type="submit"
                  className="w-full bg-[#7a0d27] hover:bg-[#5e091e] disabled:opacity-60 text-white font-semibold py-2.5 rounded-xl text-sm transition-colors"
                >
                  {loading ? "Sending Code..." : "Send 6-Digit Reset Code"}
                </button>
              </form>
            ) : (
              <form onSubmit={handleSubmitResetPassword} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#3b2329] mb-1">
                    6-Digit Reset OTP
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={forgotOtp}
                    onChange={(e) => setForgotOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    required
                    placeholder="123456"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#e3cfd4] text-sm font-mono tracking-widest"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3b2329] mb-1">
                    New Password
                  </label>
                  <input
                    type="password"
                    value={forgotNewPassword}
                    onChange={(e) => setForgotNewPassword(e.target.value)}
                    required
                    minLength={8}
                    placeholder="Min 8 characters"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#e3cfd4] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3b2329] mb-1">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    value={forgotConfirmPassword}
                    onChange={(e) => setForgotConfirmPassword(e.target.value)}
                    required
                    minLength={8}
                    placeholder="Re-enter password"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#e3cfd4] text-sm"
                  />
                </div>
                <button
                  disabled={loading}
                  type="submit"
                  className="w-full bg-[#7a0d27] hover:bg-[#5e091e] disabled:opacity-60 text-white font-semibold py-2.5 rounded-xl text-sm transition-colors"
                >
                  {loading ? "Updating..." : "Update Password"}
                </button>
                <div className="text-center">
                  <button
                    type="button"
                    disabled={forgotCooldown > 0 || loading}
                    onClick={() => handleRequestResetOtp()}
                    className="text-xs font-semibold text-[#7a0d27] hover:underline disabled:text-slate-400"
                  >
                    {forgotCooldown > 0 ? `Resend reset code in ${forgotCooldown}s` : "Resend Reset Code"}
                  </button>
                </div>
              </form>
            )}

            <div className="text-center text-xs">
              <button
                type="button"
                onClick={() => {
                  clearFeedback();
                  setStep(email ? "LOGIN" : "EMAIL");
                }}
                className="text-[#7a0d27] font-semibold hover:underline"
              >
                Back to Sign In
              </button>
            </div>
          </div>
        )}

        {/* Non-production Local-Only Demo Accounts Drawer (Hidden in MongoDB / Production) */}
        {ALLOW_DEMO_QUICK_ACCOUNTS && serverDemoMode && (step === "EMAIL" || step === "LOGIN") && (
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
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {STUDENT_PLAN_DEMOS.map((acc) => (
                    <button
                      key={acc.email}
                      type="button"
                      disabled={loading}
                      onClick={() => handlePasswordLogin(acc.email, acc.pass, "/dashboard")}
                      className={`px-3 py-2 rounded-xl border text-left transition-colors ${
                        selectedPlan === acc.plan
                          ? "border-[#7a0d27] bg-[#fdf2f4] ring-1 ring-[#7a0d27]"
                          : "border-[#eadcdf] bg-[#faf6f2] hover:bg-[#fdf2f4] hover:border-[#cda3ae]"
                      }`}
                    >
                      <div className="text-xs font-semibold text-[#1f1216]">{acc.label}</div>
                      <div className="text-[11px] text-[#6e5a60] truncate">{acc.email}</div>
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                  {STAFF_DEMOS.map((acc) => (
                    <button
                      key={acc.email}
                      type="button"
                      disabled={loading}
                      onClick={() => handlePasswordLogin(acc.email, acc.pass, acc.dest)}
                      className="px-2.5 py-1.5 rounded-xl border border-[#eadcdf] bg-white hover:bg-[#faf6f2] text-left transition-colors"
                    >
                      <div className="text-[11px] font-semibold text-[#3b2329] truncate">
                        {acc.label}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
        </>
        )}
        </div>

        {/* RIGHT COLUMN: All Subscription Plans, Registration Requirements & Platform Details */}
        <div id="auth-plan-cards" className="lg:col-span-7 space-y-4">
          <div className="bg-white rounded-2xl border border-[#eadcdf] shadow-sm p-4 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f0e4e7] pb-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#7a0d27]">
                  <Crown className="w-3.5 h-3.5 text-[#d49a24]" /> Plans &amp; Features Overview
                </div>
                <h2 className="text-lg font-extrabold text-[#1f1216] mt-0.5">
                  All Plans &amp; Included Preparation Features
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <div className="inline-flex rounded-lg border border-[#eadcdf] bg-[#faf6f2] p-0.5 text-[11px] font-bold">
                  {(["MONTHLY", "ANNUAL"] as const).map((cycle) => (
                    <button
                      key={cycle}
                      type="button"
                      onClick={() => setSelectedBilling(cycle)}
                      className={`px-2.5 py-1 rounded-md ${
                        selectedBilling === cycle
                          ? "bg-[#7a0d27] text-white"
                          : "text-[#5d4249]"
                      }`}
                    >
                      {cycle === "MONTHLY" ? "Monthly" : "Annual"}
                    </button>
                  ))}
                </div>
                <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#fdf2f4] border border-[#e7c5ce] text-[#7a0d27]">
                  Selected: {activePlanObj.name} ({activePriceLabel})
                </span>
              </div>
            </div>

            {step === "LOGIN" && (
              <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-950">
                {checkoutSelected && selectedPlan !== "FREE"
                  ? `Upgrade selected: ${activePlanObj.name} (${activePriceLabel}). Complete sign-in on the left to open Razorpay Checkout immediately.`
                  : "Signing in keeps your verified plan. Need to upgrade? Click Starter, AI Coach, or Pro below before clicking Sign In to go straight to Razorpay Checkout."}
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-3">
              {PLAN_OPTIONS.map((p) => {
                const isSelected = selectedPlan === p.code;
                const isPro = p.code === "PRO";
                return (
                  <button
                    key={p.code}
                    type="button"
                    onClick={() => choosePlan(p.code)}
                    className={`rounded-xl p-4 border text-left transition-all flex flex-col justify-between gap-3 ${
                      isSelected
                        ? "border-[#7a0d27] bg-[#fdf2f4] ring-1 ring-[#7a0d27] shadow-xs"
                        : isPro
                        ? "border-[#e5c2cb] bg-[#fffaf9] hover:border-[#7a0d27]"
                        : "border-[#eadcdf] bg-white hover:bg-[#faf6f2]"
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-extrabold text-[#1f1216]">{p.name}</span>
                        <span
                          className={`text-xs font-extrabold px-2 py-0.5 rounded-full ${
                            isSelected
                              ? "bg-[#7a0d27] text-white"
                              : "bg-[#faf6f2] text-[#7a0d27] border border-[#e7c5ce]"
                          }`}
                        >
                          {isSelected ? "Selected" : p.price}
                        </span>
                      </div>

                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-lg font-extrabold text-[#7a0d27]">{p.price}</span>
                        <span className="text-[11px] font-semibold text-[#6e5a60]">
                          {p.annualLabel}
                        </span>
                      </div>

                      <div className="text-[11px] font-bold text-[#4b232d] bg-white/80 border border-[#efe2e5] rounded-lg px-2.5 py-1">
                        {p.limits}
                      </div>

                      <ul className="space-y-1.5 pt-1">
                        {p.features.map((feat) => (
                          <li
                            key={feat}
                            className="flex items-start gap-1.5 text-[11px] text-[#3b2329] leading-snug"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#7a0d27] shrink-0 mt-0.5" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div className="bg-white rounded-2xl border border-[#eadcdf] p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-extrabold text-[#7a0d27]">
                <ShieldCheck className="w-4 h-4" /> New Registration Flow
              </div>
              <ul className="text-[11px] text-[#4b383d] space-y-1 leading-relaxed">
                <li>• Fields needed: Full Name, Email, Password, Confirm Password &amp; Plan.</li>
                <li>• 6-digit Email OTP sent directly via Gmail SMTP before activation.</li>
                <li>• Redirects verified first-time students straight to Routine Onboarding.</li>
              </ul>
            </div>

            <div className="bg-white rounded-2xl border border-[#eadcdf] p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-extrabold text-[#7a0d27]">
                <BookOpen className="w-4 h-4" /> Included Across MyPrepMaster
              </div>
              <ul className="text-[11px] text-[#4b383d] space-y-1 leading-relaxed">
                <li>• MPSC Group B &amp; C (STI, PSI, ASO, Clerk-Typist, Tax Asst.) syllabi.</li>
                <li>• 24-Hour Smart Routine Builder, 5 Study Plans &amp; Trilingual UI.</li>
                <li>• Returning users go directly to Dashboard with progress preserved.</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
      </main>
    </div>
  );
}

export default function UnifiedAuthPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#faf6f2] flex items-center justify-center text-sm text-[#6e5a60]">
          Loading authentication...
        </div>
      }
    >
      <UnifiedAuthInner />
    </Suspense>
  );
}
