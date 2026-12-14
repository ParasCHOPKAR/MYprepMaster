"use client";

import { useEffect, useState } from "react";
import { PenTool, Sparkles, BookOpenCheck } from "lucide-react";
import { StudentShell } from "@/components/layout/StudentShell";
import { Badge } from "@/components/ui/Badge";
import { useAppStore } from "@/stores/app-store";
import type { MainsQuestion, MainsSubmission } from "@/types/domain";

export default function MainsWritingPage() {
  const { lang } = useAppStore();
  const [questions, setQuestions] = useState<MainsQuestion[]>([]);
  const [submissions, setSubmissions] = useState<MainsSubmission[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [answerText, setAnswerText] = useState("");
  const [showModel, setShowModel] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function loadMains() {
    const res = await fetch("/api/mains");
    if (res.ok) {
      const d = await res.json();
      setQuestions(d.questions || []);
      setSubmissions(d.submissions || []);
      if (d.questions?.[0] && !selectedId) {
        setSelectedId(d.questions[0].id);
      }
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/mains")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active || !d) return;
        setQuestions(d.questions || []);
        setSubmissions(d.submissions || []);
        if (d.questions?.[0]) {
          setSelectedId((prev) => prev || d.questions[0].id);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const activeQ = questions.find((q) => q.id === selectedId);
  const wordCount = answerText.trim().split(/\s+/).filter(Boolean).length;

  async function submitAnswer(e: React.FormEvent) {
    e.preventDefault();
    if (!activeQ) return;
    setError("");
    setSubmitting(true);
    const res = await fetch("/api/mains", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ questionId: activeQ.id, answerText }),
    });
    const d = await res.json();
    setSubmitting(false);
    if (!res.ok) {
      setError(d.error || "Evaluation failed");
      return;
    }
    setAnswerText("");
    loadMains();
  }

  return (
    <StudentShell>
      <div className="space-y-6">
        <div className="bg-gradient-to-r from-[#7a0d27] to-[#4c0717] text-white rounded-2xl p-6 shadow-md">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-[#e5b339] text-[#2b1016] text-[10px] font-extrabold uppercase tracking-wider mb-2">
            Mains Writing &amp; Evaluation Workspace
          </div>
          <h1 className="text-2xl font-extrabold">
            Mains Answer Writing &amp; AI Rubric Evaluation
          </h1>
          <p className="text-xs text-[#f6dce2] mt-1">
            Practise structured Mains responses and receive rubric feedback. AI scores are estimates only, not official examiner marks.
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Question Selector */}
          <div className="bg-white rounded-2xl border border-[#eadcdf] p-4 shadow-sm space-y-2.5 h-fit">
            <div className="text-xs font-bold text-slate-700 uppercase">Select Mains Prompt</div>
            {questions.map((q) => (
              <button
                key={q.id}
                onClick={() => {
                  setSelectedId(q.id);
                  setShowModel(false);
                }}
                className={`w-full p-3 rounded-xl border text-left text-xs ${
                  q.id === selectedId
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-slate-50 border-slate-200 hover:bg-slate-100"
                }`}
              >
                <div className="font-semibold line-clamp-2">{q.questionEn}</div>
                <div className="text-[11px] opacity-75 mt-1">
                  {q.maxMarks} Marks • {q.wordLimit} Words
                </div>
              </button>
            ))}
          </div>

          {/* Workspace */}
          <div className="lg:col-span-2 space-y-6">
            {activeQ && (
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge tone="blue">{activeQ.examGroup}</Badge>
                  <span className="text-xs font-semibold text-slate-500">
                    Max {activeQ.maxMarks} Marks • Word Limit: {activeQ.wordLimit}
                  </span>
                </div>

                <div className="space-y-1">
                  <p className="text-base font-bold text-slate-900">{activeQ.questionEn}</p>
                  <p className="text-sm text-slate-600">{activeQ.questionMr}</p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {activeQ.rubricCriteria.map((c) => (
                    <Badge key={c} tone="slate">
                      {c}
                    </Badge>
                  ))}
                </div>

                {error && (
                  <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
                    {error}
                  </div>
                )}

                <form onSubmit={submitAnswer} className="space-y-3">
                  <textarea
                    value={answerText}
                    onChange={(e) => setAnswerText(e.target.value)}
                    rows={8}
                    placeholder="Write Introduction -> Structured Body with Constitutional Articles / Facts -> Way Forward Conclusion..."
                    className="w-full p-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs text-slate-500">
                      Current Word Count: <strong>{wordCount}</strong> / {activeQ.wordLimit}
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setShowModel((v) => !v)}
                        className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold flex items-center gap-1.5"
                      >
                        <BookOpenCheck className="w-4 h-4" />
                        {showModel ? "Hide Model Answer" : "View Model Answer"}
                      </button>
                      <button
                        disabled={submitting}
                        type="submit"
                        className="px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold flex items-center gap-1.5"
                      >
                        <Sparkles className="w-4 h-4" />
                        {submitting ? "Evaluating..." : "Submit for AI Evaluation"}
                      </button>
                    </div>
                  </div>
                </form>

                {showModel && (
                  <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 space-y-2">
                    <div className="font-bold">Model Reference Answer</div>
                    <p>{lang === "MR" ? activeQ.modelAnswerMr : activeQ.modelAnswerEn}</p>
                  </div>
                )}
              </div>
            )}

            {/* Past Submissions */}
            <div className="space-y-4">
              <h2 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <PenTool className="w-4 h-4 text-blue-700" /> Evaluated Submissions
              </h2>
              {submissions.length === 0 ? (
                <p className="text-xs text-slate-500">Submit your first answer above to view rubric feedback.</p>
              ) : (
                submissions.map((sub) => (
                  <div
                    key={sub.id}
                    className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <Badge tone="amber">
                        Estimated AI Score: {sub.estimatedScore} / {sub.maxMarks}
                      </Badge>
                      <span className="text-[11px] text-slate-500">
                        {sub.wordCount} words • {sub.feedback.disclaimer}
                      </span>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-2 text-xs">
                      <div className="p-2.5 rounded-lg bg-slate-50">
                        <strong>Relevance:</strong> {sub.feedback.relevance}
                      </div>
                      <div className="p-2.5 rounded-lg bg-slate-50">
                        <strong>Introduction:</strong> {sub.feedback.introduction}
                      </div>
                      <div className="p-2.5 rounded-lg bg-slate-50">
                        <strong>Structure:</strong> {sub.feedback.structure}
                      </div>
                      <div className="p-2.5 rounded-lg bg-slate-50">
                        <strong>Facts &amp; Examples:</strong> {sub.feedback.factsAndExamples}
                      </div>
                      <div className="p-2.5 rounded-lg bg-slate-50">
                        <strong>Conclusion:</strong> {sub.feedback.conclusion}
                      </div>
                      <div className="p-2.5 rounded-lg bg-slate-50">
                        <strong>Clarity:</strong> {sub.feedback.clarity}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </StudentShell>
  );
}
