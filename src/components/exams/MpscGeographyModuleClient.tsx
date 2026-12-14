"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  ExternalLink,
  MapPin,
  Search,
} from "lucide-react";
import {
  GEOGRAPHY_WEEKLY_TIMETABLE,
  MAHARASHTRA_MAP_PRACTICE_TOPICS,
  MAINS_GEOGRAPHY_UNITS,
  OFFICIAL_GEOGRAPHY_SCOPE,
  PRELIMS_GEOGRAPHY_UNITS,
  PRELIMS_VS_MAINS_GEOGRAPHY,
} from "@/lib/content/mpsc-geography-syllabus";

type GeoTab = "prelims" | "mains" | "maps" | "strategy";

export function MpscGeographyModuleClient({
  isLoggedIn = false,
}: {
  isLoggedIn?: boolean;
}) {
  const [tab, setTab] = useState<GeoTab>("prelims");
  const [query, setQuery] = useState("");
  const [practicedMapIds, setPracticedMapIds] = useState<Record<string, boolean>>({});

  const q = query.trim().toLowerCase();

  const filterUnits = (units: typeof PRELIMS_GEOGRAPHY_UNITS) => {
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

  const filteredPrelims = filterUnits(PRELIMS_GEOGRAPHY_UNITS);
  const filteredMains = filterUnits(MAINS_GEOGRAPHY_UNITS);
  const filteredMaps = MAHARASHTRA_MAP_PRACTICE_TOPICS.filter(
    (m) =>
      !q ||
      m.title.toLowerCase().includes(q) ||
      m.summary.toLowerCase().includes(q) ||
      m.highlights.some((h) => h.toLowerCase().includes(q))
  );

  function toggleMapDone(id: string) {
    setPracticedMapIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  const completedMapCount = Object.values(practicedMapIds).filter(Boolean).length;

  return (
    <div className="space-y-6">
      {/* 1. Official Geography Scope Overview */}
      <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#7a0d27]">
              Official MPSC Group B &amp; Group C Syllabus Scope
            </span>
            <h2 className="text-xl font-extrabold text-[#1f1216] mt-0.5">
              Physical, World, Indian &amp; Maharashtra Geography (Prelims + Mains Paper 2)
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href={isLoggedIn ? "/study/top_geo_rivers" : "/syllabus"}
              className="px-3.5 py-2 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white text-xs font-bold"
            >
              Study Maharashtra Rivers →
            </Link>
            <Link
              href="/practice"
              className="px-3.5 py-2 rounded-xl border border-[#d8b8c0] text-[#7a0d27] hover:bg-[#fdf2f4] text-xs font-bold"
            >
              Practise Geography MCQs
            </Link>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs border border-[#eadcdf] rounded-xl overflow-hidden">
            <thead className="bg-[#faf6f2] text-[#7a0d27]">
              <tr>
                <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Exam Stage</th>
                <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Official Geography Coverage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f1e5e8]">
              {OFFICIAL_GEOGRAPHY_SCOPE.stages.map((st) => (
                <tr key={st.stage}>
                  <td className="p-3 font-bold text-[#1f1216]">{st.stage}</td>
                  <td className="p-3 text-[#4b383d]">{st.coverage}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid lg:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-[#faf6f2] border border-[#eadcdf] space-y-2">
            <div className="text-xs font-bold text-[#7a0d27]">8 Organised Geography Sections</div>
            <div className="flex flex-wrap gap-1.5">
              {OFFICIAL_GEOGRAPHY_SCOPE.majorSections.map((sec) => (
                <span
                  key={sec}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#e7c5ce] text-[11px] font-semibold text-[#1f1216]"
                >
                  <CheckCircle2 className="w-3 h-3 text-[#7a0d27]" />
                  {sec}
                </span>
              ))}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-2 text-xs text-amber-950">
            <div className="font-bold flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
              Curriculum Structure &amp; Official References
            </div>
            <p className="leading-relaxed">{OFFICIAL_GEOGRAPHY_SCOPE.curriculumNote}</p>
            <div className="flex flex-wrap gap-2 pt-1 border-t border-amber-200/70">
              {OFFICIAL_GEOGRAPHY_SCOPE.officialReferences.map((ref) => (
                <a
                  key={ref.label}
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

      {/* Tabs + Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white p-2.5 rounded-2xl border border-[#eadcdf] shadow-2xs">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: "prelims", label: "Prelims: 9 Units (40 Ch)" },
              { id: "mains", label: "Mains Paper 2: 8 Units (32 Ch)" },
              { id: "maps", label: "Maharashtra Map Practice (10 Drills)" },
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
            placeholder="Search chapter, river, GIS..."
            className="w-full pl-8 pr-3 py-2 rounded-xl border border-[#dec7cc] text-xs focus:outline-none focus:border-[#7a0d27]"
          />
        </div>
      </div>

      {/* TAB 1: PRELIMS 9 UNITS / 40 CHAPTERS */}
      {tab === "prelims" && (
        <div className="space-y-5">
          {filteredPrelims.map((unit) => (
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

      {/* TAB 2: MAINS 8 UNITS / 32 CHAPTERS */}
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

      {/* TAB 3: INTERACTIVE MAHARASHTRA MAP PRACTICE */}
      {tab === "maps" && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Compass className="w-5 h-5 text-[#7a0d27] shrink-0 mt-0.5" />
              <div>
                <h3 className="font-extrabold text-base text-[#1f1216]">
                  Interactive Maharashtra Geography Map Practice Checklist
                </h3>
                <p className="text-xs text-[#5a464c]">
                  Practise locating all 10 high-yield map layers (divisions, Sahyadri passes, basins,
                  dams, crops, minerals, sanctuaries, MIDCs &amp; ports). Mark each drill once mastered.
                </p>
              </div>
            </div>
            <span className="px-3 py-1.5 rounded-full bg-[#fdf2f4] border border-[#e7c5ce] text-[#7a0d27] text-xs font-extrabold shrink-0">
              {completedMapCount} / {MAHARASHTRA_MAP_PRACTICE_TOPICS.length} Mastered
            </span>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {filteredMaps.map((m) => {
              const done = Boolean(practicedMapIds[m.id]);
              return (
                <div
                  key={m.id}
                  className={`rounded-2xl border p-5 shadow-sm space-y-3 transition-colors ${
                    done
                      ? "bg-emerald-50/50 border-emerald-200"
                      : "bg-white border-[#eadcdf]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-bold text-sm text-[#7a0d27] flex items-center gap-1.5">
                        <MapPin className="w-4 h-4 shrink-0" />
                        {m.title}
                      </h4>
                      <p className="text-xs text-[#4b383d] mt-0.5">{m.summary}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleMapDone(m.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 ${
                        done
                          ? "bg-emerald-700 text-white"
                          : "border border-[#dec7cc] text-[#7a0d27] hover:bg-[#fdf2f4]"
                      }`}
                    >
                      {done ? "Mastered" : "Mark Practised"}
                    </button>
                  </div>
                  <ul className="space-y-1 text-xs text-[#1f1216] pt-2 border-t border-[#f0e4e7]">
                    {m.highlights.map((h) => (
                      <li key={h} className="flex items-start gap-1.5">
                        <span className="text-[#7a0d27] font-bold">•</span>
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: PRELIMS VS MAINS & 10-WEEK TIMETABLE */}
      {tab === "strategy" && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#7a0d27]" />
              <h3 className="font-extrabold text-base text-[#1f1216]">
                Prelims vs Mains – Geography Comparison (12 Core Areas)
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border border-[#eadcdf] rounded-xl overflow-hidden">
                <thead className="bg-[#faf6f2] text-[#7a0d27]">
                  <tr>
                    <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Topic</th>
                    <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Prelims Focus</th>
                    <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Mains Focus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f1e5e8]">
                  {PRELIMS_VS_MAINS_GEOGRAPHY.map((r) => (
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
                Suggested 10-Week Geography Study Timetable
              </h3>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {GEOGRAPHY_WEEKLY_TIMETABLE.map((w) => (
                <div
                  key={w.week}
                  className="p-3.5 rounded-xl bg-[#faf6f2] border border-[#eadcdf] space-y-1"
                >
                  <div className="text-[11px] font-extrabold text-[#7a0d27]">{w.week}</div>
                  <div className="text-xs font-bold text-[#1f1216]">{w.chapters}</div>
                  <div className="text-[11px] text-[#4b383d]">{w.target}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
