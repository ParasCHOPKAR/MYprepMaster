"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  BookOpen,
  BrainCircuit,
  Calculator,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Search,
} from "lucide-react";
import {
  APTITUDE_BOOKS,
  APTITUDE_FORMULAS_AND_SHORTCUTS,
  APTITUDE_MINI_TEST_QUESTIONS,
  APTITUDE_PILLARS,
  OFFICIAL_APTITUDE_SCOPE,
  type AptitudePillarId,
} from "@/lib/content/mpsc-aptitude-syllabus";

type AptTab = "chapters" | "formulas_lab" | "quiz" | "books";

export function MpscAptitudeModuleClient({
  isLoggedIn = false,
}: {
  isLoggedIn?: boolean;
}) {
  const [tab, setTab] = useState<AptTab>("chapters");
  const [selectedPillar, setSelectedPillar] = useState<AptitudePillarId | "all">("all");
  const [query, setQuery] = useState("");
  const [completedChapters, setCompletedChapters] = useState<Record<string, boolean>>({});

  // Quick Calculators (2-Yr CI-SI Difference + Clock Angle)
  const [principal, setPrincipal] = useState(10000);
  const [rate, setRate] = useState(10);
  const [clockHour, setClockHour] = useState(3);
  const [clockMin, setClockMin] = useState(30);

  // Mini Test
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submittedTest, setSubmittedTest] = useState(false);

  const q = query.trim().toLowerCase();
  const totalChapters = APTITUDE_PILLARS.reduce((acc, p) => acc + p.chapters.length, 0);
  const completedCount = Object.values(completedChapters).filter(Boolean).length;

  const filteredPillars = APTITUDE_PILLARS.filter(
    (p) => selectedPillar === "all" || p.id === selectedPillar
  )
    .map((p) => ({
      ...p,
      chapters: !q
        ? p.chapters
        : p.chapters.filter(
            (ch) =>
              ch.titleEn.toLowerCase().includes(q) ||
              ch.titleMr.includes(query.trim()) ||
              ch.bilingualTipMr.includes(query.trim()) ||
              ch.topics.some((t) => t.toLowerCase().includes(q))
          ),
    }))
    .filter((p) => p.chapters.length > 0);

  const ciSiDiff = Number((principal * Math.pow(rate / 100, 2)).toFixed(2));
  const rawAngle = Math.abs(30 * (clockHour % 12) - 5.5 * clockMin);
  const clockAngle = Number(Math.min(rawAngle, 360 - rawAngle).toFixed(2));

  const miniScore = APTITUDE_MINI_TEST_QUESTIONS.reduce(
    (score, item) => (answers[item.id] === item.correctIndex ? score + 1 : score),
    0
  );

  function toggleChapter(key: string) {
    setCompletedChapters((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  return (
    <div className="space-y-6">
      {/* 1. Scope Overview */}
      <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#7a0d27]">
              Official MPSC Group B &amp; Group C Syllabus Scope (अंकगणित व बुद्धिमत्ता चाचणी)
            </span>
            <h2 className="text-xl font-extrabold text-[#1f1216] mt-0.5">
              Mathematics (18 Ch) &amp; Intelligence / Logical Reasoning (16 Ch) &mdash; {totalChapters} Chapters
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href={isLoggedIn ? "/study/top_math_pct" : "/syllabus"}
              className="px-3.5 py-2 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white text-xs font-bold"
            >
              Study Percentage &amp; Profit-Loss →
            </Link>
            <Link
              href={isLoggedIn ? "/study/top_reas_code" : "/syllabus"}
              className="px-3.5 py-2 rounded-xl bg-[#e5b339] hover:bg-[#d49a24] text-[#2b1016] text-xs font-bold"
            >
              Study Coding–Decoding →
            </Link>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs border border-[#eadcdf] rounded-xl overflow-hidden">
            <thead className="bg-[#faf6f2] text-[#7a0d27]">
              <tr>
                <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Exam Stage</th>
                <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Aptitude &amp; Reasoning Coverage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f1e5e8]">
              {OFFICIAL_APTITUDE_SCOPE.stages.map((st) => (
                <tr key={st.examStage}>
                  <td className="p-3 font-bold text-[#1f1216]">{st.examStage}</td>
                  <td className="p-3 text-[#4b383d]">{st.coverage}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="p-4 rounded-xl bg-[#fff8e6] border border-[#f2d68b] text-xs text-[#5d420c] flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#6e4c06]" />
          <div>
            <strong>Progress ({completedCount}/{totalChapters} Chapters Completed):</strong>{" "}
            {OFFICIAL_APTITUDE_SCOPE.curriculumNote}
          </div>
        </div>
      </div>

      {/* 2. Tabs + Filter */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: "chapters", label: `All ${totalChapters} Chapters (Maths + Reasoning)`, icon: BrainCircuit },
              { id: "formulas_lab", label: "8 Shortcut Formulas & Quick Solvers", icon: Calculator },
              { id: "quiz", label: "Aptitude Mini Test (5 Q)", icon: ClipboardCheck },
              { id: "books", label: "Recommended Books", icon: BookOpen },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                  tab === item.id
                    ? "bg-[#7a0d27] text-white shadow-sm"
                    : "bg-white border border-[#e3cfd4] text-[#5e2937] hover:bg-[#fdf2f4]"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {tab === "chapters" && (
          <div className="relative w-full md:w-72">
            <Search className="w-3.5 h-3.5 text-[#8a6a73] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter Percentage, Clock, Blood, LCM..."
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-white border border-[#e3cfd4] text-xs focus:outline-none focus:ring-2 focus:ring-[#7a0d27]/25"
            />
          </div>
        )}
      </div>

      {/* TAB 1: ALL 34 CHAPTERS */}
      {tab === "chapters" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedPillar("all")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                selectedPillar === "all"
                  ? "bg-[#e5b339] text-[#2b1016]"
                  : "bg-[#faf6f2] border border-[#e3cfd4] text-[#5e2937]"
              }`}
            >
              Both Subjects ({totalChapters} Ch)
            </button>
            {APTITUDE_PILLARS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedPillar(p.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                  selectedPillar === p.id
                    ? "bg-[#e5b339] text-[#2b1016]"
                    : "bg-[#faf6f2] border border-[#e3cfd4] text-[#5e2937]"
                }`}
              >
                {p.title} ({p.chapterCount})
              </button>
            ))}
          </div>

          {filteredPillars.map((pillar) => (
            <div key={pillar.id} className="bg-white rounded-2xl border border-[#eadcdf] overflow-hidden shadow-sm">
              <div className="px-5 py-3.5 bg-[#faf6f2] border-b border-[#eadcdf] flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-[#7a0d27]">
                  {pillar.title} ({pillar.marathiTitle})
                </h3>
                <span className="text-[11px] font-bold text-[#7a0d27]">{pillar.chapters.length} Chapters</span>
              </div>

              <div className="divide-y divide-[#f3e8eb]">
                {pillar.chapters.map((ch) => {
                  const chKey = `${pillar.id}_${ch.chapterNo}`;
                  const done = Boolean(completedChapters[chKey]);
                  return (
                    <div key={chKey} className="p-4 sm:px-5 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-bold text-[#1f1216]">
                          {ch.titleEn} &ndash; {ch.titleMr}
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleChapter(chKey)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                            done
                              ? "bg-emerald-600 text-white"
                              : "bg-[#faf6f2] border border-[#e3cfd4] text-[#5e2937] hover:bg-[#fdf2f4]"
                          }`}
                        >
                          {done ? "Completed ✓" : "Mark Complete"}
                        </button>
                      </div>
                      <div className="px-3 py-1.5 rounded-lg bg-[#fdf8f9] border border-[#f0dce0] text-[11px] text-[#5e2937]">
                        <strong>मराठी ट्रिक:</strong> {ch.bilingualTipMr}
                      </div>
                      <ul className="grid sm:grid-cols-2 gap-1.5">
                        {ch.topics.map((t) => (
                          <li key={t} className="text-xs text-[#4a373c] flex items-start gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#7a0d27] shrink-0 mt-0.5" />
                            <span>{t}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 2: SHORTCUTS & INTERACTIVE SOLVERS */}
      {tab === "formulas_lab" && (
        <div className="space-y-6">
          <div className="grid md:grid-cols-2 gap-5">
            <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-sm space-y-3">
              <div className="text-sm font-extrabold text-[#7a0d27] flex items-center gap-2">
                <Calculator className="w-4 h-4" />
                1. 2-Year CI &minus; SI Difference Calculator: P(R/100)&sup2;
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <label className="space-y-1">
                  <span className="font-bold text-[#4b383d]">Principal (Rs)</span>
                  <input
                    type="number"
                    min={0}
                    value={principal}
                    onChange={(e) => setPrincipal(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#e3cfd4]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-[#4b383d]">Annual Rate (%)</span>
                  <input
                    type="number"
                    min={0}
                    value={rate}
                    onChange={(e) => setRate(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#e3cfd4]"
                  />
                </label>
              </div>
              <div className="p-3 rounded-xl bg-[#faf6f2] border border-[#eadcdf] text-xs font-extrabold text-[#7a0d27]">
                2-Year (CI &minus; SI) Difference = Rs {ciSiDiff}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-sm space-y-3">
              <div className="text-sm font-extrabold text-[#7a0d27] flex items-center gap-2">
                <Clock className="w-4 h-4" />
                2. Clock Angle Solver: |30H &minus; 5.5M|
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <label className="space-y-1">
                  <span className="font-bold text-[#4b383d]">Hour (1–12)</span>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={clockHour}
                    onChange={(e) => setClockHour(Math.max(1, Math.min(12, Number(e.target.value) || 1)))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#e3cfd4]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-[#4b383d]">Minute (0–59)</span>
                  <input
                    type="number"
                    min={0}
                    max={59}
                    value={clockMin}
                    onChange={(e) => setClockMin(Math.max(0, Math.min(59, Number(e.target.value) || 0)))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#e3cfd4]"
                  />
                </label>
              </div>
              <div className="p-3 rounded-xl bg-[#faf6f2] border border-[#eadcdf] text-xs font-extrabold text-[#7a0d27]">
                Smallest Angle between Hands = {clockAngle}&deg; (Reflex: {(360 - clockAngle).toFixed(2)}&deg;)
              </div>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            {APTITUDE_FORMULAS_AND_SHORTCUTS.map((f) => (
              <div key={f.topic} className="p-4 rounded-2xl bg-white border border-[#eadcdf] shadow-sm text-xs space-y-1">
                <div className="font-extrabold text-[#7a0d27]">{f.topic}</div>
                <div className="font-mono font-bold text-[#1f1216] bg-[#faf6f2] px-2.5 py-1 rounded-lg">
                  {f.formula}
                </div>
                <div className="text-[#4a373c]">{f.note}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: MINI TEST */}
      {tab === "quiz" && (
        <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-extrabold text-[#7a0d27]">
                Mathematics &amp; Logical Reasoning Mini Test (5 Questions)
              </h3>
              <p className="text-xs text-[#5d4249]">
                Clocks, Time &amp; Work, Successive %, Ranking &amp; 2-Year CI–SI formula drills.
              </p>
            </div>
            {submittedTest && (
              <span className="px-3 py-1 rounded-full bg-[#e5b339] text-[#2b1016] text-xs font-extrabold">
                Score: {miniScore} / {APTITUDE_MINI_TEST_QUESTIONS.length}
              </span>
            )}
          </div>

          <div className="space-y-4">
            {APTITUDE_MINI_TEST_QUESTIONS.map((qItem) => {
              const chosen = answers[qItem.id];
              return (
                <div key={qItem.id} className="p-4 rounded-xl bg-[#faf6f2] border border-[#eadcdf] space-y-2.5">
                  <div className="text-xs sm:text-sm font-bold text-[#1f1216]">{qItem.question}</div>
                  <div className="grid sm:grid-cols-2 gap-2">
                    {qItem.options.map((opt, idx) => {
                      const isSelected = chosen === idx;
                      const isCorrect = idx === qItem.correctIndex;
                      let style = "bg-white border-[#e3cfd4] text-[#3f2a30] hover:bg-[#fdf2f4]";
                      if (submittedTest) {
                        if (isCorrect) style = "bg-emerald-50 border-emerald-600 text-emerald-900 font-bold";
                        else if (isSelected) style = "bg-rose-50 border-rose-500 text-rose-900";
                      } else if (isSelected) {
                        style = "bg-[#7a0d27] border-[#7a0d27] text-white font-bold";
                      }
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => {
                            if (!submittedTest) setAnswers((prev) => ({ ...prev, [qItem.id]: idx }));
                          }}
                          className={`text-left px-3 py-2 rounded-lg border text-xs transition ${style}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {submittedTest && (
                    <div className="text-[11px] text-[#4b383d] bg-white px-3 py-2 rounded-lg border border-[#eadcdf]">
                      <strong>Explanation:</strong> {qItem.explanation}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSubmittedTest(true)}
              className="px-4 py-2 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white text-xs font-extrabold"
            >
              Submit answers ({Object.keys(answers).length}/5)
            </button>
            {submittedTest && (
              <button
                type="button"
                onClick={() => {
                  setAnswers({});
                  setSubmittedTest(false);
                }}
                className="px-4 py-2 rounded-xl border border-[#d8b8c0] text-[#7a0d27] hover:bg-[#fdf2f4] text-xs font-bold"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: BOOKS */}
      {tab === "books" && (
        <div className="grid md:grid-cols-3 gap-4">
          {APTITUDE_BOOKS.map((bk) => (
            <div key={bk.source} className="p-4 rounded-2xl bg-white border border-[#eadcdf] shadow-sm text-xs space-y-1">
              <div className="font-extrabold text-[#7a0d27]">{bk.source}</div>
              <div className="text-[#4a373c] leading-relaxed">{bk.role}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
