"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  CreditCard,
  Database,
  IndianRupee,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { Badge } from "@/components/ui/Badge";
import type {
  AuditLog,
  FeatureFlag,
  PaymentRecord,
  PlanCode,
  PlatformSettings,
  SubscriptionPlan,
} from "@/types/domain";

interface AdminUserOverviewRow {
  id: string;
  fullName: string;
  email: string;
  role: string;
  status: "active" | "suspended";
  planCode: PlanCode;
  emailVerified: boolean;
  onboardingCompleted: boolean;
  isDemoAccount: boolean;
  isLocked: boolean;
  examGroup: string | null;
  paidTotalInr: number;
  createdAt: string;
  lastLoginAt: string | null;
}

interface PendingRegRow {
  id: string;
  email: string;
  fullName: string;
  intendedPlanCode: string;
  attempts: number;
  lastSentAt: string;
  expiresAt: string;
}

interface EnrichedPaymentRow extends PaymentRecord {
  userName: string;
  userEmail: string;
}

interface OverviewPayload {
  metrics: {
    totalUsers: number;
    totalStudents: number;
    realRegisteredStudents: number;
    staffCount: number;
    activeStudents: number;
    suspendedStudents: number;
    verifiedStudentsCount: number;
    onboardedStudentsCount: number;
    lockedAccountsCount: number;
    pendingOtpSignupsCount: number;
    activeSessionsCount: number;
    publishedSyllabusVersions: number;
    totalSubjects: number;
    totalTopics: number;
    totalQuestions: number;
    totalTests: number;
    publishedResources: number;
    activeSubscriptions: number;
    activePaidSubscriptions: number;
    pendingAiReviews: number;
    openSupportTickets: number;
    totalPaymentsCount: number;
    paidPaymentsCount: number;
    failedPaymentsCount: number;
    createdPaymentsCount: number;
    refundedPaymentsCount: number;
    razorpayRevenueInr: number;
    dummyRevenueInr: number;
    totalRevenueInr: number;
    totalStudyHoursLogged: number;
  };
  planBreakdown: Record<"FREE" | "STARTER" | "AI_COACH" | "PRO", number>;
  recentRegistrations: AdminUserOverviewRow[];
  pendingRegistrations: PendingRegRow[];
  recentPayments: EnrichedPaymentRow[];
  subscriptionPlans: SubscriptionPlan[];
  featureFlags: FeatureFlag[];
  platformSettings: PlatformSettings;
  recentAuditLogs: AuditLog[];
  systemHealth: {
    mongoConfigured: boolean;
    mongoConnected: boolean;
    emailConfigured: boolean;
    emailProvider: string;
    razorpayConfigured: boolean;
    razorpayMode: "test" | "live" | "unconfigured";
    razorpayWebhookConfigured: boolean;
    dummyPaymentEnabled: boolean;
    maintenanceMode: boolean;
  };
}

