"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  ExternalLink,
  Languages,
  Layers,
  RotateCw,
  Search,
  Sparkles,
} from "lucide-react";
import {
  ENGLISH_30_DAY_TIMETABLE,
  ENGLISH_BOOKS,
  ENGLISH_DAILY_ROUTINE,
  ENGLISH_FLASHCARDS,
  ENGLISH_IDIOMS_EXAMPLES,
  ENGLISH_MINI_TEST_QUESTIONS,
  ENGLISH_ONE_WORD_EXAMPLES,
  ENGLISH_PARTS,
  OFFICIAL_ENGLISH_SCOPE,
  type EnglishPartId,
} from "@/lib/content/mpsc-english-syllabus";

type EngTab = "chapters" | "flashcards" | "quiz" | "plan_books";

export function MpscEnglishModuleClient({
  isLoggedIn = false,
}: {
  isLoggedIn?: boolean;
}) {
  const [tab, setTab] = useState<EngTab>("chapters");
  const [selectedPart, setSelectedPart] = useState<EnglishPartId | "all">("all");
  const [query, setQuery] = useState("");
  const [completedChapters, setCompletedChapters] = useState<Record<number, boolean>>({});

  // Interactive Flashcard state
  const [cardIdx, setCardIdx] = useState(0);
  const [cardFlipped, setCardFlipped] = useState(false);

  // Interactive 5-Question Mini Test
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submittedTest, setSubmittedTest] = useState(false);

  const q = query.trim().toLowerCase();
  const totalChapters = ENGLISH_PARTS.reduce((acc, p) => acc + p.chapters.length, 0);
  const completedCount = Object.values(completedChapters).filter(Boolean).length;

  const filteredParts = ENGLISH_PARTS.filter(
    (p) => selectedPart === "all" || p.id === selectedPart
  )
    .map((p) => ({
      ...p,
      chapters: !q
        ? p.chapters
        : p.chapters.filter(
            (ch) =>
              ch.title.toLowerCase().includes(q) ||
              ch.marathiTitle.includes(q) ||
              ch.bilingualNoteMr.includes(q) ||
              ch.topics.some((t) => t.toLowerCase().includes(q))
          ),
    }))
    .filter((p) => p.chapters.length > 0);

  const activeCard = ENGLISH_FLASHCARDS[cardIdx % ENGLISH_FLASHCARDS.length];
  const miniScore = ENGLISH_MINI_TEST_QUESTIONS.reduce(
    (score, item) => (answers[item.id] === item.correctIndex ? score + 1 : score),
    0
  );

  function toggleChapter(no: number) {
    setCompletedChapters((prev) => ({ ...prev, [no]: !prev[no] }));
  }

  return (
    <div className="space-y-6">
      {/* 1. Official Exam Relevance Overview */}
      <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#7a0d27]">
              Official MPSC Group B &amp; Group C Syllabus Scope (इंग्रजी व्याकरण व भाषा)
            </span>
            <h2 className="text-xl font-extrabold text-[#1f1216] mt-0.5">
              English Grammar, Vocabulary &amp; Comprehension ({totalChapters} Bilingual Chapters)
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href={isLoggedIn ? "/study/top_eng_voice" : "/syllabus"}
              className="px-3.5 py-2 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white text-xs font-bold"
            >
              Study Voice &amp; Grammar →
            </Link>
            <Link
              href="/practice"
              className="px-3.5 py-2 rounded-xl border border-[#d8b8c0] text-[#7a0d27] hover:bg-[#fdf2f4] text-xs font-bold"
            >
              Practise English MCQs
            </Link>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs border border-[#eadcdf] rounded-xl overflow-hidden">
            <thead className="bg-[#faf6f2] text-[#7a0d27]">
              <tr>
                <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Exam</th>
                <th className="p-3 text-left font-bold border-b border-[#eadcdf]">
                  English Language Preparation
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f1e5e8]">
              {OFFICIAL_ENGLISH_SCOPE.stages.map((st) => (
                <tr key={st.examStage}>
                  <td className="p-3 font-bold text-[#1f1216]">{st.examStage}</td>
                  <td className="p-3 text-[#4b383d]">{st.coverage}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid lg:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-[#faf6f2] border border-[#eadcdf] space-y-2 text-xs">
            <div className="font-extrabold text-[#7a0d27]">
              5 Explicit Mains Paper 1 Categories + STI Focus
            </div>
            <div className="flex flex-wrap gap-1.5">
              {OFFICIAL_ENGLISH_SCOPE.officialMainsTopics.map((topic) => (
                <span
                  key={topic}
                  className="px-2.5 py-1 rounded-full bg-white border border-[#e3cfd4] text-[11px] font-semibold text-[#3f2a30]"
                >
                  {topic}
                </span>
              ))}
            </div>
            <p className="text-[#4a373c] leading-relaxed pt-1">{OFFICIAL_ENGLISH_SCOPE.stiNote}</p>
          </div>

          <div className="p-4 rounded-xl bg-[#fff8e6] border border-[#f2d68b] space-y-2">
            <div className="text-xs font-bold text-[#6e4c06] flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              Bilingual Curriculum Note &amp; Progress ({completedCount}/{totalChapters} Chapters Done)
            </div>
            <p className="text-xs text-[#5d420c] leading-relaxed">
              {OFFICIAL_ENGLISH_SCOPE.curriculumNote}
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              {OFFICIAL_ENGLISH_SCOPE.officialReferences.map((ref) => (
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
      </div>

      {/* 2. Tabs + Live Filter */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: "chapters", label: `All 26 Chapters (A, B & C)`, icon: Languages },
              { id: "flashcards", label: "Idioms, OWS & Flashcards", icon: Layers },
              { id: "quiz", label: "English Practice Test (5 Q)", icon: ClipboardCheck },
              { id: "plan_books", label: "30-Day Timetable & Books", icon: Clock },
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
              placeholder="Filter Tenses, Voice, Idioms, Cloze..."
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-white border border-[#e3cfd4] text-xs focus:outline-none focus:ring-2 focus:ring-[#7a0d27]/25"
            />
          </div>
        )}
      </div>

      {/* TAB 1: 26 BILINGUAL CHAPTERS */}
      {tab === "chapters" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedPart("all")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                selectedPart === "all"
                  ? "bg-[#e5b339] text-[#2b1016]"
                  : "bg-[#faf6f2] border border-[#e3cfd4] text-[#5e2937]"
              }`}
            >
              All 3 Parts (26 Ch)
            </button>
            {ENGLISH_PARTS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedPart(p.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                  selectedPart === p.id
                    ? "bg-[#e5b339] text-[#2b1016]"
                    : "bg-[#faf6f2] border border-[#e3cfd4] text-[#5e2937]"
                }`}
              >
                {p.title} ({p.chapterCount})
              </button>
            ))}
          </div>

          {filteredParts.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#eadcdf] p-8 text-center text-xs text-[#6d4f58]">
              No English chapters match &ldquo;{query}&rdquo;.
            </div>
          ) : (
            filteredParts.map((part) => (
              <div
                key={part.id}
                className="bg-white rounded-2xl border border-[#eadcdf] overflow-hidden shadow-sm"
              >
                <div className="px-5 py-3.5 bg-[#faf6f2] border-b border-[#eadcdf] flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-[#7a0d27]">
                    {part.title} ({part.marathiTitle})
                  </h3>
                  <span className="text-[11px] font-bold text-[#7a0d27]">
                    {part.chapters.length} Chapters
                  </span>
                </div>

                <div className="divide-y divide-[#f3e8eb]">
                  {part.chapters.map((ch) => {
                    const done = Boolean(completedChapters[ch.chapterNo]);
                    return (
                      <div key={ch.chapterNo} className="p-4 sm:px-5 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-[#1f1216]">
                              {ch.title} &ndash; {ch.marathiTitle}
                            </span>
                            {ch.priorityTag && (
                              <span className="px-2 py-0.5 rounded-full bg-[#e5b339] text-[#2b1016] text-[10px] font-extrabold">
                                {ch.priorityTag}
                              </span>
                            )}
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
                          <strong>मराठी मार्गदर्शन:</strong> {ch.bilingualNoteMr}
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
            ))
          )}
        </div>
      )}

      {/* TAB 2: INTERACTIVE VOCABULARY FLASHCARDS, IDIOMS & ONE-WORD TABLES */}
      {tab === "flashcards" && (
        <div className="space-y-6">
          {/* Interactive Bilingual Flashcard Deck */}
          <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 sm:p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[#7a0d27]">
                <Sparkles className="w-4 h-4" />
                <h3 className="text-sm font-extrabold">
                  Interactive Bilingual Flashcards (Idioms, One-Word, Phrasal Verbs &amp; Confusing Words)
                </h3>
              </div>
              <span className="text-xs font-bold text-[#6e4e57]">
                Card {(cardIdx % ENGLISH_FLASHCARDS.length) + 1} / {ENGLISH_FLASHCARDS.length}
              </span>
            </div>

            <div className="p-6 rounded-2xl bg-gradient-to-br from-[#faf6f2] to-[#fdf4f6] border border-[#e3cfd4] text-center space-y-3">
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#e5b339] text-[#2b1016] text-[10px] font-extrabold uppercase">
                {activeCard.category}
              </span>
              <div className="text-xl font-extrabold text-[#1f1216]">{activeCard.front}</div>

              {cardFlipped ? (
                <div className="space-y-1.5 pt-2 text-xs">
                  <div className="font-bold text-[#7a0d27]">{activeCard.meaningEn}</div>
                  <div className="text-[#4a373c]">मराठी अर्थ: {activeCard.meaningMr}</div>
                  <div className="italic text-[#5d4249]">Example: &ldquo;{activeCard.example}&rdquo;</div>
                </div>
              ) : (
                <div className="text-xs text-[#6e4e57]">
                  Click &ldquo;Reveal Meaning &amp; Marathi&rdquo; to check your recall.
                </div>
              )}

              <div className="flex justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCardFlipped((f) => !f)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#7a0d27] text-white text-xs font-bold"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  {cardFlipped ? "Hide Meaning" : "Reveal Meaning & Marathi"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCardIdx((i) => (i + 1) % ENGLISH_FLASHCARDS.length);
                    setCardFlipped(false);
                  }}
                  className="px-4 py-2 rounded-xl border border-[#d8b8c0] text-[#7a0d27] bg-white text-xs font-bold"
                >
                  Next Card →
                </button>
              </div>
            </div>
          </div>

          {/* Reference Tables: Idioms + One-Word Substitution */}
          <div className="grid lg:grid-cols-2 gap-5">
            <div className="bg-white rounded-2xl border border-[#eadcdf] overflow-hidden shadow-sm">
              <div className="px-5 py-3.5 bg-[#faf6f2] border-b border-[#eadcdf]">
                <h3 className="text-sm font-extrabold text-[#7a0d27]">
                  Idioms &amp; Phrases Examples (वाक्प्रचार)
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-[#fdf8f9] text-[#7a0d27]">
                    <tr>
                      <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Idiom</th>
                      <th className="p-3 text-left font-bold border-b border-[#eadcdf]">English Meaning</th>
                      <th className="p-3 text-left font-bold border-b border-[#eadcdf]">मराठी अर्थ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f3e8eb]">
                    {ENGLISH_IDIOMS_EXAMPLES.map((row) => (
                      <tr key={row.idiom}>
                        <td className="p-3 font-bold text-[#1f1216]">{row.idiom}</td>
                        <td className="p-3 text-[#4a373c]">{row.meaningEn}</td>
                        <td className="p-3 text-[#4a373c]">{row.meaningMr}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#eadcdf] overflow-hidden shadow-sm">
              <div className="px-5 py-3.5 bg-[#faf6f2] border-b border-[#eadcdf]">
                <h3 className="text-sm font-extrabold text-[#7a0d27]">
                  One-Word Substitution Examples (एका शब्दात अर्थ)
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-[#fdf8f9] text-[#7a0d27]">
                    <tr>
                      <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Description</th>
                      <th className="p-3 text-left font-bold border-b border-[#eadcdf]">One Word</th>
                      <th className="p-3 text-left font-bold border-b border-[#eadcdf]">मराठी</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f3e8eb]">
                    {ENGLISH_ONE_WORD_EXAMPLES.map((row) => (
                      <tr key={row.oneWord}>
                        <td className="p-3 text-[#4a373c]">{row.description}</td>
                        <td className="p-3 font-bold text-[#7a0d27]">{row.oneWord}</td>
                        <td className="p-3 text-[#4a373c]">{row.meaningMr}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: MINI ENGLISH GRAMMAR TEST (5 QUESTIONS) */}
      {tab === "quiz" && (
        <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-extrabold text-[#7a0d27]">
                Mini English Grammar Test (5 Questions)
              </h3>
              <p className="text-xs text-[#5d4249]">
                Tense agreement, silent-h articles, synonyms, fixed prepositions &amp; passive voice with English + Marathi explanations.
              </p>
            </div>
            {submittedTest && (
              <span className="px-3 py-1 rounded-full bg-[#e5b339] text-[#2b1016] text-xs font-extrabold">
                Score: {miniScore} / {ENGLISH_MINI_TEST_QUESTIONS.length}
              </span>
            )}
          </div>

          <div className="space-y-4">
            {ENGLISH_MINI_TEST_QUESTIONS.map((qItem) => {
              const chosen = answers[qItem.id];
              return (
                <div
                  key={qItem.id}
                  className="p-4 rounded-xl bg-[#faf6f2] border border-[#eadcdf] space-y-2.5"
                >
                  <div className="text-xs sm:text-sm font-bold text-[#1f1216]">{qItem.question}</div>
                  <div className="grid sm:grid-cols-2 gap-2">
                    {qItem.options.map((opt, idx) => {
                      const isSelected = chosen === idx;
                      const isCorrect = idx === qItem.correctIndex;
                      let style =
                        "bg-white border-[#e3cfd4] text-[#3f2a30] hover:bg-[#fdf2f4]";
                      if (submittedTest) {
                        if (isCorrect) {
                          style = "bg-emerald-50 border-emerald-600 text-emerald-900 font-bold";
                        } else if (isSelected && !isCorrect) {
                          style = "bg-rose-50 border-rose-500 text-rose-900";
                        }
                      } else if (isSelected) {
                        style = "bg-[#7a0d27] border-[#7a0d27] text-white font-bold";
                      }

                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => {
                            if (!submittedTest) {
                              setAnswers((prev) => ({ ...prev, [qItem.id]: idx }));
                            }
                          }}
                          className={`text-left px-3 py-2 rounded-lg border text-xs transition ${style}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {submittedTest && (
                    <div className="text-[11px] text-[#4b383d] bg-white px-3 py-2 rounded-lg border border-[#eadcdf] space-y-1">
                      <div>
                        <strong>Explanation (EN):</strong> {qItem.explanationEn}
                      </div>
                      <div>
                        <strong>स्पष्टीकरण (MR):</strong> {qItem.explanationMr}
                      </div>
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
              Submit answers ({Object.keys(answers).length}/5 answered)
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
                Reset Practice Test
              </button>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: 30-DAY TIMETABLE, DAILY ROUTINE & RECOMMENDED BOOKS */}
      {tab === "plan_books" && (
        <div className="space-y-6">
          <div className="grid lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2 bg-white rounded-2xl border border-[#eadcdf] overflow-hidden shadow-sm">
              <div className="px-5 py-3.5 bg-[#faf6f2] border-b border-[#eadcdf]">
                <h3 className="text-sm font-extrabold text-[#7a0d27]">
                  30-Day English Grammar &amp; Language Timetable
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-[#fdf8f9] text-[#7a0d27]">
                    <tr>
                      <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Days</th>
                      <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Chapters</th>
                      <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Daily Practice</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f3e8eb]">
                    {ENGLISH_30_DAY_TIMETABLE.map((row) => (
                      <tr key={row.days}>
                        <td className="p-3 font-extrabold text-[#7a0d27]">{row.days}</td>
                        <td className="p-3 font-bold text-[#1f1216]">{row.chapters}</td>
                        <td className="p-3 text-[#4a373c]">{row.dailyPractice}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="space-y-5">
              <div className="bg-white rounded-2xl border border-[#eadcdf] overflow-hidden shadow-sm">
                <div className="px-5 py-3.5 bg-[#faf6f2] border-b border-[#eadcdf]">
                  <h3 className="text-sm font-extrabold text-[#7a0d27]">
                    Daily Routine (100 Minutes)
                  </h3>
                </div>
                <div className="divide-y divide-[#f3e8eb] text-xs">
                  {ENGLISH_DAILY_ROUTINE.map((slot) => (
                    <div key={slot.block} className="p-3.5 flex items-center justify-between">
                      <span className="font-semibold text-[#1f1216]">{slot.block}</span>
                      <span className="font-extrabold text-[#7a0d27]">{slot.duration}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-[#eadcdf] overflow-hidden shadow-sm">
                <div className="px-5 py-3.5 bg-[#faf6f2] border-b border-[#eadcdf] flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[#7a0d27]" />
                  <h3 className="text-sm font-extrabold text-[#7a0d27]">Recommended Books</h3>
                </div>
                <div className="divide-y divide-[#f3e8eb] text-xs">
                  {ENGLISH_BOOKS.map((bk) => (
                    <div key={bk.book} className="p-3.5">
                      <div className="font-extrabold text-[#1f1216]">{bk.book}</div>
                      <div className="text-[#4a373c] mt-0.5">{bk.purpose}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
