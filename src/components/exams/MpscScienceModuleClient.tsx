"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Atom,
  BookOpen,
  CheckCircle2,
  Clock,
  Cpu,
  ExternalLink,
  FlaskConical,
  HeartPulse,
  Search,
  Sprout,
  Zap,
} from "lucide-react";
import {
  DAILY_SCIENCE_ROUTINE,
  GENERAL_SCIENCE_PILLARS,
  OFFICIAL_SCIENCE_SCOPE,
  PRELIMS_VS_MAINS_SCIENCE,
  SCIENCE_BOOK_RESOURCES,
  SCIENCE_EIGHT_WEEK_TIMETABLE,
  SCIENCE_MINI_TEST_QUESTIONS,
  type SciencePillarId,
} from "@/lib/content/mpsc-science-syllabus";

type ScienceTab = "prelims" | "mains_tech" | "lab" | "strategy";

export function MpscScienceModuleClient({
  isLoggedIn = false,
}: {
  isLoggedIn?: boolean;
}) {
  const [tab, setTab] = useState<ScienceTab>("prelims");
  const [selectedPillar, setSelectedPillar] = useState<SciencePillarId | "all">("all");
  const [query, setQuery] = useState("");
  const [completedChapters, setCompletedChapters] = useState<Record<string, boolean>>({});

  // Interactive Science Lab state
  const [phValue, setPhValue] = useState(7);
  const [celsius, setCelsius] = useState(25);
  const [voltage, setVoltage] = useState(12);
  const [resistance, setResistance] = useState(4);

  // Interactive Mini Test (5 Questions)
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submittedTest, setSubmittedTest] = useState(false);

  const q = query.trim().toLowerCase();

  const prelimsPillars = GENERAL_SCIENCE_PILLARS.filter((p) => p.id !== "technology");
  const mainsTechPillar = GENERAL_SCIENCE_PILLARS.find((p) => p.id === "technology")!;

  const filteredPrelimsPillars = prelimsPillars
    .filter((p) => selectedPillar === "all" || p.id === selectedPillar)
    .map((p) => ({
      ...p,
      chapters: !q
        ? p.chapters
        : p.chapters.filter(
            (ch) =>
              ch.title.toLowerCase().includes(q) ||
              ch.topics.some((t) => t.toLowerCase().includes(q)) ||
              p.title.toLowerCase().includes(q) ||
              p.marathiTitle.includes(q)
          ),
    }))
    .filter((p) => p.chapters.length > 0);

  const filteredMainsTechChapters = !q
    ? mainsTechPillar.chapters
    : mainsTechPillar.chapters.filter(
        (ch) =>
          ch.title.toLowerCase().includes(q) ||
          ch.topics.some((t) => t.toLowerCase().includes(q))
      );

  const totalChapters = GENERAL_SCIENCE_PILLARS.reduce((acc, p) => acc + p.chapters.length, 0);
  const completedCount = Object.values(completedChapters).filter(Boolean).length;

  function toggleChapter(key: string) {
    setCompletedChapters((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  // Science Lab derived values
  const fahrenheit = Number(((celsius * 9) / 5 + 32).toFixed(1));
  const kelvin = Number((celsius + 273.15).toFixed(2));
  const currentAmps = resistance > 0 ? Number((voltage / resistance).toFixed(2)) : 0;
  const powerWatts = Number((voltage * currentAmps).toFixed(2));

  const phCategory =
    phValue < 7
      ? `Acidic (pH ${phValue}) — examples: Lemon juice (~2.2), Vinegar (~3), Gastric acid (~1.5)`
      : phValue === 7
      ? "Neutral (pH 7 at ~25°C) — example: Pure distilled water"
      : `Basic / Alkaline (pH ${phValue}) — examples: Baking soda (~8.3), Milk of Magnesia (~10.5), Bleaching agents (~12)`;

  const miniScore = SCIENCE_MINI_TEST_QUESTIONS.reduce(
    (score, item) => (answers[item.id] === item.correctIndex ? score + 1 : score),
    0
  );

  return (
    <div className="space-y-6">
      {/* 1. Official General Science Scope Overview */}
      <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#7a0d27]">
              Official MPSC Group B &amp; Group C Syllabus Scope (सामान्य विज्ञान)
            </span>
            <h2 className="text-xl font-extrabold text-[#1f1216] mt-0.5">
              Physics, Chemistry, Botany, Zoology, Hygiene &amp; Tech ({totalChapters} Chapters)
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href={isLoggedIn ? "/study/top_sci_bio" : "/syllabus"}
              className="px-3.5 py-2 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white text-xs font-bold"
            >
              Study Cell Biology &amp; Hygiene →
            </Link>
            <Link
              href="/practice"
              className="px-3.5 py-2 rounded-xl border border-[#d8b8c0] text-[#7a0d27] hover:bg-[#fdf2f4] text-xs font-bold"
            >
              Practise Science MCQs
            </Link>
          </div>
        </div>

        {/* 6 Pillar Summary Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {GENERAL_SCIENCE_PILLARS.map((p) => (
            <div
              key={p.id}
              className="p-3 rounded-xl bg-[#faf6f2] border border-[#eadcdf] text-xs"
            >
              <div className="font-extrabold text-[#7a0d27]">{p.title}</div>
              <div className="text-[11px] text-[#5e3942]">{p.marathiTitle}</div>
              <div className="mt-1 inline-block px-2 py-0.5 rounded-full bg-white border border-[#e3cfd4] text-[10px] font-bold text-[#1f1216]">
                {p.chapterCount} Chapters
              </div>
            </div>
          ))}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs border border-[#eadcdf] rounded-xl overflow-hidden">
            <thead className="bg-[#faf6f2] text-[#7a0d27]">
              <tr>
                <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Exam Stage</th>
                <th className="p-3 text-left font-bold border-b border-[#eadcdf]">What to Prepare</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f1e5e8]">
              {OFFICIAL_SCIENCE_SCOPE.stages.map((st) => (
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
            Official Syllabus Boundary &amp; Progress Tracker ({completedCount}/{totalChapters} Chapters Marked Done)
          </div>
          <p className="text-xs text-[#5d420c] leading-relaxed">
            {OFFICIAL_SCIENCE_SCOPE.curriculumNote}
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            {OFFICIAL_SCIENCE_SCOPE.officialReferences.map((ref) => (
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

      {/* 2. Tabs + Live Search Filter */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: "prelims", label: "Prelims Fundamentals (46 Ch)", icon: Atom },
              { id: "mains_tech", label: "Mains Science & Tech (10 Ch)", icon: Cpu },
              { id: "lab", label: "Science Lab & 5-MCQ Mini Test", icon: FlaskConical },
              { id: "strategy", label: "Prelims vs Mains, 8-Wk Plan & Books", icon: Clock },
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

        {(tab === "prelims" || tab === "mains_tech") && (
          <div className="relative w-full md:w-72">
            <Search className="w-3.5 h-3.5 text-[#8a6a73] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter Newton, pH, Vitamin, GIS..."
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-white border border-[#e3cfd4] text-xs focus:outline-none focus:ring-2 focus:ring-[#7a0d27]/25"
            />
          </div>
        )}
      </div>

      {/* TAB 1: PRELIMS FUNDAMENTALS (46 CHAPTERS ACROSS 5 PILLARS) */}
      {tab === "prelims" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: "all", label: "All 5 Pillars (46 Ch)", icon: BookOpen },
                { id: "physics", label: "Physics (10)", icon: Zap },
                { id: "chemistry", label: "Chemistry (10)", icon: FlaskConical },
                { id: "botany", label: "Botany (8)", icon: Sprout },
                { id: "zoology", label: "Zoology (10)", icon: Atom },
                { id: "hygiene", label: "Health & Hygiene (8)", icon: HeartPulse },
              ] as const
            ).map((sub) => {
              const Icon = sub.icon;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setSelectedPillar(sub.id)}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold ${
                    selectedPillar === sub.id
                      ? "bg-[#e5b339] text-[#2b1016]"
                      : "bg-[#faf6f2] border border-[#e3cfd4] text-[#5e2937] hover:bg-white"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {sub.label}
                </button>
              );
            })}
          </div>

          {filteredPrelimsPillars.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#eadcdf] p-8 text-center text-xs text-[#6d4f58]">
              No General Science chapters match &ldquo;{query}&rdquo;.
            </div>
          ) : (
            filteredPrelimsPillars.map((pillar) => (
              <div
                key={pillar.id}
                className="bg-white rounded-2xl border border-[#eadcdf] overflow-hidden shadow-sm"
              >
                <div className="px-5 py-3.5 bg-[#faf6f2] border-b border-[#eadcdf] flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold text-[#7a0d27]">
                      {pillar.title} ({pillar.marathiTitle})
                    </h3>
                    <div className="text-[11px] text-[#6e4e57]">{pillar.level}</div>
                  </div>
                  <span className="text-[11px] font-bold text-[#7a0d27]">
                    {pillar.chapters.length} Chapters
                  </span>
                </div>

                <div className="divide-y divide-[#f3e8eb]">
                  {pillar.chapters.map((ch) => {
                    const chKey = `${pillar.id}_${ch.chapterNo}`;
                    const done = Boolean(completedChapters[chKey]);
                    return (
                      <div key={chKey} className="p-4 sm:px-5 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="text-sm font-bold text-[#1f1216]">{ch.title}</div>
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

      {/* TAB 2: MAINS SCIENCE & TECHNOLOGY (10 CHAPTERS) */}
      {tab === "mains_tech" && (
        <div className="space-y-4">
          <div className="bg-[#fff8e6] border border-[#f2d68b] rounded-xl px-4 py-3 text-xs text-[#5d420c]">
            <strong>Mains Focus (ICT, Remote Sensing, Drones, GIS &amp; Emerging Tech):</strong> Complete
            Prelims fundamentals first, then cover these 10 applied Science &amp; Technology chapters
            mapped to Group B &amp; Group C Mains Paper 2 notifications.
          </div>

          <div className="bg-white rounded-2xl border border-[#eadcdf] overflow-hidden shadow-sm">
            <div className="px-5 py-3.5 bg-[#faf6f2] border-b border-[#eadcdf] flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[#7a0d27]">
                {mainsTechPillar.title} ({mainsTechPillar.marathiTitle})
              </h3>
              <span className="text-[11px] font-bold text-[#6e4e57]">
                {filteredMainsTechChapters.length} of 10 Chapters
              </span>
            </div>
            <div className="divide-y divide-[#f3e8eb]">
              {filteredMainsTechChapters.map((ch) => {
                const chKey = `technology_${ch.chapterNo}`;
                const done = Boolean(completedChapters[chKey]);
                return (
                  <div key={chKey} className="p-4 sm:px-5 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-sm font-bold text-[#1f1216]">{ch.title}</div>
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
        </div>
      )}

      {/* TAB 3: INTERACTIVE SCIENCE LAB + 5-QUESTION MINI TEST */}
      {tab === "lab" && (
        <div className="space-y-6">
          <div className="grid lg:grid-cols-3 gap-4">
            {/* pH Scale Explorer */}
            <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-sm space-y-3">
              <div className="text-sm font-extrabold text-[#7a0d27]">
                1. Interactive pH Scale Explorer (0–14)
              </div>
              <input
                type="range"
                min={0}
                max={14}
                step={0.5}
                value={phValue}
                onChange={(e) => setPhValue(Number(e.target.value))}
                className="w-full accent-[#7a0d27]"
              />
              <div className="flex justify-between text-[11px] font-bold text-[#6e4e57]">
                <span>0 (Strong Acid)</span>
                <span>7 (Neutral)</span>
                <span>14 (Strong Base)</span>
              </div>
              <div className="p-3 rounded-xl bg-[#faf6f2] border border-[#eadcdf] text-xs text-[#1f1216]">
                {phCategory}
              </div>
            </div>

            {/* Temperature Scale Converter */}
            <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-sm space-y-3">
              <div className="text-sm font-extrabold text-[#7a0d27]">
                2. Temperature Scale Converter (°C / °F / K)
              </div>
              <label className="block text-xs space-y-1">
                <span className="font-bold text-[#4b383d]">Celsius (°C):</span>
                <input
                  type="number"
                  value={celsius}
                  onChange={(e) => setCelsius(Number(e.target.value) || 0)}
                  className="w-full px-3 py-1.5 rounded-lg border border-[#e3cfd4]"
                />
              </label>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-3 rounded-xl bg-[#faf6f2] border border-[#eadcdf]">
                  <div className="text-[10px] text-[#6e4e57]">Fahrenheit (°F)</div>
                  <div className="text-base font-extrabold text-[#1f1216]">{fahrenheit} °F</div>
                </div>
                <div className="p-3 rounded-xl bg-[#fdf4f6] border border-[#ebd2d8]">
                  <div className="text-[10px] text-[#7a0d27]">Kelvin (K)</div>
                  <div className="text-base font-extrabold text-[#7a0d27]">{kelvin} K</div>
                </div>
              </div>
            </div>

            {/* Ohm's Law Calculator */}
            <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-sm space-y-3">
              <div className="text-sm font-extrabold text-[#7a0d27]">
                3. Ohm&apos;s Law &amp; Power Lab (V = I &times; R)
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <label className="space-y-1">
                  <span className="font-bold text-[#4b383d]">Voltage (V)</span>
                  <input
                    type="number"
                    min={0}
                    value={voltage}
                    onChange={(e) => setVoltage(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#e3cfd4]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-[#4b383d]">Resistance (Ω)</span>
                  <input
                    type="number"
                    min={1}
                    value={resistance}
                    onChange={(e) => setResistance(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#e3cfd4]"
                  />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-3 rounded-xl bg-[#faf6f2] border border-[#eadcdf]">
                  <div className="text-[10px] text-[#6e4e57]">Current (I = V/R)</div>
                  <div className="text-base font-extrabold text-[#1f1216]">{currentAmps} A</div>
                </div>
                <div className="p-3 rounded-xl bg-[#fdf4f6] border border-[#ebd2d8]">
                  <div className="text-[10px] text-[#7a0d27]">Power (P = V&times;I)</div>
                  <div className="text-base font-extrabold text-[#7a0d27]">{powerWatts} W</div>
                </div>
              </div>
            </div>
          </div>

          {/* 5-Question General Science Mini Test */}
          <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 sm:p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-extrabold text-[#7a0d27]">
                  General Science Mini Test (5 Questions)
                </h3>
                <p className="text-xs text-[#5d4249]">
                  Test your starting accuracy across Force SI units, Photosynthesis, Vitamins, pH &amp; GIS.
                </p>
              </div>
              {submittedTest && (
                <span className="px-3 py-1 rounded-full bg-[#e5b339] text-[#2b1016] text-xs font-extrabold">
                  Score: {miniScore} / {SCIENCE_MINI_TEST_QUESTIONS.length}
                </span>
              )}
            </div>

            <div className="space-y-4">
              {SCIENCE_MINI_TEST_QUESTIONS.map((qItem) => {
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
                Submit answers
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
        </div>
      )}

      {/* TAB 4: PRELIMS VS MAINS, 8-WEEK TIMETABLE & RECOMMENDED BOOKS */}
      {tab === "strategy" && (
        <div className="space-y-6">
          {/* Prelims vs Mains Comparison */}
          <div className="bg-white rounded-2xl border border-[#eadcdf] overflow-hidden shadow-sm">
            <div className="px-5 py-3.5 bg-[#faf6f2] border-b border-[#eadcdf]">
              <h3 className="text-sm font-extrabold text-[#7a0d27]">
                Prelims vs Mains: What Should You Study Differently?
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-[#fdf8f9] text-[#7a0d27]">
                  <tr>
                    <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Topic</th>
                    <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Prelims Preparation</th>
                    <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Mains Preparation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f3e8eb]">
                  {PRELIMS_VS_MAINS_SCIENCE.map((row) => (
                    <tr key={row.topic}>
                      <td className="p-3 font-bold text-[#1f1216]">{row.topic}</td>
                      <td className="p-3 text-[#4a373c]">{row.prelims}</td>
                      <td className="p-3 text-[#4a373c]">{row.mains}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid lg:grid-cols-3 gap-5">
            {/* 8-Week Study Timetable */}
            <div className="lg:col-span-2 bg-white rounded-2xl border border-[#eadcdf] overflow-hidden shadow-sm">
              <div className="px-5 py-3.5 bg-[#faf6f2] border-b border-[#eadcdf]">
                <h3 className="text-sm font-extrabold text-[#7a0d27]">
                  Recommended 8-Week Science Study Timetable (1.5–2 hrs/day)
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-[#fdf8f9] text-[#7a0d27]">
                    <tr>
                      <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Week</th>
                      <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Topics</th>
                      <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Target</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f3e8eb]">
                    {SCIENCE_EIGHT_WEEK_TIMETABLE.map((row) => (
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

            {/* Daily 2-Hour Routine */}
            <div className="bg-white rounded-2xl border border-[#eadcdf] overflow-hidden shadow-sm">
              <div className="px-5 py-3.5 bg-[#faf6f2] border-b border-[#eadcdf]">
                <h3 className="text-sm font-extrabold text-[#7a0d27]">
                  Daily Science Routine (2 Hours)
                </h3>
              </div>
              <div className="divide-y divide-[#f3e8eb] text-xs">
                {DAILY_SCIENCE_ROUTINE.map((slot) => (
                  <div key={slot.activity} className="p-3.5 flex items-center justify-between">
                    <span className="font-semibold text-[#1f1216]">{slot.activity}</span>
                    <span className="font-extrabold text-[#7a0d27]">{slot.minutes}</span>
                  </div>
                ))}
                <div className="p-3.5 flex items-center justify-between bg-[#fdf4f6] font-extrabold text-[#7a0d27]">
                  <span>Total</span>
                  <span>2 hours</span>
                </div>
              </div>
            </div>
          </div>

          {/* Recommended Books & Resources */}
          <div className="bg-white rounded-2xl border border-[#eadcdf] overflow-hidden shadow-sm">
            <div className="px-5 py-3.5 bg-[#faf6f2] border-b border-[#eadcdf]">
              <h3 className="text-sm font-extrabold text-[#7a0d27]">
                Recommended Books &amp; Official Science Resources
              </h3>
            </div>
            <div className="grid md:grid-cols-2 divide-y md:divide-y-0 md:gap-4 p-4">
              {SCIENCE_BOOK_RESOURCES.map((bk) => (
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
