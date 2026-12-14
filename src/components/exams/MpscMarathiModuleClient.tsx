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
  Layers,
  PenTool,
  RotateCw,
  ScrollText,
  Search,
  Sparkles,
} from "lucide-react";
import {
  MARATHI_30_DAY_TIMETABLE,
  MARATHI_ANTONYMS_EXAMPLES,
  MARATHI_BOOKS,
  MARATHI_DAILY_ROUTINE,
  MARATHI_EXAM_PRIORITIES,
  MARATHI_FLASHCARDS,
  MARATHI_IDIOMS_EXAMPLES,
  MARATHI_MINI_TEST_QUESTIONS,
  MARATHI_ONE_WORD_EXAMPLES,
  MARATHI_PARTS,
  MARATHI_PROVERBS_EXAMPLES,
  MARATHI_SANDHI_SAMAS_DRILLS,
  MARATHI_SYNONYMS_EXAMPLES,
  MPSC_SUBJECT_SERIES_INDEX,
  OFFICIAL_MARATHI_SCOPE,
  type MarathiPartId,
} from "@/lib/content/mpsc-marathi-syllabus";

type MarTab = "chapters" | "vocab_flashcards" | "sandhi_lab" | "quiz" | "plan_books";

export function MpscMarathiModuleClient({
  isLoggedIn = false,
}: {
  isLoggedIn?: boolean;
}) {
  const [tab, setTab] = useState<MarTab>("chapters");
  const [selectedPart, setSelectedPart] = useState<MarathiPartId | "all">("all");
  const [query, setQuery] = useState("");
  const [completedChapters, setCompletedChapters] = useState<Record<number, boolean>>({});

  // Interactive Marathi Flashcard Deck
  const [cardIdx, setCardIdx] = useState(0);
  const [cardFlipped, setCardFlipped] = useState(false);

  // Sandhi, Samas & Shuddhalekhan interactive drill
  const [drillAnswers, setDrillAnswers] = useState<Record<string, number>>({});

  // Interactive 5-Question Mini Test + Wrong-Answer Notebook
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submittedTest, setSubmittedTest] = useState(false);

  const q = query.trim().toLowerCase();
  const totalChapters = MARATHI_PARTS.reduce((acc, p) => acc + p.chapters.length, 0);
  const completedCount = Object.values(completedChapters).filter(Boolean).length;

  const filteredParts = MARATHI_PARTS.filter(
    (p) => selectedPart === "all" || p.id === selectedPart
  )
    .map((p) => ({
      ...p,
      chapters: !q
        ? p.chapters
        : p.chapters.filter(
            (ch) =>
              ch.titleMr.includes(query.trim()) ||
              ch.titleEn.toLowerCase().includes(q) ||
              ch.bilingualRuleEn.toLowerCase().includes(q) ||
              ch.topics.some((t) => t.toLowerCase().includes(q))
          ),
    }))
    .filter((p) => p.chapters.length > 0);

  const activeCard = MARATHI_FLASHCARDS[cardIdx % MARATHI_FLASHCARDS.length];
  const miniScore = MARATHI_MINI_TEST_QUESTIONS.reduce(
    (score, item) => (answers[item.id] === item.correctIndex ? score + 1 : score),
    0
  );
  const wrongMiniItems = submittedTest
    ? MARATHI_MINI_TEST_QUESTIONS.filter(
        (item) => answers[item.id] !== undefined && answers[item.id] !== item.correctIndex
      )
    : [];

  function toggleChapter(no: number) {
    setCompletedChapters((prev) => ({ ...prev, [no]: !prev[no] }));
  }

  return (
    <div className="space-y-6">
      {/* 1. Official Syllabus & Mains Paper 1 Overview */}
      <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#7a0d27]">
              Official MPSC Mains Paper 1 Syllabus Scope (मराठी व्याकरण व भाषा)
            </span>
            <h2 className="text-xl font-extrabold text-[#1f1216] mt-0.5">
              Marathi Grammar, Vocabulary, Proverbs, Idioms &amp; Comprehension ({totalChapters} Chapters)
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href={isLoggedIn ? "/study/top_mar_samas" : "/syllabus"}
              className="px-3.5 py-2 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white text-xs font-bold"
            >
              Study समास व संधी →
            </Link>
            <Link
              href="/practice"
              className="px-3.5 py-2 rounded-xl border border-[#d8b8c0] text-[#7a0d27] hover:bg-[#fdf2f4] text-xs font-bold"
            >
              Practise Marathi MCQs
            </Link>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[#fdf4f6] border border-[#ebd2d8] text-xs space-y-1">
          <div className="font-extrabold text-[#7a0d27]">Official Mains Syllabus Wording:</div>
          <div className="font-bold text-[#1f1216]">{OFFICIAL_MARATHI_SCOPE.officialHeadingMr}</div>
          <div className="text-[#4a373c] italic">{OFFICIAL_MARATHI_SCOPE.officialHeadingEn}</div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs border border-[#eadcdf] rounded-xl overflow-hidden">
            <thead className="bg-[#faf6f2] text-[#7a0d27]">
              <tr>
                <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Exam</th>
                <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Marathi Language</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f1e5e8]">
              {OFFICIAL_MARATHI_SCOPE.stages.map((st) => (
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
            Syllabus Metadata Distinction &amp; Progress ({completedCount}/{totalChapters} Chapters Done)
          </div>
          <p className="text-xs text-[#5d420c] leading-relaxed">
            {OFFICIAL_MARATHI_SCOPE.curriculumNote}
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            {OFFICIAL_MARATHI_SCOPE.officialReferences.map((ref) => (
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

      {/* 2. Tabs + Live Filter */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: "chapters", label: `All 28 Chapters (Parts A–D)`, icon: ScrollText },
              { id: "vocab_flashcards", label: "म्हणी, वाक्प्रचार, शब्दसंग्रह (Flashcards)", icon: Layers },
              { id: "sandhi_lab", label: "संधी, समास व शुद्धलेखन Lab", icon: PenTool },
              { id: "quiz", label: "Marathi Grammar Test (5 प्रश्न)", icon: ClipboardCheck },
              { id: "plan_books", label: "Priorities, 30-Day Plan & Books", icon: Clock },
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
              placeholder="शोध: समास, संधी, विभक्ती, म्हणी..."
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-white border border-[#e3cfd4] text-xs focus:outline-none focus:ring-2 focus:ring-[#7a0d27]/25"
            />
          </div>
        )}
      </div>

      {/* TAB 1: ALL 28 VERBATIM MARATHI CHAPTERS */}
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
              All 4 Parts (28 Ch)
            </button>
            {MARATHI_PARTS.map((p) => (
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
                {p.titleMr} ({p.chapterCount})
              </button>
            ))}
          </div>

          {filteredParts.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#eadcdf] p-8 text-center text-xs text-[#6d4f58]">
              No Marathi chapters match &ldquo;{query}&rdquo;.
            </div>
          ) : (
            filteredParts.map((part) => (
              <div
                key={part.id}
                className="bg-white rounded-2xl border border-[#eadcdf] overflow-hidden shadow-sm"
              >
                <div className="px-5 py-3.5 bg-[#faf6f2] border-b border-[#eadcdf] flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-[#7a0d27]">
                    {part.titleMr} ({part.titleEn})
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
                              {ch.titleMr} &ndash; {ch.titleEn}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                ch.isOfficialTopic
                                  ? "bg-[#fdf4f6] text-[#7a0d27] border border-[#ebd2d8]"
                                  : "bg-slate-100 text-slate-700"
                              }`}
                            >
                              {ch.isOfficialTopic ? "Official Heading" : "Practice Module"} &bull;{" "}
                              {ch.paper}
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
                          <strong>Bilingual Summary:</strong> {ch.bilingualRuleEn}
                        </div>

                        <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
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

      {/* TAB 2: VOCABULARY TABLES & INTERACTIVE FLASHCARDS */}
      {tab === "vocab_flashcards" && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 sm:p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[#7a0d27]">
                <Sparkles className="w-4 h-4" />
                <h3 className="text-sm font-extrabold">
                  Interactive Marathi Flashcards (म्हणी, वाक्प्रचार, समानार्थी, विरुद्धार्थी, एक शब्द)
                </h3>
              </div>
              <span className="text-xs font-bold text-[#6e4e57]">
                Card {(cardIdx % MARATHI_FLASHCARDS.length) + 1} / {MARATHI_FLASHCARDS.length}
              </span>
            </div>

            <div className="p-6 rounded-2xl bg-gradient-to-br from-[#faf6f2] to-[#fdf4f6] border border-[#e3cfd4] text-center space-y-3">
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#e5b339] text-[#2b1016] text-[10px] font-extrabold">
                {activeCard.category}
              </span>
              <div className="text-xl font-extrabold text-[#1f1216]">{activeCard.front}</div>

              {cardFlipped ? (
                <div className="space-y-1.5 pt-2 text-xs">
                  <div className="text-sm font-extrabold text-[#7a0d27]">{activeCard.answerMr}</div>
                  <div className="text-[#4a373c]">{activeCard.noteEn}</div>
                </div>
              ) : (
                <div className="text-xs text-[#6e4e57]">
                  उत्तर पाहण्यासाठी &ldquo;Reveal Answer&rdquo; वर क्लिक करा.
                </div>
              )}

              <div className="flex justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCardFlipped((f) => !f)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#7a0d27] text-white text-xs font-bold"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  {cardFlipped ? "Hide Answer" : "Reveal Answer (अर्थ पहा)"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCardIdx((i) => (i + 1) % MARATHI_FLASHCARDS.length);
                    setCardFlipped(false);
                  }}
                  className="px-4 py-2 rounded-xl border border-[#d8b8c0] text-[#7a0d27] bg-white text-xs font-bold"
                >
                  Next Card →
                </button>
              </div>
            </div>
          </div>

          <div className="grid lg:grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl border border-[#eadcdf] overflow-hidden shadow-sm">
              <div className="px-4 py-3 bg-[#faf6f2] border-b border-[#eadcdf] text-xs font-extrabold text-[#7a0d27]">
                समानार्थी शब्द (Synonyms)
              </div>
              <div className="divide-y divide-[#f3e8eb] text-xs">
                {MARATHI_SYNONYMS_EXAMPLES.map((row) => (
                  <div key={row.word} className="p-3 flex justify-between gap-2">
                    <span className="font-bold text-[#1f1216]">{row.word}</span>
                    <span className="text-[#4a373c]">{row.synonyms}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#eadcdf] overflow-hidden shadow-sm">
              <div className="px-4 py-3 bg-[#faf6f2] border-b border-[#eadcdf] text-xs font-extrabold text-[#7a0d27]">
                विरुद्धार्थी शब्द (Antonyms)
              </div>
              <div className="divide-y divide-[#f3e8eb] text-xs">
                {MARATHI_ANTONYMS_EXAMPLES.map((row) => (
                  <div key={row.word} className="p-3 flex justify-between gap-2">
                    <span className="font-bold text-[#1f1216]">{row.word}</span>
                    <span className="text-[#7a0d27] font-semibold">&harr; {row.antonym}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#eadcdf] overflow-hidden shadow-sm">
              <div className="px-4 py-3 bg-[#faf6f2] border-b border-[#eadcdf] text-xs font-extrabold text-[#7a0d27]">
                शब्दसमूहाबद्दल एक शब्द
              </div>
              <div className="divide-y divide-[#f3e8eb] text-xs">
                {MARATHI_ONE_WORD_EXAMPLES.map((row) => (
                  <div key={row.oneWord} className="p-3 flex justify-between gap-2">
                    <span className="text-[#4a373c]">{row.phrase}</span>
                    <span className="font-extrabold text-[#7a0d27] shrink-0">{row.oneWord}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl border border-[#eadcdf] overflow-hidden shadow-sm">
              <div className="px-4 py-3 bg-[#faf6f2] border-b border-[#eadcdf] text-xs font-extrabold text-[#7a0d27]">
                महत्त्वाच्या मराठी म्हणी (Proverbs)
              </div>
              <div className="divide-y divide-[#f3e8eb] text-xs">
                {MARATHI_PROVERBS_EXAMPLES.map((row) => (
                  <div key={row.proverb} className="p-3.5 space-y-0.5">
                    <div className="font-extrabold text-[#1f1216]">{row.proverb}</div>
                    <div className="text-[#4a373c]">{row.meaning}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#eadcdf] overflow-hidden shadow-sm">
              <div className="px-4 py-3 bg-[#faf6f2] border-b border-[#eadcdf] text-xs font-extrabold text-[#7a0d27]">
                महत्त्वाचे वाक्प्रचार (Idioms)
              </div>
              <div className="divide-y divide-[#f3e8eb] text-xs">
                {MARATHI_IDIOMS_EXAMPLES.map((row) => (
                  <div key={row.idiom} className="p-3.5 space-y-0.5">
                    <div className="font-extrabold text-[#1f1216]">{row.idiom}</div>
                    <div className="text-[#4a373c]">{row.meaning}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: INTERACTIVE SANDHI, SAMAS & SHUDDHALEKHAN LAB */}
      {tab === "sandhi_lab" && (
        <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 sm:p-6 shadow-sm space-y-4">
          <div>
            <h3 className="text-base font-extrabold text-[#7a0d27]">
              संधी, समास व शुद्धलेखन सराव प्रयोगशाळा (Interactive Rule Drills)
            </h3>
            <p className="text-xs text-[#5d4249]">
              Practise immediate feedback on Sandhi dissolution, Samas identification &amp; प्रमाणलेखन.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {MARATHI_SANDHI_SAMAS_DRILLS.map((drill) => {
              const selected = drillAnswers[drill.id];
              const isAnswered = selected !== undefined;
              return (
                <div
                  key={drill.id}
                  className="p-4 rounded-xl bg-[#faf6f2] border border-[#eadcdf] space-y-3 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded-full bg-[#e5b339] text-[#2b1016] text-[10px] font-extrabold">
                      {drill.type}
                    </span>
                    {isAnswered && (
                      <span
                        className={`font-bold ${
                          selected === drill.correctIndex ? "text-emerald-700" : "text-rose-700"
                        }`}
                      >
                        {selected === drill.correctIndex ? "अचूक उत्तर ✓" : "पुनर्विचार करा ✗"}
                      </span>
                    )}
                  </div>
                  <div className="font-bold text-[#1f1216]">{drill.prompt}</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {drill.options.map((opt, idx) => {
                      let cls = "bg-white border-[#e3cfd4] text-[#3f2a30] hover:bg-[#fdf2f4]";
                      if (isAnswered) {
                        if (idx === drill.correctIndex) {
                          cls = "bg-emerald-50 border-emerald-600 text-emerald-900 font-bold";
                        } else if (idx === selected) {
                          cls = "bg-rose-50 border-rose-500 text-rose-900";
                        }
                      }
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setDrillAnswers((prev) => ({ ...prev, [drill.id]: idx }))}
                          className={`text-left px-2.5 py-2 rounded-lg border transition ${cls}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {isAnswered && (
                    <div className="p-2.5 rounded-lg bg-white border border-[#eadcdf] text-[11px] text-[#4b383d]">
                      <strong>नियम:</strong> {drill.ruleMr}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: MARATHI GRAMMAR MINI TEST (5 QUESTIONS) + WRONG ANSWER NOTEBOOK */}
      {tab === "quiz" && (
        <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-extrabold text-[#7a0d27]">
                Marathi Grammar Mini Test (5 प्रश्न)
              </h3>
              <p className="text-xs text-[#5d4249]">
                समानार्थी शब्द, म्हणी, समासविग्रह, काळ व वाक्प्रचार — मराठी व इंग्रजी स्पष्टीकरणासह.
              </p>
            </div>
            {submittedTest && (
              <span className="px-3 py-1 rounded-full bg-[#e5b339] text-[#2b1016] text-xs font-extrabold">
                Score: {miniScore} / {MARATHI_MINI_TEST_QUESTIONS.length}
              </span>
            )}
          </div>

          <div className="space-y-4">
            {MARATHI_MINI_TEST_QUESTIONS.map((qItem) => {
              const chosen = answers[qItem.id];
              return (
                <div
                  key={qItem.id}
                  className="p-4 rounded-xl bg-[#faf6f2] border border-[#eadcdf] space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs sm:text-sm font-bold text-[#1f1216]">
                      {qItem.question}
                    </div>
                    <span className="text-[10px] font-bold text-[#6e4e57]">{qItem.examMeta}</span>
                  </div>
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
                        <strong>स्पष्टीकरण:</strong> {qItem.explanationMr}
                      </div>
                      <div>
                        <strong>English Note:</strong> {qItem.explanationEn}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {wrongMiniItems.length > 0 && (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs space-y-1.5">
              <div className="font-extrabold text-rose-900">
                Wrong-Answer Notebook (चूक दुरुस्ती नोंदवही — {wrongMiniItems.length} प्रश्न)
              </div>
              {wrongMiniItems.map((w) => (
                <div key={w.id} className="text-rose-800">
                  • <strong>{w.question}</strong> → {w.explanationMr}
                </div>
              ))}
            </div>
          )}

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
                Reset Mini Test
              </button>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: PRIORITIES, 30-DAY TIMETABLE, BOOKS & FULL 11-ENTRY SERIES INDEX */}
      {tab === "plan_books" && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-[#eadcdf] overflow-hidden shadow-sm">
            <div className="px-5 py-3.5 bg-[#faf6f2] border-b border-[#eadcdf]">
              <h3 className="text-sm font-extrabold text-[#7a0d27]">
                Exam-Wise Marathi Preparation Priorities (Group B vs Group C Mains)
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-[#fdf8f9] text-[#7a0d27]">
                  <tr>
                    <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Preparation Area</th>
                    <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Group B Mains</th>
                    <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Group C Mains</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f3e8eb]">
                  {MARATHI_EXAM_PRIORITIES.map((row) => (
                    <tr key={row.area}>
                      <td className="p-3 font-bold text-[#1f1216]">{row.area}</td>
                      <td className="p-3 text-[#4a373c]">{row.groupB}</td>
                      <td className="p-3 text-[#4a373c]">{row.groupC}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2 bg-white rounded-2xl border border-[#eadcdf] overflow-hidden shadow-sm">
              <div className="px-5 py-3.5 bg-[#faf6f2] border-b border-[#eadcdf]">
                <h3 className="text-sm font-extrabold text-[#7a0d27]">
                  30-Day Marathi Study Timetable
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-[#fdf8f9] text-[#7a0d27]">
                    <tr>
                      <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Days</th>
                      <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Topics</th>
                      <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Daily Target</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f3e8eb]">
                    {MARATHI_30_DAY_TIMETABLE.map((row) => (
                      <tr key={row.days}>
                        <td className="p-3 font-extrabold text-[#7a0d27]">{row.days}</td>
                        <td className="p-3 font-bold text-[#1f1216]">{row.topics}</td>
                        <td className="p-3 text-[#4a373c]">{row.dailyTarget}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="space-y-5">
              <div className="bg-white rounded-2xl border border-[#eadcdf] overflow-hidden shadow-sm">
                <div className="px-5 py-3.5 bg-[#faf6f2] border-b border-[#eadcdf]">
                  <h3 className="text-sm font-extrabold text-[#7a0d27]">Daily Routine (100 Minutes)</h3>
                </div>
                <div className="divide-y divide-[#f3e8eb] text-xs">
                  {MARATHI_DAILY_ROUTINE.map((slot) => (
                    <div key={slot.activity} className="p-3.5 flex items-center justify-between">
                      <span className="font-semibold text-[#1f1216]">{slot.activity}</span>
                      <span className="font-extrabold text-[#7a0d27]">{slot.duration}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-[#eadcdf] overflow-hidden shadow-sm">
                <div className="px-5 py-3.5 bg-[#faf6f2] border-b border-[#eadcdf] flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[#7a0d27]" />
                  <h3 className="text-sm font-extrabold text-[#7a0d27]">Recommended Marathi Books</h3>
                </div>
                <div className="divide-y divide-[#f3e8eb] text-xs">
                  {MARATHI_BOOKS.map((bk) => (
                    <div key={bk.book} className="p-3.5">
                      <div className="font-extrabold text-[#1f1216]">{bk.book}</div>
                      <div className="text-[#4a373c] mt-0.5">{bk.purpose}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-sm space-y-3">
            <h3 className="text-sm font-extrabold text-[#7a0d27]">
              Complete MPSC Group B &amp; Group C Subject Series (11 Subjects Covered)
            </h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {MPSC_SUBJECT_SERIES_INDEX.map((item) => (
                <Link
                  key={item.subject}
                  href={item.href}
                  className="p-3 rounded-xl bg-[#faf6f2] hover:bg-[#fdf2f4] border border-[#eadcdf] transition text-xs space-y-1"
                >
                  <div className="font-extrabold text-[#1f1216]">{item.subject}</div>
                  <div className="text-[11px] font-bold text-[#7a0d27]">{item.status} →</div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
