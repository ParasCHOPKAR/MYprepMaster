"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Archive,
  ArrowRight,
  BarChart3,
  BookOpen,
  CalendarClock,
  ExternalLink,
  Layers,
  PieChart,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { StudentShell } from "@/components/layout/StudentShell";
import { Badge } from "@/components/ui/Badge";
import {
  EXAM_TRACK_SUMMARIES,
  MAINS_PAPER_2_SYLLABUS_AREAS,
  PATTERN_EVOLUTION_2016_2025,
  PRELIMS_CORE_SUBJECTS,
  PRELIMS_VERIFIED_TAGGED_TOTAL,
  PRELIMS_WEIGHTAGE_2023_2025,
  VERIFIED_PYQ_RESOURCE_LINKS,
  WEIGHTAGE_DISCLAIMER,
  type ExamTrackFilter,
} from "@/lib/content/mpsc-weightage-analysis";
import {
  Mains400MarksDiagram,
  PrelimsDonutDiagram,
  PrelimsYearlyComparisonChart,
  PriorityVsProgressDiagram,
  type SubjectCoverageMetric,
} from "@/components/weightage/WeightageDiagrams";

type DetailSectionTab = "ALL" | "PRELIMS" | "MAINS" | "EVOLUTION" | "STRATEGY";

