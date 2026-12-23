"use client";

import { useCallback, useEffect, useState } from "react";
import { CreditCard, Download, Plus, RefreshCw } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { Badge } from "@/components/ui/Badge";
import { downloadCsvFile } from "@/lib/utils/csv";
import type { PaymentRecord, PlanCode, Subscription, SubscriptionPlan } from "@/types/domain";

interface EnrichedPayment extends PaymentRecord {
  userName: string;
  userEmail: string;
}

interface EnrichedSubscription extends Subscription {
  userName: string;
  userEmail: string;
}

interface MinimalStudent {
  id: string;
  fullName: string;
  email: string;
  role: string;
  planCode: PlanCode;
}

export default function AdminSubscriptionsPage() {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [payments, setPayments] = useState<EnrichedPayment[]>([]);
  const [subscriptions, setSubscriptions] = useState<EnrichedSubscription[]>([]);
  const [students, setStudents] = useState<MinimalStudent[]>([]);
  const [summary, setSummary] = useState<{
    totalRevenueInr: number;
    razorpayRevenueInr: number;
    adminGrantRevenueInr: number;
    dummyRevenueInr: number;
    paidCount: number;
    createdCount: number;
    failedCount: number;
    refundedCount: number;
    activePaidSubscriptions: number;
  } | null>(null);
  const [gateway, setGateway] = useState<{
    razorpayConfigured: boolean;
    razorpayMode: "test" | "live" | "unconfigured";
    razorpayWebhookConfigured: boolean;
    dummyPaymentEnabled: boolean;
  } | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "PAID" | "CREATED" | "FAILED" | "REFUNDED">("ALL");
  const [gwFilter, setGwFilter] = useState<"ALL" | "RAZORPAY" | "ADMIN_GRANT" | "DUMMY">("ALL");

  // Manual plan/payment grant form
  const [grantUserId, setGrantUserId] = useState("");
  const [grantPlanCode, setGrantPlanCode] = useState<"FREE" | "STARTER" | "AI_COACH" | "PRO">("PRO");
  const [grantCycle, setGrantCycle] = useState<"MONTHLY" | "ANNUAL">("MONTHLY");
  const [grantAmount, setGrantAmount] = useState("299");
  const [grantNote, setGrantNote] = useState("Admin verified manual activation");

  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const loadBillingAdmin = useCallback(async () => {
    setError("");
    const res = await fetch("/api/admin/payments", { cache: "no-store" });
    const d = await res.json();
    if (!res.ok) {
      setError(d.error || "Super Admin permissions required.");
      return;
    }
    setPlans(d.subscriptionPlans || []);
    setPayments(d.payments || []);
    setSubscriptions(d.subscriptions || []);
    setStudents(d.students || []);
    setSummary(d.summary || null);
    setGateway(d.gateway || null);
    if (!grantUserId && d.students?.length) {
      setGrantUserId(d.students[0].id);
    }
  }, [grantUserId]);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/payments", { cache: "no-store" })
      .then(async (r) => ({ ok: r.ok, d: await r.json() }))
      .then(({ ok, d }) => {
        if (!active) return;
        if (!ok) {
          setError(d.error || "Super Admin permissions required.");
          return;
        }
        setPlans(d.subscriptionPlans || []);
        setPayments(d.payments || []);
        setSubscriptions(d.subscriptions || []);
        setStudents(d.students || []);
        setSummary(d.summary || null);
        setGateway(d.gateway || null);
        if (d.students?.length) setGrantUserId(d.students[0].id);
      });
    return () => {
      active = false;
    };
  }, []);

  async function savePlan(p: SubscriptionPlan) {
    setBusy(true);
    setMsg("");
    setError("");
    const res = await fetch("/api/admin/payments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "update-plan",
        id: p.id,
        name: p.name,
        tagline: p.tagline,
        monthlyPriceInr: Number(p.monthlyPriceInr),
        annualPriceInr: Number(p.annualPriceInr),
        dailyQuestionLimit: Number(p.dailyQuestionLimit),
        aiMonthlyQuota: Number(p.aiMonthlyQuota),
        features: p.features,
        isActive: p.isActive,
      }),
    });
    const d = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(d.error || "Failed to update plan.");
      return;
    }
    setMsg(`Updated ${p.name} pricing, limits, and active visibility.`);
    await loadBillingAdmin();
  }

  async function handleManualGrant(e: React.FormEvent) {
    e.preventDefault();
    if (!grantUserId) return;
    setBusy(true);
    setMsg("");
    setError("");
    const res = await fetch("/api/admin/payments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "manual-grant",
        userId: grantUserId,
        planCode: grantPlanCode,
        billingCycle: grantCycle,
        amountInr: Number(grantAmount || 0),
        paymentMethod: Number(grantAmount || 0) === 0 ? "FREE" : "UPI",
        note: grantNote,
      }),
    });
    const d = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(d.error || "Failed to grant plan.");
      return;
    }
    setMsg(`Activated ${grantPlanCode} (${grantCycle}) and generated invoice ${d.payment?.invoiceNumber || ""}.`);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("mpsc-user-updated"));
    }
    await loadBillingAdmin();
  }

  async function updatePaymentStatus(
    paymentRecordId: string,
    status: "PAID" | "FAILED" | "REFUNDED"
  ) {
    setBusy(true);
    setMsg("");
    setError("");
    const res = await fetch("/api/admin/payments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "update-payment-status",
        paymentRecordId,
        status,
        reason: `Admin marked ${status}`,
      }),
    });
    const d = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(d.error || "Payment update failed");
      return;
    }
    setMsg(`Payment updated to ${status}.`);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("mpsc-user-updated"));
    }
    await loadBillingAdmin();
  }

  async function controlSubscription(
    subscriptionId: string,
    mode: "cancel_autorenew" | "expire_now"
  ) {
    setBusy(true);
    setMsg("");
    setError("");
    const res = await fetch("/api/admin/payments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "cancel-subscription",
        subscriptionId,
        mode,
      }),
    });
    const d = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(d.error || "Subscription update failed");
      return;
    }
    setMsg(
      mode === "expire_now"
        ? "Subscription expired immediately and student reverted to FREE."
        : "Auto-renewal turned off cleanly."
    );
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("mpsc-user-updated"));
    }
    await loadBillingAdmin();
  }

  const filteredPayments = payments.filter((p) => {
    if (statusFilter !== "ALL" && p.status !== statusFilter) return false;
    if (gwFilter !== "ALL" && (p.gateway || "RAZORPAY") !== gwFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      p.orderId.toLowerCase().includes(q) ||
      (p.paymentId || "").toLowerCase().includes(q) ||
      (p.invoiceNumber || "").toLowerCase().includes(q) ||
      p.userEmail.toLowerCase().includes(q) ||
      p.userName.toLowerCase().includes(q)
    );
  });

  function exportPaymentsCsv() {
    downloadCsvFile(
      `myprepmaster-payments-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        "Invoice Number",
        "Order ID",
        "Payment ID",
        "Gateway",
        "Student Name",
        "Email",
        "Plan",
        "Billing Cycle",
        "Amount INR",
        "Status",
        "Created At",
      ],
      filteredPayments.map((p) => [
        p.invoiceNumber || "",
        p.orderId,
        p.paymentId || "",
        p.gateway || "RAZORPAY",
        p.userName,
        p.userEmail,
        p.planCode,
        p.billingCycle,
        p.amountInr,
        p.status,
        p.createdAt,
      ])
    );
  }

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
              Subscription Plans, Payments &amp; Razorpay Control
            </h1>
            <p className="text-xs text-slate-600 mt-0.5">
              Configure SaaS pricing &amp; quotas, issue official admin plan grants, verify/refund Razorpay orders, and manage active subscriptions in MongoDB.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={loadBillingAdmin}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Refresh Ledger
            </button>
            <button
              type="button"
              onClick={exportPaymentsCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
          </div>
        </div>

        {/* Gateway & Revenue Cards */}
        {summary && gateway && (
          <div className="grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
            <div className="bg-white rounded-xl border border-slate-200 p-4 min-w-0">
              <div className="text-slate-500 font-medium">Total Verified Revenue</div>
              <div className="text-xl font-extrabold text-emerald-700 mt-0.5">
                ₹{summary.totalRevenueInr.toLocaleString("en-IN")}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Razorpay ₹{summary.razorpayRevenueInr} • Grants ₹{summary.adminGrantRevenueInr ?? 0}
              </div>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4 min-w-0">
              <div className="text-slate-500 font-medium">Orders Summary</div>
              <div className="text-xl font-extrabold text-slate-900 mt-0.5">
                {summary.paidCount} Paid
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {summary.createdCount} pending • {summary.failedCount} failed • {summary.refundedCount} refunded
              </div>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4 min-w-0">
              <div className="text-slate-500 font-medium">Active Paid Subs</div>
              <div className="text-xl font-extrabold text-[#7a0d27] mt-0.5">
                {summary.activePaidSubscriptions}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">Synced to MongoDB Atlas</div>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4 min-w-0">
              <div className="text-slate-500 font-medium">Razorpay Gateway</div>
              <div className="mt-1">
                <Badge tone={gateway.razorpayConfigured ? "green" : "red"}>
                  {gateway.razorpayConfigured ? `${gateway.razorpayMode.toUpperCase()} READY` : "UNCONFIGURED"}
                </Badge>
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                Webhook: {gateway.razorpayWebhookConfigured ? "Signed Active" : "Secret Unset"}
              </div>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4 min-w-0 min-[420px]:col-span-2 lg:col-span-1">
              <div className="text-slate-500 font-medium">Admin Plan Grants</div>
              <div className="text-xl font-extrabold text-slate-900 mt-0.5">
                ₹{(summary.adminGrantRevenueInr ?? 0).toLocaleString("en-IN")}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">Direct verified activations</div>
            </div>
          </div>
        )}

        {msg && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-semibold">
            {msg}
          </div>
        )}
        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-semibold">
            {error}
          </div>
        )}

        {/* Editable Plans */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {plans.map((p, idx) => (
            <div key={p.id} className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-3 text-xs min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 min-w-0 flex-1">
                  <input
                    value={p.name}
                    onChange={(e) => {
                      const copy = [...plans];
                      copy[idx] = { ...p, name: e.target.value };
                      setPlans(copy);
                    }}
                    className="font-bold text-sm text-slate-900 px-2 py-1 rounded border border-slate-200 min-w-0 flex-1 max-w-[160px] sm:w-36 sm:flex-initial"
                  />
                  <Badge tone="navy">{p.code}</Badge>
                </div>
                <label className="flex items-center gap-1.5 font-semibold text-slate-700 shrink-0">
                  <input
                    type="checkbox"
                    checked={p.isActive}
                    onChange={(e) => {
                      const copy = [...plans];
                      copy[idx] = { ...p, isActive: e.target.checked };
                      setPlans(copy);
                    }}
                  />
                  Active
                </label>
              </div>

              <input
                value={p.tagline}
                onChange={(e) => {
                  const copy = [...plans];
                  copy[idx] = { ...p, tagline: e.target.value };
                  setPlans(copy);
                }}
                className="w-full px-2.5 py-1.5 rounded border border-slate-200 text-slate-600"
              />

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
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
                  <label className="block text-[11px] text-slate-500">Qs / Day</label>
                  <input
                    type="number"
                    value={p.dailyQuestionLimit}
                    onChange={(e) => {
                      const copy = [...plans];
                      copy[idx] = { ...p, dailyQuestionLimit: Number(e.target.value) };
                      setPlans(copy);
                    }}
                    className="w-full px-2 py-1.5 rounded border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500">AI / Mo</label>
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

              <div>
                <label className="block text-[11px] text-slate-500 mb-1">
                  Features (one per line)
                </label>
                <textarea
                  rows={3}
                  value={p.features.join("\n")}
                  onChange={(e) => {
                    const copy = [...plans];
                    copy[idx] = {
                      ...p,
                      features: e.target.value.split("\n"),
                    };
                    setPlans(copy);
                  }}
                  className="w-full px-2.5 py-1.5 rounded border border-slate-200 text-[11px]"
                />
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={() => savePlan(p)}
                className="px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
              >
                Save Plan Config
              </button>
            </div>
          ))}
        </div>

        {/* Admin Manual Grant / Offline Payment Recording */}
        <form
          onSubmit={handleManualGrant}
          className="bg-white rounded-2xl border border-[#eadcdf] p-4 sm:p-5 shadow-xs space-y-3 text-xs"
        >
          <div className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
            <Plus className="w-4 h-4 text-[#7a0d27]" /> Grant Subscription / Record Verified Payment
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
            <select
              value={grantUserId}
              onChange={(e) => setGrantUserId(e.target.value)}
              className="w-full min-w-0 px-2.5 py-2 rounded-lg border border-slate-300 bg-white sm:col-span-2"
            >
              {students.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.fullName} ({st.email}) — {st.planCode}
                </option>
              ))}
            </select>
            <select
              value={grantPlanCode}
              onChange={(e) =>
                setGrantPlanCode(e.target.value as "FREE" | "STARTER" | "AI_COACH" | "PRO")
              }
              className="w-full min-w-0 px-2.5 py-2 rounded-lg border border-slate-300 bg-white font-semibold"
            >
              <option value="STARTER">STARTER</option>
              <option value="AI_COACH">AI_COACH</option>
              <option value="PRO">PRO</option>
              <option value="FREE">FREE</option>
            </select>
            <select
              value={grantCycle}
              onChange={(e) => setGrantCycle(e.target.value as "MONTHLY" | "ANNUAL")}
              className="w-full min-w-0 px-2.5 py-2 rounded-lg border border-slate-300 bg-white"
            >
              <option value="MONTHLY">MONTHLY</option>
              <option value="ANNUAL">ANNUAL</option>
            </select>
            <input
              type="number"
              min={0}
              value={grantAmount}
              onChange={(e) => setGrantAmount(e.target.value)}
              placeholder="Amount ₹"
              className="w-full min-w-0 px-2.5 py-2 rounded-lg border border-slate-300"
            />
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <input
              value={grantNote}
              onChange={(e) => setGrantNote(e.target.value)}
              placeholder="Audit note / receipt ref (e.g. Offline UPI / Comp grant)"
              className="w-full sm:flex-1 min-w-0 px-3 py-2 rounded-lg border border-slate-300"
            />
            <button
              type="submit"
              disabled={busy || !grantUserId}
              className="w-full sm:w-auto px-4 py-2 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white font-bold inline-flex items-center justify-center gap-1.5 shrink-0"
            >
              <CreditCard className="w-3.5 h-3.5" /> Activate Plan &amp; Create Invoice
            </button>
          </div>
        </form>

        {/* Full Payments Ledger */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-4 min-w-0">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <h2 className="font-bold text-sm text-slate-900">
              Payment Orders &amp; Webhook Reconciliation Ledger ({filteredPayments.length})
            </h2>
            <div className="flex flex-wrap gap-2 text-xs w-full lg:w-auto">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search order, payment ID, email..."
                className="px-3 py-2 sm:py-1.5 rounded-lg border border-slate-300 w-full sm:w-52"
              />
              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as "ALL" | "PAID" | "CREATED" | "FAILED" | "REFUNDED")
                }
                className="px-2.5 py-2 sm:py-1.5 rounded-lg border border-slate-300 bg-white flex-1 sm:flex-initial"
              >
                <option value="ALL">All Statuses</option>
                <option value="PAID">PAID</option>
                <option value="CREATED">CREATED</option>
                <option value="FAILED">FAILED</option>
                <option value="REFUNDED">REFUNDED</option>
              </select>
              <select
                value={gwFilter}
                onChange={(e) =>
                  setGwFilter(e.target.value as "ALL" | "RAZORPAY" | "ADMIN_GRANT" | "DUMMY")
                }
                className="px-2.5 py-2 sm:py-1.5 rounded-lg border border-slate-300 bg-white flex-1 sm:flex-initial"
              >
                <option value="ALL">All Gateways</option>
                <option value="RAZORPAY">RAZORPAY</option>
                <option value="ADMIN_GRANT">ADMIN_GRANT</option>
                <option value="DUMMY">Sandbox (Legacy)</option>
              </select>
            </div>
          </div>

          {filteredPayments.length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-500">
              No payment orders match the current filter.
            </div>
          ) : (
            <>
              {/* Mobile Payment Cards (< 768px) */}
              <div className="md:hidden divide-y divide-slate-100 text-xs">
                {filteredPayments.map((pay) => (
                  <div key={pay.id} className="py-3.5 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="font-bold text-slate-900 break-words">{pay.userName}</div>
                        <div className="text-[11px] text-slate-500 break-all">
                          {pay.userEmail || pay.userId}
                        </div>
                      </div>
                      <Badge
                        tone={
                          pay.status === "PAID"
                            ? "green"
                            : pay.status === "FAILED" || pay.status === "REFUNDED"
                            ? "red"
                            : "amber"
                        }
                      >
                        {pay.status}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 rounded-lg px-2.5 py-1.5">
                      <span className="font-bold text-slate-900">
                        {pay.planCode} • ₹{pay.amountInr} ({pay.billingCycle})
                      </span>
                      <span className="text-[11px] text-slate-500">{pay.createdAt.slice(0, 10)}</span>
                    </div>
                    <div className="font-mono text-[11px] text-slate-600 break-all">
                      {pay.orderId}
                      {pay.invoiceNumber ? ` • ${pay.invoiceNumber}` : ""}
                      {pay.paymentId ? ` • ${pay.paymentId}` : ""}
                    </div>
                    <div className="text-[11px] text-slate-500 break-words">
                      {pay.gateway || "RAZORPAY"} ({pay.paymentMethod || "—"}) •{" "}
                      {pay.paymentDetailsLabel || pay.failureReason || "—"}
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {pay.status !== "PAID" && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => updatePaymentStatus(pay.id, "PAID")}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-700 text-white text-[11px] font-bold"
                        >
                          Mark Paid
                        </button>
                      )}
                      {pay.status === "CREATED" && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => updatePaymentStatus(pay.id, "FAILED")}
                          className="px-2.5 py-1.5 rounded-lg border border-rose-300 text-rose-700 text-[11px] font-semibold"
                        >
                          Mark Failed
                        </button>
                      )}
                      {pay.status === "PAID" && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => updatePaymentStatus(pay.id, "REFUNDED")}
                          className="px-2.5 py-1.5 rounded-lg border border-rose-300 text-rose-700 text-[11px] font-semibold"
                        >
                          Refund &amp; Revert
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table (>= 768px) */}
              <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="py-2.5 px-3">Student</th>
                    <th className="py-2.5 px-3">Order &amp; Invoice</th>
                    <th className="py-2.5 px-3">Plan &amp; Amount</th>
                    <th className="py-2.5 px-3">Gateway &amp; Details</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Admin Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPayments.map((pay) => (
                    <tr key={pay.id}>
                      <td className="py-2.5 px-3">
                        <div className="font-bold text-slate-900">{pay.userName}</div>
                        <div className="text-[11px] text-slate-500">{pay.userEmail || pay.userId}</div>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px]">
                        <div className="text-slate-900 font-semibold">{pay.orderId}</div>
                        <div className="text-slate-500">
                          {pay.invoiceNumber || "—"} {pay.paymentId ? `• ${pay.paymentId}` : ""}
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-bold text-slate-900">
                          {pay.planCode} • ₹{pay.amountInr}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {pay.billingCycle} • {pay.createdAt.slice(0, 10)}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-[11px]">
                        <div className="font-semibold text-slate-800">
                          {pay.gateway || "RAZORPAY"} ({pay.paymentMethod || "—"})
                        </div>
                        <div className="text-slate-500">
                          {pay.paymentDetailsLabel || pay.failureReason || "—"}
                        </div>
                        {Boolean(pay.processedWebhookEvents?.length) && (
                          <div className="text-[10px] text-emerald-700">
                            Webhooks: {pay.processedWebhookEvents?.length}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3">
                        <Badge
                          tone={
                            pay.status === "PAID"
                              ? "green"
                              : pay.status === "FAILED" || pay.status === "REFUNDED"
                              ? "red"
                              : "amber"
                          }
                        >
                          {pay.status}
                        </Badge>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex flex-wrap gap-1">
                          {pay.status !== "PAID" && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => updatePaymentStatus(pay.id, "PAID")}
                              className="px-2 py-1 rounded bg-emerald-700 text-white text-[10px] font-bold"
                            >
                              Mark Paid
                            </button>
                          )}
                          {pay.status === "CREATED" && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => updatePaymentStatus(pay.id, "FAILED")}
                              className="px-2 py-1 rounded border border-rose-300 text-rose-700 text-[10px] font-semibold"
                            >
                              Mark Failed
                            </button>
                          )}
                          {pay.status === "PAID" && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => updatePaymentStatus(pay.id, "REFUNDED")}
                              className="px-2 py-1 rounded border border-rose-300 text-rose-700 text-[10px] font-semibold"
                            >
                              Refund &amp; Revert
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            </>
          )}
        </div>

        {/* Active Subscriptions Manager */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-3 min-w-0">
          <h2 className="font-bold text-sm text-slate-900">
            Subscriptions &amp; Renewal Controls ({subscriptions.length})
          </h2>

          {/* Mobile Subscription Cards (< 768px) */}
          <div className="md:hidden divide-y divide-slate-100 text-xs">
            {subscriptions.slice(0, 20).map((s) => (
              <div key={s.id} className="py-3 space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-slate-900 break-words">{s.userName}</div>
                    <div className="text-[11px] text-slate-500 break-all">{s.userEmail}</div>
                  </div>
                  <Badge
                    tone={s.status === "ACTIVE" ? "green" : s.status === "CANCELLED" ? "red" : "slate"}
                  >
                    {s.status}
                  </Badge>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
                  <span className="font-bold text-slate-900">
                    {s.planCode} ({s.billingCycle})
                  </span>
                  <span>Auto-Renew: {s.autoRenew ? "ON" : "OFF"}</span>
                </div>
                <div className="text-[11px] text-slate-500">
                  {s.startedAt} → {s.expiresAt}
                </div>
                {s.status === "ACTIVE" && s.planCode !== "FREE" && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {s.autoRenew && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => controlSubscription(s.id, "cancel_autorenew")}
                        className="px-2.5 py-1 rounded-lg border border-slate-300 text-[11px] font-semibold"
                      >
                        Stop Renew
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => controlSubscription(s.id, "expire_now")}
                      className="px-2.5 py-1 rounded-lg border border-rose-300 text-rose-700 text-[11px] font-semibold"
                    >
                      Expire to Free
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Desktop Table (>= 768px) */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="py-2 px-3">User</th>
                  <th className="py-2 px-3">Plan &amp; Cycle</th>
                  <th className="py-2 px-3">Validity</th>
                  <th className="py-2 px-3">Auto-Renew</th>
                  <th className="py-2 px-3">Status</th>
                  <th className="py-2 px-3">Controls</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {subscriptions.slice(0, 20).map((s) => (
                  <tr key={s.id}>
                    <td className="py-2 px-3">
                      <div className="font-semibold text-slate-900">{s.userName}</div>
                      <div className="text-[11px] text-slate-500">{s.userEmail}</div>
                    </td>
                    <td className="py-2 px-3 font-bold">
                      {s.planCode} ({s.billingCycle})
                    </td>
                    <td className="py-2 px-3 text-slate-600">
                      {s.startedAt} → {s.expiresAt}
                    </td>
                    <td className="py-2 px-3">{s.autoRenew ? "ON" : "OFF"}</td>
                    <td className="py-2 px-3">
                      <Badge
                        tone={s.status === "ACTIVE" ? "green" : s.status === "CANCELLED" ? "red" : "slate"}
                      >
                        {s.status}
                      </Badge>
                    </td>
                    <td className="py-2 px-3">
                      {s.status === "ACTIVE" && s.planCode !== "FREE" && (
                        <div className="flex flex-wrap gap-1.5">
                          {s.autoRenew && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => controlSubscription(s.id, "cancel_autorenew")}
                              className="px-2 py-1 rounded border border-slate-300 text-[10px] font-semibold"
                            >
                              Stop Renew
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => controlSubscription(s.id, "expire_now")}
                            className="px-2 py-1 rounded border border-rose-300 text-rose-700 text-[10px] font-semibold"
                          >
                            Expire to Free
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
