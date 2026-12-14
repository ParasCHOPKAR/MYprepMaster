"use client";

import { useEffect, useState } from "react";
import { AdminShell } from "@/components/layout/AdminShell";
import { Badge } from "@/components/ui/Badge";

interface ProductAnalytics {
  product: {
    totalStudents: number;
    onboardedStudents: number;
    onboardingCompletionPct: number;
    avgWmpd: number;
  };
  ai: {
    totalRequests: number;
    estimatedCostInr: number;
    totalFeedbacks: number;
    aiHelpfulPct: number;
  };
  content: {
    publishedTopics: number;
    publishedQuestions: number;
    reviewBacklog: number;
  };
  business: {
    activePaidSubscriptions: number;
    paidConversionPct: number;
    totalRevenueInr: number;
  };
  operations: {
    openSupportTickets: number;
    auditLogsCount: number;
  };
}

export default function AdminAnalyticsPage() {
  const [data, setData] = useState<ProductAnalytics | null>(null);

  useEffect(() => {
    fetch("/api/admin/overview")
      .then((r) => r.json())
      .then((d) => setData(d.productAnalytics || null));
  }, []);

  return (
    <AdminShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Product, Learning, AI Cost &amp; Business Analytics
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Measures meaningful preparation (WMPD), AI helpfulness &amp; cost, editorial backlog, and conversion metrics.
          </p>
        </div>

        {!data ? (
          <div className="p-6 text-xs text-slate-500">Loading product analytics...</div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-slate-500">Product &amp; Retention</span>
                <Badge tone="blue">North Star</Badge>
              </div>
              <div className="text-2xl font-extrabold text-slate-900">
                {data.product.avgWmpd} / 7 WMPD
              </div>
              <div className="text-xs text-slate-600 space-y-1">
                <div>Students: {data.product.totalStudents}</div>
                <div>
                  Onboarding Completion: {data.product.onboardingCompletionPct}% ({data.product.onboardedStudents})
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-slate-500">AI Quality &amp; Cost</span>
                <Badge tone="purple">Telemetry</Badge>
              </div>
              <div className="text-2xl font-extrabold text-slate-900">
                {data.ai.aiHelpfulPct}% Helpful
              </div>
              <div className="text-xs text-slate-600 space-y-1">
                <div>Total AI Requests: {data.ai.totalRequests}</div>
                <div>Estimated Variable AI Cost: ₹{data.ai.estimatedCostInr}</div>
                <div>Total Ratings: {data.ai.totalFeedbacks}</div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-slate-500">Content Operations</span>
                <Badge tone={data.content.reviewBacklog > 0 ? "amber" : "green"}>
                  Backlog: {data.content.reviewBacklog}
                </Badge>
              </div>
              <div className="text-2xl font-extrabold text-slate-900">
                {data.content.publishedTopics} Topics
              </div>
              <div className="text-xs text-slate-600 space-y-1">
                <div>Published Questions: {data.content.publishedQuestions}</div>
                <div>Pending Review Queue: {data.content.reviewBacklog}</div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-slate-500">Business &amp; Unit Econ</span>
                <Badge tone="green">Revenue</Badge>
              </div>
              <div className="text-2xl font-extrabold text-slate-900">
                ₹{data.business.totalRevenueInr.toLocaleString("en-IN")}
              </div>
              <div className="text-xs text-slate-600 space-y-1">
                <div>Active Paid Subs: {data.business.activePaidSubscriptions}</div>
                <div>Paid Conversion: {data.business.paidConversionPct}%</div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-slate-500">Operations &amp; Support</span>
                <Badge tone={data.operations.openSupportTickets > 0 ? "amber" : "green"}>
                  Open: {data.operations.openSupportTickets}
                </Badge>
              </div>
              <div className="text-2xl font-extrabold text-slate-900">
                {data.operations.openSupportTickets} Open Tickets
              </div>
              <div className="text-xs text-slate-600 space-y-1">
                <div>Audit Log Entries: {data.operations.auditLogsCount}</div>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
