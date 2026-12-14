"use client";

import { useEffect, useState } from "react";
import {
  Sparkles,
  Send,
  BookOpen,
  Layers,
  HelpCircle,
  Brain,
  ThumbsUp,
  ThumbsDown,
  Trash2,
} from "lucide-react";
import { StudentShell } from "@/components/layout/StudentShell";
import { Badge } from "@/components/ui/Badge";
import { useAppStore } from "@/stores/app-store";
import type { AiMemoryItem, Question, Subject, Topic } from "@/types/domain";

interface ChatMessage {
  role: "user" | "ai";
  text: string;
  prompt?: string;
  sources?: Array<{ title: string; type: string; url?: string; lastReviewedAt?: string }>;
  uncertaintyNotice?: string;
  rated?: "UP" | "DOWN";
}

export default function AiTutorPage() {
  const { lang } = useAppStore();
  const [tab, setTab] = useState<"TUTOR" | "SUMMARISE" | "QUIZ" | "FLASHCARDS" | "MEMORY">(
    "TUTOR"
  );
  const [topics, setTopics] = useState<Topic[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [topicId, setTopicId] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [summaryBullets, setSummaryBullets] = useState<string[]>([]);
  const [quizQs, setQuizQs] = useState<Question[]>([]);
  const [flashcards, setFlashcards] = useState<Array<{ front: string; back: string }>>([]);
  const [memories, setMemories] = useState<AiMemoryItem[]>([]);
  const [globalOptIn, setGlobalOptIn] = useState(true);
  const [newMemLabel, setNewMemLabel] = useState("");
  const [newMemValue, setNewMemValue] = useState("");
  const [quota, setQuota] = useState<{ used: number; limit: number; planCode: string } | null>(
    null
  );
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function loadMemory() {
    const res = await fetch("/api/ai/memory");
    if (res.ok) {
      const d = await res.json();
      setMemories(d.memories || []);
      setGlobalOptIn(Boolean(d.globalAiMemoryOptIn));
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/ai")
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        setQuota(d.quota);
        setTopics(d.topics || []);
        setSubjects(d.subjects || []);
        if (d.topics?.[0]) setTopicId(d.topics[0].id);
      });
    fetch("/api/ai/memory")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active || !d) return;
        setMemories(d.memories || []);
        setGlobalOptIn(Boolean(d.globalAiMemoryOptIn));
      });
    return () => {
      active = false;
    };
  }, []);

  async function askTutor(e: React.FormEvent) {
    e.preventDefault();
    if (!prompt.trim()) return;
    setError("");
    const userMsg = prompt;
    setMessages((prev) => [...prev, { role: "user", text: userMsg }]);
    setPrompt("");
    setLoading(true);
    const res = await fetch("/api/ai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "TUTOR", prompt: userMsg, topicId, language: lang }),
    });
    const d = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(d.error || "AI request failed");
      return;
    }
    if (d.quota) setQuota((q) => (q ? { ...q, used: d.quota.used } : q));
    setMessages((prev) => [
      ...prev,
      {
        role: "ai",
        text: `${d.reply}\n\n_${d.disclaimer}_`,
        prompt: userMsg,
        sources: d.sources || [],
        uncertaintyNotice: d.uncertaintyNotice,
      },
    ]);
  }

  async function rateMessage(idx: number, rating: "UP" | "DOWN") {
    const msg = messages[idx];
    if (!msg || msg.role !== "ai") return;
    await fetch("/api/ai/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        feature: "TUTOR",
        promptPreview: (msg.prompt || "Tutor query").slice(0, 150),
        replyPreview: msg.text.slice(0, 200),
        rating,
      }),
    });
    setMessages((prev) =>
      prev.map((m, i) => (i === idx ? { ...m, rated: rating } : m))
    );
  }

  async function runGenerator(action: "SUMMARISE" | "QUIZ" | "FLASHCARDS") {
    setError("");
    setLoading(true);
    const res = await fetch("/api/ai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, topicId, subjectId, language: lang, count: 5 }),
    });
    const d = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(d.error || "AI generation failed");
      return;
    }
    if (d.quota) setQuota((q) => (q ? { ...q, used: d.quota.used } : q));
    if (action === "SUMMARISE") setSummaryBullets(d.bullets || []);
    if (action === "QUIZ") setQuizQs(d.questions || []);
    if (action === "FLASHCARDS") setFlashcards(d.flashcards || []);
  }

  async function toggleMemoryOptIn(item: AiMemoryItem) {
    await fetch("/api/ai/memory", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id, optIn: !item.optIn }),
    });
    loadMemory();
  }

  async function deleteMemoryItem(id: string) {
    await fetch(`/api/ai/memory?id=${id}`, { method: "DELETE" });
    loadMemory();
  }

  async function clearAllMemory() {
    await fetch("/api/ai/memory?all=true", { method: "DELETE" });
    loadMemory();
  }

  async function addMemoryItem(e: React.FormEvent) {
    e.preventDefault();
    if (!newMemLabel.trim() || !newMemValue.trim()) return;
    await fetch("/api/ai/memory", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        category: "LEARNING",
        label: newMemLabel,
        value: newMemValue,
        optIn: true,
      }),
    });
    setNewMemLabel("");
    setNewMemValue("");
    loadMemory();
  }

  return (
    <StudentShell>
      <div className="space-y-6">
        <div className="bg-gradient-to-r from-[#7a0d27] to-[#4c0717] text-white rounded-2xl p-6 shadow-md flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-[#e5b339] text-[#2b1016] text-[10px] font-extrabold uppercase tracking-wider mb-2">
              Verified Syllabus-Grounded AI Coach
            </div>
            <h1 className="text-2xl font-extrabold">AI Learning Coach &amp; Tutor</h1>
            <p className="text-xs text-[#f6dce2] mt-1">
              Grounded in verified MPSC MASTER syllabus content. Never invents official PYQs, dates, or cutoffs.
            </p>
          </div>
          {quota && (
            <Badge tone="gold" className="bg-[#e5b339] text-[#2b1016] font-extrabold">
              AI Quota: {quota.used} / {quota.limit} ({quota.planCode})
            </Badge>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: "TUTOR", label: "AI Tutor Chat", icon: Sparkles },
              { id: "SUMMARISE", label: "Notes Summariser", icon: BookOpen },
              { id: "QUIZ", label: "Quiz Generator", icon: HelpCircle },
              { id: "FLASHCARDS", label: "Flashcards", icon: Layers },
              { id: "MEMORY", label: `Controlled AI Memory (${memories.length})`, icon: Brain },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 ${
                  tab === t.id
                    ? "bg-slate-900 text-white"
                    : "bg-white border border-slate-200 text-slate-700"
                }`}
              >
                <Icon className="w-3.5 h-3.5" /> {t.label}
              </button>
            );
          })}
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
            {error}
          </div>
        )}

        {tab !== "MEMORY" && (
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap gap-3 items-center">
            <span className="text-xs font-bold text-slate-700">Syllabus Context Topic:</span>
            <select
              value={topicId}
              onChange={(e) => setTopicId(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white flex-1 min-w-[220px]"
            >
              {topics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.titleEn} ({t.titleMr})
                </option>
              ))}
            </select>
            {tab === "QUIZ" && (
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
              >
                <option value="">Or pick subject...</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nameEn}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}

        {tab === "TUTOR" && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
            <div className="min-h-[240px] max-h-[440px] overflow-y-auto space-y-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
              {messages.length === 0 ? (
                <div className="text-xs text-slate-500 space-y-2">
                  <p>Ask the bilingual MPSC AI Tutor anything about the selected topic:</p>
                  <div className="flex flex-wrap gap-2">
                    {[
                      "Explain Fundamental Rights in simple Marathi",
                      "Compare Repo Rate vs Reverse Repo",
                      "When is the next MPSC Group B exam date?",
                    ].map((sample) => (
                      <button
                        key={sample}
                        onClick={() => setPrompt(sample)}
                        className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-blue-50"
                      >
                        {sample}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((m, i) => (
                  <div
                    key={i}
                    className={`p-3.5 rounded-xl text-xs whitespace-pre-wrap leading-relaxed space-y-2 ${
                      m.role === "user"
                        ? "bg-slate-900 text-white ml-auto max-w-[80%]"
                        : "bg-white border border-slate-200 text-slate-800 mr-auto max-w-[92%]"
                    }`}
                  >
                    <div>{m.text}</div>
                    {m.uncertaintyNotice && (
                      <div className="p-2 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-900">
                        Uncertainty Notice: {m.uncertaintyNotice}
                      </div>
                    )}
                    {m.sources && m.sources.length > 0 && (
                      <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-500 space-y-0.5">
                        <div className="font-semibold text-slate-700">Sources:</div>
                        {m.sources.map((src, sIdx) => (
                          <div key={sIdx}>
                            • {src.title} {src.lastReviewedAt ? `(Reviewed ${src.lastReviewedAt})` : ""}
                          </div>
                        ))}
                      </div>
                    )}
                    {m.role === "ai" && (
                      <div className="flex items-center gap-2 pt-1">
                        <span className="text-[11px] text-slate-400">Was this helpful?</span>
                        <button
                          type="button"
                          onClick={() => rateMessage(i, "UP")}
                          className={`p-1 rounded border ${
                            m.rated === "UP"
                              ? "bg-emerald-50 border-emerald-400 text-emerald-700"
                              : "border-slate-200 text-slate-500"
                          }`}
                          aria-label="Thumbs up"
                        >
                          <ThumbsUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => rateMessage(i, "DOWN")}
                          className={`p-1 rounded border ${
                            m.rated === "DOWN"
                              ? "bg-rose-50 border-rose-400 text-rose-700"
                              : "border-slate-200 text-slate-500"
                          }`}
                          aria-label="Thumbs down"
                        >
                          <ThumbsDown className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>

            <form onSubmit={askTutor} className="flex gap-2">
              <input
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Ask a question in English or Marathi..."
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
              <button
                disabled={loading}
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold flex items-center gap-1.5"
              >
                <Send className="w-4 h-4" />
                {loading ? "Thinking..." : "Ask Tutor"}
              </button>
            </form>
          </div>
        )}

        {tab === "SUMMARISE" && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
            <button
              onClick={() => runGenerator("SUMMARISE")}
              disabled={loading}
              className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold"
            >
              {loading ? "Summarising..." : "Generate Bilingual Revision Summary"}
            </button>
            {summaryBullets.length > 0 && (
              <ul className="list-disc pl-5 space-y-2 text-sm text-slate-800">
                {summaryBullets.map((b, i) => (
                  <li key={i}>{b}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        {tab === "QUIZ" && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
            <button
              onClick={() => runGenerator("QUIZ")}
              disabled={loading}
              className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold"
            >
              {loading ? "Generating Quiz..." : "Generate AI Practice Quiz"}
            </button>
            <div className="space-y-3">
              {quizQs.map((q, i) => (
                <div key={q.id} className="p-4 rounded-xl border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold">Q{i + 1}</span>
                    <Badge tone="purple">AI-Curated Practice</Badge>
                  </div>
                  <p className="text-sm font-semibold">{q.textEn}</p>
                  <div className="text-xs text-emerald-700 font-medium">
                    Answer: {q.correctOptionIds.join(", ").toUpperCase()} — {q.explanationEn}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "FLASHCARDS" && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
            <button
              onClick={() => runGenerator("FLASHCARDS")}
              disabled={loading}
              className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold"
            >
              {loading
                ? "Generating..."
                : "Generate Active-Recall Flashcards (Submitted to Review Queue)"}
            </button>
            <div className="grid sm:grid-cols-2 gap-4">
              {flashcards.map((fc, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl border border-blue-200 bg-blue-50/40 space-y-2"
                >
                  <div className="text-xs font-bold text-blue-900">{fc.front}</div>
                  <div className="text-xs text-slate-700 border-t border-blue-100 pt-2">
                    {fc.back}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "MEMORY" && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-bold text-slate-900 text-base">
                  Controlled Personal AI Memory
                </h2>
                <p className="text-xs text-slate-600">
                  Global AI Memory Consent: <b>{globalOptIn ? "Enabled" : "Paused"}</b> (manage in Settings). You control every memory item below.
                </p>
              </div>
              {memories.length > 0 && (
                <button
                  onClick={clearAllMemory}
                  className="px-3 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold"
                >
                  Clear All AI Memory
                </button>
              )}
            </div>

            <form onSubmit={addMemoryItem} className="grid sm:grid-cols-3 gap-2">
              <input
                value={newMemLabel}
                onChange={(e) => setNewMemLabel(e.target.value)}
                placeholder="Label (e.g., Explanation Depth)"
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
              <input
                value={newMemValue}
                onChange={(e) => setNewMemValue(e.target.value)}
                placeholder="Value (e.g., Prefer simple Marathi examples)"
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold"
              >
                Add AI Preference
              </button>
            </form>

            <div className="space-y-2.5">
              {memories.length === 0 ? (
                <p className="text-xs text-slate-500">No AI memory items stored.</p>
              ) : (
                memories.map((m) => (
                  <div
                    key={m.id}
                    className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <Badge tone="slate">{m.category}</Badge>
                        <span className="text-xs font-bold text-slate-900">{m.label}</span>
                      </div>
                      <div className="text-xs text-slate-600 mt-1">{m.value}</div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => toggleMemoryOptIn(m)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                          m.optIn
                            ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                            : "bg-slate-100 text-slate-600 border border-slate-200"
                        }`}
                      >
                        {m.optIn ? "Active" : "Paused"}
                      </button>
                      <button
                        onClick={() => deleteMemoryItem(m.id)}
                        className="p-1.5 rounded-lg border border-rose-200 text-rose-700"
                        aria-label="Delete memory"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </StudentShell>
  );
}
