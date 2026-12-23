"use client";

import { useCallback, useEffect, useState } from "react";
import { Download, RefreshCw } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { Badge } from "@/components/ui/Badge";
import { downloadCsvFile } from "@/lib/utils/csv";
import type { AuditLog } from "@/types/domain";

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("ALL");

  const reloadLogs = useCallback(async () => {
    const r = await fetch("/api/admin/ai-review", { cache: "no-store" });
    if (r.ok) {
      const d = await r.json();
      setLogs(d.auditLogs || []);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/ai-review", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && d) setLogs(d.auditLogs || []);
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = logs.filter((l) => {
    if (category !== "ALL" && !l.action.includes(category)) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      l.actorEmail.toLowerCase().includes(q) ||
      l.action.toLowerCase().includes(q) ||
      l.details.toLowerCase().includes(q)
    );
  });

  function exportAuditLogsCsv() {
    downloadCsvFile(
      `myprepmaster-audit-logs-${new Date().toISOString().slice(0, 10)}.csv`,
      ["Timestamp", "Actor Email", "Role", "Action", "Details"],
      filtered.map((l) => [l.createdAt, l.actorEmail, l.actorRole, l.action, l.details])
    );
  }

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
              Admin Activity &amp; Audit Logs
            </h1>
            <p className="text-xs text-slate-600 mt-0.5">
              Immutable trace of registrations, logins, plan overrides, Razorpay payments, AI reviews, and configuration updates.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs w-full lg:w-auto">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search actor, action, details..."
              className="px-3 py-2 sm:py-1.5 rounded-lg border border-slate-300 bg-white w-full sm:w-52"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="px-2.5 py-2 sm:py-1.5 rounded-lg border border-slate-300 bg-white flex-1 sm:flex-initial"
            >
              <option value="ALL">All Actions</option>
              <option value="AUTH_">Authentication</option>
              <option value="PAYMENT">Payments</option>
              <option value="USER">User Controls</option>
              <option value="PLAN">Plans &amp; Subscriptions</option>
              <option value="AI_">AI Reviews</option>
            </select>
            <button
              type="button"
              onClick={reloadLogs}
              className="inline-flex items-center justify-center gap-1 px-3 py-2 sm:py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 font-semibold"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
            <button
              type="button"
              onClick={exportAuditLogsCsv}
              className="inline-flex items-center justify-center gap-1 px-3 py-2 sm:py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 font-semibold"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
          </div>
        </div>

        {/* Mobile Audit Cards (< 768px) */}
        <div className="md:hidden bg-white rounded-2xl border border-slate-200 shadow-xs divide-y divide-slate-100">
          {filtered.length === 0 ? (
            <div className="p-5 text-center text-xs text-slate-500">
              No audit events match this filter.
            </div>
          ) : (
            filtered.map((log) => (
              <div key={log.id} className="p-3.5 space-y-1.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-[#7a0d27] break-all">{log.action}</span>
                  <Badge tone="slate">{log.actorRole}</Badge>
                </div>
                <div className="font-semibold text-slate-900 break-all">{log.actorEmail}</div>
                <div className="text-slate-700 break-words">{log.details}</div>
                <div className="text-[11px] text-slate-400 font-mono">
                  {log.createdAt.slice(0, 19).replace("T", " ")}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop Table (>= 768px) */}
        <div className="hidden md:block bg-white rounded-2xl border border-slate-200 shadow-xs overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 text-slate-500 whitespace-nowrap">
                    {log.createdAt.slice(0, 19).replace("T", " ")}
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-900">{log.actorEmail}</td>
                  <td className="px-4 py-3">
                    <Badge tone="slate">{log.actorRole}</Badge>
                  </td>
                  <td className="px-4 py-3 font-bold text-[#7a0d27]">{log.action}</td>
                  <td className="px-4 py-3 text-slate-700">{log.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
