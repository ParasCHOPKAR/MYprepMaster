"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { LifeBuoy, MessageSquare, Send } from "lucide-react";
import { StudentShell } from "@/components/layout/StudentShell";
import { Badge } from "@/components/ui/Badge";
import type { SupportTicket } from "@/types/domain";

function SupportInner() {
  const params = useSearchParams();
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [category, setCategory] = useState<SupportTicket["category"]>(
    (params.get("category") as SupportTicket["category"]) || "CONTENT_ERROR"
  );
  const [priority, setPriority] = useState<SupportTicket["priority"]>("MEDIUM");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [relatedEntityType] = useState(params.get("entityType") || "");
  const [relatedEntityId] = useState(params.get("entityId") || "");
  const [replyText, setReplyText] = useState<Record<string, string>>({});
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

  async function createTicket(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    const res = await fetch("/api/support", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        category,
        priority,
        subject,
        description,
        relatedEntityType: relatedEntityType || undefined,
        relatedEntityId: relatedEntityId || undefined,
      }),
    });
    const d = await res.json();
    if (!res.ok) {
      setMsg(d.error || "Failed to submit ticket");
      return;
    }
    setSubject("");
    setDescription("");
    setMsg("Support ticket submitted! Track status below.");
    loadTickets();
  }

  async function sendReply(ticketId: string, closeTicket = false) {
    const text = replyText[ticketId] || "";
    if (!text.trim() && !closeTicket) return;
    await fetch("/api/support", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ticketId,
        message: text || undefined,
        status: closeTicket ? "CLOSED" : undefined,
      }),
    });
    setReplyText((prev) => ({ ...prev, [ticketId]: "" }));
    loadTickets();
  }

  return (
    <StudentShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <LifeBuoy className="w-6 h-6 text-blue-700" />
            Support, Content Corrections &amp; Feedback
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Report syllabus or answer-key errors, technical issues, or billing questions and track resolution status.
          </p>
        </div>

        {msg && (
          <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900 font-medium">
            {msg}
          </div>
        )}

        <form
          onSubmit={createTicket}
          className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
        >
          <h2 className="font-bold text-slate-900 text-sm">Raise a New Ticket</h2>
          {relatedEntityId && (
            <div className="text-xs text-blue-700 bg-blue-50 border border-blue-200 rounded-lg px-3 py-2">
              Attached reference: {relatedEntityType} ({relatedEntityId})
            </div>
          )}
          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as SupportTicket["category"])}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
              >
                <option value="CONTENT_ERROR">Content / Answer Key Error</option>
                <option value="TECHNICAL">Technical / PWA Issue</option>
                <option value="BILLING">Billing / Subscription</option>
                <option value="SUGGESTION">Feature Suggestion</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as SupportTicket["priority"])}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Subject</label>
              <input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                required
                placeholder="Brief summary of the issue"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Details</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              rows={3}
              placeholder="Provide exact details or official MPSC reference..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5"
          >
            <Send className="w-3.5 h-3.5" /> Submit Ticket
          </button>
        </form>

        <div className="space-y-3">
          <h2 className="font-bold text-slate-900 text-sm">Your Support Tickets ({tickets.length})</h2>
          {tickets.length === 0 ? (
            <p className="text-xs text-slate-500">No tickets submitted yet.</p>
          ) : (
            tickets.map((t) => (
              <div
                key={t.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-slate-900">{t.subject}</div>
                    <div className="text-[11px] text-slate-500">
                      {t.category.replace("_", " ")} • Priority: {t.priority} • Updated {t.updatedAt.slice(0, 10)}
                    </div>
                  </div>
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
                <p className="text-xs text-slate-700">{t.description}</p>

                {t.responses.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    {t.responses.map((r) => (
                      <div key={r.id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                        <div className="font-semibold text-slate-800 flex items-center gap-1.5">
                          <MessageSquare className="w-3 h-3 text-blue-700" />
                          {r.authorEmail} ({r.authorRole})
                        </div>
                        <div className="text-slate-700 mt-0.5">{r.message}</div>
                      </div>
                    ))}
                  </div>
                )}

                {t.status !== "CLOSED" && (
                  <div className="flex gap-2 pt-1">
                    <input
                      value={replyText[t.id] || ""}
                      onChange={(e) =>
                        setReplyText((prev) => ({ ...prev, [t.id]: e.target.value }))
                      }
                      placeholder="Add follow-up message..."
                      className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                    />
                    <button
                      onClick={() => sendReply(t.id)}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold"
                    >
                      Reply
                    </button>
                    <button
                      onClick={() => sendReply(t.id, true)}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700"
                    >
                      Close
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </StudentShell>
  );
}

export default function SupportPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm">Loading support...</div>}>
      <SupportInner />
    </Suspense>
  );
}
