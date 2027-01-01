"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  Bell,
  CreditCard,
  Database,
  Download,
  Eye,
  IndianRupee,
  Laptop,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { Badge } from "@/components/ui/Badge";
import { normalizeModuleAccess } from "@/lib/permissions/entitlements";
import { downloadCsvFile } from "@/lib/utils/csv";
import type {
  AuditLog,
  FeatureFlag,
  ModuleAccess,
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
  moduleAccess?: ModuleAccess;
  emailVerified: boolean;
  onboardingCompleted: boolean;
  isDemoAccount: boolean;
  isLocked: boolean;
  examGroup: string | null;
  paidTotalInr: number;
  studyHoursLogged?: number;
  ayushiSelectedExams?: string[];
  ayushiRecordsCount?: number;
  ayushiHoursLogged?: number;
  ayushiCompletedTopicsCount?: number;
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

interface DailySeriesPoint {
  date: string;
  label: string;
  registrations: number;
  paidOrders: number;
  revenueInr: number;
  studyHours: number;
  testAttempts: number;
}

interface LiveSessionRow {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  role: string;
  planCode?: PlanCode;
  ipAddress: string;
  userAgent: string;
  lastActiveAt: string;
  expiresAt: string;
}

interface OverviewPayload {
  scope: "live" | "all";
  demoUsersCount: number;
  syncedAt?: string;
  demoModeEnabled?: boolean;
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
    paidConversionPct: number;
    pendingAiReviews: number;
    openSupportTickets: number;
    totalPaymentsCount: number;
    paidPaymentsCount: number;
    failedPaymentsCount: number;
    createdPaymentsCount: number;
    refundedPaymentsCount: number;
    razorpayRevenueInr: number;
    adminGrantRevenueInr: number;
    dummyRevenueInr: number;
    totalRevenueInr: number;
    totalStudyHoursLogged: number;
    testAttemptsCount: number;
    avgTestAccuracy: number;
    activeStudyPlansCount: number;
  };
  planBreakdown: Record<"FREE" | "STARTER" | "AI_COACH" | "PRO", number>;
  examBreakdown: Record<"GROUP_B" | "GROUP_C" | "BOTH" | "NO_GOAL", number>;
  conversionFunnel: {
    registered: number;
    emailVerified: number;
    onboarded: number;
    activeStudy: number;
    paidTier: number;
  };
  dailySeries: DailySeriesPoint[];
  aiStats: {
    totalRequests: number;
    estimatedCostInr: number;
    totalRatings: number;
    positiveRatings: number;
    helpfulPct: number;
    byFeature: Array<{ feature: string; count: number }>;
  };
  activeSessions: LiveSessionRow[];
  recentRegistrations: AdminUserOverviewRow[];
  ayushiSummary?: {
    enabledUsersCount: number;
    activeRecordsCount: number;
    completedSessionsCount: number;
    liveRunningTimersCount: number;
    totalStudyHours: number;
    users: AdminUserOverviewRow[];
  };
  pendingRegistrations: PendingRegRow[];
  recentPayments: EnrichedPaymentRow[];
  subscriptionPlans: SubscriptionPlan[];
  featureFlags: FeatureFlag[];
  platformSettings: PlatformSettings;
  recentAuditLogs: AuditLog[];
  systemHealth: {
    mongoConfigured: boolean;
    mongoConnected: boolean;
    mongoCollectionCounts: Record<string, number> | null;
    emailConfigured: boolean;
    emailProvider: string;
    razorpayConfigured: boolean;
    razorpayMode: "test" | "live" | "unconfigured";
    razorpayWebhookConfigured: boolean;
    dummyPaymentEnabled: boolean;
    maintenanceMode: boolean;
  };
}

type SeriesMetric = "registrations" | "revenueInr" | "studyHours" | "testAttempts";