export default function AdminOverviewPage() {
  const [data, setData] = useState<OverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyMsg, setBusyMsg] = useState("");
  const [error, setError] = useState("");

  const refreshOverview = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      const payload = await res.json();
      if (!res.ok) {
        setError(payload.error || "Unable to load admin overview.");
      } else {
        setData(payload);
      }
    } catch {
      setError("Network error while loading admin dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/overview", { cache: "no-store" })
      .then(async (r) => ({ ok: r.ok, d: await r.json() }))
      .then(({ ok, d }) => {
        if (!active) return;
        if (!ok) {
          setError(d.error || "Unable to load admin overview.");
        } else {
          setData(d);
        }
        setLoading(false);
      })
      .catch(() => {
        if (active) {
          setError("Network error loading overview.");
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  async function quickUpdateUser(userId: string, patch: Record<string, string>) {
    setBusyMsg("");
    setError("");
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, ...patch }),
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(d.error || "Action requires Super Admin role.");
      return;
    }
    setBusyMsg("User record updated & synced to MongoDB.");
    await refreshOverview();
  }

  async function quickPaymentAction(
    paymentRecordId: string,
    status: "PAID" | "FAILED" | "REFUNDED"
  ) {
    setBusyMsg("");
    setError("");
    const res = await fetch("/api/admin/payments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "update-payment-status",
        paymentRecordId,
        status,
        reason: `Admin marked ${status} from Executive Overview`,
      }),
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(d.error || "Payment update requires Super Admin role.");
      return;
    }
    setBusyMsg(`Payment order updated to ${status}.`);
    await refreshOverview();
  }

  async function toggleMaintenance() {
    if (!data) return;
    setBusyMsg("");
    setError("");
    const nextSettings = {
      ...data.platformSettings,
      maintenanceMode: !data.platformSettings.maintenanceMode,
    };
    const res = await fetch("/api/admin/ai-review", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entity: "PLATFORM_SETTINGS", data: nextSettings }),
    });
    if (!res.ok) {
      setError("Only Super Admin can toggle Maintenance Mode.");
      return;
    }
    setBusyMsg(
      `Maintenance mode turned ${nextSettings.maintenanceMode ? "ON" : "OFF"}.`
    );
    await refreshOverview();
  }

  async function toggleFlag(flag: FeatureFlag) {
    setBusyMsg("");
    setError("");
    const res = await fetch("/api/admin/ai-review", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entity: "FEATURE_FLAG",
        key: flag.key,
        enabled: !flag.enabled,
      }),
    });
    if (!res.ok) {
      setError("Only Super Admin can toggle feature flags.");
      return;
    }
    setBusyMsg(`Feature "${flag.label}" ${!flag.enabled ? "enabled" : "disabled"}.`);
    await refreshOverview();
  }

  const m = data?.metrics;
  const health = data?.systemHealth;
  const breakdownTotal = data
    ? Math.max(
        1,
        data.planBreakdown.FREE +
          data.planBreakdown.STARTER +
          data.planBreakdown.AI_COACH +
          data.planBreakdown.PRO
      )
    : 1;

  return (
    <AdminShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              Admin Executive Control Centre
            </h1>
            <p className="text-xs text-slate-600 mt-0.5">
              Live MongoDB operations across user registrations, plan controls, Razorpay payments, syllabus CMS, and platform flags.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={refreshOverview}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh Live Data
            </button>
            <Link
              href="/admin/users"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white text-xs font-bold"
            >
              <Users className="w-3.5 h-3.5" /> Manage Users
            </Link>
            <Link
              href="/admin/subscriptions"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
            >
              <CreditCard className="w-3.5 h-3.5" /> Plans &amp; Payments
            </Link>
          </div>
        </div>

        {busyMsg && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-semibold">
            {busyMsg}
          </div>
        )}
        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-semibold">
            {error}
          </div>
        )}

        {/* System Health & Live Infrastructure Bar */}
        {health && (
          <div className="bg-white rounded-2xl border border-[#eadcdf] p-4 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 font-bold text-[#7a0d27] mr-1">
                <Database className="w-3.5 h-3.5" /> Infrastructure:
              </span>
              <Badge tone={health.mongoConnected ? "green" : health.mongoConfigured ? "red" : "amber"}>
                DB: {health.mongoConnected ? "MongoDB Connected" : health.mongoConfigured ? "Mongo Error" : "Local Store"}
              </Badge>
              <Badge tone={health.emailConfigured ? "green" : "amber"}>
                Email OTP: {health.emailConfigured ? health.emailProvider.toUpperCase() : "Not Configured"}
              </Badge>
              <Badge tone={health.razorpayConfigured ? "green" : "red"}>
                Razorpay: {health.razorpayConfigured ? `${health.razorpayMode.toUpperCase()} Ready` : "Unconfigured"}
              </Badge>
              <Badge tone={health.razorpayWebhookConfigured ? "green" : "amber"}>
                Webhook: {health.razorpayWebhookConfigured ? "Signed Secret Active" : "Secret Missing"}
              </Badge>
              <Badge tone={health.dummyPaymentEnabled ? "blue" : "slate"}>
                Dummy Sandbox: {health.dummyPaymentEnabled ? "ON" : "OFF"}
              </Badge>
            </div>
            <button
              type="button"
              onClick={toggleMaintenance}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border transition ${
                health.maintenanceMode
                  ? "bg-rose-600 text-white border-rose-700"
                  : "bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100"
              }`}
            >
              Maintenance Mode: {health.maintenanceMode ? "ON (Click to Disable)" : "OFF"}
            </button>
          </div>
        )}

        {/* Executive KPI Grid */}
        {m && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
                <span>Registered Students</span>
                <Users className="w-4 h-4 text-[#7a0d27]" />
              </div>
              <div className="text-2xl font-extrabold text-slate-900">{m.totalStudents}</div>
              <div className="text-[11px] text-slate-500">
                Real signups: <strong>{m.realRegisteredStudents}</strong> • Verified:{" "}
                <strong>{m.verifiedStudentsCount}</strong> • Pending OTP:{" "}
                <strong>{m.pendingOtpSignupsCount}</strong>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
                <span>Total Verified Revenue</span>
                <IndianRupee className="w-4 h-4 text-emerald-700" />
              </div>
              <div className="text-2xl font-extrabold text-emerald-700">
                ₹{m.totalRevenueInr.toLocaleString("en-IN")}
              </div>
              <div className="text-[11px] text-slate-500">
                Razorpay: <strong>₹{m.razorpayRevenueInr}</strong> • Sandbox:{" "}
                <strong>₹{m.dummyRevenueInr}</strong> • Paid orders: <strong>{m.paidPaymentsCount}</strong>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
                <span>Paid &amp; Active Plans</span>
                <CreditCard className="w-4 h-4 text-amber-600" />
              </div>
              <div className="text-2xl font-extrabold text-slate-900">
                {m.activePaidSubscriptions}{" "}
                <span className="text-xs font-semibold text-slate-400">
                  / {m.activeSubscriptions} subs
                </span>
              </div>
              <div className="text-[11px] text-slate-500">
                Onboarded: <strong>{m.onboardedStudentsCount}</strong> • Active sessions:{" "}
                <strong>{m.activeSessionsCount}</strong>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
                <span>Operations &amp; Content</span>
                <Activity className="w-4 h-4 text-blue-700" />
              </div>
              <div className="text-2xl font-extrabold text-slate-900">
                {m.totalQuestions}{" "}
                <span className="text-xs font-semibold text-slate-400">MCQs</span>
              </div>
              <div className="text-[11px] text-slate-500">
                Study hrs: <strong>{m.totalStudyHoursLogged}h</strong> • AI Queue:{" "}
                <strong>{m.pendingAiReviews}</strong> • Tickets: <strong>{m.openSupportTickets}</strong>
              </div>
            </div>
          </div>
        )}

        {/* Plan Distribution + Quick Navigation & Feature Flags */}
        {data && (
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-slate-900 text-sm">Students by Plan Tier</h2>
                <Link href="/admin/subscriptions" className="text-xs font-bold text-[#7a0d27] hover:underline">
                  Edit Prices →
                </Link>
              </div>
              <div className="space-y-2.5 text-xs">
                {(
                  [
                    { code: "FREE", label: "Free (₹0)", color: "bg-slate-500" },
                    { code: "STARTER", label: "Starter (₹99/mo)", color: "bg-sky-600" },
                    { code: "AI_COACH", label: "AI Coach (₹199/mo)", color: "bg-amber-600" },
                    { code: "PRO", label: "Pro (₹299/mo)", color: "bg-[#7a0d27]" },
                  ] as const
                ).map((item) => {
                  const count = data.planBreakdown[item.code] || 0;
                  const pct = Math.round((count / breakdownTotal) * 100);
                  return (
                    <div key={item.code} className="space-y-1">
                      <div className="flex justify-between">
                        <span className="font-semibold text-slate-700">{item.label}</span>
                        <span className="font-bold text-slate-900">
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div className={`h-full ${item.color}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-2 text-[11px] text-slate-600">
                <span>Staff: <strong>{data.metrics.staffCount}</strong></span>
                <span>• Suspended: <strong>{data.metrics.suspendedStudents}</strong></span>
                <span>• Locked: <strong>{data.metrics.lockedAccountsCount}</strong></span>
              </div>
            </div>

            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#7a0d27]" /> Feature Flags &amp; Module Controls
                </h2>
                <Link href="/admin/settings" className="text-xs font-bold text-[#7a0d27] hover:underline">
                  Global Settings →
                </Link>
              </div>
              <div className="grid sm:grid-cols-2 gap-2.5">
                {data.featureFlags.map((flag) => (
                  <div
                    key={flag.key}
                    className="p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 truncate">{flag.label}</div>
                      <div className="text-[11px] text-slate-500 truncate">{flag.description}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleFlag(flag)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 ${
                        flag.enabled
                          ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                          : "bg-slate-200 hover:bg-slate-300 text-slate-700"
                      }`}
                    >
                      {flag.enabled ? "ON" : "OFF"}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Live User Registrations & Direct Controls */}
        {data && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-bold text-slate-900 text-sm">
                  Registered Users &amp; Live Account Controls
                </h2>
                <p className="text-[11px] text-slate-500">
                  Review recent registrations, change active plans, suspend/restore accounts, or inspect full study &amp; payment history.
                </p>
              </div>
              <Link href="/admin/users" className="text-xs font-bold text-[#7a0d27] hover:underline">
                Open Full User Manager ({data.metrics.totalUsers}) →
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3">User</th>
                    <th className="py-2.5 px-3">Registration / Login</th>
                    <th className="py-2.5 px-3">Plan Override</th>
                    <th className="py-2.5 px-3">Paid</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.recentRegistrations.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50/60">
                      <td className="py-2.5 px-3">
                        <div className="font-bold text-slate-900 flex items-center gap-1.5">
                          <span>{u.fullName}</span>
                          {!u.isDemoAccount && u.role === "student" && (
                            <Badge tone="blue">Real</Badge>
                          )}
                          {u.role !== "student" && (
                            <Badge tone="purple">{u.role}</Badge>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500">{u.email}</div>
                      </td>
                      <td className="py-2.5 px-3 text-[11px] text-slate-600">
                        <div>Joined: {u.createdAt.slice(0, 10)}</div>
                        <div>
                          Verified: {u.emailVerified ? "Yes" : "No"} • Onboarded:{" "}
                          {u.onboardingCompleted ? "Yes" : "Pending"}
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <select
                          aria-label={`Plan for ${u.email}`}
                          value={u.planCode}
                          onChange={(e) =>
                            quickUpdateUser(u.id, { planCode: e.target.value })
                          }
                          className="px-2 py-1 rounded-lg border border-slate-300 bg-white font-semibold"
                        >
                          <option value="FREE">FREE</option>
                          <option value="STARTER">STARTER</option>
                          <option value="AI_COACH">AI_COACH</option>
                          <option value="PRO">PRO</option>
                        </select>
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-slate-900">
                        ₹{u.paidTotalInr}
                      </td>
                      <td className="py-2.5 px-3">
                        <Badge
                          tone={
                            u.status !== "active"
                              ? "red"
                              : u.isLocked
                              ? "amber"
                              : "green"
                          }
                        >
                          {u.isLocked ? "LOCKED" : u.status.toUpperCase()}
                        </Badge>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Link
                            href={`/admin/users?userId=${encodeURIComponent(u.id)}`}
                            className="px-2.5 py-1 rounded-lg bg-[#fdf2f4] border border-[#e7c5ce] text-[#7a0d27] font-bold"
                          >
                            Details
                          </Link>
                          <button
                            type="button"
                            onClick={() =>
                              quickUpdateUser(u.id, {
                                status: u.status === "active" ? "suspended" : "active",
                              })
                            }
                            className="px-2.5 py-1 rounded-lg border border-slate-300 hover:bg-slate-100 font-semibold"
                          >
                            {u.status === "active" ? "Suspend" : "Restore"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Pending Email OTP Registrations (if any) */}
        {data && data.pendingRegistrations.length > 0 && (
          <div className="bg-white rounded-2xl border border-amber-200 p-5 shadow-xs space-y-3">
            <h2 className="font-bold text-amber-950 text-sm">
              Pending Email OTP Signups ({data.pendingRegistrations.length})
            </h2>
            <div className="divide-y divide-amber-100 text-xs">
              {data.pendingRegistrations.map((pr) => (
                <div key={pr.id} className="py-2 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-slate-900">{pr.fullName}</span> ({pr.email})
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-slate-600">
                    <Badge tone="amber">Intended: {pr.intendedPlanCode}</Badge>
                    <span>Attempts: {pr.attempts}/5</span>
                    <span>Expires: {pr.expiresAt.slice(11, 16)} UTC</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recent Payments & Audit Trail */}
        {data && (
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-slate-900 text-sm">
                  Recent Payment Transactions ({data.metrics.totalPaymentsCount})
                </h2>
                <Link href="/admin/subscriptions" className="text-xs font-bold text-[#7a0d27] hover:underline">
                  Full Payments Ledger →
                </Link>
              </div>
              {data.recentPayments.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No payment transactions recorded yet. Test orders created via Razorpay or Dummy checkout will appear here immediately.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {data.recentPayments.slice(0, 8).map((pay) => (
                    <div key={pay.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 truncate">
                          {pay.userEmail || pay.userId} • {pay.planCode} ({pay.billingCycle}) — ₹{pay.amountInr}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {pay.invoiceNumber ? `${pay.invoiceNumber} • ` : ""}
                          {pay.orderId} • {pay.gateway || "DUMMY"}
                          {pay.paymentDetailsLabel ? ` • ${pay.paymentDetailsLabel}` : ""}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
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
                        {pay.status === "CREATED" && (
                          <button
                            type="button"
                            onClick={() => quickPaymentAction(pay.id, "PAID")}
                            className="px-2 py-0.5 rounded bg-emerald-700 text-white text-[10px] font-bold"
                          >
                            Verify Paid
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#7a0d27]" /> Recent Admin &amp; Auth Audit Trail
                </h2>
                <Link href="/admin/audit-logs" className="text-xs font-bold text-[#7a0d27] hover:underline">
                  View All →
                </Link>
              </div>
              <div className="divide-y divide-slate-100">
                {data.recentAuditLogs.slice(0, 10).map((log) => (
                  <div key={log.id} className="py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <span className="font-bold text-slate-900">{log.action}</span>
                      <span className="text-slate-500 ml-1.5 break-all">{log.details}</span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Badge tone="slate">{log.actorRole}</Badge>
                      <span className="text-[11px] text-slate-400">
                        {log.createdAt.slice(0, 16).replace("T", " ")}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
