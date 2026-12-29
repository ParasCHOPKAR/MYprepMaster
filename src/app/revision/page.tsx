"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { RotateCcw, AlertCircle, CheckCircle2, Clock, Layers, Pause, Play } from "lucide-react";
import { StudentShell } from "@/components/layout/StudentShell";
import { Badge } from "@/components/ui/Badge";
import type { Flashcard, RecallRating, RevisionHistoryEntry } from "@/types/domain";

interface RevisionItem {
  id: string;
  topicId: string;
  sourceType?: string;
  stageIndex: number;
  intervalDays: number;
  nextDueDate: string;
  lastAccuracy?: number;
  lastRecallRating?: RecallRating;
  lastConfidence?: number;
  paused?: boolean;
  reviewHistory?: RevisionHistoryEntry[];
  bucket: string;
  topicTitleEn: string;
  topicTitleMr: string;
  subjectName: string;
  summaryEn: string;
}

export default function RevisionPage() {
  const [intervals, setIntervals] = useState<number[]>([1, 3, 7, 15, 30, 60]);
  const [overdue, setOverdue] = useState<RevisionItem[]>([]);
  const [dueToday, setDueToday] = useState<RevisionItem[]>([]);
  const [upcoming, setUpcoming] = useState<RevisionItem[]>([]);
  const [completed, setCompleted] = useState<RevisionItem[]>([]);
  const [pausedList, setPausedList] = useState<RevisionItem[]>([]);
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [flippedCard, setFlippedCard] = useState<Record<string, boolean>>({});
  const [activeId, setActiveId] = useState<string | null>(null);
  const [rescheduleId, setRescheduleId] = useState<string | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [accuracy, setAccuracy] = useState<number | "">("");
  const [recallRating, setRecallRating] = useState<RecallRating>("GOOD");
  const [confidence, setConfidence] = useState(3);
  const [message, setMessage] = useState("");

  async function loadRevisions() {
    const res = await fetch("/api/revisions");
    if (res.ok) {
      const d = await res.json();
      setIntervals(d.intervals || [1, 3, 7, 15, 30, 60]);
      setOverdue(d.overdue || []);
      setDueToday(d.dueToday || []);
      setUpcoming(d.upcoming || []);
      setCompleted(d.completed || []);
      setPausedList(d.paused || []);
      setFlashcards(d.flashcards || []);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/revisions")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active || !d) return;
        setIntervals(d.intervals || [1, 3, 7, 15, 30, 60]);
        setOverdue(d.overdue || []);
        setDueToday(d.dueToday || []);
        setUpcoming(d.upcoming || []);
        setCompleted(d.completed || []);
        setPausedList(d.paused || []);
        setFlashcards(d.flashcards || []);
      });
    return () => {
      active = false;
    };
  }, []);

  async function recordRevision(id: string) {
    if (accuracy === "" || Number.isNaN(Number(accuracy))) {
      setMessage("Please enter your quiz accuracy (%) or select a Recall Rating.");
      return;
    }
    const res = await fetch("/api/revisions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        revisionId: id,
        accuracyPercent: Number(accuracy),
        recallRating,
        confidence,
      }),
    });
    if (res.ok) {
      const d = await res.json();
      setActiveId(null);
      setMessage(
        `Adaptive interval updated (${recallRating}, confidence ${confidence}/5)! Next review: ${d.revision.nextDueDate} (+${d.revision.intervalDays}d).`
      );
      loadRevisions();
    }
  }

  async function saveManualReschedule(id: string) {
    if (!rescheduleDate) return;
    const res = await fetch("/api/revisions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "reschedule", revisionId: id, nextDueDate: rescheduleDate }),
    });
    if (res.ok) {
      setRescheduleId(null);
      setRescheduleDate("");
      setMessage("Revision item rescheduled.");
      loadRevisions();
    }
  }

  async function togglePause(id: string) {
    await fetch("/api/revisions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "toggle-pause", revisionId: id }),
    });
    loadRevisions();
  }

  function renderList(
    items: RevisionItem[],
    emptyText: string,
    tone: "red" | "amber" | "blue" | "green" | "slate"
  ) {
    if (items.length === 0) {
      return <p className="text-xs text-slate-500 py-2">{emptyText}</p>;
    }
    return (
      <div className="space-y-3">
        {items.map((item) => (
          <div
            key={item.id}
            className="p-4 rounded-xl border border-slate-200 bg-white space-y-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-sm font-bold text-slate-900">{item.topicTitleEn}</div>
                <div className="text-xs text-slate-500">
                  {item.subjectName} • Stage #{item.stageIndex + 1} ({item.intervalDays}d interval) • Due {item.nextDueDate}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {item.lastAccuracy !== undefined && (
                  <Badge tone={item.lastAccuracy < 60 ? "red" : "slate"}>
                    Recall: {item.lastAccuracy}% {item.lastRecallRating ? `(${item.lastRecallRating})` : ""}
                  </Badge>
                )}
                <Badge tone={tone}>{item.bucket.replace("_", " ")}</Badge>
              </div>
            </div>

            <p className="text-xs text-slate-600">{item.summaryEn}</p>

            {item.reviewHistory && item.reviewHistory.length > 0 && (
              <div className="text-[11px] text-slate-500">
                Last review: {item.reviewHistory[0].recallRating} ({item.reviewHistory[0].accuracyPercent}%, conf {item.reviewHistory[0].confidence}/5) on {item.reviewHistory[0].reviewedAt.slice(0, 10)}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Link
                href={`/study/${item.topicId}`}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold hover:bg-slate-50"
              >
                Review Notes
              </Link>
              <Link
                href={`/practice?topicId=${item.topicId}`}
                className="px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50 text-blue-700 text-xs font-semibold"
              >
                Revision Quiz
              </Link>
              <button
                onClick={() => setActiveId(activeId === item.id ? null : item.id)}
                className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold"
              >
                Log Active Recall
              </button>
              <button
                onClick={() => setRescheduleId(rescheduleId === item.id ? null : item.id)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600"
              >
                Reschedule
              </button>
              <button
                onClick={() => togglePause(item.id)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 flex items-center gap-1"
              >
                {item.paused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
                {item.paused ? "Resume" : "Pause"}
              </button>
            </div>

            {rescheduleId === item.id && (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center gap-2">
                <input
                  type="date"
                  value={rescheduleDate}
                  onChange={(e) => setRescheduleDate(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                />
                <button
                  onClick={() => saveManualReschedule(item.id)}
                  className="px-3 py-1.5 rounded-lg bg-blue-700 text-white text-xs font-semibold"
                >
                  Apply Date
                </button>
              </div>
            )}

            {activeId === item.id && (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-slate-700">Recall Rating:</span>
                  {(["AGAIN", "HARD", "GOOD", "EASY"] as RecallRating[]).map((rt) => (
                    <button
                      key={rt}
                      type="button"
                      onClick={() => {
                        setRecallRating(rt);
                        if (rt === "AGAIN") setAccuracy(35);
                        if (rt === "HARD") setAccuracy(60);
                        if (rt === "GOOD") setAccuracy(82);
                        if (rt === "EASY") setAccuracy(95);
                      }}
                      className={`px-3 py-1 rounded-lg text-xs font-bold border ${
                        recallRating === rt
                          ? "bg-slate-900 text-white border-slate-900"
                          : "bg-white text-slate-700 border-slate-200"
                      }`}
                    >
                      {rt}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex items-center gap-2">
                    <label className="text-xs font-semibold text-slate-700">Accuracy (%):</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      placeholder="0–100%"
                      value={accuracy}
                      onChange={(e) => setAccuracy(e.target.value === "" ? "" : Number(e.target.value))}
                      className="w-24 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                    />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-slate-700">Confidence:</span>
                    {[1, 2, 3, 4, 5].map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setConfidence(c)}
                        className={`w-6 h-6 rounded text-xs font-bold ${
                          confidence === c
                            ? "bg-blue-700 text-white"
                            : "bg-white border border-slate-200 text-slate-600"
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={() => recordRevision(item.id)}
                    className="px-4 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                  >
                    Save Recall Outcome
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    );
  }

  return (
    <StudentShell>
      <div className="space-y-6">
        <div className="bg-gradient-to-r from-[#7a0d27] to-[#4c0717] text-white rounded-2xl p-6 shadow-md">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-[#e5b339] text-[#2b1016] text-[10px] font-extrabold uppercase tracking-wider mb-2">
            Spaced Recall Engine
          </div>
          <h1 className="text-2xl font-extrabold">
            Adaptive Spaced Repetition &amp; Flashcards
          </h1>
          <p className="text-xs text-[#f6dce2] mt-1">
            Intervals: {intervals.map((d) => `${d}d`).join(" → ")} • Requires active recall (opening a note alone does not count as mastery).
          </p>
        </div>

        {message && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium">
            {message}
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-rose-200 p-4">
            <div className="text-xs font-semibold text-rose-700 flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4" /> Overdue
            </div>
            <div className="text-2xl font-extrabold mt-1">{overdue.length}</div>
          </div>
          <div className="bg-white rounded-2xl border border-amber-200 p-4">
            <div className="text-xs font-semibold text-amber-700 flex items-center gap-1.5">
              <RotateCcw className="w-4 h-4" /> Due Today
            </div>
            <div className="text-2xl font-extrabold mt-1">{dueToday.length}</div>
          </div>
          <div className="bg-white rounded-2xl border border-blue-200 p-4">
            <div className="text-xs font-semibold text-blue-700 flex items-center gap-1.5">
              <Clock className="w-4 h-4" /> Upcoming
            </div>
            <div className="text-2xl font-extrabold mt-1">{upcoming.length}</div>
          </div>
          <div className="bg-white rounded-2xl border border-emerald-200 p-4">
            <div className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" /> Mastered
            </div>
            <div className="text-2xl font-extrabold mt-1">{completed.length}</div>
          </div>
        </div>

        <section className="space-y-2">
          <h2 className="text-sm font-bold text-rose-800">Overdue Revisions</h2>
          {renderList(overdue, "No overdue revisions.", "red")}
        </section>

        <section className="space-y-2">
          <h2 className="text-sm font-bold text-amber-800">Due Today</h2>
          {renderList(dueToday, "All revisions due today are cleared!", "amber")}
        </section>

        <section className="space-y-2">
          <h2 className="text-sm font-bold text-slate-800">Upcoming Scheduled Revisions</h2>
          {renderList(upcoming, "Complete more topics to schedule revisions.", "blue")}
        </section>

        {pausedList.length > 0 && (
          <section className="space-y-2">
            <h2 className="text-sm font-bold text-slate-600">Paused Items</h2>
            {renderList(pausedList, "", "slate")}
          </section>
        )}

        {/* Interactive Flashcard Flip Deck */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Layers className="w-4 h-4 text-blue-700" /> Active-Recall Flashcards ({flashcards.length})
            </h2>
            <Link href="/ai-tutor" className="text-xs font-semibold text-blue-700 hover:underline">
              Generate More Flashcards →
            </Link>
          </div>
          {flashcards.length === 0 ? (
            <p className="text-xs text-slate-500">No flashcards yet. Generate from AI Coach or topic notes.</p>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {flashcards.map((fc) => {
                const flipped = Boolean(flippedCard[fc.id]);
                return (
                  <button
                    key={fc.id}
                    type="button"
                    onClick={() =>
                      setFlippedCard((prev) => ({ ...prev, [fc.id]: !flipped }))
                    }
                    className={`p-5 rounded-2xl border text-left transition-all min-h-[120px] flex flex-col justify-between ${
                      flipped
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-white text-slate-900 border-slate-200 hover:border-blue-400"
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] uppercase tracking-wider opacity-70 mb-2">
                      <span>{flipped ? "Answer" : "Prompt"}</span>
                      <span>{fc.source} • Tap to flip</span>
                    </div>
                    <div className="text-xs font-semibold leading-relaxed">
                      {flipped ? fc.back : fc.front}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </StudentShell>
  );
}
