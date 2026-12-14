"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Clock,
  ExternalLink,
  Leaf,
  MapPin,
  Scale,
  Search,
  ShieldCheck,
  Trees,
} from "lucide-react";
import {
  DAILY_ENVIRONMENT_ROUTINE,
  ENVIRONMENT_ACTS_AND_CONVENTIONS,
  ENVIRONMENT_BOOK_RESOURCES,
  ENVIRONMENT_MINI_TEST_QUESTIONS,
  ENVIRONMENT_SECTIONS,
  ENVIRONMENT_SIX_WEEK_TIMETABLE,
  MAHARASHTRA_PROTECTED_SITES,
  OFFICIAL_ENVIRONMENT_SCOPE,
  PRELIMS_VS_MAINS_ENVIRONMENT,
  type EnvironmentSectionId,
} from "@/lib/content/mpsc-environment-syllabus";

type EnvTab = "chapters" | "maharashtra" | "acts_quiz" | "strategy";

export function MpscEnvironmentModuleClient({
  isLoggedIn = false,
}: {
  isLoggedIn?: boolean;
}) {
  const [tab, setTab] = useState<EnvTab>("chapters");
  const [selectedSection, setSelectedSection] = useState<EnvironmentSectionId | "all">("all");
  const [query, setQuery] = useState("");
  const [completedChapters, setCompletedChapters] = useState<Record<string, boolean>>({});

  // Environment Mini Test (5 MCQs)
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submittedTest, setSubmittedTest] = useState(false);

  const q = query.trim().toLowerCase();

  const filteredSections = ENVIRONMENT_SECTIONS.filter(
    (s) => selectedSection === "all" || s.id === selectedSection
  )
    .map((sec) => ({
      ...sec,
      chapters: !q
        ? sec.chapters
        : sec.chapters.filter(
            (ch) =>
              ch.title.toLowerCase().includes(q) ||
              ch.topics.some((t) => t.toLowerCase().includes(q)) ||
              sec.title.toLowerCase().includes(q) ||
              sec.marathiTitle.includes(q)
          ),
    }))
    .filter((sec) => sec.chapters.length > 0);

  const filteredSites = MAHARASHTRA_PROTECTED_SITES.filter(
    (site) =>
      !q ||
      site.name.toLowerCase().includes(q) ||
      site.category.toLowerCase().includes(q) ||
      site.region.toLowerCase().includes(q)
  );

  const totalChapters = ENVIRONMENT_SECTIONS.reduce((acc, s) => acc + s.chapters.length, 0);
  const completedCount = Object.values(completedChapters).filter(Boolean).length;
  const miniScore = ENVIRONMENT_MINI_TEST_QUESTIONS.reduce(
    (score, item) => (answers[item.id] === item.correctIndex ? score + 1 : score),
    0
  );

  function toggleChapter(key: string) {
    setCompletedChapters((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  return (
    <div className="space-y-6">
      {/* 1. Official Scope & Metadata Clarity Banner */}
      <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#7a0d27]">
              Official MPSC Group B &amp; Group C Syllabus Scope (पर्यावरण आणि परिसंस्था)
            </span>
            <h2 className="text-xl font-extrabold text-[#1f1216] mt-0.5">
              Environment, Ecology, Laws &amp; Maharashtra Biodiversity ({totalChapters} Chapters)
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href={isLoggedIn ? "/study/top_env_bio" : "/syllabus"}
              className="px-3.5 py-2 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white text-xs font-bold"
            >
              Study Biodiversity &amp; Acts →
            </Link>
            <Link
              href="/practice"
              className="px-3.5 py-2 rounded-xl border border-[#d8b8c0] text-[#7a0d27] hover:bg-[#fdf2f4] text-xs font-bold"
            >
              Practise Environment MCQs
            </Link>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs border border-[#eadcdf] rounded-xl overflow-hidden">
            <thead className="bg-[#faf6f2] text-[#7a0d27]">
              <tr>
                <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Exam</th>
                <th className="p-3 text-left font-bold border-b border-[#eadcdf]">
                  Official Environment Coverage
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f1e5e8]">
              {OFFICIAL_ENVIRONMENT_SCOPE.stages.map((st) => (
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
            {OFFICIAL_ENVIRONMENT_SCOPE.curriculumNote}
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            {OFFICIAL_ENVIRONMENT_SCOPE.officialReferences.map((ref) => (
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

      {/* 2. Navigation Tabs + Live Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: "chapters", label: `All 8 Sections (${totalChapters} Ch)`, icon: Leaf },
              { id: "maharashtra", label: "Maharashtra Parks & Ramsar Sites", icon: MapPin },
              { id: "acts_quiz", label: "Acts Timeline & 5-MCQ Mini Test", icon: Scale },
              { id: "strategy", label: "Prelims vs Mains, 6-Wk Plan & Books", icon: Clock },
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

        {(tab === "chapters" || tab === "maharashtra") && (
          <div className="relative w-full md:w-72">
            <Search className="w-3.5 h-3.5 text-[#8a6a73] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter Ramsar, Tadoba, EPA 1986..."
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-white border border-[#e3cfd4] text-xs focus:outline-none focus:ring-2 focus:ring-[#7a0d27]/25"
            />
          </div>
        )}
      </div>

      {/* TAB 1: ALL 8 SECTIONS (49 CHAPTERS) WITH OFFICIAL/INTEGRATED METADATA */}
      {tab === "chapters" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedSection("all")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                selectedSection === "all"
                  ? "bg-[#e5b339] text-[#2b1016]"
                  : "bg-[#faf6f2] border border-[#e3cfd4] text-[#5e2937]"
              }`}
            >
              All 8 Sections ({totalChapters})
            </button>
            {ENVIRONMENT_SECTIONS.map((sec) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => setSelectedSection(sec.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                  selectedSection === sec.id
                    ? "bg-[#e5b339] text-[#2b1016]"
                    : "bg-[#faf6f2] border border-[#e3cfd4] text-[#5e2937]"
                }`}
              >
                {sec.title.split("–")[0].split("and")[0].trim()} ({sec.chapterCount})
              </button>
            ))}
          </div>

          {filteredSections.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#eadcdf] p-8 text-center text-xs text-[#6d4f58]">
              No Environment chapters match &ldquo;{query}&rdquo;.
            </div>
          ) : (
            filteredSections.map((sec) => (
              <div
                key={sec.id}
                className="bg-white rounded-2xl border border-[#eadcdf] overflow-hidden shadow-sm"
              >
                <div className="px-5 py-3.5 bg-[#faf6f2] border-b border-[#eadcdf] flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold text-[#7a0d27]">
                      {sec.title} ({sec.marathiTitle})
                    </h3>
                  </div>
                  <span className="text-[11px] font-bold text-[#7a0d27]">
                    {sec.chapters.length} Chapters
                  </span>
                </div>

                <div className="divide-y divide-[#f3e8eb]">
                  {sec.chapters.map((ch) => {
                    const chKey = `${sec.id}_${ch.chapterNo}`;
                    const done = Boolean(completedChapters[chKey]);
                    return (
                      <div key={chKey} className="p-4 sm:px-5 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-[#1f1216]">{ch.title}</span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                ch.isOfficialTopic
                                  ? "bg-[#fdf4f6] text-[#7a0d27] border border-[#ebd2d8]"
                                  : "bg-slate-100 text-slate-700"
                              }`}
                            >
                              {ch.isOfficialTopic ? "Official Heading" : "Integrated Prep"} &bull;{" "}
                              {ch.examStage}
                            </span>
                          </div>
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

      {/* TAB 2: MAHARASHTRA PARKS, TIGER RESERVES & RAMSAR SITES */}
      {tab === "maharashtra" && (
        <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-[#7a0d27]">
            <Trees className="w-5 h-5" />
            <div>
              <h3 className="text-base font-extrabold">
                Maharashtra Protected Areas, Tiger Reserves &amp; Ramsar Wetlands
              </h3>
              <p className="text-xs text-[#5d4249]">
                High-yield Prelims &amp; Mains Paper 2 conservation sites across Vidarbha, Marathwada,
                Sahyadri &amp; Konkan.
              </p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredSites.map((site) => (
              <div
                key={site.name}
                className="p-3.5 rounded-xl bg-[#faf6f2] border border-[#eadcdf] space-y-1 text-xs"
              >
                <span className="inline-block px-2 py-0.5 rounded-full bg-[#e5b339] text-[#2b1016] text-[10px] font-extrabold">
                  {site.category}
                </span>
                <div className="font-extrabold text-[#1f1216] pt-0.5">{site.name}</div>
                <div className="text-[#5e3942]">{site.region}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: ENVIRONMENTAL ACTS & CONVENTIONS + 5-MCQ MINI TEST */}
      {tab === "acts_quiz" && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-[#eadcdf] overflow-hidden shadow-sm">
            <div className="px-5 py-3.5 bg-[#faf6f2] border-b border-[#eadcdf] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#7a0d27]" />
              <h3 className="text-sm font-extrabold text-[#7a0d27]">
                Key Indian Environmental Laws &amp; International Conventions (1971–2016)
              </h3>
            </div>
            <div className="grid md:grid-cols-2 gap-3 p-4">
              {ENVIRONMENT_ACTS_AND_CONVENTIONS.map((act) => (
                <div
                  key={act.name}
                  className="p-3 rounded-xl bg-[#faf6f2] border border-[#eadcdf] flex items-start gap-2.5 text-xs"
                >
                  <span className="px-2 py-0.5 rounded-md bg-[#7a0d27] text-white font-extrabold shrink-0">
                    {act.year}
                  </span>
                  <div>
                    <div className="font-extrabold text-[#1f1216]">{act.name}</div>
                    <div className="text-[#4a373c] mt-0.5">{act.scope}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 5-Question Environment Mini Test */}
          <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 sm:p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-extrabold text-[#7a0d27]">
                  Environment Mini Test (5 MCQs)
                </h3>
                <p className="text-xs text-[#5d4249]">
                  Ecological pyramids, global warming, Ramsar Convention, IUCN Red List &amp; In-situ
                  conservation.
                </p>
              </div>
              {submittedTest && (
                <span className="px-3 py-1 rounded-full bg-[#e5b339] text-[#2b1016] text-xs font-extrabold">
                  Score: {miniScore} / {ENVIRONMENT_MINI_TEST_QUESTIONS.length}
                </span>
              )}
            </div>

            <div className="space-y-4">
              {ENVIRONMENT_MINI_TEST_QUESTIONS.map((qItem) => {
                const chosen = answers[qItem.id];
                return (
                  <div
                    key={qItem.id}
                    className="p-4 rounded-xl bg-[#faf6f2] border border-[#eadcdf] space-y-2.5"
                  >
                    <div className="text-xs sm:text-sm font-bold text-[#1f1216]">
                      {qItem.question}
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
                Submit test ({Object.keys(answers).length}/5 answered)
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
                  Reset Test
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: PRELIMS VS MAINS, 6-WEEK PLAN & BOOKS */}
      {tab === "strategy" && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-[#eadcdf] overflow-hidden shadow-sm">
            <div className="px-5 py-3.5 bg-[#faf6f2] border-b border-[#eadcdf]">
              <h3 className="text-sm font-extrabold text-[#7a0d27]">
                Prelims vs Mains Preparation Strategy across 8 Areas
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-[#fdf8f9] text-[#7a0d27]">
                  <tr>
                    <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Area</th>
                    <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Prelims Focus</th>
                    <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Mains Focus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f3e8eb]">
                  {PRELIMS_VS_MAINS_ENVIRONMENT.map((row) => (
                    <tr key={row.area}>
                      <td className="p-3 font-bold text-[#1f1216]">{row.area}</td>
                      <td className="p-3 text-[#4a373c]">{row.prelims}</td>
                      <td className="p-3 text-[#4a373c]">{row.mains}</td>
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
                  Recommended 6-Week Environment Study Timetable
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-[#fdf8f9] text-[#7a0d27]">
                    <tr>
                      <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Week</th>
                      <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Topics</th>
                      <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Practice Target</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f3e8eb]">
                    {ENVIRONMENT_SIX_WEEK_TIMETABLE.map((row) => (
                      <tr key={row.week}>
                        <td className="p-3 font-extrabold text-[#7a0d27]">{row.week}</td>
                        <td className="p-3 font-bold text-[#1f1216]">{row.topics}</td>
                        <td className="p-3 text-[#4a373c]">{row.target}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#eadcdf] overflow-hidden shadow-sm">
              <div className="px-5 py-3.5 bg-[#faf6f2] border-b border-[#eadcdf]">
                <h3 className="text-sm font-extrabold text-[#7a0d27]">Daily Routine (2 Hours)</h3>
              </div>
              <div className="divide-y divide-[#f3e8eb] text-xs">
                {DAILY_ENVIRONMENT_ROUTINE.map((slot) => (
                  <div key={slot.activity} className="p-3.5 flex items-center justify-between">
                    <span className="font-semibold text-[#1f1216]">{slot.activity}</span>
                    <span className="font-extrabold text-[#7a0d27]">{slot.minutes}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#eadcdf] overflow-hidden shadow-sm">
            <div className="px-5 py-3.5 bg-[#faf6f2] border-b border-[#eadcdf] flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#7a0d27]" />
              <h3 className="text-sm font-extrabold text-[#7a0d27]">Recommended Books</h3>
            </div>
            <div className="grid md:grid-cols-3 gap-4 p-4">
              {ENVIRONMENT_BOOK_RESOURCES.map((bk) => (
                <div
                  key={bk.source}
                  className="p-3.5 rounded-xl bg-[#faf6f2] border border-[#eadcdf] text-xs space-y-1"
                >
                  <div className="font-extrabold text-[#1f1216]">{bk.source}</div>
                  <div className="text-[#4a373c] leading-relaxed">{bk.role}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
