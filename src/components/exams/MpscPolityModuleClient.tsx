"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  Landmark,
  Scale,
  Search,
} from "lucide-react";
import {
  OFFICIAL_POLITY_SCOPE,
  POLITY_BOOKS_AND_STRATEGY,
  POLITY_KEY_ARTICLES,
  POLITY_MINI_TEST_QUESTIONS,
  POLITY_UNITS,
} from "@/lib/content/mpsc-polity-syllabus";

type PolityTab = "chapters" | "articles" | "quiz" | "books";

export function MpscPolityModuleClient({
  isLoggedIn = false,
}: {
  isLoggedIn?: boolean;
}) {
  const [tab, setTab] = useState<PolityTab>("chapters");
  const [query, setQuery] = useState("");
  const [completedChapters, setCompletedChapters] = useState<Record<number, boolean>>({});
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submittedTest, setSubmittedTest] = useState(false);

  const q = query.trim().toLowerCase();
  const totalChapters = POLITY_UNITS.reduce((acc, u) => acc + u.chapters.length, 0);
  const completedCount = Object.values(completedChapters).filter(Boolean).length;

  const filteredUnits = POLITY_UNITS.map((u) => ({
    ...u,
    chapters: !q
      ? u.chapters
      : u.chapters.filter(
          (ch) =>
            ch.titleEn.toLowerCase().includes(q) ||
            ch.titleMr.includes(query.trim()) ||
            ch.bilingualSummaryMr.includes(query.trim()) ||
            ch.topics.some((t) => t.toLowerCase().includes(q))
        ),
  })).filter((u) => u.chapters.length > 0);

  const filteredArticles = POLITY_KEY_ARTICLES.filter(
    (a) =>
      !q ||
      a.article.toLowerCase().includes(q) ||
      a.title.toLowerCase().includes(q) ||
      a.summary.toLowerCase().includes(q)
  );

  const miniScore = POLITY_MINI_TEST_QUESTIONS.reduce(
    (score, item) => (answers[item.id] === item.correctIndex ? score + 1 : score),
    0
  );

  function toggleChapter(no: number) {
    setCompletedChapters((prev) => ({ ...prev, [no]: !prev[no] }));
  }

  return (
    <div className="space-y-6">
      {/* 1. Scope Overview */}
      <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#7a0d27]">
              Official MPSC Group B &amp; Group C Syllabus Scope (भारतीय राज्यघटना व राज्यशास्त्र)
            </span>
            <h2 className="text-xl font-extrabold text-[#1f1216] mt-0.5">
              Indian Polity, Constitution, Panchayat Raj, RTI &amp; RTS ({totalChapters} Chapters)
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href={isLoggedIn ? "/study/top_pol_fr" : "/syllabus"}
              className="px-3.5 py-2 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white text-xs font-bold"
            >
              Study Fundamental Rights →
            </Link>
            <Link
              href={isLoggedIn ? "/study/top_pol_rti" : "/syllabus"}
              className="px-3.5 py-2 rounded-xl bg-[#e5b339] hover:bg-[#d49a24] text-[#2b1016] text-xs font-bold"
            >
              Study RTI 2005 &amp; RTS 2015 →
            </Link>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs border border-[#eadcdf] rounded-xl overflow-hidden">
            <thead className="bg-[#faf6f2] text-[#7a0d27]">
              <tr>
                <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Exam Stage</th>
                <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Official Polity Coverage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f1e5e8]">
              {OFFICIAL_POLITY_SCOPE.stages.map((st) => (
                <tr key={st.examStage}>
                  <td className="p-3 font-bold text-[#1f1216]">{st.examStage}</td>
                  <td className="p-3 text-[#4b383d]">{st.coverage}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="p-4 rounded-xl bg-[#fff8e6] border border-[#f2d68b] space-y-2">
          <div className="text-xs font-bold text-[#6e4c06] flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            Syllabus Structure &amp; Progress ({completedCount}/{totalChapters} Chapters Completed)
          </div>
          <p className="text-xs text-[#5d420c] leading-relaxed">{OFFICIAL_POLITY_SCOPE.curriculumNote}</p>
          <div className="flex flex-wrap gap-3 pt-1">
            {OFFICIAL_POLITY_SCOPE.officialReferences.map((ref) => (
              <a
                key={ref.url}
                href={ref.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#7a0d27] hover:underline"
              >
                {ref.label} <ExternalLink className="w-3 h-3" />
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* 2. Tabs & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: "chapters", label: `All 6 Units (${totalChapters} Ch)`, icon: Landmark },
              { id: "articles", label: "Landmark Articles Lookup", icon: Scale },
              { id: "quiz", label: "Polity Mini Test (5 Q)", icon: ClipboardCheck },
              { id: "books", label: "Books & Strategy", icon: BookOpen },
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

        {(tab === "chapters" || tab === "articles") && (
          <div className="relative w-full md:w-72">
            <Search className="w-3.5 h-3.5 text-[#8a6a73] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter Article 32, Panchayat, RTI..."
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-white border border-[#e3cfd4] text-xs focus:outline-none focus:ring-2 focus:ring-[#7a0d27]/25"
            />
          </div>
        )}
      </div>

      {/* TAB 1: 6 UNITS / 30 CHAPTERS */}
      {tab === "chapters" && (
        <div className="space-y-4">
          {filteredUnits.map((unit) => (
            <div
              key={unit.unitNo}
              className="bg-white rounded-2xl border border-[#eadcdf] overflow-hidden shadow-sm"
            >
              <div className="px-5 py-3.5 bg-[#faf6f2] border-b border-[#eadcdf] flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-extrabold text-[#7a0d27]">{unit.title}</h3>
                  <div className="text-[11px] text-[#5e3942]">{unit.marathiTitle}</div>
                </div>
                <span className="text-[11px] font-bold text-[#7a0d27]">
                  {unit.chapters.length} Chapters
                </span>
              </div>

              <div className="divide-y divide-[#f3e8eb]">
                {unit.chapters.map((ch) => {
                  const done = Boolean(completedChapters[ch.chapterNo]);
                  return (
                    <div key={ch.chapterNo} className="p-4 sm:px-5 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-[#1f1216]">
                            {ch.titleEn} &ndash; {ch.titleMr}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-[#fdf4f6] border border-[#ebd2d8] text-[10px] font-bold text-[#7a0d27]">
                            {ch.examStage}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleChapter(ch.chapterNo)}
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
                        <strong>मराठी सारांश:</strong> {ch.bilingualSummaryMr}
                      </div>
                      <ul className="grid sm:grid-cols-2 gap-1.5">
                        {ch.topics.map((t) => (
                          <li
                            key={t}
                            className="text-xs text-[#4a373c] flex items-start gap-1.5 leading-relaxed"
                          >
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

      {/* TAB 2: LANDMARK ARTICLES REFERENCE */}
      {tab === "articles" && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredArticles.map((art) => (
            <div
              key={art.article}
              className="p-4 rounded-2xl bg-white border border-[#eadcdf] shadow-sm space-y-1 text-xs"
            >
              <span className="inline-block px-2 py-0.5 rounded-md bg-[#7a0d27] text-white font-extrabold">
                {art.article}
              </span>
              <div className="font-extrabold text-[#1f1216] pt-1">{art.title}</div>
              <div className="text-[#4a373c] leading-relaxed">{art.summary}</div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 3: MINI TEST */}
      {tab === "quiz" && (
        <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-extrabold text-[#7a0d27]">
                Indian Polity &amp; Governance Mini Test (5 Questions)
              </h3>
              <p className="text-xs text-[#5d4249]">
                Constitutional Remedies, Maharashtra Formation, RTI 2005, 73rd CAA &amp; MH Legislature.
              </p>
            </div>
            {submittedTest && (
              <span className="px-3 py-1 rounded-full bg-[#e5b339] text-[#2b1016] text-xs font-extrabold">
                Score: {miniScore} / {POLITY_MINI_TEST_QUESTIONS.length}
              </span>
            )}
          </div>

          <div className="space-y-4">
            {POLITY_MINI_TEST_QUESTIONS.map((qItem) => {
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
        <div className="grid md:grid-cols-2 gap-4">
          {POLITY_BOOKS_AND_STRATEGY.map((bk) => (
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
