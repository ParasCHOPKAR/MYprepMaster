"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Bookmark, CheckCircle2, RotateCw, XCircle } from "lucide-react";
import { StudentShell } from "@/components/layout/StudentShell";
import { Badge } from "@/components/ui/Badge";
import { useAppStore } from "@/stores/app-store";
import {
  getDailyQuestionLimit,
  hasPlanFeature,
  normalizePlanCode,
  type PlanFeatureKey,
} from "@/lib/permissions/entitlements";
import type { Question, Subject } from "@/types/domain";

const PRACTICE_MODES: Array<{ id: string; label: string; requiredFeature?: PlanFeatureKey }> = [
  { id: "DAILY", label: "Daily Quiz" },
  { id: "TOPIC", label: "Topic-Wise" },
  { id: "CHAPTER", label: "Chapter-Wise" },
  { id: "SUBJECT", label: "Subject-Wise" },
  { id: "MIXED", label: "Mixed Practice" },
  { id: "WEAK_TOPIC", label: "Weak-Topic Practice", requiredFeature: "ADVANCED_ANALYTICS" },
  { id: "CURRENT_AFFAIRS", label: "Current Affairs Quiz", requiredFeature: "CURRENT_AFFAIRS" },
  { id: "REVISION", label: "Revision Quiz", requiredFeature: "SPACED_REVISION" },
];

