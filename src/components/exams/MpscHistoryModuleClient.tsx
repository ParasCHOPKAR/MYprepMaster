"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Search,
  Sparkles,
  Users,
} from "lucide-react";
import {
  HISTORY_TIMELINE_DATES,
  HISTORY_WEEKLY_SEQUENCE,
  MAHARASHTRA_PERSONALITIES_REVISION,
  MAINS_HISTORY_UNITS,
  OFFICIAL_HISTORY_SCOPE,
  PRELIMS_HISTORY_UNITS,
  PRELIMS_VS_MAINS_HISTORY,
} from "@/lib/content/mpsc-history-syllabus";
import { toAuthGateHref } from "@/lib/auth/redirect-gate";
import { useAppStore } from "@/stores/app-store";

type HistoryTab = "prelims" | "mains" | "personalities" | "strategy";

export function MpscHistoryModuleClient({
  isLoggedIn = false,
}: {
  isLoggedIn?: boolean;
}) {
  const storeUser = useAppStore((s) => s.user);
  const effectiveLoggedIn = Boolean(isLoggedIn || storeUser);
  const [tab, setTab] = useState<HistoryTab>("prelims");
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();

  const filterUnits = (units: typeof PRELIMS_HISTORY_UNITS) => {
    if (!q) return units;
    return units
      .map((u) => ({
        ...u,
        chapters: u.chapters.filter(
          (ch) =>
            ch.title.toLowerCase().includes(q) ||
            ch.topics.some((t) => t.toLowerCase().includes(q)) ||
            u.title.toLowerCase().includes(q)
        ),
      }))
      .filter((u) => u.chapters.length > 0);
  };

  const filteredPrelims = filterUnits(PRELIMS_HISTORY_UNITS);
  const filteredMains = filterUnits(MAINS_HISTORY_UNITS);
  const filteredPersonalities = MAHARASHTRA_PERSONALITIES_REVISION.filter(
    (p) =>
      !q ||
      p.personality.toLowerCase().includes(q) ||
      p.association.toLowerCase().includes(q)
  );
  const filteredTimeline = HISTORY_TIMELINE_DATES.filter(
    (d) => !q || d.year.includes(q) || d.event.toLowerCase().includes(q)
  );

  return (
    <div className="space-y-6">
      {/* 1. Official History Syllabus Distinction */}
      <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#7a0d27]">
              Official MPSC Group B &amp; Group C Syllabus Scope
            </span>
            <h2 className="text-xl font-extrabold text-[#1f1216] mt-0.5">
              Modern India, Especially Maharashtra (1885–1947 &amp; Freedom Struggle)
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href={effectiveLoggedIn ? "/study/top_hist_reformers" : "/syllabus"}
              className="px-3.5 py-2 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white text-xs font-bold"
            >
              Open History Notes →
            </Link>
            <Link
              href="/practice"
              className="px-3.5 py-2 rounded-xl border border-[#d8b8c0] text-[#7a0d27] hover:bg-[#fdf2f4] text-xs font-bold"
            >
              Practise History MCQs
            </Link>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs border border-[#eadcdf] rounded-xl overflow-hidden">
            <thead className="bg-[#faf6f2] text-[#7a0d27]">
              <tr>
                <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Exam Stage</th>
                <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Group B Official Heading</th>
                <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Group C Official Heading</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f1e5e8]">
              {OFFICIAL_HISTORY_SCOPE.stages.map((st) => (
                <tr key={st.examStage}>
                  <td className="p-3 font-bold text-[#1f1216]">{st.examStage}</td>
                  <td className="p-3 text-[#4b383d]">{st.groupB}</td>
                  <td className="p-3 text-[#4b383d]">{st.groupC}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid lg:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-[#faf6f2] border border-[#eadcdf] space-y-2">
            <div className="text-xs font-bold text-[#7a0d27]">Core Compulsory Periods</div>
            <ul className="space-y-1 text-xs text-[#4b383d]">
              {OFFICIAL_HISTORY_SCOPE.corePeriods.map((cp) => (
                <li key={cp} className="flex items-start gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#7a0d27] shrink-0 mt-0.5" />
                  <span>{cp}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-2 text-xs text-amber-950">
            <div className="font-bold flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
              Ancient &amp; Medieval History Policy
            </div>
            <p className="leading-relaxed">{OFFICIAL_HISTORY_SCOPE.supplementaryNote}</p>
            <div className="text-[11px] font-semibold pt-1 border-t border-amber-200/70">
              Module Structure: Prelims (26 Chapters across 10 Units) • Mains Paper 2 (29 Chapters across 6 Units)
            </div>
          </div>
        </div>
      </div>

      {/* Tabs + Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white p-2.5 rounded-2xl border border-[#eadcdf] shadow-2xs">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: "prelims", label: "Prelims: 10 Units (26 Ch)" },
              { id: "mains", label: "Mains Paper 2: 6 Units (29 Ch)" },
              { id: "personalities", label: "19 Personalities & Dates" },
              { id: "strategy", label: "Prelims vs Mains & 10-Week Plan" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors ${
                tab === t.id
                  ? "bg-[#7a0d27] text-white shadow-sm"
                  : "text-[#4b383d] hover:bg-[#fdf2f4] hover:text-[#7a0d27]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-64">
          <Search className="w-3.5 h-3.5 text-[#6e5a60] absolute left-3 top-2.5" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search chapter, reformer, year..."
            className="w-full pl-8 pr-3 py-2 rounded-xl border border-[#dec7cc] text-xs focus:outline-none focus:border-[#7a0d27]"
          />
        </div>
      </div>

      {/* TAB 1: PRELIMS 10 UNITS / 26 CHAPTERS */}
      {tab === "prelims" && (
        <div className="space-y-5">
          {filteredPrelims.map((unit) => (
            <div
              key={unit.unitNo}
              className="bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-sm space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f0e4e7] pb-2.5">
                <h3 className="font-extrabold text-sm sm:text-base text-[#7a0d27]">
                  {unit.title}
                </h3>
                {unit.referenceUrl && (
                  <a
                    href={unit.referenceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#7a0d27] hover:underline"
                  >
                    {unit.referenceLabel} <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>

              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
                {unit.chapters.map((ch) => (
                  <div
                    key={ch.chapterNo}
                    className="p-4 rounded-xl bg-[#faf6f2] border border-[#eadcdf] space-y-2"
                  >
                    <div className="text-xs font-extrabold text-[#1f1216]">{ch.title}</div>
                    <ul className="space-y-1 text-xs text-[#4b383d]">
                      {ch.topics.map((tp) => (
                        <li key={tp} className="flex items-start gap-1.5">
                          <span className="text-[#7a0d27] font-bold">•</span>
                          <span>{tp}</span>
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

      {/* TAB 2: MAINS 6 UNITS / 29 CHAPTERS */}
      {tab === "mains" && (
        <div className="space-y-5">
          {filteredMains.map((unit) => (
            <div
              key={unit.unitNo}
              className="bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-sm space-y-4"
            >
              <h3 className="font-extrabold text-sm sm:text-base text-[#7a0d27] border-b border-[#f0e4e7] pb-2.5">
                {unit.title}
              </h3>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
                {unit.chapters.map((ch) => (
                  <div
                    key={ch.chapterNo}
                    className="p-4 rounded-xl bg-[#faf6f2] border border-[#eadcdf] space-y-2"
                  >
                    <div className="text-xs font-extrabold text-[#1f1216]">{ch.title}</div>
                    <ul className="space-y-1 text-xs text-[#4b383d]">
                      {ch.topics.map((tp) => (
                        <li key={tp} className="flex items-start gap-1.5">
                          <span className="text-[#7a0d27] font-bold">•</span>
                          <span>{tp}</span>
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

      {/* TAB 3: 19 PERSONALITIES & TIMELINE DATES */}
      {tab === "personalities" && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#7a0d27]" />
              <h3 className="font-extrabold text-base text-[#1f1216]">
                19 Key Maharashtra Personalities Revision List
              </h3>
            </div>
            <div className="divide-y divide-[#f0e4e7] text-xs">
              {filteredPersonalities.map((p) => (
                <div key={p.personality} className="py-2.5 flex justify-between gap-3">
                  <span className="font-bold text-[#1f1216]">{p.personality}</span>
                  <span className="text-right text-[#7a0d27] font-medium">{p.association}</span>
                </div>
              ))}
            </div>
            <div className="p-3.5 rounded-xl bg-[#faf6f2] border border-[#eadcdf] space-y-1.5">
              <div className="text-xs font-bold text-[#7a0d27]">
                9-Point Study Checklist for Every Reformer:
              </div>
              <div className="flex flex-wrap gap-1.5">
                {OFFICIAL_HISTORY_SCOPE.reformerStudyChecklist.map((item) => (
                  <span
                    key={item}
                    className="px-2 py-0.5 rounded bg-white border border-[#e7c5ce] text-[11px] text-[#4b383d]"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#7a0d27]" />
              <h3 className="font-extrabold text-base text-[#1f1216]">
                Important Acts &amp; Dates Revision (1757–1947)
              </h3>
            </div>
            <div className="divide-y divide-[#f0e4e7] text-xs max-h-[540px] overflow-y-auto pr-1">
              {filteredTimeline.map((d) => (
                <div key={`${d.year}-${d.event}`} className="py-2 flex items-center gap-4">
                  <span className="px-2.5 py-0.5 rounded-lg bg-[#fdf2f4] border border-[#e7c5ce] font-extrabold text-[#7a0d27] shrink-0">
                    {d.year}
                  </span>
                  <span className="font-medium text-[#1f1216]">{d.event}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: PRELIMS VS MAINS & 10-WEEK SEQUENCE */}
      {tab === "strategy" && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#7a0d27]" />
              <h3 className="font-extrabold text-base text-[#1f1216]">
                How to Study History: Prelims vs Mains Focus
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border border-[#eadcdf] rounded-xl overflow-hidden">
                <thead className="bg-[#faf6f2] text-[#7a0d27]">
                  <tr>
                    <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Topic Area</th>
                    <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Prelims Focus (MCQ / Chronology)</th>
                    <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Mains Focus (Impact / Depth)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f1e5e8]">
                  {PRELIMS_VS_MAINS_HISTORY.map((r) => (
                    <tr key={r.topic}>
                      <td className="p-3 font-bold text-[#1f1216]">{r.topic}</td>
                      <td className="p-3 text-[#4b383d]">{r.prelims}</td>
                      <td className="p-3 text-[#4b383d]">{r.mains}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#7a0d27]" />
              <h3 className="font-extrabold text-base text-[#1f1216]">
                Suggested 10-Week History Study Sequence (Illustrative Guide)
              </h3>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {HISTORY_WEEKLY_SEQUENCE.map((w) => (
                <div
                  key={w.week}
                  className="p-3.5 rounded-xl bg-[#faf6f2] border border-[#eadcdf] space-y-1"
                >
                  <div className="text-[11px] font-extrabold text-[#7a0d27]">{w.week}</div>
                  <div className="text-xs font-bold text-[#1f1216]">{w.chapters}</div>
                  <div className="text-[11px] text-[#4b383d]">{w.objective}</div>
                </div>
              ))}
            </div>
            <div className="p-3.5 rounded-xl bg-[#fdf2f4] border border-[#e7c5ce] text-xs text-[#5a2230] flex items-center justify-between gap-3 flex-wrap">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Sparkles className="w-4 h-4 text-[#7a0d27]" />
                Pair every chapter with bilingual notes, verified PYQs, flashcards &amp; spaced revision.
              </span>
              <Link
                href={toAuthGateHref("/study/top_hist_reformers", effectiveLoggedIn)}
                className="font-bold text-[#7a0d27] hover:underline"
              >
                Start Studying Social Reformers →
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