export default function ExamWeightagePage() {
  const [track, setTrack] = useState<ExamTrackFilter>("COMBINED_BC");
  const [activeTab, setActiveTab] = useState<DetailSectionTab>("ALL");
  const [subjectProgress, setSubjectProgress] = useState<SubjectCoverageMetric[]>([]);

  useEffect(() => {
    let active = true;
    fetch("/api/analytics", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data?.analytics?.syllabus?.subjectProgress) {
          setSubjectProgress(data.analytics.syllabus.subjectProgress);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const trackMeta = EXAM_TRACK_SUMMARIES[track];

  return (
    <StudentShell>
      <div className="space-y-6">
        {/* Hero Header + 4 Headline Stat Tiles */}
        <div className="bg-gradient-to-br from-[#5a081c] via-[#7a0d27] to-[#420514] text-white rounded-2xl p-4 sm:p-6 shadow-md space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5 max-w-3xl">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#e5b339] text-[#2b1016] text-[10px] font-extrabold uppercase tracking-wider">
                <PieChart className="w-3 h-3" /> MPSC 2027 Preparation Intelligence
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                MPSC Group B &amp; Group C – Subject Weightage &amp; Pattern Analysis (2016–2025)
              </h1>
              <p className="text-xs sm:text-sm text-[#f6dce2] leading-relaxed">
                Separate Prelims &amp; Mains analysis built from verified question-by-question tagging (2023–2025) and 10-year pattern evolution — helping you spend hours where marks truly sit.
              </p>
            </div>

            <div className="flex flex-wrap gap-2 shrink-0">
              <Link
                href="/pyq"
                className="px-3.5 py-2 rounded-xl bg-white text-[#7a0d27] hover:bg-[#fdf2f4] text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs"
              >
                <Archive className="w-3.5 h-3.5" /> Open PYQ Bank
              </Link>
              <Link
                href="/my-plan"
                className="px-3.5 py-2 rounded-xl bg-[#e5b339] hover:bg-[#d49a24] text-[#2b1016] text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs"
              >
                Update My Plan <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
            <div className="p-3 sm:p-3.5 rounded-xl bg-white/10 border border-white/15">
              <div className="text-[11px] text-[#f4d8df] font-semibold">Verified Tagged Prelims</div>
              <div className="text-xl sm:text-2xl font-extrabold mt-0.5">
                {PRELIMS_VERIFIED_TAGGED_TOTAL.total} Questions
              </div>
              <div className="text-[10px] text-[#f1c7d2] mt-0.5">
                2023 (98) &bull; 2024 (99) &bull; 2025 (99)
              </div>
            </div>

            <div className="p-3 sm:p-3.5 rounded-xl bg-white/10 border border-white/15">
              <div className="text-[11px] text-[#f4d8df] font-semibold">Top-5 Prelims Block</div>
              <div className="text-xl sm:text-2xl font-extrabold text-[#e5b339] mt-0.5">
                ~{PRELIMS_VERIFIED_TAGGED_TOTAL.topFiveCombinedPct}%
              </div>
              <div className="text-[10px] text-[#f1c7d2] mt-0.5">
                {PRELIMS_VERIFIED_TAGGED_TOTAL.topFiveCombinedQuestions} of 296 Qs across Top 5
              </div>
            </div>

            <div className="p-3 sm:p-3.5 rounded-xl bg-white/10 border border-white/15">
              <div className="text-[11px] text-[#f4d8df] font-semibold">Common Mains Scheme</div>
              <div className="text-xl sm:text-2xl font-extrabold mt-0.5">400 Marks</div>
              <div className="text-[10px] text-[#f1c7d2] mt-0.5">
                Paper 1 Lang (200M) + Paper 2 GS (200M)
              </div>
            </div>

            <div className="p-3 sm:p-3.5 rounded-xl bg-white/10 border border-white/15">
              <div className="text-[11px] text-[#f4d8df] font-semibold">Archive Window</div>
              <div className="text-xl sm:text-2xl font-extrabold mt-0.5">2016–2025</div>
              <div className="text-[10px] text-[#f1c7d2] mt-0.5">
                Pattern milestones separated honestly
              </div>
            </div>
          </div>
        </div>

        {/* Transparent Source & Methodology Callout */}
        <div className="p-3.5 sm:p-4 rounded-2xl bg-amber-50/85 border border-amber-200 flex items-start gap-3 text-xs text-amber-950">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-extrabold">
              Important Distinction: Historical Tagging vs Official Prescription
            </div>
            <p className="text-[11px] sm:text-xs leading-relaxed text-amber-900">
              {WEIGHTAGE_DISCLAIMER}
            </p>
          </div>
        </div>

        {/* Track Selector + View Section Filter Pills */}
        <div className="bg-white rounded-2xl border border-[#eadcdf] p-3.5 sm:p-4 shadow-xs space-y-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#6e5a60] mr-1">
                Target Exam Track:
              </span>
              {(
                [
                  { id: "COMBINED_BC", label: "Group B + C (Complete)" },
                  { id: "GROUP_B", label: "Only Group B (PSI/STI/ASO)" },
                  { id: "GROUP_C", label: "Only Group C (Clerk/Tax)" },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTrack(t.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition border ${
                    track === t.id
                      ? "bg-[#7a0d27] text-white border-[#7a0d27]"
                      : "bg-[#faf6f2] text-[#3b2329] border-[#eadcdf] hover:border-[#7a0d27]/50"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "ALL", label: "All Charts & Tables" },
                  { id: "PRELIMS", label: "Prelims (296 Qs)" },
                  { id: "MAINS", label: "Mains (400M)" },
                  { id: "EVOLUTION", label: "2016–2025 Timeline" },
                  { id: "STRATEGY", label: "2027 Priority & Links" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition ${
                    activeTab === tab.id
                      ? "bg-[#fdf2f4] text-[#7a0d27] border border-[#e7c5ce]"
                      : "text-[#6e5a60] hover:bg-[#faf6f2]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#faf6f2] border border-[#eadcdf] space-y-1 text-xs">
            <div className="font-extrabold text-[#7a0d27]">{trackMeta.title}</div>
            <div className="text-[#3b2329]">{trackMeta.focusCallout}</div>
            <div className="text-[11px] text-[#6e5a60]">{trackMeta.archiveNote}</div>
          </div>
        </div>

        {/* SECTION 1 & 2: PRELIMS VISUAL DIAGRAMS + TABLE */}
        {(activeTab === "ALL" || activeTab === "PRELIMS") && (
          <div className="space-y-6">
            <PrelimsDonutDiagram />

            <PrelimsYearlyComparisonChart />

            {/* Complete Subject-Wise Prelims Table */}
            <div className="bg-white rounded-2xl border border-[#eadcdf] shadow-xs overflow-hidden">
              <div className="p-4 sm:p-5 border-b border-[#f0e4e7] flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm sm:text-base font-extrabold text-[#1f1216] flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-[#7a0d27]" />
                    Complete Prelims Subject-Wise Question Table (2023–2025)
                  </h2>
                  <p className="text-[11px] text-[#6e5a60]">
                    Question-by-question classification across three combined/Group C papers totaling 296 questions.
                  </p>
                </div>
                <Badge tone="gold">Do not skip History &amp; Geography</Badge>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-[#faf6f2] text-[#4b232d] font-bold border-b border-[#eadcdf]">
                    <tr>
                      <th className="py-2.5 px-3 sm:px-4">Subject</th>
                      <th className="py-2.5 px-3 text-center">2023</th>
                      <th className="py-2.5 px-3 text-center">2024</th>
                      <th className="py-2.5 px-3 text-center">2025</th>
                      <th className="py-2.5 px-3 text-center">Total (3 Papers)</th>
                      <th className="py-2.5 px-3 text-center">Weightage %</th>
                      <th className="py-2.5 px-3 text-center">2027 Suggested Time</th>
                      <th className="py-2.5 px-3 sm:px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f3e9ec]">
                    {PRELIMS_WEIGHTAGE_2023_2025.map((row) => (
                      <tr key={row.id} className="hover:bg-[#fdfafa]">
                        <td className="py-2.5 px-3 sm:px-4">
                          <div className="flex items-center gap-2">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: row.color }}
                            />
                            <div>
                              <div className="font-bold text-[#1f1216]">{row.subjectEn}</div>
                              <div className="text-[10px] text-[#6e5a60]">{row.subjectMr}</div>
                            </div>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-center font-medium text-[#3b2329]">{row.y2023}</td>
                        <td className="py-2.5 px-3 text-center font-medium text-[#3b2329]">{row.y2024}</td>
                        <td className="py-2.5 px-3 text-center font-medium text-[#3b2329]">{row.y2025}</td>
                        <td className="py-2.5 px-3 text-center font-extrabold text-[#1f1216]">
                          {row.totalQuestions}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <span
                            className="px-2 py-0.5 rounded-full text-white text-[10px] font-extrabold"
                            style={{ backgroundColor: row.color }}
                          >
                            {row.weightagePct}%
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-center font-bold text-[#7a0d27]">
                          {row.recommendedStudyPct}%
                        </td>
                        <td className="py-2.5 px-3 sm:px-4 text-right">
                          <Link
                            href={row.href}
                            className="text-[11px] font-bold text-[#7a0d27] hover:underline whitespace-nowrap"
                          >
                            Study →
                          </Link>
                        </td>
                      </tr>
                    ))}
                    <tr className="bg-[#faf6f2] font-extrabold text-[#1f1216]">
                      <td className="py-2.5 px-3 sm:px-4">Total Verified Tagged Questions</td>
                      <td className="py-2.5 px-3 text-center">{PRELIMS_VERIFIED_TAGGED_TOTAL.y2023}</td>
                      <td className="py-2.5 px-3 text-center">{PRELIMS_VERIFIED_TAGGED_TOTAL.y2024}</td>
                      <td className="py-2.5 px-3 text-center">{PRELIMS_VERIFIED_TAGGED_TOTAL.y2025}</td>
                      <td className="py-2.5 px-3 text-center">{PRELIMS_VERIFIED_TAGGED_TOTAL.total}</td>
                      <td className="py-2.5 px-3 text-center">100%</td>
                      <td className="py-2.5 px-3 text-center">100%</td>
                      <td className="py-2.5 px-3 sm:px-4 text-right">3 Papers</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Prelims Core Subjects Reference Strip */}
            <div className="bg-white rounded-2xl border border-[#eadcdf] p-4 sm:p-5 shadow-xs space-y-3">
              <div>
                <h2 className="text-sm font-extrabold text-[#1f1216] flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[#7a0d27]" />
                  Core Prelims &amp; Language Subjects Directory
                </h2>
                <p className="text-[11px] text-[#6e5a60]">
                  Group B and Group C Prelims cover these core pillars — tap any subject to open notes, syllabus checklist &amp; MCQs.
                </p>
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {PRELIMS_CORE_SUBJECTS.map((sub) => (
                  <Link
                    key={sub.subjectEn}
                    href={sub.href}
                    className="p-3 rounded-xl border border-[#eadcdf] bg-[#faf6f2]/70 hover:bg-[#fdf4f6] hover:border-[#7a0d27]/40 transition space-y-0.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs font-extrabold text-[#1f1216]">
                      <span>{sub.subjectEn}</span>
                      <span className="text-[#7a0d27] font-bold">{sub.subjectMr}</span>
                    </div>
                    <div className="text-[11px] text-[#6e5a60]">{sub.roleNote}</div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* SECTION 3: MAINS 400-MARK SPLIT */}
        {(activeTab === "ALL" || activeTab === "MAINS") && (
          <div className="space-y-4">
            <Mains400MarksDiagram />

            <div className="bg-white rounded-2xl border border-[#eadcdf] shadow-xs overflow-hidden">
              <div className="p-4 sm:p-5 border-b border-[#f0e4e7]">
                <h2 className="text-sm sm:text-base font-extrabold text-[#1f1216] flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#7a0d27]" />
                  Mains Paper 2 – General Studies &amp; Intelligence Syllabus Areas (200 Marks)
                </h2>
                <p className="text-[11px] text-[#6e5a60]">
                  Syllabus areas covered inside Paper 2 (including Maharashtra RTI Act 2005 &amp; Public Services Act 2015); these are syllabus scopes, not fixed per-topic question counts.
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-[#faf6f2] text-[#4b232d] font-bold border-b border-[#eadcdf]">
                    <tr>
                      <th className="py-2.5 px-4">Subject / Act Area</th>
                      <th className="py-2.5 px-4">Key Areas Covered</th>
                      <th className="py-2.5 px-4 text-right">Workspace</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f3e9ec]">
                    {MAINS_PAPER_2_SYLLABUS_AREAS.map((area) => (
                      <tr key={area.subject} className="hover:bg-[#fdfafa]">
                        <td className="py-2.5 px-4 font-bold text-[#1f1216]">{area.subject}</td>
                        <td className="py-2.5 px-4 text-[#4b383d]">{area.topics}</td>
                        <td className="py-2.5 px-4 text-right">
                          <Link
                            href={area.href}
                            className="text-[11px] font-bold text-[#7a0d27] hover:underline"
                          >
                            Open →
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* SECTION 4: 10-YEAR PATTERN EVOLUTION TIMELINE (2016–2025) */}
        {(activeTab === "ALL" || activeTab === "EVOLUTION") && (
          <div className="bg-white rounded-2xl border border-[#eadcdf] p-4 sm:p-6 shadow-xs space-y-4">
            <div>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-slate-800 text-[10px] font-extrabold uppercase tracking-wider">
                <CalendarClock className="w-3 h-3" /> 10-Year Historical Context (2016–2025)
              </span>
              <h2 className="text-base sm:text-lg font-extrabold text-[#1f1216] mt-1">
                What Changed During 2016–2025 (Why Older &amp; Newer Marks Cannot Be Mixed Blindly)
              </h2>
              <p className="text-xs text-[#6e5a60]">
                Group B archive spans Mains 2017–2025; Group C verified archive includes Prelims 2021–2025 &amp; Mains 2023–2025.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {PATTERN_EVOLUTION_2016_2025.map((step, idx) => {
                const isLatest = idx >= 3;
                return (
                  <div
                    key={step.period}
                    className={`p-3.5 rounded-xl border flex flex-col justify-between gap-2.5 ${
                      isLatest
                        ? "bg-[#fdf4f6] border-[#7a0d27]/40"
                        : "bg-[#faf6f2]/75 border-[#eadcdf]"
                    }`}
                  >
                    <div className="space-y-2 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
                            isLatest ? "bg-[#7a0d27] text-white" : "bg-slate-200 text-slate-800"
                          }`}
                        >
                          {step.period}
                        </span>
                        {isLatest && (
                          <span className="text-[10px] font-extrabold text-emerald-700">
                            Combined Era
                          </span>
                        )}
                      </div>
                      <div>
                        <div className="text-[10px] font-extrabold uppercase text-[#7a0d27]">
                          Group B
                        </div>
                        <div className="text-[11px] text-[#1f1216] font-medium">{step.groupB}</div>
                      </div>
                      <div>
                        <div className="text-[10px] font-extrabold uppercase text-[#6e5a60]">
                          Group C
                        </div>
                        <div className="text-[11px] text-[#3b2329] font-medium">{step.groupC}</div>
                      </div>
                    </div>
                    <div className="text-[10px] text-[#6e5a60] pt-2 border-t border-[#eadcdf]">
                      {step.impactNote}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* SECTION 5 & 6: 2027 STUDY-TIME PRIORITY + VERIFIED PYQ LINKS */}
        {(activeTab === "ALL" || activeTab === "STRATEGY") && (
          <div className="space-y-6">
            <PriorityVsProgressDiagram subjectProgress={subjectProgress} />

            {/* Verified PYQ & Official Links */}
            <div className="bg-white rounded-2xl border border-[#eadcdf] p-4 sm:p-6 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold text-[#1f1216] flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#7a0d27]" />
                    Verified Previous-Year Paper &amp; Official Sources
                  </h2>
                  <p className="text-xs text-[#6e5a60]">
                    Cross-check notifications, official keys, and historical Group B &amp; C question archives anytime.
                  </p>
                </div>
                <Link
                  href="/exam-guide"
                  className="text-xs font-extrabold text-[#7a0d27] hover:underline inline-flex items-center gap-1"
                >
                  <Sparkles className="w-3.5 h-3.5" /> Open Full 11-Subject Guide →
                </Link>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {VERIFIED_PYQ_RESOURCE_LINKS.map((res) =>
                  res.isInternal ? (
                    <Link
                      key={res.url}
                      href={res.url}
                      className="p-3.5 rounded-xl border border-[#7a0d27]/30 bg-[#fdf4f6] hover:bg-[#fbe8ed] transition flex flex-col justify-between gap-2 text-xs"
                    >
                      <div>
                        <div className="font-extrabold text-[#7a0d27] flex items-center justify-between gap-2">
                          <span>{res.label}</span>
                          <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                        </div>
                        <p className="text-[11px] text-[#4b383d] mt-1">{res.description}</p>
                      </div>
                      <span className="text-[10px] font-extrabold text-[#7a0d27] uppercase tracking-wider">
                        Built-in Workspace
                      </span>
                    </Link>
                  ) : (
                    <a
                      key={res.url}
                      href={res.url}
                      target="_blank"
                      rel="noreferrer"
                      className="p-3.5 rounded-xl border border-[#eadcdf] bg-[#faf6f2]/70 hover:bg-white hover:border-[#7a0d27]/40 transition flex flex-col justify-between gap-2 text-xs"
                    >
                      <div>
                        <div className="font-extrabold text-[#1f1216] flex items-center justify-between gap-2">
                          <span>{res.label}</span>
                          <ExternalLink className="w-3.5 h-3.5 text-[#6e5a60] shrink-0" />
                        </div>
                        <p className="text-[11px] text-[#6e5a60] mt-1">{res.description}</p>
                      </div>
                      <span className="text-[10px] font-bold text-[#6e5a60] truncate">{res.url}</span>
                    </a>
                  )
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </StudentShell>
  );
}