function PracticeInner() {
  const { user, lang } = useAppStore();
  const dailyLimit = user ? getDailyQuestionLimit(user.planCode) : 15;
  const planName = user ? normalizePlanCode(user.planCode).replace("_", " ") : "FREE";
  const visibleModes = PRACTICE_MODES.filter(
    (m) => !m.requiredFeature || (user ? hasPlanFeature(user, m.requiredFeature) : false)
  );
  const params = useSearchParams();
  const initialTopic = params.get("topicId") || "";

  const [mode, setMode] = useState(initialTopic ? "TOPIC" : "DAILY");
  const effectiveMode = visibleModes.some((m) => m.id === mode) ? mode : "DAILY";
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [subjectId, setSubjectId] = useState("");
  const [difficulty, setDifficulty] = useState("ALL");
  const [count, setCount] = useState(10);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [syncNotice, setSyncNotice] = useState("");

  useEffect(() => {
    fetch("/api/syllabus")
      .then((r) => r.json())
      .then((d) => setSubjects(d.subjects || []));
  }, []);

  async function loadQuestions() {
    setSubmitted(false);
    setAnswers({});
    const q = new URLSearchParams({
      mode: effectiveMode,
      count: String(Math.min(count, dailyLimit)),
      difficulty,
      ...(subjectId ? { subjectId } : {}),
      ...(initialTopic && effectiveMode === "TOPIC" ? { topicId: initialTopic } : {}),
    });
    const res = await fetch(`/api/questions?${q.toString()}`);
    if (res.ok) {
      const d = await res.json();
      setQuestions(d.questions || []);
    }
  }

  useEffect(() => {
    let active = true;
    const q = new URLSearchParams({
      mode,
      count: String(count),
      difficulty,
      ...(subjectId ? { subjectId } : {}),
      ...(initialTopic && mode === "TOPIC" ? { topicId: initialTopic } : {}),
    });
    fetch(`/api/questions?${q.toString()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active || !d) return;
        setSubmitted(false);
        setAnswers({});
        setQuestions(d.questions || []);
      });
    return () => {
      active = false;
    };
  }, [mode, subjectId, difficulty, count, initialTopic]);

  function retryIncorrect() {
    const wrong = questions.filter(
      (q) => answers[q.id] !== q.correctOptionIds[0]
    );
    if (wrong.length > 0) {
      setQuestions(wrong);
      setAnswers({});
      setSubmitted(false);
    }
  }

  async function bookmarkQuestion(q: Question) {
    await fetch("/api/bookmarks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        itemType: q.sourceType === "OFFICIAL_PYQ" ? "PYQ" : "QUESTION",
        itemId: q.id,
        title: q.textEn.slice(0, 80),
        subtitle: q.paperName || q.sourceType,
        href: "/practice",
      }),
    });
  }

  async function submitQuizAndSync() {
    setSubmitted(true);
    setSyncNotice("");
    const wrong = questions.filter(
      (q) => answers[q.id] && answers[q.id] !== q.correctOptionIds[0]
    );
    const total = Math.max(1, questions.length);
    const acc = Math.round((correctCount / total) * 100);

    let loggedCount = 0;
    for (const wq of wrong.slice(0, 6)) {
      const wrongOpt = wq.options.find((o) => o.id === answers[wq.id])?.textEn || answers[wq.id];
      const rightOpt =
        wq.options.find((o) => o.id === wq.correctOptionIds[0])?.textEn ||
        wq.correctOptionIds[0];
      const mRes = await fetch("/api/mistakes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjectId: wq.subjectId,
          topicId: wq.topicId,
          questionText: wq.textEn.slice(0, 200),
          wrongAnswer: wrongOpt,
          correctAnswer: rightOpt,
          reason: `Missed during ${effectiveMode} Practice Quiz (${acc}% score).`,
        }),
      }).catch(() => null);
      if (mRes?.ok) loggedCount++;
    }

    const activeTopicId = initialTopic || questions[0]?.topicId;
    if (activeTopicId) {
      await fetch("/api/progress", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topicId: activeTopicId,
          status: acc >= 70 ? "PRACTICE_COMPLETED" : "NEEDS_REVISION",
          addMinutes: Math.max(10, questions.length * 2),
        }),
      }).catch(() => null);
    }

    setSyncNotice(
      loggedCount > 0
        ? `Saved ${loggedCount} wrong answer(s) to Mistake Notebook & updated shared progress (${acc}% accuracy).`
        : `Practice result (${acc}% accuracy) synced with Syllabus & Revision Centre.`
    );
  }

  const correctCount = questions.filter(
    (q) => answers[q.id] === q.correctOptionIds[0]
  ).length;

  return (
    <StudentShell>
      <div className="space-y-6">
        <div className="bg-gradient-to-r from-[#7a0d27] to-[#4c0717] text-white rounded-2xl p-6 shadow-md flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-[#e5b339] text-[#2b1016] text-[10px] font-extrabold uppercase tracking-wider mb-2">
              {planName} Plan &bull; Limit: {dailyLimit} Qs/day
            </div>
            <h1 className="text-2xl font-extrabold">Practice &amp; Quiz Engine</h1>
            <p className="text-xs text-[#f6dce2] mt-1">
              Choose from your {planName} plan practice modes with bilingual questions, instant explanations, and mistake retry.
            </p>
          </div>
          <span className="px-3.5 py-1.5 rounded-xl bg-white/15 border border-white/20 text-xs font-bold">
            {questions.length} Active Questions Loaded
          </span>
        </div>

        {/* Mode Selector */}
        <div className="flex flex-wrap gap-2">
          {visibleModes.map((m) => (
            <button
              key={m.id}
              onClick={() => setMode(m.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                effectiveMode === m.id
                  ? "bg-[#7a0d27] text-white shadow-sm"
                  : "bg-white border border-[#e3cfd4] text-[#5e2937] hover:bg-[#fdf2f4]"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {/* Filters */}
        <div className="bg-white rounded-2xl border border-[#eadcdf] p-4 flex flex-wrap gap-3 items-center shadow-sm">
          <select
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
          >
            <option value="">All Subjects</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nameEn}
              </option>
            ))}
          </select>

          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
          >
            <option value="ALL">All Difficulties</option>
            <option value="EASY">Easy</option>
            <option value="MEDIUM">Medium</option>
            <option value="HARD">Hard</option>
          </select>

          <select
            value={Math.min(count, dailyLimit)}
            onChange={(e) => setCount(Number(e.target.value))}
            className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
          >
            {[5, 10, 15, 20].filter((c) => c <= dailyLimit).map((c) => (
              <option key={c} value={c}>
                {c} Questions
              </option>
            ))}
          </select>

          <button
            onClick={loadQuestions}
            className="px-3.5 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold"
          >
            Load Set
          </button>

          {submitted && (
            <div className="ml-auto flex flex-wrap items-center gap-2">
              <Badge tone="blue">
                Score: {correctCount}/{questions.length}
              </Badge>
              {correctCount < questions.length && (
                <button
                  onClick={retryIncorrect}
                  className="px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-semibold flex items-center gap-1"
                >
                  <RotateCw className="w-3.5 h-3.5" /> Retry Incorrect
                </button>
              )}
              <Link
                href="/mistakes"
                className="px-3 py-1.5 rounded-lg border border-[#e3cfd4] text-[#7a0d27] text-xs font-bold hover:bg-[#fdf2f4]"
              >
                Mistake Notebook →
              </Link>
              <Link
                href="/revision"
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-800 text-xs font-bold hover:bg-slate-50"
              >
                Revision Centre →
              </Link>
            </div>
          )}
        </div>

        {syncNotice && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-semibold">
            {syncNotice}
          </div>
        )}

        {/* Questions */}
        <div className="space-y-4">
          {questions.map((q, idx) => {
            const chosen = answers[q.id];
            const rightId = q.correctOptionIds[0];
            return (
              <div
                key={q.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-500">Q{idx + 1}</span>
                    <Badge tone="slate">{q.difficulty}</Badge>
                    <Badge tone={q.sourceType === "OFFICIAL_PYQ" ? "navy" : "blue"}>
                      {q.sourceType}
                    </Badge>
                  </div>
                  <button
                    onClick={() => bookmarkQuestion(q)}
                    className="text-xs text-slate-500 hover:text-amber-600 flex items-center gap-1"
                  >
                    <Bookmark className="w-3.5 h-3.5" /> Save
                  </button>
                </div>

                <div className="space-y-1">
                  {(lang === "EN" || lang === "BOTH") && (
                    <p className="text-sm font-semibold text-slate-900 whitespace-pre-line">
                      {q.textEn}
                    </p>
                  )}
                  {(lang === "MR" || lang === "BOTH") && (
                    <p className="text-sm text-slate-700 whitespace-pre-line">{q.textMr}</p>
                  )}
                </div>

                <div className="grid sm:grid-cols-2 gap-2.5">
                  {q.options.map((opt) => {
                    const isSelected = chosen === opt.id;
                    const showRight = submitted && opt.id === rightId;
                    const showWrong = submitted && isSelected && opt.id !== rightId;
                    return (
                      <button
                        key={opt.id}
                        disabled={submitted}
                        onClick={() =>
                          setAnswers((prev) => ({ ...prev, [q.id]: opt.id }))
                        }
                        className={`p-3 rounded-xl border text-left text-xs flex items-center justify-between gap-2 ${
                          showRight
                            ? "bg-emerald-50 border-emerald-500 text-emerald-900 font-semibold"
                            : showWrong
                            ? "bg-rose-50 border-rose-400 text-rose-900"
                            : isSelected
                            ? "bg-blue-50 border-blue-600 text-slate-900 font-semibold"
                            : "bg-white border-slate-200 hover:bg-slate-50"
                        }`}
                      >
                        <span>
                          <strong className="uppercase mr-1.5">{opt.id}.</strong>
                          {lang === "MR" ? opt.textMr : opt.textEn}
                        </span>
                        {showRight && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                        {showWrong && <XCircle className="w-4 h-4 text-rose-600 shrink-0" />}
                      </button>
                    );
                  })}
                </div>

                {submitted && (
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1">
                    <div>
                      <strong>Explanation (EN):</strong> {q.explanationEn}
                    </div>
                    <div>
                      <strong>स्पष्टीकरण (MR):</strong> {q.explanationMr}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {questions.length > 0 && !submitted && (
          <button
            onClick={submitQuizAndSync}
            className="w-full sm:w-auto px-8 py-3 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white text-sm font-semibold"
          >
            Submit Practice Quiz, Sync Progress &amp; Log Mistakes
          </button>
        )}
      </div>
    </StudentShell>
  );
}

export default function PracticePage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm">Loading Practice Engine...</div>}>
      <PracticeInner />
    </Suspense>
  );
}
