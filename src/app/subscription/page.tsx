"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, CreditCard, Receipt } from "lucide-react";
import { StudentShell } from "@/components/layout/StudentShell";
import { Badge } from "@/components/ui/Badge";
import { useAppStore } from "@/stores/app-store";
import { normalizePlanCode } from "@/lib/permissions/entitlements";
import type { PaymentRecord, PlanCode, Subscription, SubscriptionPlan } from "@/types/domain";

export default function SubscriptionPage() {
  const { user, setUser, setActivePlan } = useAppStore();
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [billingCycle, setBillingCycle] = useState<"MONTHLY" | "ANNUAL">("ANNUAL");
  const [showOtherPlans, setShowOtherPlans] = useState(false);
  const [message, setMessage] = useState("");
  const [busyPlan, setBusyPlan] = useState<string | null>(null);

  async function loadBilling() {
    const [payRes, meRes] = await Promise.all([fetch("/api/payments"), fetch("/api/users/me")]);
    if (payRes.ok) {
      const d = await payRes.json();
      setPlans(d.plans || []);
      setSubscription(d.subscription);
      setPayments(d.payments || []);
    }
    if (meRes.ok) {
      const me = await meRes.json();
      if (me.user) setUser(me.user);
      setActivePlan(me.activePlan ?? null);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/payments")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active || !d) return;
        setPlans(d.plans || []);
        setSubscription(d.subscription);
        setPayments(d.payments || []);
      });
    return () => {
      active = false;
    };
  }, []);

  async function subscribe(planCode: PlanCode) {
    setBusyPlan(planCode);
    setMessage("");
    const orderRes = await fetch("/api/payments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "create-order", planCode, billingCycle }),
    });
    const orderData = await orderRes.json();
    if (!orderRes.ok) {
      setMessage(orderData.error || "Could not create order");
      setBusyPlan(null);
      return;
    }

    if (orderData.sandboxPayload) {
      const verifyRes = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "verify",
          ...orderData.sandboxPayload,
        }),
      });
      const verifyData = await verifyRes.json();
      setMessage(
        verifyRes.ok
          ? `${planCode} Plan activated! Server-verified Razorpay signature for Order ${orderData.orderId}.`
          : verifyData.error || "Verification failed"
      );
      setShowOtherPlans(false);
      await loadBilling();
    } else {
      setMessage(`Order ${orderData.orderId} created. Complete Razorpay checkout to activate.`);
    }
    setBusyPlan(null);
  }

  async function cancelRenewal() {
    const res = await fetch("/api/payments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "cancel" }),
    });
    if (res.ok) {
      setMessage("Auto-renewal cancelled.");
      loadBilling();
    }
  }

  const activeCode = normalizePlanCode(subscription?.planCode || user?.planCode);
  const currentPlan = plans.find((p) => p.code === activeCode) ?? plans[0] ?? null;

  return (
    <StudentShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Your Selected Plan</h1>
            <p className="text-xs text-slate-600 mt-0.5">
              Only the plan you selected and its included features are active on your account.
            </p>
          </div>
          <button
            onClick={() => setShowOtherPlans((s) => !s)}
            className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
          >
            {showOtherPlans ? "Hide Other Plans" : "Change / Upgrade Plan"}
          </button>
        </div>

        {message && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium">
            {message}
          </div>
        )}

        {/* Active Selected Plan Card (Shown Exclusively by Default) */}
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
                <h2 className="text-2xl font-extrabold mt-1">
                  {currentPlan.name} Plan
                </h2>
                <p className="text-xs text-[#f6dce2] mt-0.5">{currentPlan.tagline}</p>
                {subscription && (
                  <div className="text-[11px] text-slate-400 mt-2">
                    Billing: {subscription.billingCycle} • Active until {subscription.expiresAt} • Auto-renew:{" "}
                    {subscription.autoRenew ? "ON" : "OFF"}
                  </div>
                )}
              </div>

              <div className="text-right">
                <div className="text-3xl font-extrabold">
                  ₹{subscription?.billingCycle === "ANNUAL" ? currentPlan.annualPriceInr : currentPlan.monthlyPriceInr}
                </div>
                <div className="text-xs text-slate-400">
                  {currentPlan.monthlyPriceInr === 0
                    ? "Free Forever"
                    : subscription?.billingCycle === "ANNUAL"
                    ? "per year"
                    : "per month"}
                </div>
                {subscription?.status === "ACTIVE" && subscription.autoRenew && (
                  <button
                    onClick={cancelRenewal}
                    className="mt-3 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold"
                  >
                    Cancel Auto-Renewal
                  </button>
                )}
              </div>
            </div>

            <div className="border-t border-white/10 pt-4 space-y-2">
              <div className="text-xs font-bold text-sky-300 uppercase">
                Included in Your {currentPlan.name} Plan
              </div>
              <div className="grid sm:grid-cols-2 gap-2 text-xs text-slate-200">
                {currentPlan.features.map((feat) => (
                  <div key={feat} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </div>
                ))}
              </div>
              <div className="text-[11px] text-slate-400 pt-2">
                Daily Practice Allowance: {currentPlan.dailyQuestionLimit} questions/day • Monthly AI Requests: {currentPlan.aiMonthlyQuota}/month
              </div>
            </div>
          </div>
        )}

        {/* Optional Plan Switcher (Only visible if user explicitly clicks Change / Upgrade Plan) */}
        {showOtherPlans && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Switch to Another Plan</h2>
              <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200">
                {(["MONTHLY", "ANNUAL"] as const).map((c) => (
                  <button
                    key={c}
                    onClick={() => setBillingCycle(c)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                      billingCycle === c ? "bg-slate-900 text-white" : "text-slate-600"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
              {plans.map((p) => {
                const price = billingCycle === "ANNUAL" ? p.annualPriceInr : p.monthlyPriceInr;
                const isCurrent = activeCode === p.code;
                return (
                  <div
                    key={p.id}
                    className={`bg-white rounded-2xl border p-5 shadow-sm flex flex-col justify-between gap-4 ${
                      isCurrent ? "border-blue-600 ring-1 ring-blue-600" : "border-slate-200"
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-slate-900">{p.name}</span>
                        {isCurrent && <Badge tone="green">Current</Badge>}
                      </div>
                      <div className="text-2xl font-extrabold text-slate-900">
                        ₹{price}
                        <span className="text-xs font-normal text-slate-500">
                          /{billingCycle === "ANNUAL" ? "year" : "month"}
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
                      onClick={() => subscribe(p.code)}
                      disabled={busyPlan === p.code || isCurrent}
                      className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      {isCurrent
                        ? "Currently Active"
                        : busyPlan === p.code
                        ? "Verifying..."
                        : `Switch to ${p.name}`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
          <h2 className="font-bold text-slate-900 text-sm flex items-center gap-2">
            <Receipt className="w-4 h-4 text-blue-700" /> Payment &amp; Invoice History
          </h2>
          {payments.length === 0 ? (
            <p className="text-xs text-slate-500">No transactions recorded.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {payments.map((pay) => (
                <div
                  key={pay.id}
                  className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="font-semibold text-slate-900">
                      {pay.planCode} ({pay.billingCycle}) — ₹{pay.amountInr}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {pay.invoiceNumber ? `${pay.invoiceNumber} • ` : ""}
                      Order: {pay.orderId} • Payment: {pay.paymentId || "Pending"} •{" "}
                      {pay.createdAt.slice(0, 10)}
                    </div>
                  </div>
                  <Badge tone={pay.status === "PAID" ? "green" : "amber"}>
                    {pay.status} {pay.signatureVerified ? "• Verified" : ""}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </StudentShell>
  );
}
