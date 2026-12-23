"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { Badge } from "@/components/ui/Badge";
import { downloadCsvFile } from "@/lib/utils/csv";

interface AnalyticsResponse {
  syncedAt?: string;
  metrics: {
    totalStudents: number;
    totalStudyHoursLogged: number;
    testAttemptsCount: number;
    avgTestAccuracy: number;
    paidConversionPct: number;
    totalRevenueInr: number;
    razorpayRevenueInr: number;
    adminGrantRevenueInr: number;
    dummyRevenueInr: number;
    activePaidSubscriptions: number;
    openSupportTickets: number;
    pendingAiReviews: number;
  };
  examBreakdown: Record<"GROUP_B" | "GROUP_C" | "BOTH" | "NO_GOAL", number>;
  conversionFunnel: {
    registered: number;
    emailVerified: number;
    onboarded: number;
    activeStudy: number;
    paidTier: number;
  };
  aiStats: {
    totalRequests: number;
    estimatedCostInr: number;
    totalRatings: number;
    helpfulPct: number;
    byFeature: Array<{ feature: string; count: number }>;
  };
  dailySeries: Array<{
    date: string;
    label: string;
    registrations: number;
    paidOrders: number;
    revenueInr: number;
    studyHours: number;
    testAttempts: number;
  }>;
  productAnalytics: {
    product: {
      totalStudents: number;
      onboardedStudents: number;
      onboardingCompletionPct: number;
      avgWmpd: number;
    };
    content: {
      publishedTopics: number;
      publishedQuestions: number;
      reviewBacklog: number;
    };
    operations: {
      openSupportTickets: number;
      auditLogsCount: number;
    };
  };
}

