"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, XCircle } from "lucide-react";
import { StudentShell } from "@/components/layout/StudentShell";
import { Badge } from "@/components/ui/Badge";
import type { MistakeType, Question, Test, TestAttempt } from "@/types/domain";

interface ResultDetail {
  question: Question;
  selectedOptionIds: string[];
  isCorrect: boolean;
  isUnanswered: boolean;
  mistakeType: MistakeType | null;
}

const MISTAKE_OPTIONS: MistakeType[] = [
  "CONCEPTUAL",
  "MEMORY",
  "CALCULATION",
  "MISREAD",
  "TIME_MANAGEMENT",
];

export default function TestResultPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const { attemptId } = use(params);
  const [attempt, setAttempt] = useState<TestAttempt | null>(null);
  const [test, setTest] = useState<Test | null>(null);
  const [details, setDetails] = useState<ResultDetail[]>([]);
  const [revMsg, setRevMsg] = useState("");

  async function addTopicToRevision(topicId: string) {
    const res = await fetch("/api/revisions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "create-from-item", topicId, sourceType: "QUESTION" }),
    });
    if (res.ok) setRevMsg("Topic added to your Spaced Revision queue!");
  }

  useEffect(() => {
    let active = true;
    fetch(`/api/attempts/${attemptId}/result`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active || !d) return;
        setAttempt(d.attempt);
        setTest(d.test);
        setDetails(d.details || []);
      });
    return () => {
      active = false;
    };
  }, [attemptId]);

  async function tagMistake(questionId: string, mistakeType: MistakeType) {
    await fetch(`/api/attempts/${attemptId}/result`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ questionId, mistakeType }),
    });
    setDetails((prev) =>
      prev.map((d) => (d.question.id === questionId ? { ...d, mistakeType } : d))
    );
  }

  if (!attempt) {
    return (
      <StudentShell>
        <div className="p-8 text-center text-sm text-slate-600">Loading test result...</div>
      </StudentShell>
    );
  }

  return (
    <StudentShell>
      <div className="space-y-6">
        <div>
          <Link
            href="/tests"
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Mock Tests
          </Link>
          <h1 className="text-2xl font-bold text-slate-900">
            {test?.title || "Test Result Analysis"}
          </h1>
          <p className="text-xs text-slate-500">
            Server-verified score • Status: {attempt.status}
          </p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="bg-slate-900 text-white rounded-2xl p-4">
            <div className="text-xs text-slate-300">Total Score</div>
            <div className="text-2xl font-extrabold mt-1">
              {attempt.score} / {attempt.maxScore}
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Accuracy</div>
            <div className="text-2xl font-extrabold text-blue-700 mt-1">
              {attempt.accuracy}%
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-emerald-200 p-4">
            <div className="text-xs text-emerald-700">Correct</div>
            <div className="text-2xl font-extrabold mt-1">{attempt.correctCount}</div>
          </div>
          <div className="bg-white rounded-2xl border border-rose-200 p-4">
            <div className="text-xs text-rose-700">Incorrect</div>
            <div className="text-2xl font-extrabold mt-1">{attempt.incorrectCount}</div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Unanswered</div>
            <div className="text-2xl font-extrabold mt-1">{attempt.unansweredCount}</div>
          </div>
        </div>

        {/* Subject Breakdown */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
          <h2 className="font-bold text-slate-900 text-sm">Subject-Wise Breakdown</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {attempt.subjectBreakdown.map((sb) => (
              <div key={sb.subjectId} className="p-3 rounded-xl border border-slate-200 bg-slate-50">
                <div className="text-xs font-bold text-slate-900">{sb.subjectName}</div>
                <div className="text-[11px] text-slate-600 mt-1">
                  Correct: {sb.correct}/{sb.total} • Accuracy: {sb.accuracy}%
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Question-by-Question Review + Mistake Classification */}
        <div className="space-y-4">
          <h2 className="font-bold text-slate-900 text-base">
            Detailed Explanations &amp; Mistake Classification
          </h2>
          {details.map((d, idx) => (
            <div
              key={d.question.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-500">Q{idx + 1}</span>
                  {d.isCorrect ? (
                    <Badge tone="green">
                      <CheckCircle2 className="w-3 h-3" /> Correct
                    </Badge>
                  ) : d.isUnanswered ? (
                    <Badge tone="slate">Unanswered</Badge>
                  ) : (
                    <Badge tone="red">
                      <XCircle className="w-3 h-3" /> Incorrect
                    </Badge>
                  )}
                </div>

                {!d.isCorrect && !d.isUnanswered && (
                  <select
                    value={d.mistakeType || ""}
                    onChange={(e) =>
                      tagMistake(d.question.id, e.target.value as MistakeType)
                    }
                    className="px-2.5 py-1 rounded-lg border border-rose-200 bg-rose-50 text-xs font-semibold text-rose-800"
                  >
                    <option value="">Classify Mistake Type...</option>
                    {MISTAKE_OPTIONS.map((m) => (
                      <option key={m} value={m}>
                        {m.replace("_", " ")}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <p className="text-sm font-semibold text-slate-900 whitespace-pre-line">
                {d.question.textEn}
              </p>

              <div className="grid sm:grid-cols-2 gap-2 text-xs">
                {d.question.options.map((opt) => {
                  const isCorrectOpt = d.question.correctOptionIds.includes(opt.id);
                  const isSelectedOpt = d.selectedOptionIds.includes(opt.id);
                  return (
                    <div
                      key={opt.id}
                      className={`p-2.5 rounded-lg border ${
                        isCorrectOpt
                          ? "bg-emerald-50 border-emerald-400 font-semibold"
                          : isSelectedOpt
                          ? "bg-rose-50 border-rose-400"
                          : "border-slate-200"
                      }`}
                    >
                      <span className="uppercase font-bold mr-1">{opt.id}.</span>
                      {opt.textEn}
                    </div>
                  );
                })}
              </div>

              <div className="p-3 rounded-xl bg-slate-50 text-xs text-slate-700 space-y-2">
                <div>
                  <strong>Explanation:</strong> {d.question.explanationEn}
                </div>
                <div className="flex flex-wrap items-center gap-3 pt-1 border-t border-slate-200">
                  {d.question.topicId && (
                    <>
                      <Link
                        href={`/study/${d.question.topicId}`}
                        className="text-blue-700 font-semibold hover:underline"
                      >
                        Study Linked Topic →
                      </Link>
                      {!d.isCorrect && (
                        <button
                          type="button"
                          onClick={() => addTopicToRevision(d.question.topicId!)}
                          className="text-amber-700 font-semibold hover:underline"
                        >
                          + Add Topic to Spaced Revision
                        </button>
                      )}
                    </>
                  )}
                  <Link
                    href={`/support?category=CONTENT_ERROR&entityType=Question&entityId=${d.question.id}`}
                    className="text-rose-700 font-semibold hover:underline ml-auto"
                  >
                    Report Question / Key Error
                  </Link>
                </div>
              </div>
              {revMsg && <div className="text-[11px] text-emerald-700 font-semibold">{revMsg}</div>}
            </div>
          ))}
        </div>
      </div>
    </StudentShell>
  );
}
