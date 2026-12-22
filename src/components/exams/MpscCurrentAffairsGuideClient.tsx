"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Award,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  FileSpreadsheet,
  Globe,
  Newspaper,
  Search,
} from "lucide-react";
import {
  CA_DAILY_NOTE_FIELDS,
  CA_STUDY_TIMETABLE,
  CURRENT_AFFAIRS_MINI_TEST,
  CURRENT_AFFAIRS_PILLARS,
  OFFICIAL_CA_SCOPE,
  type CaPillarId,
} from "@/lib/content/mpsc-current-affairs-framework";

type CaGuideTab = "pillars" | "note_template" | "timetable_sources" | "quiz";

export function MpscCurrentAffairsGuideClient({
  isLoggedIn = false,
}: {
  isLoggedIn?: boolean;
}) {
  const [tab, setTab] = useState<CaGuideTab>("pillars");
  const [selectedPillar, setSelectedPillar] = useState<CaPillarId | "all">("all");
  const [query, setQuery] = useState("");

  // Interactive Daily Note Draft Builder (stored in state cleanly)
  const [noteDraft, setNoteDraft] = useState<Record<string, string>>({
    Date: "",
    Category: "Maharashtra Government Schemes",
    Event: "",
    Location: "Maharashtra",
    Organisation: "",
    "Key facts": "",
    "Static connection": "Agriculture and Maharashtra Economy",
    "Prelims angle": "Which department implements the scheme?",
    "Mains angle": "Agricultural welfare and rural development",
    Source: "https://maharashtra.gov.in",
  });

  // 5-Question Mini Test
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submittedTest, setSubmittedTest] = useState(false);

  const q = query.trim().toLowerCase();
  const totalChapters = CURRENT_AFFAIRS_PILLARS.reduce((acc, p) => acc + p.chapters.length, 0);

  const filteredPillars = CURRENT_AFFAIRS_PILLARS.filter(
    (p) => selectedPillar === "all" || p.id === selectedPillar
  )
    .map((p) => ({
      ...p,
      chapters: !q
        ? p.chapters
        : p.chapters.filter(
            (ch) =>
              ch.title.toLowerCase().includes(q) ||
              ch.topics.some((t) => t.toLowerCase().includes(q)) ||
              p.title.toLowerCase().includes(q)
          ),
    }))
    .filter((p) => p.chapters.length > 0);

  const miniScore = CURRENT_AFFAIRS_MINI_TEST.reduce(
    (score, item) => (answers[item.id] === item.correctIndex ? score + 1 : score),
    0
  );

  return (
    <div className="space-y-6">
      {/* 1. Scope & 12-18 Month Rolling Window */}
      <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#7a0d27]">
              Official MPSC Group B &amp; Group C Current Affairs Framework (चालू घडामोडी)
            </span>
            <h2 className="text-xl font-extrabold text-[#1f1216] mt-0.5">
              Maharashtra, India &amp; International Current Affairs ({totalChapters} Study Areas &bull;{" "}
              {OFFICIAL_CA_SCOPE.recommendedWindow})
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href={isLoggedIn ? "/study/top_ca_schemes" : "/current-affairs"}
              className="px-3.5 py-2 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white text-xs font-bold"
            >
              Study MH &amp; Union Schemes →
            </Link>
            <Link
              href="/practice"
              className="px-3.5 py-2 rounded-xl border border-[#d8b8c0] text-[#7a0d27] hover:bg-[#fdf2f4] text-xs font-bold"
            >
              Attempt Current Affairs MCQs
            </Link>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs border border-[#eadcdf] rounded-xl overflow-hidden">
            <thead className="bg-[#faf6f2] text-[#7a0d27]">
              <tr>
                <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Exam</th>
                <th className="p-3 text-left font-bold border-b border-[#eadcdf]">
                  Current Affairs Coverage
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f1e5e8]">
              {OFFICIAL_CA_SCOPE.stages.map((st) => (
                <tr key={st.examStage}>
                  <td className="p-3 font-bold text-[#1f1216]">{st.examStage}</td>
                  <td className="p-3 text-[#4b383d]">{st.coverage}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-[#faf6f2] border border-[#eadcdf] space-y-1.5 text-xs">
            <div className="font-extrabold text-[#7a0d27]">
              6-Point Checklist for Every Government Scheme
            </div>
            <ul className="space-y-1 text-[#4a373c]">
              {OFFICIAL_CA_SCOPE.schemeChecklist.map((c) => (
                <li key={c} className="flex items-start gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#7a0d27] shrink-0 mt-0.5" />
                  <span>{c}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="p-4 rounded-xl bg-[#fff8e6] border border-[#f2d68b] space-y-1.5 text-xs">
            <div className="font-extrabold text-[#6e4c06] flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              Rolling 12–18 Month Study Window (Recommendation, Not Official Rule)
            </div>
            <p className="text-[#5d420c] leading-relaxed">{OFFICIAL_CA_SCOPE.curriculumNote}</p>
          </div>
        </div>
      </div>

      {/* 2. Tabs + Live Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: "pillars", label: `6 Pillars (${totalChapters} Ch)`, icon: Newspaper },
              { id: "note_template", label: "Daily Note Builder (10-Field Template)", icon: FileSpreadsheet },
              { id: "timetable_sources", label: "Timetable, Reports & 10 Sources", icon: CalendarClock },
              { id: "quiz", label: "5-MCQ Mini Test", icon: ClipboardCheck },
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

        {tab === "pillars" && (
          <div className="relative w-full md:w-72">
            <Search className="w-3.5 h-3.5 text-[#8a6a73] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter Schemes, G20, ISRO, Budget..."
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-white border border-[#e3cfd4] text-xs focus:outline-none focus:ring-2 focus:ring-[#7a0d27]/25"
            />
          </div>
        )}
      </div>

      {/* TAB 1: 6 CURRENT AFFAIRS PILLARS (36 CHAPTERS) */}
      {tab === "pillars" && (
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
              All 6 Pillars ({totalChapters})
            </button>
            {CURRENT_AFFAIRS_PILLARS.map((p) => (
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
                {p.title.split("Current")[0].split(",")[0].trim()} ({p.chapterCount})
              </button>
            ))}
          </div>

          {filteredPillars.map((pillar) => (
            <div
              key={pillar.id}
              className="bg-white rounded-2xl border border-[#eadcdf] overflow-hidden shadow-sm"
            >
              <div className="px-5 py-3.5 bg-[#faf6f2] border-b border-[#eadcdf] flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-[#7a0d27]">
                  {pillar.title} ({pillar.marathiTitle})
                </h3>
                <span className="text-[11px] font-bold text-[#7a0d27]">
                  {pillar.chapters.length} Chapters
                </span>
              </div>
              <div className="divide-y divide-[#f3e8eb]">
                {pillar.chapters.map((ch) => (
                  <div key={`${pillar.id}_${ch.chapterNo}`} className="p-4 sm:px-5 space-y-2">
                    <div className="text-sm font-bold text-[#1f1216]">{ch.title}</div>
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
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 2: INTERACTIVE DAILY NOTE BUILDER */}
      {tab === "note_template" && (
        <div className="grid lg:grid-cols-2 gap-5">
          <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-sm space-y-3">
            <h3 className="text-sm font-extrabold text-[#7a0d27]">
              10-Field Current Affairs Note Template Builder
            </h3>
            <p className="text-xs text-[#5d4249]">
              Record verified announcements from PIB or maharashtra.gov.in — never fill missing
              scheme details with assumptions.
            </p>
            <div className="space-y-2.5 text-xs">
              {CA_DAILY_NOTE_FIELDS.map((item) => (
                <label key={item.field} className="block space-y-1">
                  <span className="font-bold text-[#1f1216]">
                    {item.field} <span className="font-normal text-[#7a6068]">({item.prompt})</span>
                  </span>
                  <input
                    type="text"
                    value={noteDraft[item.field] ?? ""}
                    onChange={(e) =>
                      setNoteDraft((prev) => ({ ...prev, [item.field]: e.target.value }))
                    }
                    placeholder={item.prompt}
                    className="w-full px-3 py-1.5 rounded-lg border border-[#e3cfd4] bg-white"
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-sm space-y-3">
            <h3 className="text-sm font-extrabold text-[#7a0d27]">
              Formatted MPSC Revision Note Preview
            </h3>
            <div className="p-4 rounded-xl bg-[#faf6f2] border border-[#eadcdf] space-y-2 text-xs">
              {CA_DAILY_NOTE_FIELDS.map((item) => (
                <div key={item.field} className="flex flex-col sm:flex-row sm:gap-2 border-b border-[#efe2e5] pb-1.5 last:border-b-0">
                  <span className="font-extrabold text-[#7a0d27] sm:w-36 shrink-0">
                    {item.field}:
                  </span>
                  <span className="text-[#1f1216] break-all">
                    {noteDraft[item.field]?.trim() || "— (to be verified from official source)"}
                  </span>
                </div>
              ))}
            </div>

            <div className="p-4 rounded-xl bg-[#fdf4f6] border border-[#ebd2d8] text-xs space-y-1.5">
              <div className="font-extrabold text-[#7a0d27] flex items-center gap-1.5">
                <BookOpen className="w-4 h-4" /> 8-Point Checklist for Every Report / Index
              </div>
              <div className="flex flex-wrap gap-1.5">
                {OFFICIAL_CA_SCOPE.reportChecklist.map((r) => (
                  <span
                    key={r}
                    className="px-2 py-0.5 rounded-full bg-white border border-[#e3cfd4] text-[11px] font-semibold text-[#3f2a30]"
                  >
                    {r}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: STUDY TIMETABLE & 10 VERIFIED SOURCES */}
      {tab === "timetable_sources" && (
        <div className="grid lg:grid-cols-2 gap-5">
          <div className="bg-white rounded-2xl border border-[#eadcdf] overflow-hidden shadow-sm">
            <div className="px-5 py-3.5 bg-[#faf6f2] border-b border-[#eadcdf]">
              <h3 className="text-sm font-extrabold text-[#7a0d27]">
                Daily, Weekly &amp; Monthly Current Affairs Timetable
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-[#fdf8f9] text-[#7a0d27]">
                  <tr>
                    <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Frequency</th>
                    <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Task</th>
                    <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f3e8eb]">
                  {CA_STUDY_TIMETABLE.map((row) => (
                    <tr key={`${row.frequency}-${row.task}`}>
                      <td className="p-3 font-extrabold text-[#7a0d27]">{row.frequency}</td>
                      <td className="p-3 text-[#1f1216] font-semibold">{row.task}</td>
                      <td className="p-3 text-[#4a373c] font-bold">{row.time}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#eadcdf] overflow-hidden shadow-sm">
            <div className="px-5 py-3.5 bg-[#faf6f2] border-b border-[#eadcdf] flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#7a0d27]" />
              <h3 className="text-sm font-extrabold text-[#7a0d27]">
                10 Primary Government &amp; Institutional Sources
              </h3>
            </div>
            <div className="divide-y divide-[#f3e8eb]">
              {OFFICIAL_CA_SCOPE.officialSources.map((src) => (
                <a
                  key={src.url}
                  href={src.url}
                  target="_blank"
                  rel="noreferrer"
                  className="p-3.5 flex items-center justify-between gap-2 hover:bg-[#faf6f2] transition text-xs"
                >
                  <div>
                    <div className="font-extrabold text-[#1f1216]">{src.label}</div>
                    <div className="text-[#4a373c]">{src.focus}</div>
                  </div>
                  <ExternalLink className="w-3.5 h-3.5 text-[#7a0d27] shrink-0" />
                </a>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: 5-QUESTION CURRENT AFFAIRS MINI TEST */}
      {tab === "quiz" && (
        <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-[#7a0d27]" />
              <div>
                <h3 className="text-base font-extrabold text-[#7a0d27]">
                  Current Affairs Practice Mini Test (5 Questions)
                </h3>
                <p className="text-xs text-[#5d4249]">
                  Reports (WEO), Institutions (RBI), Nobel Peace Committee, Official MH verification &amp; Scheme study method.
                </p>
              </div>
            </div>
            {submittedTest && (
              <span className="px-3 py-1 rounded-full bg-[#e5b339] text-[#2b1016] text-xs font-extrabold">
                Score: {miniScore} / {CURRENT_AFFAIRS_MINI_TEST.length}
              </span>
            )}
          </div>

          <div className="space-y-4">
            {CURRENT_AFFAIRS_MINI_TEST.map((qItem) => {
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
    </div>
  );
}
