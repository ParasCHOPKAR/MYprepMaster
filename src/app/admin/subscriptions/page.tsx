"use client";

import { useEffect, useState } from "react";
import { AdminShell } from "@/components/layout/AdminShell";
import { Badge } from "@/components/ui/Badge";
import type { PaymentRecord, SubscriptionPlan } from "@/types/domain";

export default function AdminSubscriptionsPage() {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/admin/ai-review")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active || !d) return;
        setPlans(d.subscriptionPlans || []);
        setPayments(d.payments || []);
      });
    return () => {
      active = false;
    };
  }, []);

  async function updatePlan(p: SubscriptionPlan) {
    const res = await fetch("/api/admin/ai-review", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entity: "SUBSCRIPTION_PLAN",
        id: p.id,
        monthlyPriceInr: Number(p.monthlyPriceInr),
        annualPriceInr: Number(p.annualPriceInr),
        aiMonthlyQuota: Number(p.aiMonthlyQuota),
      }),
    });
    setMsg(res.ok ? `Updated ${p.name} pricing & quota.` : "Super Admin required");
  }

  return (
    <AdminShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Subscription Plans &amp; Payments Monitor
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Configure SaaS prices, AI quotas, and inspect Razorpay-verified transactions.
          </p>
        </div>

        {msg && (
          <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900">
            {msg}
          </div>
        )}

        <div className="grid md:grid-cols-2 gap-4">
          {plans.map((p, idx) => (
            <div key={p.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <div className="font-bold text-sm text-slate-900">{p.name}</div>
                <Badge tone="navy">{p.code}</Badge>
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div>
                  <label className="block text-[11px] text-slate-500">Monthly ₹</label>
                  <input
                    type="number"
                    value={p.monthlyPriceInr}
                    onChange={(e) => {
                      const copy = [...plans];
                      copy[idx] = { ...p, monthlyPriceInr: Number(e.target.value) };
                      setPlans(copy);
                    }}
                    className="w-full px-2 py-1.5 rounded border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500">Annual ₹</label>
                  <input
                    type="number"
                    value={p.annualPriceInr}
                    onChange={(e) => {
                      const copy = [...plans];
                      copy[idx] = { ...p, annualPriceInr: Number(e.target.value) };
                      setPlans(copy);
                    }}
                    className="w-full px-2 py-1.5 rounded border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500">AI Quota/mo</label>
                  <input
                    type="number"
                    value={p.aiMonthlyQuota}
                    onChange={(e) => {
                      const copy = [...plans];
                      copy[idx] = { ...p, aiMonthlyQuota: Number(e.target.value) };
                      setPlans(copy);
                    }}
                    className="w-full px-2 py-1.5 rounded border border-slate-300"
                  />
                </div>
              </div>
              <button
                onClick={() => updatePlan(p)}
                className="px-3.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold"
              >
                Save Plan
              </button>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
          <h2 className="font-bold text-sm text-slate-900">Recent Payment Orders</h2>
          <div className="divide-y divide-slate-100">
            {payments.map((pay) => (
              <div key={pay.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <div className="font-semibold text-slate-900">
                    {pay.planCode} ({pay.billingCycle}) — ₹{pay.amountInr}
                  </div>
                  <div className="text-slate-500">
                    {pay.invoiceNumber ? `${pay.invoiceNumber} • ` : ""}
                    Order: {pay.orderId} • User: {pay.userId}
                    {pay.gateway ? ` • ${pay.gateway}` : ""}
                    {pay.paymentDetailsLabel ? ` (${pay.paymentDetailsLabel})` : ""}
                  </div>
                </div>
                <Badge
                  tone={
                    pay.status === "PAID"
                      ? "green"
                      : pay.status === "FAILED"
                      ? "red"
                      : "amber"
                  }
                >
                  {pay.status}
                </Badge>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
