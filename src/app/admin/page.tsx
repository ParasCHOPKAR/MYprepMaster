"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AdminShell } from "@/components/layout/AdminShell";
import { Badge } from "@/components/ui/Badge";
import type { AuditLog } from "@/types/domain";

export default function AdminOverviewPage() {
  const [metrics, setMetrics] = useState<Record<string, number> | null>(null);
  const [logs, setLogs] = useState<AuditLog[]>([]);

  useEffect(() => {
    fetch("/api/admin/overview")
      .then((r) => r.json())
      .then((d) => {
        setMetrics(d.metrics || null);
        setLogs(d.recentAuditLogs || []);
      });
  }, []);

  return (
    <AdminShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Executive Overview</h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Real-time operational metrics across students, syllabus versions, question bank, AI review, and revenue.
          </p>
        </div>

        {metrics && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: "Total Students", val: metrics.totalStudents },
              { label: "Published Syllabus Versions", val: metrics.publishedSyllabusVersions },
              { label: "Subjects / Topics", val: `${metrics.totalSubjects} / ${metrics.totalTopics}` },
              { label: "Question Bank / Tests", val: `${metrics.totalQuestions} / ${metrics.totalTests}` },
              { label: "Published Resources", val: metrics.publishedResources },
              { label: "Active Subscriptions", val: metrics.activeSubscriptions },
              { label: "Pending AI Reviews", val: metrics.pendingAiReviews },
              { label: "Verified Revenue", val: `₹${metrics.totalRevenueInr}` },
            ].map((card) => (
              <div
                key={card.label}
                className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm"
              >
                <div className="text-xs text-slate-500 font-medium">{card.label}</div>
                <div className="text-2xl font-extrabold text-slate-900 mt-1">{card.val}</div>
              </div>
            ))}
          </div>
        )}

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900 text-sm">Recent Audit Trail</h2>
            <Link href="/admin/audit-logs" className="text-xs text-blue-700 font-semibold hover:underline">
              View All →
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {logs.map((log) => (
              <div key={log.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-bold text-slate-900">{log.action}</span>
                  <span className="text-slate-500 ml-2">{log.details}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone="slate">{log.actorRole}</Badge>
                  <span className="text-[11px] text-slate-400">{log.createdAt.slice(0, 16)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
