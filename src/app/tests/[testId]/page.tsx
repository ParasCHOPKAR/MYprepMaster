"use client";

import { use, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Clock, Flag, Trash2, CheckCircle } from "lucide-react";
import { StudentShell } from "@/components/layout/StudentShell";
import { useAppStore } from "@/stores/app-store";
import type { AttemptAnswer, QuestionOption } from "@/types/domain";

interface SafeQuestion {
  id: string;
  textEn: string;
  textMr: string;
  options: QuestionOption[];
}

export default function TestRunnerPage({
  params,
}: {
  params: Promise<{ testId: string }>;
}) {
  const { testId } = use(params);
  const router = useRouter();
  const { lang } = useAppStore();

  const [attemptId, setAttemptId] = useState("");
  const [testTitle, setTestTitle] = useState("");
  const [questions, setQuestions] = useState<SafeQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, AttemptAnswer>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch(`/api/tests/${testId}/start`, { method: "POST" })
      .then(async (res) => {
        const d = await res.json();
        if (!res.ok) {
          setError(d.error || "Unable to start test");
          return;
        }
        setAttemptId(d.attempt.id);
        setTestTitle(d.test.title);
        setQuestions(d.questions || []);
        const map: Record<string, AttemptAnswer> = {};
        for (const a of d.attempt.answers || []) {
          map[a.questionId] = a;
        }
        setAnswers(map);
        const rem = Math.max(
          10,
          Math.floor((new Date(d.attempt.expiresAt).getTime() - Date.now()) / 1000)
        );
        setSecondsLeft(rem);
      })
      .catch(() => setError("Network error starting test"));
  }, [testId]);

  const handleSubmit = useCallback(
    async (autoSubmitted = false) => {
      if (!attemptId || submitting) return;
      setSubmitting(true);
      const res = await fetch(`/api/attempts/${attemptId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          autoSubmitted,
          answers: Object.values(answers),
        }),
      });
      if (res.ok) {
        router.push(`/results/${attemptId}`);
      } else {
        setSubmitting(false);
      }
    },
    [attemptId, answers, router, submitting]
  );

  useEffect(() => {
    if (!attemptId || secondsLeft <= 0) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(id);
          handleSubmit(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [attemptId, handleSubmit, secondsLeft]);

  async function saveAnswerPatch(qId: string, updated: AttemptAnswer) {
    setAnswers((prev) => ({ ...prev, [qId]: updated }));
    if (!attemptId) return;
    await fetch(`/api/attempts/${attemptId}/answer`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updated),
    });
  }

  if (error) {
    return (
      <StudentShell>
        <div className="bg-white rounded-2xl border border-rose-200 p-5 sm:p-8 text-center space-y-4 max-w-lg mx-auto">
          <div className="text-rose-700 font-bold text-sm">{error}</div>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => router.push("/subscription")}
              className="px-4 py-2 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white text-xs font-bold"
            >
              View Plans &amp; Upgrade
            </button>
            <button
              type="button"
              onClick={() => router.push("/tests")}
              className="px-4 py-2 rounded-xl border border-[#eadcdf] bg-[#faf6f2] hover:bg-white text-[#4b232d] text-xs font-bold"
            >
              Back to Mock Tests
            </button>
          </div>
        </div>
      </StudentShell>
    );
  }

  const currentQ = questions[currentIndex];
  const currentAns = currentQ
    ? answers[currentQ.id] || {
        questionId: currentQ.id,
        selectedOptionIds: [],
        markedForReview: false,
        timeSpentSec: 0,
      }
    : null;

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  return (
    <StudentShell>
      <div className="space-y-4">
        {/* Top Bar */}
        <div className="bg-slate-900 text-white rounded-2xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-sm font-bold">{testTitle || "Loading Exam..."}</div>
            <div className="text-[11px] text-slate-300">
              Question {currentIndex + 1} of {questions.length} • Auto-save active
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="px-3 py-1.5 rounded-lg bg-slate-800 font-mono text-sm font-bold flex items-center gap-1.5 text-amber-300">
              <Clock className="w-4 h-4" />
              {mins}:{secs}
            </div>
            <button
              onClick={() => handleSubmit(false)}
              disabled={submitting}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold flex items-center gap-1.5"
            >
              <CheckCircle className="w-4 h-4" />
              {submitting ? "Scoring..." : "Submit Test"}
            </button>
          </div>
        </div>

        {currentQ && currentAns && (
          <div className="grid lg:grid-cols-4 gap-5">
            {/* Question Body */}
            <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-blue-700">
                  Question #{currentIndex + 1}
                </span>
                {currentAns.markedForReview && (
                  <span className="text-xs font-semibold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full">
                    Marked for Review
                  </span>
                )}
              </div>

              <div className="space-y-1.5">
                {(lang === "EN" || lang === "BOTH") && (
                  <p className="text-base font-semibold text-slate-900 whitespace-pre-line">
                    {currentQ.textEn}
                  </p>
                )}
                {(lang === "MR" || lang === "BOTH") && (
                  <p className="text-sm text-slate-700 whitespace-pre-line">{currentQ.textMr}</p>
                )}
              </div>

              <div className="space-y-2.5">
                {currentQ.options.map((opt) => {
                  const selected = currentAns.selectedOptionIds.includes(opt.id);
                  return (
                    <button
                      key={opt.id}
                      onClick={() =>
                        saveAnswerPatch(currentQ.id, {
                          ...currentAns,
                          selectedOptionIds: [opt.id],
                        })
                      }
                      className={`w-full p-3.5 rounded-xl border text-left text-sm transition-colors ${
                        selected
                          ? "bg-blue-50 border-blue-600 text-slate-900 font-semibold"
                          : "bg-white border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      <span className="uppercase font-bold mr-2">{opt.id}.</span>
                      {lang === "MR" ? opt.textMr : opt.textEn}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() =>
                      saveAnswerPatch(currentQ.id, {
                        ...currentAns,
                        markedForReview: !currentAns.markedForReview,
                      })
                    }
                    className="px-3 py-2 rounded-lg border border-amber-300 bg-amber-50 text-amber-800 text-xs font-semibold flex items-center gap-1"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    {currentAns.markedForReview ? "Unmark Review" : "Mark for Review"}
                  </button>
                  <button
                    onClick={() =>
                      saveAnswerPatch(currentQ.id, {
                        ...currentAns,
                        selectedOptionIds: [],
                      })
                    }
                    className="px-3 py-2 rounded-lg border border-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Clear
                  </button>
                </div>

                <div className="flex gap-2 w-full sm:w-auto justify-end">
                  <button
                    disabled={currentIndex === 0}
                    onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                    className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <button
                    disabled={currentIndex >= questions.length - 1}
                    onClick={() =>
                      setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))
                    }
                    className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold disabled:opacity-40"
                  >
                    Save &amp; Next
                  </button>
                </div>
              </div>
            </div>

            {/* Question Palette */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm h-fit space-y-3">
              <div className="text-xs font-bold text-slate-900">Question Palette</div>
              <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
                {questions.map((q, idx) => {
                  const ans = answers[q.id];
                  const hasAns = (ans?.selectedOptionIds.length || 0) > 0;
                  const marked = Boolean(ans?.markedForReview);
                  return (
                    <button
                      key={q.id}
                      onClick={() => setCurrentIndex(idx)}
                      className={`h-9 rounded-lg text-xs font-bold border ${
                        idx === currentIndex ? "ring-2 ring-blue-600" : ""
                      } ${
                        marked
                          ? "bg-amber-100 border-amber-400 text-amber-900"
                          : hasAns
                          ? "bg-emerald-600 border-emerald-600 text-white"
                          : "bg-slate-100 border-slate-200 text-slate-700"
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
              <div className="text-[11px] text-slate-500 space-y-1 pt-2 border-t border-slate-100">
                <div>Green: Answered</div>
                <div>Amber: Marked for Review</div>
                <div>Grey: Unanswered</div>
              </div>
            </div>
          </div>
        )}
      </div>
    </StudentShell>
  );
}
