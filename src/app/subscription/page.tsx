"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowRight, CheckCircle2, CreditCard, Printer, Receipt, ShieldCheck, X } from "lucide-react";
import { StudentShell } from "@/components/layout/StudentShell";
import { Badge } from "@/components/ui/Badge";
import { PaymentCheckoutModal } from "@/components/payments/PaymentCheckoutModal";
import { useAppStore } from "@/stores/app-store";
import { normalizePlanCode } from "@/lib/permissions/entitlements";
import { resolveSafeInternalHref } from "@/lib/auth/redirect-gate";
import type { PaymentRecord, PlanCode, Subscription, SubscriptionPlan } from "@/types/domain";

function SubscriptionInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const upgradeParam = searchParams.get("upgrade")?.toUpperCase() as PlanCode | undefined;
  const billingParam = searchParams.get("billing")?.toUpperCase();
  const checkoutParam = searchParams.get("checkout") === "1";
  const welcomeParam = searchParams.get("welcome") === "1";
  const afterParam = searchParams.get("after");

  const { user, setUser, setActivePlan } = useAppStore();
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [razorpayConfigured, setRazorpayConfigured] = useState(false);
  const [razorpayMode, setRazorpayMode] = useState<"test" | "live" | "unconfigured">("unconfigured");
  const [dummyPaymentEnabled, setDummyPaymentEnabled] = useState(true);

  const [billingCycle, setBillingCycle] = useState<"MONTHLY" | "ANNUAL">(
    billingParam === "ANNUAL" ? "ANNUAL" : "MONTHLY"
  );
  const [showOtherPlans, setShowOtherPlans] = useState(true);
  const [checkoutPlan, setCheckoutPlan] = useState<SubscriptionPlan | null>(null);
  const [selectedReceipt, setSelectedReceipt] = useState<PaymentRecord | null>(null);
  const [message, setMessage] = useState("");
  const [busyPlan, setBusyPlan] = useState<string | null>(null);

  const loadBilling = useCallback(async () => {
    const [payRes, meRes] = await Promise.all([
      fetch("/api/payments", { cache: "no-store" }),
      fetch("/api/users/me", { cache: "no-store" }),
    ]);
    if (payRes.ok) {
      const d = await payRes.json();
      setPlans(d.plans || []);
      setSubscription(d.subscription);
      setPayments(d.payments || []);
      setRazorpayConfigured(Boolean(d.razorpayConfigured));
      setRazorpayMode(d.razorpayMode || "unconfigured");
      setDummyPaymentEnabled(d.dummyPaymentEnabled !== false);
    }
    if (meRes.ok) {
      const me = await meRes.json();
      if (me.user) setUser(me.user);
      setActivePlan(me.activePlan ?? null);
    }
  }, [setActivePlan, setUser]);

  useEffect(() => {
    let active = true;
    fetch("/api/payments", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active || !d) return;
        const loadedPlans: SubscriptionPlan[] = d.plans || [];
        setPlans(loadedPlans);
        setSubscription(d.subscription);
        setPayments(d.payments || []);
        setRazorpayConfigured(Boolean(d.razorpayConfigured));
        setRazorpayMode(d.razorpayMode || "unconfigured");
        setDummyPaymentEnabled(d.dummyPaymentEnabled !== false);

        if (checkoutParam && upgradeParam) {
          const normTarget = normalizePlanCode(upgradeParam);
          const currentActive = d.subscription?.planCode
            ? normalizePlanCode(d.subscription.planCode)
            : null;
          if (normTarget !== "FREE" && normTarget !== currentActive) {
            const targetPlan = loadedPlans.find(
              (p) => normalizePlanCode(p.code) === normTarget
            );
            if (targetPlan && targetPlan.monthlyPriceInr > 0) {
              setCheckoutPlan(targetPlan);
            }
          }
        }
      });
    return () => {
      active = false;
    };
  }, [checkoutParam, upgradeParam]);

  const activeCode = normalizePlanCode(subscription?.planCode || user?.planCode);
  const currentPlan = plans.find((p) => p.code === activeCode) ?? plans[0] ?? null;
  const resolvedAfterHref =
    afterParam === "onboarding"
      ? "/onboarding"
      : resolveSafeInternalHref(afterParam) ||
        (user && !user.onboardingCompleted ? "/onboarding" : "/dashboard");
  const afterDestinationLabel =
    resolvedAfterHref === "/onboarding"
      ? "Routine & Study Plan Setup"
      : resolvedAfterHref === "/dashboard"
      ? "Your Dashboard"
      : "Your Requested Page";
  const afterCtaLabel = `Continue to ${afterDestinationLabel}`;

  async function handleSelectPlan(plan: SubscriptionPlan) {
    setMessage("");
    if (plan.code === "FREE" || plan.monthlyPriceInr === 0) {
      setBusyPlan(plan.code);
      const res = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "activate-free" }),
      });
      const data = await res.json();
      setBusyPlan(null);
      setMessage(res.ok ? data.message || "Free plan confirmed." : data.error || "Action failed");
      if (res.ok) {
        await loadBilling();
        if (welcomeParam) {
          router.push(resolvedAfterHref);
          return;
        }
        setShowOtherPlans(false);
      }
      return;
    }

    if (
      welcomeParam &&
      activeCode === plan.code &&
      subscription?.billingCycle === billingCycle
    ) {
      router.push(resolvedAfterHref);
      return;
    }

    setCheckoutPlan(plan);
  }

  async function cancelRenewal() {
    const res = await fetch("/api/payments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "cancel" }),
    });
    const d = await res.json().catch(() => ({}));
    if (res.ok) {
      setMessage(d.message || "Auto-renewal turned off.");
      await loadBilling();
    }
  }

  const planPickerSection = showOtherPlans ? (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900">
            {welcomeParam
              ? "Choose Your Plan & Activate Access"
              : "Choose a Plan & Proceed to Payment Checkout"}
          </h2>
          <p className="text-[11px] text-slate-600 mt-0.5">
            {razorpayConfigured
              ? `${
                  razorpayMode === "live"
                    ? "Razorpay Live Checkout"
                    : "Razorpay Test Gateway (UPI / Card / NetBanking)"
                } active${dummyPaymentEnabled ? " alongside Dummy Test Checkout." : "."}`
              : dummyPaymentEnabled
              ? "Dummy Test Checkout active. Add RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET to enable Razorpay Checkout."
              : "Configure Razorpay keys on server to process payments."}
          </p>
        </div>
        <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200">
          {(["MONTHLY", "ANNUAL"] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setBillingCycle(c)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                billingCycle === c ? "bg-[#7a0d27] text-white" : "text-slate-600"
              }`}
            >
              {c === "ANNUAL" ? "ANNUAL (Best Value)" : "MONTHLY"}
            </button>
          ))}
        </div>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
        {plans.map((p) => {
          const price = billingCycle === "ANNUAL" ? p.annualPriceInr : p.monthlyPriceInr;
          const isSamePlanAndCycle =
            activeCode === p.code &&
            (p.code === "FREE" || subscription?.billingCycle === billingCycle);
          const disableCardBtn =
            busyPlan === p.code || (!welcomeParam && isSamePlanAndCycle);
          const isTargetHighlighted = upgradeParam === p.code;
          return (
            <div
              key={p.id}
              className={`bg-white rounded-2xl border p-5 shadow-sm flex flex-col justify-between gap-4 ${
                isSamePlanAndCycle
                  ? "border-emerald-600 ring-1 ring-emerald-600"
                  : isTargetHighlighted
                  ? "border-[#7a0d27] ring-2 ring-[#7a0d27]"
                  : "border-slate-200"
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-900">{p.name}</span>
                  {isSamePlanAndCycle ? (
                    <Badge tone="green">Current</Badge>
                  ) : isTargetHighlighted ? (
                    <Badge tone="gold">Selected</Badge>
                  ) : null}
                </div>
                <div className="text-2xl font-extrabold text-[#7a0d27]">
                  ₹{price}
                  <span className="text-xs font-normal text-slate-500">
                    {price === 0 ? " forever" : `/${billingCycle === "ANNUAL" ? "year" : "month"}`}
                  </span>
                </div>
                <ul className="space-y-1.5 text-xs text-slate-600">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                onClick={() => handleSelectPlan(p)}
                disabled={disableCardBtn}
                className="w-full py-2.5 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition"
              >
                <CreditCard className="w-3.5 h-3.5" />
                {busyPlan === p.code
                  ? "Activating..."
                  : welcomeParam && isSamePlanAndCycle
                  ? price === 0
                    ? "Continue Free →"
                    : `Keep ${p.name} & Continue →`
                  : isSamePlanAndCycle
                  ? "Currently Active"
                  : price === 0
                  ? welcomeParam
                    ? "Switch to Free & Continue →"
                    : "Switch to Free"
                  : `Pay ₹${price} & Activate`}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  ) : null;

  return (
    <StudentShell>
      <div className="space-y-6">
        {welcomeParam && (
          <div className="rounded-2xl bg-gradient-to-r from-[#fdf2f4] via-white to-[#faf6f2] border border-[#e7c5ce] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 shadow-xs">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider text-[#7a0d27]">
                <span className="inline-flex items-center gap-1 text-emerald-700">
                  <ShieldCheck className="w-3.5 h-3.5" /> Step 1: Logged In
                </span>
                <span>&rarr;</span>
                <span className="px-2.5 py-0.5 rounded-full bg-[#7a0d27] text-white">
                  Step 2: Select Your Plan
                </span>
                <span>&rarr;</span>
                <span className="text-[#5d4249]">Step 3: Setup &amp; Study</span>
              </div>
              <h2 className="text-base sm:text-lg font-extrabold text-[#1f1216]">
                Welcome! Choose Free (₹0) or select a plan below to continue
              </h2>
              <p className="text-xs text-[#5d4249]">
                Pick Free to start right away, or unlock Starter, AI Coach, or Pro via Razorpay before proceeding to {afterDestinationLabel}.
              </p>
            </div>
            <Link
              href={resolvedAfterHref}
              className="px-4 py-2 rounded-xl border border-[#cda3ae] bg-white hover:bg-[#fdf2f4] text-xs font-bold text-[#7a0d27] inline-flex items-center gap-1.5"
            >
              Skip &amp; {afterCtaLabel} <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Your Subscription &amp; Payments</h1>
            <p className="text-xs text-slate-600 mt-0.5">
              Upgrade, switch billing cycles, complete Dummy Test or Razorpay checkout, and view invoices.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={resolvedAfterHref}
              className="px-4 py-2 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              {afterCtaLabel}
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => setShowOtherPlans((s) => !s)}
              className="px-4 py-2 rounded-xl border border-[#cda3ae] bg-white hover:bg-[#fdf2f4] text-xs font-bold text-[#7a0d27]"
            >
              {showOtherPlans ? "Hide Other Plans" : "Change / Upgrade Plan"}
            </button>
          </div>
        </div>

        {message && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium">
            {message}
          </div>
        )}

        {welcomeParam && planPickerSection}

        {/* Active Plan Banner */}
        {currentPlan && (
          <div className="bg-gradient-to-br from-[#7a0d27] to-[#4a0717] text-white rounded-2xl p-6 shadow-md space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-[#e5b339] font-bold uppercase tracking-wider">
                    Active Selected Plan
                  </span>
                  <Badge tone="gold" className="bg-[#e5b339] text-[#2b1016] border-[#f0c966] font-bold">
                    Active
                  </Badge>
                </div>
                <h2 className="text-2xl font-extrabold mt-1">{currentPlan.name} Plan</h2>
                <p className="text-xs text-[#f6dce2] mt-0.5">{currentPlan.tagline}</p>
                {subscription && (
                  <div className="text-[11px] text-[#f1c7d2] mt-2">
                    Billing: {subscription.billingCycle} • Active until {subscription.expiresAt} • Auto-renew:{" "}
                    {subscription.autoRenew ? "ON" : "OFF"}
                  </div>
                )}
              </div>

              <div className="text-left sm:text-right">
                <div className="text-2xl sm:text-3xl font-extrabold">
                  ₹
                  {subscription?.billingCycle === "ANNUAL"
                    ? currentPlan.annualPriceInr
                    : currentPlan.monthlyPriceInr}
                </div>
                <div className="text-xs text-[#f1c7d2]">
                  {currentPlan.monthlyPriceInr === 0
                    ? "Free Forever"
                    : subscription?.billingCycle === "ANNUAL"
                    ? "per year"
                    : "per month"}
                </div>
                {subscription?.status === "ACTIVE" &&
                  subscription.autoRenew &&
                  currentPlan.monthlyPriceInr > 0 && (
                    <button
                      type="button"
                      onClick={cancelRenewal}
                      className="mt-3 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-semibold"
                    >
                      Cancel Auto-Renewal
                    </button>
                  )}
              </div>
            </div>

            <div className="border-t border-white/15 pt-4 space-y-2">
              <div className="text-xs font-bold text-[#e5b339] uppercase">
                Included in Your {currentPlan.name} Plan
              </div>
              <div className="grid sm:grid-cols-2 gap-2 text-xs text-slate-100">
                {currentPlan.features.map((feat) => (
                  <div key={feat} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#e5b339] shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </div>
                ))}
              </div>
              <div className="text-[11px] text-[#f1c7d2] pt-2">
                Daily Practice Allowance: {currentPlan.dailyQuestionLimit} questions/day • Monthly AI Requests:{" "}
                {currentPlan.aiMonthlyQuota}/month
              </div>
            </div>
          </div>
        )}

        {/* Plan Switcher + Interactive Payment Trigger */}
        {!welcomeParam && planPickerSection}

        {/* Payment & Invoice History */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
          <h2 className="font-bold text-slate-900 text-sm flex items-center gap-2">
            <Receipt className="w-4 h-4 text-[#7a0d27]" /> Payment &amp; Invoice History
          </h2>
          {payments.length === 0 ? (
            <p className="text-xs text-slate-500">No transactions recorded yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {payments.map((pay) => (
                <div
                  key={pay.id}
                  className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="font-semibold text-slate-900">
                      {pay.planCode} ({pay.billingCycle}) — ₹{pay.amountInr}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {pay.invoiceNumber ? `${pay.invoiceNumber} • ` : ""}
                      Order: {pay.orderId}
                      {pay.paymentDetailsLabel ? ` • ${pay.paymentDetailsLabel}` : ""} •{" "}
                      {pay.createdAt.slice(0, 10)}
                    </div>
                    {pay.status === "FAILED" && pay.failureReason && (
                      <div className="text-[11px] text-rose-600 mt-0.5">{pay.failureReason}</div>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge
                      tone={
                        pay.status === "PAID"
                          ? "green"
                          : pay.status === "FAILED"
                          ? "red"
                          : "amber"
                      }
                    >
                      {pay.status} {pay.signatureVerified ? "• Verified" : ""}
                    </Badge>
                    {pay.status === "PAID" && (
                      <button
                        type="button"
                        onClick={() => setSelectedReceipt(pay)}
                        className="px-2.5 py-1 rounded-lg border border-slate-300 hover:bg-slate-50 text-[11px] font-semibold text-slate-700"
                      >
                        Receipt
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Checkout Simulator & Razorpay Modal */}
      {checkoutPlan && (
        <PaymentCheckoutModal
          plan={checkoutPlan}
          billingCycle={billingCycle}
          userEmail={user?.email || ""}
          userName={user?.fullName || "Aspirant"}
          razorpayConfigured={razorpayConfigured}
          razorpayMode={razorpayMode}
          dummyPaymentEnabled={dummyPaymentEnabled}
          afterHref={resolvedAfterHref}
          afterLabel={afterCtaLabel}
          onClose={() => setCheckoutPlan(null)}
          onCompleted={async (res) => {
            setMessage(res.message);
            if (res.ok) {
              setShowOtherPlans(false);
              await loadBilling();
            } else {
              await loadBilling();
            }
          }}
        />
      )}

      {/* Printable Invoice Receipt Modal */}
      {selectedReceipt && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-3 sm:p-4">
          <div className="w-full max-w-md bg-white rounded-2xl border border-[#eadcdf] shadow-xl p-5 sm:p-6 space-y-4 max-h-[90dvh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#7a0d27]">
                  MyPrepMaster Invoice Receipt
                </div>
                <h3 className="text-base font-extrabold text-slate-900">
                  {selectedReceipt.invoiceNumber || selectedReceipt.orderId}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedReceipt(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Student</span>
                <strong className="text-slate-900">{user?.fullName} ({user?.email})</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Plan</span>
                <strong className="text-slate-900">
                  {selectedReceipt.planCode} • {selectedReceipt.billingCycle}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Gateway</span>
                <strong className="text-slate-900">{selectedReceipt.gateway || "RAZORPAY"}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Payment Method</span>
                <strong className="text-slate-900">
                  {selectedReceipt.paymentDetailsLabel || selectedReceipt.paymentMethod || "Online"}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Payment ID</span>
                <strong className="font-mono text-slate-900">{selectedReceipt.paymentId}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Date</span>
                <strong className="text-slate-900">
                  {(selectedReceipt.paidAt || selectedReceipt.createdAt).slice(0, 10)}
                </strong>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2">
                <span className="font-bold text-slate-800">Total Paid</span>
                <strong className="text-base text-[#7a0d27]">₹{selectedReceipt.amountInr}</strong>
              </div>
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 py-2 rounded-xl border border-slate-300 text-xs font-bold inline-flex items-center justify-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" /> Print Receipt
              </button>
              <button
                type="button"
                onClick={() => setSelectedReceipt(null)}
                className="flex-1 py-2 rounded-xl bg-[#7a0d27] text-white text-xs font-bold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </StudentShell>
  );
}

export default function SubscriptionPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#faf6f2] flex items-center justify-center text-xs text-slate-500">
          Loading subscription &amp; billing...
        </div>
      }
    >
      <SubscriptionInner />
    </Suspense>
  );
}