export default function AdminAnalyticsPage() {
  const [data, setData] = useState<AnalyticsResponse | null>(null);

  useEffect(() => {
    let active = true;
    const load = () =>
      fetch("/api/admin/overview", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (active && d) setData(d);
        });
    load();
    const timer = setInterval(load, 30000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  function exportAnalyticsCsv() {
    if (!data) return;
    downloadCsvFile(
      `myprepmaster-analytics-${new Date().toISOString().slice(0, 10)}.csv`,
      ["Date", "Signups", "Paid Orders", "Revenue INR", "Study Hours", "Test Attempts"],
      data.dailySeries.map((r) => [
        r.date,
        r.registrations,
        r.paidOrders,
        r.revenueInr,
        r.studyHours,
        r.testAttempts,
      ])
    );
  }

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
              Live Product, Cohort, AI Cost &amp; Revenue Analytics
            </h1>
            <p className="text-xs text-slate-600 mt-0.5">
              100% live MongoDB metrics tracking student onboarding, WMPD retention, AI usage costs, exam cohorts, and Razorpay conversion.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {data?.syncedAt && (
              <span className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-600 font-medium">
                MongoDB Synced {new Date(data.syncedAt).toLocaleTimeString()}
              </span>
            )}
            {data && (
              <button
                type="button"
                onClick={exportAnalyticsCsv}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 font-semibold"
              >
                <Download className="w-3.5 h-3.5" /> Export 14-Day CSV
              </button>
            )}
          </div>
        </div>

        {!data ? (
          <div className="p-6 text-xs text-slate-500">Loading live MongoDB analytics...</div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-2 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-slate-500">Student Funnel</span>
                  <Badge tone="blue">MongoDB Live</Badge>
                </div>
                <div className="text-2xl font-extrabold text-slate-900">
                  {data.metrics.totalStudents} Students
                </div>
                <div className="text-xs text-slate-600 space-y-1">
                  <div>
                    Email Verified: <strong>{data.conversionFunnel.emailVerified}</strong> • Onboarded:{" "}
                    <strong>{data.conversionFunnel.onboarded}</strong> ({data.productAnalytics.product.onboardingCompletionPct}%)
                  </div>
                  <div>
                    Study Logged: <strong>{data.metrics.totalStudyHoursLogged}h</strong> • Avg Accuracy:{" "}
                    <strong>{data.metrics.avgTestAccuracy}%</strong>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-2 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-slate-500">Revenue &amp; Conversion</span>
                  <Badge tone="green">Unit Econ</Badge>
                </div>
                <div className="text-2xl font-extrabold text-emerald-700">
                  ₹{data.metrics.totalRevenueInr.toLocaleString("en-IN")}
                </div>
                <div className="text-xs text-slate-600 space-y-1">
                  <div>
                    Razorpay: <strong>₹{data.metrics.razorpayRevenueInr}</strong> • Grants:{" "}
                    <strong>₹{data.metrics.adminGrantRevenueInr ?? 0}</strong>
                  </div>
                  <div>
                    Paid Subs: <strong>{data.metrics.activePaidSubscriptions}</strong> • Conversion:{" "}
                    <strong>{data.metrics.paidConversionPct}%</strong>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-2 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-slate-500">AI Usage &amp; Cost</span>
                  <Badge tone="purple">Telemetry</Badge>
                </div>
                <div className="text-2xl font-extrabold text-slate-900">
                  {data.aiStats.totalRequests} Requests
                </div>
                <div className="text-xs text-slate-600 space-y-1">
                  <div>Estimated Cost: <strong>₹{data.aiStats.estimatedCostInr}</strong></div>
                  <div>
                    Helpful Rating:{" "}
                    <strong>
                      {data.aiStats.totalRatings > 0 ? `${data.aiStats.helpfulPct}%` : "No ratings yet"}
                    </strong>{" "}
                    ({data.aiStats.totalRatings} rated)
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-2 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-slate-500">Exam Cohorts</span>
                  <Badge tone="maroon">Active Goals</Badge>
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-xs pt-1">
                  <div>Group B: <strong>{data.examBreakdown.GROUP_B}</strong></div>
                  <div>Group C: <strong>{data.examBreakdown.GROUP_C}</strong></div>
                  <div>Combined: <strong>{data.examBreakdown.BOTH}</strong></div>
                  <div>No Goal Yet: <strong>{data.examBreakdown.NO_GOAL}</strong></div>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-2 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-slate-500">Curriculum CMS</span>
                  <Badge tone={data.productAnalytics.content.reviewBacklog > 0 ? "amber" : "green"}>
                    Queue: {data.productAnalytics.content.reviewBacklog}
                  </Badge>
                </div>
                <div className="text-2xl font-extrabold text-slate-900">
                  {data.productAnalytics.content.publishedTopics} Topics
                </div>
                <div className="text-xs text-slate-600 space-y-1">
                  <div>Published Questions: <strong>{data.productAnalytics.content.publishedQuestions}</strong></div>
                  <div>Review Backlog: <strong>{data.productAnalytics.content.reviewBacklog}</strong></div>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-2 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-slate-500">Operations &amp; AI Breakdown</span>
                  <Badge tone={data.metrics.openSupportTickets > 0 ? "amber" : "green"}>
                    Tickets: {data.metrics.openSupportTickets}
                  </Badge>
                </div>
                <div className="text-xs text-slate-600 space-y-1">
                  <div>Audit Log Events: <strong>{data.productAnalytics.operations.auditLogsCount}</strong></div>
                  {data.aiStats.byFeature.length === 0 ? (
                    <div>No AI feature usage logged in this scope yet.</div>
                  ) : (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {data.aiStats.byFeature.map((f) => (
                        <span
                          key={f.feature}
                          className="px-2 py-0.5 rounded bg-slate-100 text-[11px] font-semibold"
                        >
                          {f.feature}: {f.count}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* 14-Day Daily Breakdown */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-3 min-w-0">
              <h2 className="font-bold text-sm text-slate-900">
                Daily Activity Breakdown (Last 14 Days)
              </h2>

              {/* Mobile Cards (< 768px) */}
              <div className="md:hidden divide-y divide-slate-100 text-xs">
                {[...data.dailySeries].reverse().map((row) => (
                  <div key={row.date} className="py-2.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-slate-800">{row.date}</span>
                      <span className="font-extrabold text-emerald-700">₹{row.revenueInr}</span>
                    </div>
                    <div className="grid grid-cols-2 min-[400px]:grid-cols-4 gap-1.5 text-[11px] text-slate-600">
                      <div>Signups: <strong className="text-slate-900">{row.registrations}</strong></div>
                      <div>Orders: <strong className="text-slate-900">{row.paidOrders}</strong></div>
                      <div>Study: <strong className="text-slate-900">{row.studyHours}h</strong></div>
                      <div>Tests: <strong className="text-slate-900">{row.testAttempts}</strong></div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table (>= 768px) */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="py-2 px-3">Date</th>
                      <th className="py-2 px-3">Registrations</th>
                      <th className="py-2 px-3">Paid Orders</th>
                      <th className="py-2 px-3">Revenue (₹)</th>
                      <th className="py-2 px-3">Study Hours</th>
                      <th className="py-2 px-3">Test Attempts</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {[...data.dailySeries].reverse().map((row) => (
                      <tr key={row.date}>
                        <td className="py-2 px-3 font-mono text-slate-700">{row.date}</td>
                        <td className="py-2 px-3 font-semibold">{row.registrations}</td>
                        <td className="py-2 px-3 font-semibold">{row.paidOrders}</td>
                        <td className="py-2 px-3 font-bold text-emerald-700">₹{row.revenueInr}</td>
                        <td className="py-2 px-3">{row.studyHours}h</td>
                        <td className="py-2 px-3">{row.testAttempts}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </AdminShell>
  );
}
