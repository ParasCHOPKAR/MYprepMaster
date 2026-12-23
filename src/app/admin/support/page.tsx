"use client";

import { useEffect, useState } from "react";
import { AdminShell } from "@/components/layout/AdminShell";
import { Badge } from "@/components/ui/Badge";
import type { SupportTicket } from "@/types/domain";

export default function AdminSupportPage() {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [replyMap, setReplyMap] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState("");

  async function loadTickets() {
    const res = await fetch("/api/support");
    if (res.ok) {
      const d = await res.json();
      setTickets(d.tickets || []);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/support")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && d) setTickets(d.tickets || []);
      });
    return () => {
      active = false;
    };
  }, []);

  async function updateTicket(
    ticketId: string,
    payload: { status?: SupportTicket["status"]; priority?: SupportTicket["priority"]; message?: string }
  ) {
    const res = await fetch("/api/support", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticketId, ...payload }),
    });
    if (res.ok) {
      setMsg("Ticket updated and student notified.");
      setReplyMap((p) => ({ ...p, [ticketId]: "" }));
      loadTickets();
    }
  }

  return (
    <AdminShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Support &amp; Content Error Queue</h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Triage student-reported syllabus corrections, answer-key flags, billing issues, and feedback.
          </p>
        </div>

        {msg && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium">
            {msg}
          </div>
        )}

        <div className="space-y-4">
          {tickets.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 text-xs text-slate-500">
              No support tickets yet.
            </div>
          ) : (
            tickets.map((t) => (
              <div
                key={t.id}
                className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3 min-w-0"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold text-slate-900 break-words">{t.subject}</div>
                    <div className="text-[11px] text-slate-500 break-words">
                      From: {t.userEmail} • {t.category} • Priority: {t.priority}
                      {t.relatedEntityId ? ` • Ref: ${t.relatedEntityType}(${t.relatedEntityId})` : ""}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <select
                      value={t.status}
                      onChange={(e) =>
                        updateTicket(t.id, { status: e.target.value as SupportTicket["status"] })
                      }
                      className="px-2.5 py-1 rounded-lg border border-slate-300 text-xs bg-white font-semibold"
                    >
                      <option value="OPEN">OPEN</option>
                      <option value="IN_PROGRESS">IN_PROGRESS</option>
                      <option value="RESOLVED">RESOLVED</option>
                      <option value="CLOSED">CLOSED</option>
                    </select>
                    <Badge
                      tone={
                        t.status === "RESOLVED" || t.status === "CLOSED"
                          ? "green"
                          : t.status === "IN_PROGRESS"
                          ? "blue"
                          : "amber"
                      }
                    >
                      {t.status}
                    </Badge>
                  </div>
                </div>

                <p className="text-xs text-slate-700 break-words">{t.description}</p>

                {t.responses.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-slate-100">
                    {t.responses.map((r) => (
                      <div key={r.id} className="p-2.5 rounded-lg bg-slate-50 text-xs break-words">
                        <span className="font-bold">{r.authorEmail}:</span> {r.message}
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-2 pt-1">
                  <input
                    value={replyMap[t.id] || ""}
                    onChange={(e) =>
                      setReplyMap((p) => ({ ...p, [t.id]: e.target.value }))
                    }
                    placeholder="Write official response to student..."
                    className="w-full sm:flex-1 min-w-0 px-3 py-2 sm:py-1.5 rounded-lg border border-slate-300 text-xs"
                  />
                  <button
                    onClick={() =>
                      updateTicket(t.id, {
                        message: replyMap[t.id],
                        status: "RESOLVED",
                      })
                    }
                    className="w-full sm:w-auto px-3.5 py-2 sm:py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold shrink-0"
                  >
                    Reply &amp; Resolve
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </AdminShell>
  );
}
