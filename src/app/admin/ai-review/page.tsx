"use client";

import { useEffect, useState } from "react";
import { AdminShell } from "@/components/layout/AdminShell";
import { Badge } from "@/components/ui/Badge";
import type { AiContentReview } from "@/types/domain";

export default function AdminAiReviewPage() {
  const [reviews, setReviews] = useState<AiContentReview[]>([]);
  const [msg, setMsg] = useState("");

  async function refreshReviews() {
    const res = await fetch("/api/admin/ai-review");
    if (res.ok) {
      const d = await res.json();
      setReviews(d.aiReviews || []);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/admin/ai-review")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && d) setReviews(d.aiReviews || []);
      });
    return () => {
      active = false;
    };
  }, []);

  async function decide(id: string, status: "APPROVED" | "REJECTED" | "PUBLISHED") {
    const res = await fetch("/api/admin/ai-review", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entity: "AI_REVIEW",
        id,
        status,
        reviewNotes: `Reviewed via Admin AI Queue (${status})`,
      }),
    });
    const d = await res.json();
    setMsg(res.ok ? `Item marked ${status}.` : d.error || "Action failed");
    if (res.ok) refreshReviews();
  }

  return (
    <AdminShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">AI Content Review Queue</h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Verify AI-generated questions, summaries, flashcards, and translations before publishing as verified content.
          </p>
        </div>

        {msg && (
          <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900 font-medium">
            {msg}
          </div>
        )}

        <div className="space-y-4">
          {reviews.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 text-xs text-slate-500">
              No AI-generated items pending review in MongoDB right now.
            </div>
          ) : (
          reviews.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3 min-w-0"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-slate-900 break-words">{item.title}</div>
                  <div className="text-[11px] text-slate-500">
                    Kind: {item.kind} • Created {item.createdAt.slice(0, 10)}
                  </div>
                </div>
                <Badge
                  tone={
                    item.status === "APPROVED" || item.status === "PUBLISHED"
                      ? "green"
                      : item.status === "REJECTED"
                      ? "red"
                      : "amber"
                  }
                >
                  {item.status}
                </Badge>
              </div>

              <pre className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 overflow-x-auto whitespace-pre-wrap break-words max-w-full">
                {item.payloadJson}
              </pre>

              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => decide(item.id, "APPROVED")}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                >
                  Approve
                </button>
                <button
                  onClick={() => decide(item.id, "PUBLISHED")}
                  className="px-3 py-1.5 rounded-lg bg-blue-700 text-white text-xs font-semibold"
                >
                  Approve &amp; Publish
                </button>
                <button
                  onClick={() => decide(item.id, "REJECTED")}
                  className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold"
                >
                  Reject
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