export default function AdminOverviewPage() {
  const [data, setData] = useState<OverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [chartMetric, setChartMetric] = useState<SeriesMetric>("registrations");
  const [busyMsg, setBusyMsg] = useState("");
  const [error, setError] = useState("");

  // Broadcast notification state
  const [notifTargetType, setNotifTargetType] = useState<"ALL_STUDENTS" | "PLAN_TIER" | "SINGLE_USER">(
    "ALL_STUDENTS"
  );
  const [notifPlan, setNotifPlan] = useState<PlanCode>("FREE");
  const [notifUserId, setNotifUserId] = useState("");
  const [notifTitle, setNotifTitle] = useState("");
  const [notifMessage, setNotifMessage] = useState("");
  const [notifHref, setNotifHref] = useState("/dashboard");
  const [sendingNotif, setSendingNotif] = useState(false);

  const refreshOverview = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/overview", {
        cache: "no-store",
      });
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
    const load = () =>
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
    load();
    if (!autoRefresh) {
      return () => {
        active = false;
      };
    }
    const timer = setInterval(load, 30000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [autoRefresh]);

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
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("mpsc-user-updated"));
    }
    await refreshOverview();
  }

  async function quickDeleteUser(userId: string, email: string) {
    if (
      typeof window !== "undefined" &&
      !window.confirm(
        `Permanently delete user "${email}" and all their sessions & records from the database?`
      )
    ) {
      return;
    }
    setBusyMsg("");
    setError("");
    const res = await fetch(`/api/admin/users?userId=${encodeURIComponent(userId)}`, {
      method: "DELETE",
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(d.error || "User deletion failed.");
      return;
    }
    setBusyMsg(`Permanently deleted ${email} from database and revoked active sessions.`);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("mpsc-user-updated"));
    }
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
    setBusyMsg(`Maintenance mode turned ${nextSettings.maintenanceMode ? "ON" : "OFF"}.`);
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

  async function handleBroadcastNotification(e: React.FormEvent) {
    e.preventDefault();
    setSendingNotif(true);
    setBusyMsg("");
    setError("");
    try {
      const res = await fetch("/api/admin/overview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "broadcast-notification",
          targetType: notifTargetType,
          targetPlan: notifPlan,
          targetUserId: notifUserId,
          title: notifTitle,
          message: notifMessage,
          href: notifHref,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(d.error || "Failed to send notification.");
      } else {
        setBusyMsg(`Delivered notification to ${d.sentCount} user(s) in MongoDB.`);
        setNotifTitle("");
        setNotifMessage("");
        await refreshOverview();
      }
    } finally {
      setSendingNotif(false);
    }
  }

  async function handleRevokeSession(sessionId: string) {
    setBusyMsg("");
    setError("");
    const res = await fetch("/api/admin/overview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "revoke-session", sessionId }),
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(d.error || "Failed to revoke session.");
      return;
    }
    setBusyMsg("Session revoked cleanly and logged in audit trail.");
    await refreshOverview();
  }

  async function handlePurgeDatabaseNoise() {
    if (!confirm("Remove any expired OTPs and legacy dummy checkout records from MongoDB?")) return;
    setBusyMsg("");
    setError("");
    const res = await fetch("/api/admin/overview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "purge-dummy-data", removeDummyPayments: true }),
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(d.error || "Cleanup failed.");
      return;
    }
    setBusyMsg(
      `MongoDB cleanup complete: ${d.usersRemoved || 0} demo user(s), ${d.paymentsRemoved || 0} test order(s), ${d.expiredOtpsRemoved || 0} expired OTP(s) removed.`
    );
    await refreshOverview();
  }

  function exportSeriesCsv() {
    if (!data) return;
    downloadCsvFile(
      `myprepmaster-14day-${new Date().toISOString().slice(0, 10)}.csv`,
      ["Date", "Registrations", "Paid Orders", "Revenue (INR)", "Study Hours", "Test Attempts"],
      data.dailySeries.map((pt) => [
        pt.date,
        pt.registrations,
        pt.paidOrders,
        pt.revenueInr,
        pt.studyHours,
        pt.testAttempts,
      ])
    );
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

  const seriesValues = data ? data.dailySeries.map((pt) => pt[chartMetric]) : [0];
  const maxSeriesVal = Math.max(1, ...seriesValues);
  const seriesSum = seriesValues.reduce((acc, v) => acc + v, 0);

  return (
    <AdminShell>
      <div className="space-y-6">
        {/* Top Executive Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#7a0d27]">
              Production Database Console &bull; Zero Simulated Metrics
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-0.5">
              Admin Executive Control Centre
            </h1>
            <p className="text-xs text-slate-600 mt-0.5">
              Real-time MongoDB metrics, 14-day revenue &amp; engagement trends, user &amp; payment controls, session governance, and announcements.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {data?.syncedAt && (
              <span className="text-[11px] font-medium text-slate-500 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200">
                Synced {new Date(data.syncedAt).toLocaleTimeString()}
              </span>
            )}
            <button
              type="button"
              onClick={() => setAutoRefresh((v) => !v)}
              className={`px-3 py-2 rounded-xl border text-xs font-semibold transition ${
                autoRefresh
                  ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                  : "bg-white border-slate-300 text-slate-600"
              }`}
            >
              Auto-Sync: {autoRefresh ? "ON (30s)" : "OFF"}
            </button>
            <button
              type="button"
              onClick={() => refreshOverview()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              Sync Now
            </button>
            <Link
              href="/admin/student-dashboard?tab=AYUSHI"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#e5b339] hover:bg-[#d49a24] text-[#2b1016] text-xs font-extrabold"
            >
              <Sparkles className="w-3.5 h-3.5" /> Ayushi Aim Dashboards
            </Link>
            <Link
              href="/admin/student-dashboard"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#e7c5ce] bg-[#fdf2f4] hover:bg-[#fae4e8] text-[#7a0d27] text-xs font-bold"
            >
              <Eye className="w-3.5 h-3.5" /> Student Inspector
            </Link>
            <Link
              href="/admin/users"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white text-xs font-bold"
            >
              <Users className="w-3.5 h-3.5" /> Users
            </Link>
            <Link
              href="/admin/subscriptions"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
            >
              <CreditCard className="w-3.5 h-3.5" /> Payments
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

        {/* MongoDB Infrastructure + Collection Counts */}
        {health && (
          <div className="bg-white rounded-2xl border border-[#eadcdf] p-4 shadow-xs space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 font-bold text-[#7a0d27] mr-1">
                  <Database className="w-3.5 h-3.5" /> Live Production Health:
                </span>
                <Badge tone={health.mongoConnected ? "green" : health.mongoConfigured ? "red" : "amber"}>
                  {health.mongoConnected
                    ? "MongoDB Atlas Connected"
                    : health.mongoConfigured
                    ? "MongoDB Error"
                    : "Local File Store"}
                </Badge>
                <Badge tone={health.emailConfigured ? "green" : "amber"}>
                  OTP Email: {health.emailConfigured ? health.emailProvider.toUpperCase() : "Unconfigured"}
                </Badge>
                <Badge tone={health.razorpayConfigured ? "green" : "red"}>
                  Razorpay: {health.razorpayConfigured ? `${health.razorpayMode.toUpperCase()} Ready` : "Unconfigured"}
                </Badge>
                <Badge tone={health.razorpayWebhookConfigured ? "green" : "amber"}>
                  Webhook: {health.razorpayWebhookConfigured ? "Signed Active" : "Secret Unset"}
                </Badge>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handlePurgeDatabaseNoise}
                  className="px-3 py-1.5 rounded-lg text-[11px] font-semibold border border-slate-300 bg-white hover:bg-slate-50 text-slate-700"
                >
                  Clean Expired OTPs &amp; Sandbox Rows
                </button>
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
            </div>

            {health.mongoCollectionCounts && (
              <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-2 text-[11px] text-slate-600">
                <span className="font-bold text-slate-800 mr-1">MongoDB Collections:</span>
                {Object.entries(health.mongoCollectionCounts).map(([col, count]) => (
                  <span
                    key={col}
                    className="px-2 py-0.5 rounded-md bg-slate-50 border border-slate-200 font-mono"
                  >
                    {col}: <strong>{count}</strong>
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Executive KPI Grid (Live Database Cards) */}
        {m && (
          <div className="grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-1 min-w-0">
              <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
                <span>Students (MongoDB Live)</span>
                <Users className="w-4 h-4 text-[#7a0d27]" />
              </div>
              <div className="text-2xl font-extrabold text-slate-900">{m.totalStudents}</div>
              <div className="text-[11px] text-slate-500">
                Verified: <strong>{m.verifiedStudentsCount}</strong> • Onboarded:{" "}
                <strong>{m.onboardedStudentsCount}</strong> • Active Plans:{" "}
                <strong>{m.activeStudyPlansCount ?? 0}</strong>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-1 min-w-0">
              <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
                <span>Verified Revenue</span>
                <IndianRupee className="w-4 h-4 text-emerald-700" />
              </div>
              <div className="text-2xl font-extrabold text-emerald-700">
                ₹{m.totalRevenueInr.toLocaleString("en-IN")}
              </div>
              <div className="text-[11px] text-slate-500">
                Razorpay: <strong>₹{m.razorpayRevenueInr}</strong> • Admin Grants:{" "}
                <strong>₹{m.adminGrantRevenueInr ?? 0}</strong> ({m.paidPaymentsCount} paid)
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-1 min-w-0">
              <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
                <span>Paid Subscriptions</span>
                <CreditCard className="w-4 h-4 text-amber-600" />
              </div>
              <div className="text-2xl font-extrabold text-slate-900">
                {m.activePaidSubscriptions}{" "}
                <span className="text-xs font-semibold text-emerald-700">
                  ({m.paidConversionPct}% conv.)
                </span>
              </div>
              <div className="text-[11px] text-slate-500">
                Active total: <strong>{m.activeSubscriptions}</strong> • Failed:{" "}
                <strong>{m.failedPaymentsCount}</strong> • Refunded:{" "}
                <strong>{m.refundedPaymentsCount}</strong>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-1 min-w-0">
              <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
                <span>Learning Activity &amp; AI</span>
                <Activity className="w-4 h-4 text-blue-700" />
              </div>
              <div className="text-2xl font-extrabold text-slate-900">
                {m.totalStudyHoursLogged}h{" "}
                <span className="text-xs font-semibold text-slate-500">
                  ({m.testAttemptsCount} tests)
                </span>
              </div>
              <div className="text-[11px] text-slate-500">
                Accuracy: <strong>{m.avgTestAccuracy}%</strong> • AI Reqs:{" "}
                <strong>{data?.aiStats.totalRequests ?? 0}</strong> (₹
                {data?.aiStats.estimatedCostInr ?? 0})
              </div>
            </div>
          </div>
        )}

        {/* 14-Day Real Time-Series Chart + Conversion Funnel */}
        {data && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-4 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                    <TrendingUp className="w-4 h-4 text-[#7a0d27]" />
                    14-Day Database Activity ({chartMetric === "revenueInr" ? `₹${seriesSum}` : seriesSum} total)
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Computed strictly from live MongoDB timestamps across users, orders, study sessions &amp; tests.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  {(
                    [
                      { id: "registrations", label: "Signups" },
                      { id: "revenueInr", label: "Revenue ₹" },
                      { id: "studyHours", label: "Study Hrs" },
                      { id: "testAttempts", label: "Tests" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setChartMetric(opt.id)}
                      className={`px-2.5 py-1 rounded-lg font-bold border ${
                        chartMetric === opt.id
                          ? "bg-[#7a0d27] text-white border-[#7a0d27]"
                          : "bg-slate-50 text-slate-700 border-slate-200"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={exportSeriesCsv}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 font-semibold text-slate-700"
                  >
                    <Download className="w-3 h-3" /> CSV
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto pb-1">
                <div
                  className="grid gap-1.5 items-end h-36 pt-3 border-b border-slate-100 pb-2 min-w-[440px]"
                  style={{ gridTemplateColumns: "repeat(14, minmax(0, 1fr))" }}
                >
                  {data.dailySeries.map((pt) => {
                    const val = pt[chartMetric];
                    const heightPct = val > 0 ? Math.max(12, Math.round((val / maxSeriesVal) * 100)) : 4;
                    return (
                      <div
                        key={pt.date}
                        title={`${pt.date}: ${val}`}
                        className="flex flex-col items-center justify-end h-full gap-1"
                      >
                        <span className="text-[9px] font-bold text-slate-700">
                          {val > 0 ? (chartMetric === "revenueInr" ? `₹${val}` : val) : ""}
                        </span>
                        <div
                          className={`w-full rounded-t transition-all ${
                            val > 0 ? "bg-[#7a0d27]" : "bg-slate-200"
                          }`}
                          style={{ height: `${heightPct}%` }}
                        />
                        <span className="text-[9px] text-slate-400">{pt.label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Funnel + Plan Tiers + Exam Targets */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-4 min-w-0">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-slate-900 text-sm">Conversion &amp; Tier Mix</h2>
                <Link href="/admin/analytics" className="text-xs font-bold text-[#7a0d27] hover:underline">
                  Analytics →
                </Link>
              </div>
              <div className="space-y-2 text-xs">
                {[
                  { label: "1. Registered", val: data.conversionFunnel.registered },
                  { label: "2. Email Verified", val: data.conversionFunnel.emailVerified },
                  { label: "3. Onboarded", val: data.conversionFunnel.onboarded },
                  { label: "4. Active Study/Tests", val: data.conversionFunnel.activeStudy },
                  { label: "5. Paid Plan", val: data.conversionFunnel.paidTier },
                ].map((step) => {
                  const pct =
                    data.conversionFunnel.registered > 0
                      ? Math.round((step.val / data.conversionFunnel.registered) * 100)
                      : 0;
                  return (
                    <div key={step.label} className="space-y-0.5">
                      <div className="flex justify-between text-[11px]">
                        <span className="font-semibold text-slate-700">{step.label}</span>
                        <span className="font-bold text-slate-900">
                          {step.val} ({pct}%)
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                        <div className="h-full bg-[#7a0d27]" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-2 text-[11px]">
                {(
                  [
                    { code: "FREE", label: "Free" },
                    { code: "STARTER", label: "Starter" },
                    { code: "AI_COACH", label: "AI Coach" },
                    { code: "PRO", label: "Pro" },
                  ] as const
                ).map((tier) => (
                  <div key={tier.code} className="p-2 rounded-lg bg-slate-50 border border-slate-200 flex justify-between">
                    <span className="font-semibold text-slate-600">{tier.label}</span>
                    <strong className="text-slate-900">
                      {data.planBreakdown[tier.code]} (
                      {Math.round((data.planBreakdown[tier.code] / breakdownTotal) * 100)}%)
                    </strong>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Broadcast Notification Tool + Live Active Sessions Monitor */}
        {data && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
            <form
              onSubmit={handleBroadcastNotification}
              className="bg-white rounded-2xl border border-[#eadcdf] p-4 sm:p-5 shadow-xs space-y-3 text-xs min-w-0"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                  <Bell className="w-4 h-4 text-[#7a0d27]" /> Send Student Notification / Announcement
                </h2>
                <Badge tone="maroon">MongoDB Live</Badge>
              </div>
              <div className="grid sm:grid-cols-2 gap-2">
                <select
                  value={notifTargetType}
                  onChange={(e) =>
                    setNotifTargetType(
                      e.target.value as "ALL_STUDENTS" | "PLAN_TIER" | "SINGLE_USER"
                    )
                  }
                  className="px-2.5 py-2 rounded-lg border border-slate-300 bg-white font-semibold"
                >
                  <option value="ALL_STUDENTS">All Active Students</option>
                  <option value="PLAN_TIER">Students on Specific Plan</option>
                  <option value="SINGLE_USER">Specific Student Account</option>
                </select>
                {notifTargetType === "PLAN_TIER" ? (
                  <select
                    value={notifPlan}
                    onChange={(e) => setNotifPlan(e.target.value as PlanCode)}
                    className="px-2.5 py-2 rounded-lg border border-slate-300 bg-white font-semibold"
                  >
                    <option value="FREE">FREE Plan</option>
                    <option value="STARTER">STARTER Plan</option>
                    <option value="AI_COACH">AI_COACH Plan</option>
                    <option value="PRO">PRO Plan</option>
                  </select>
                ) : notifTargetType === "SINGLE_USER" ? (
                  <select
                    value={notifUserId}
                    onChange={(e) => setNotifUserId(e.target.value)}
                    required
                    className="px-2.5 py-2 rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="">Select user...</option>
                    {data.recentRegistrations.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.fullName} ({u.email})
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    value={notifHref}
                    onChange={(e) => setNotifHref(e.target.value)}
                    placeholder="Target link (e.g. /subscription)"
                    className="px-2.5 py-2 rounded-lg border border-slate-300"
                  />
                )}
              </div>
              <input
                required
                value={notifTitle}
                onChange={(e) => setNotifTitle(e.target.value)}
                placeholder="Announcement Title (e.g. MPSC Combined Test Live)"
                className="w-full px-3 py-2 rounded-lg border border-slate-300"
              />
              <textarea
                required
                rows={2}
                value={notifMessage}
                onChange={(e) => setNotifMessage(e.target.value)}
                placeholder="Message delivered directly to student bell notifications..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300"
              />
              <button
                type="submit"
                disabled={sendingNotif}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white font-bold"
              >
                <Send className="w-3.5 h-3.5" />
                {sendingNotif ? "Sending..." : "Deliver In-App Notification"}
              </button>
            </form>

            {/* Live Active Sessions Monitor */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-3 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                  <Laptop className="w-4 h-4 text-[#7a0d27]" />
                  Live Active Sessions ({data.metrics.activeSessionsCount})
                </h2>
                <span className="text-[11px] text-slate-500">MongoDB Session Registry</span>
              </div>
              {data.activeSessions.length === 0 ? (
                <p className="text-xs text-slate-500 py-4">
                  No active unexpired login sessions in this scope right now.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 max-h-64 overflow-y-auto">
                  {data.activeSessions.map((sess) => (
                    <div
                      key={sess.id}
                      className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="font-bold text-slate-900 flex flex-wrap items-center gap-1.5 break-all">
                          <span>{sess.userEmail || sess.userName}</span>
                          <Badge tone="slate">{sess.role}</Badge>
                          <Badge tone="maroon">{sess.planCode || "FREE"}</Badge>
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          IP: {sess.ipAddress} • Active {sess.lastActiveAt.slice(0, 16).replace("T", " ")}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <select
                          aria-label={`Session plan override for ${sess.userEmail || sess.userId}`}
                          value={sess.planCode || "FREE"}
                          onChange={(e) =>
                            quickUpdateUser(sess.userId, { planCode: e.target.value })
                          }
                          className="px-2 py-1 rounded-lg border border-slate-300 bg-white font-semibold text-[11px]"
                        >
                          <option value="FREE">FREE</option>
                          <option value="STARTER">STARTER</option>
                          <option value="AI_COACH">AI_COACH</option>
                          <option value="PRO">PRO</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => handleRevokeSession(sess.id)}
                          className="px-2 py-1 rounded-lg border border-amber-300 text-amber-800 hover:bg-amber-50 text-[11px] font-semibold"
                        >
                          Revoke
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            quickDeleteUser(sess.userId, sess.userEmail || sess.userId)
                          }
                          className="px-2 py-1 rounded-lg border border-rose-300 text-rose-700 hover:bg-rose-50 text-[11px] font-semibold"
                        >
                          Delete User
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Feature Flags Quick Control */}
        {data && (
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-3 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#7a0d27]" /> Feature Flags &amp; Module Switches
              </h2>
              <Link href="/admin/settings" className="text-xs font-bold text-[#7a0d27] hover:underline">
                Global Platform Settings →
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {data.featureFlags.map((flag) => (
                <div
                  key={flag.key}
                  className="p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-2 text-xs min-w-0"
                >
                  <div className="min-w-0 flex-1">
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
        )}

        {/* Ayushi Aim Module — Active Users & Direct Complete Dashboard Links */}
        {data?.ayushiSummary && (
          <div className="bg-white rounded-2xl border border-[#eadcdf] p-4 sm:p-5 shadow-xs space-y-3.5 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <h2 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#7a0d27]" />
                  Ayushi Aim Users &amp; Complete Dashboards ({data.ayushiSummary.enabledUsersCount} enabled)
                </h2>
                <p className="text-[11px] text-slate-500">
                  Total Ayushi Study: <strong>{data.ayushiSummary.totalStudyHours}h</strong> across{" "}
                  <strong>{data.ayushiSummary.activeRecordsCount}</strong> saved record(s) &bull; Live running timers:{" "}
                  <strong>{data.ayushiSummary.liveRunningTimersCount}</strong>
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  href="/admin/ayushi-aim"
                  className="px-3 py-1.5 rounded-xl border border-[#e7c5ce] bg-[#fdf2f4] hover:bg-[#fae4e8] text-[#7a0d27] text-xs font-bold"
                >
                  Ayushi Aim Syllabus
                </Link>
                <Link
                  href="/admin/student-dashboard?tab=AYUSHI"
                  className="px-3 py-1.5 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Eye className="w-3.5 h-3.5 text-[#e5b339]" /> Inspect All Ayushi Users →
                </Link>
              </div>
            </div>

            {data.ayushiSummary.users.length === 0 ? (
              <p className="text-xs text-slate-500 py-2">
                No users currently have Ayushi Aim access enabled. Enable <strong>Ayushi Aim Only</strong> or{" "}
                <strong>Both Modules</strong> on any user below to inspect their Ayushi Aim dashboard.
              </p>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                {data.ayushiSummary.users.slice(0, 6).map((au) => (
                  <div
                    key={au.id}
                    className="p-3 rounded-xl bg-[#faf6f2] border border-[#eadcdf] flex flex-col justify-between gap-2"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="font-extrabold text-[#1f1216] truncate">{au.fullName}</span>
                        <Badge tone={au.moduleAccess === "AYUSHI_ONLY" ? "maroon" : "purple"}>
                          {au.moduleAccess === "AYUSHI_ONLY" ? "AYUSHI ONLY" : au.moduleAccess === "BOTH" ? "BOTH" : "HISTORY"}
                        </Badge>
                      </div>
                      <div className="text-[11px] text-[#6e5a60] truncate">{au.email}</div>
                      <div className="text-[11px] text-[#4b383d]">
                        Exams: <strong>{au.ayushiSelectedExams?.length ? au.ayushiSelectedExams.join(", ") : "Not set"}</strong>
                      </div>
                      <div className="text-[11px] text-[#6e5a60]">
                        Studied: <strong className="text-[#7a0d27]">{au.ayushiHoursLogged ?? 0}h</strong> &bull; Records:{" "}
                        <strong>{au.ayushiRecordsCount ?? 0}</strong> &bull; Topics Done:{" "}
                        <strong>{au.ayushiCompletedTopicsCount ?? 0}</strong>
                      </div>
                    </div>
                    <Link
                      href={`/admin/student-dashboard?userId=${encodeURIComponent(au.id)}&tab=AYUSHI`}
                      className="w-full py-1.5 px-3 rounded-lg bg-[#7a0d27] hover:bg-[#5e091e] text-white font-bold inline-flex items-center justify-center gap-1.5 text-[11px]"
                    >
                      <Eye className="w-3.5 h-3.5 text-[#e5b339]" /> Open Complete Ayushi Dashboard
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Live User Registrations & Direct Controls */}
        {data && (
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-3 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <h2 className="font-bold text-slate-900 text-sm">
                  Registered Users ({data.metrics.totalUsers} in MongoDB)
                </h2>
                <p className="text-[11px] text-slate-500">
                  Direct MongoDB user management: change plans, suspend/restore accounts, or inspect study &amp; payment records.
                </p>
              </div>
              <Link href="/admin/users" className="text-xs font-bold text-[#7a0d27] hover:underline">
                Open Full User Manager →
              </Link>
            </div>
            {data.recentRegistrations.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">
                No registered users found in current filter scope.
              </p>
            ) : (
              <>
                {/* Mobile Registered Users Cards (< 768px) */}
                <div className="md:hidden divide-y divide-slate-100 text-xs">
                  {data.recentRegistrations.map((u) => (
                    <div key={u.id} className="py-3 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="font-bold text-slate-900 flex flex-wrap items-center gap-1.5">
                            <span className="break-words">{u.fullName}</span>
                            {u.role !== "student" && <Badge tone="purple">{u.role}</Badge>}
                          </div>
                          <div className="text-[11px] text-slate-500 break-all">{u.email}</div>
                          <div className="text-[11px] text-slate-600 mt-0.5">
                            Joined {u.createdAt.slice(0, 10)} • Verified:{" "}
                            {u.emailVerified ? "Yes" : "No"} • Onboarded:{" "}
                            {u.onboardingCompleted ? "Yes" : "Pending"}
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <Badge
                            tone={
                              u.status !== "active" ? "red" : u.isLocked ? "amber" : "green"
                            }
                          >
                            {u.isLocked ? "LOCKED" : u.status.toUpperCase()}
                          </Badge>
                          <span className="font-bold text-slate-900">₹{u.paidTotalInr}</span>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          aria-label={`Mobile plan override for ${u.email}`}
                          value={u.planCode}
                          onChange={(e) =>
                            quickUpdateUser(u.id, { planCode: e.target.value })
                          }
                          className="flex-1 min-w-[110px] px-2 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold"
                        >
                          <option value="FREE">FREE</option>
                          <option value="STARTER">STARTER</option>
                          <option value="AI_COACH">AI_COACH</option>
                          <option value="PRO">PRO</option>
                        </select>
                        <Link
                          href={`/admin/student-dashboard?userId=${encodeURIComponent(u.id)}&tab=${
                            normalizeModuleAccess(u as { moduleAccess?: ModuleAccess }) === "MPSC_ONLY" ? "MPSC" : "AYUSHI"
                          }`}
                          className="px-2.5 py-1.5 rounded-lg bg-[#7a0d27] hover:bg-[#5e091e] text-white font-bold inline-flex items-center gap-1"
                        >
                          <Eye className="w-3 h-3 text-[#e5b339]" />
                          {normalizeModuleAccess(u as { moduleAccess?: ModuleAccess }) === "MPSC_ONLY"
                            ? "Dashboard"
                            : "Ayushi / Dash"}
                        </Link>
                        <Link
                          href={`/admin/users?userId=${encodeURIComponent(u.id)}`}
                          className="px-2.5 py-1.5 rounded-lg bg-[#fdf2f4] border border-[#e7c5ce] text-[#7a0d27] font-bold"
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
                          className="px-2.5 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 font-semibold"
                        >
                          {u.status === "active" ? "Suspend" : "Restore"}
                        </button>
                        <button
                          type="button"
                          onClick={() => quickDeleteUser(u.id, u.email)}
                          className="px-2.5 py-1.5 rounded-lg border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop Table (>= 768px) */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3">User</th>
                      <th className="py-2.5 px-3">Registration / Verification</th>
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
                          <div className="font-bold text-slate-900 flex items-center gap-1.5 flex-wrap">
                            <span>{u.fullName}</span>
                            {u.role !== "student" && (
                              <Badge tone="purple">{u.role}</Badge>
                            )}
                            {u.moduleAccess && u.moduleAccess !== "MPSC_ONLY" && (
                              <Badge tone="maroon">
                                {u.moduleAccess === "AYUSHI_ONLY" ? "AYUSHI" : "MPSC + AYUSHI"}
                              </Badge>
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
                              href={`/admin/student-dashboard?userId=${encodeURIComponent(u.id)}&tab=${
                                normalizeModuleAccess(u as { moduleAccess?: ModuleAccess }) === "MPSC_ONLY"
                                  ? "MPSC"
                                  : "AYUSHI"
                              }`}
                              className="px-2.5 py-1 rounded-lg bg-[#7a0d27] hover:bg-[#5e091e] text-white font-bold inline-flex items-center gap-1"
                            >
                              <Eye className="w-3 h-3 text-[#e5b339]" />
                              {normalizeModuleAccess(u as { moduleAccess?: ModuleAccess }) === "MPSC_ONLY"
                                ? "Dashboard"
                                : "Ayushi Dash"}
                            </Link>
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
                            <button
                              type="button"
                              onClick={() => quickDeleteUser(u.id, u.email)}
                              className="px-2.5 py-1 rounded-lg border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold"
                            >
                              Delete
                            </button>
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
        )}

        {/* Pending Email OTP Registrations */}
        {data && data.pendingRegistrations.length > 0 && (
          <div className="bg-white rounded-2xl border border-amber-200 p-4 sm:p-5 shadow-xs space-y-3 min-w-0">
            <h2 className="font-bold text-amber-950 text-sm">
              Pending Email OTP Signups ({data.pendingRegistrations.length})
            </h2>
            <div className="divide-y divide-amber-100 text-xs">
              {data.pendingRegistrations.map((pr) => (
                <div key={pr.id} className="py-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0 break-all">
                    <span className="font-bold text-slate-900">{pr.fullName}</span> ({pr.email})
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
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
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-3 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-bold text-slate-900 text-sm">
                  Recent Payment Transactions ({data.metrics.totalPaymentsCount})
                </h2>
                <Link href="/admin/subscriptions" className="text-xs font-bold text-[#7a0d27] hover:underline">
                  Full Payments Ledger →
                </Link>
              </div>
              {data.recentPayments.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No payment orders recorded yet in MongoDB for this scope.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {data.recentPayments.slice(0, 8).map((pay) => (
                    <div key={pay.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                      <div className="min-w-0 flex-1">
                        <div className="font-bold text-slate-900 break-all sm:truncate">
                          {pay.userEmail || pay.userId} • {pay.planCode} ({pay.billingCycle}) — ₹{pay.amountInr}
                        </div>
                        <div className="text-[11px] text-slate-500 break-all sm:truncate">
                          {pay.invoiceNumber ? `${pay.invoiceNumber} • ` : ""}
                          {pay.orderId} • {pay.gateway || "RAZORPAY"}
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

            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-3 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#7a0d27]" /> Recent Admin &amp; Auth Audit Trail
                </h2>
                <Link href="/admin/audit-logs" className="text-xs font-bold text-[#7a0d27] hover:underline">
                  View All →
                </Link>
              </div>
              <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
                {data.recentAuditLogs.slice(0, 12).map((log) => (
                  <div key={log.id} className="py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-xs">
                    <div className="min-w-0 flex-1 break-words">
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
