"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BookOpen,
  Calculator,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  FileText,
  GraduationCap,
  HelpCircle,
  Search,
  ShieldCheck,
} from "lucide-react";
import {
  APPLICATION_DOCUMENTS,
  DAILY_TIMETABLE,
  ELIGIBILITY_PROFILES,
  GROUP_B_POSTS,
  GROUP_C_CADRES,
  GROUP_COMPARISON_ROWS,
  LEARNING_CENTRE_ARCHITECTURE,
  MAINS_PAPER_2_MODULES,
  MPSC_GUIDE_FAQS,
  OFFICIAL_MPSC_LINKS,
  PRELIMS_EIGHT_SUBJECTS,
  PREP_PHASES,
  RECOMMENDED_BOOKS,
  RECRUITMENT_2026_CYCLES,
  SELECTION_STAGES,
  WEEKLY_TIMETABLE,
} from "@/lib/content/mpsc-guide";
import { MpscHistoryModuleClient } from "@/components/exams/MpscHistoryModuleClient";
import { MpscGeographyModuleClient } from "@/components/exams/MpscGeographyModuleClient";
import { MpscEconomyModuleClient } from "@/components/exams/MpscEconomyModuleClient";
import { MpscScienceModuleClient } from "@/components/exams/MpscScienceModuleClient";
import { MpscEnvironmentModuleClient } from "@/components/exams/MpscEnvironmentModuleClient";
import { MpscCurrentAffairsGuideClient } from "@/components/exams/MpscCurrentAffairsGuideClient";
import { MpscEnglishModuleClient } from "@/components/exams/MpscEnglishModuleClient";
import { MpscMarathiModuleClient } from "@/components/exams/MpscMarathiModuleClient";
import { MpscPolityModuleClient } from "@/components/exams/MpscPolityModuleClient";
import { MpscAptitudeModuleClient } from "@/components/exams/MpscAptitudeModuleClient";
import { MpscMasterSubjectsDirectory } from "@/components/exams/MpscMasterSubjectsDirectory";
import { useAppStore } from "@/stores/app-store";

type GuideTab =
  | "all_subjects"
  | "overview"
  | "eligibility"
  | "prelims"
  | "mains"
  | "polity"
  | "history"
  | "geography"
  | "economy"
  | "science"
  | "environment"
  | "aptitude"
  | "current_affairs"
  | "english"
  | "marathi"
  | "roadmap"
  | "faqs"
  | "all";

const TABS: Array<{ id: GuideTab; label: string }> = [
  { id: "all_subjects", label: "0. All 11 Subjects (Prelims + Mains)" },
  { id: "overview", label: "1. Overview & Cadres" },
  { id: "eligibility", label: "2. Eligibility & Apply" },
  { id: "prelims", label: "3. Prelims & Syllabus" },
  { id: "mains", label: "4. Mains (400M) & Acts" },
  { id: "polity", label: "Polity (30 Ch)" },
  { id: "history", label: "History (26P + 29M Ch)" },
  { id: "geography", label: "Geography (40P + 32M Ch)" },
  { id: "economy", label: "Economy (44P + 40M Ch)" },
  { id: "science", label: "Science (56 Ch)" },
  { id: "environment", label: "Environment (49 Ch)" },
  { id: "aptitude", label: "Maths & Reasoning (34 Ch)" },
  { id: "current_affairs", label: "Current Affairs (36 Ch)" },
  { id: "english", label: "English (26 Ch)" },
  { id: "marathi", label: "Marathi (28 Ch)" },
  { id: "roadmap", label: "5. 2026 Cycles & Strategy" },
  { id: "faqs", label: "6. FAQs & Policy" },
  { id: "all", label: "View Full Guide" },
];

export function MpscCompleteGuideClient({
  inStudentPortal = false,
  isLoggedIn = false,
  initialGroup,
  initialPost,
  initialTab,
}: {
  inStudentPortal?: boolean;
  isLoggedIn?: boolean;
  initialGroup?: "ALL" | "GROUP_B" | "GROUP_C";
  initialPost?: string;
  initialTab?: string;
}) {
  const storeUser = useAppStore((s) => s.user);
  const effectiveLoggedIn = Boolean(inStudentPortal || isLoggedIn || storeUser);
  const resolvedInitialTab: GuideTab = (() => {
    if (initialTab && TABS.some((t) => t.id === initialTab)) {
      return initialTab as GuideTab;
    }
    if (initialGroup || initialPost) {
      return "overview";
    }
    return "all_subjects";
  })();

  const [tab, setTab] = useState<GuideTab>(resolvedInitialTab);
  const [cadreQuery, setCadreQuery] = useState("");

  // Interactive Eligibility Checker state
  const [selectedProfileId, setSelectedProfileId] = useState<string>(
    initialPost === "sti" ? "sti" : initialGroup === "GROUP_C" ? "clerk_typist" : "sti"
  );
  const [hasGraduation, setHasGraduation] = useState(true);
  const [hasTypingCert, setHasTypingCert] = useState(false);
  const [hasMarathi, setHasMarathi] = useState(true);
  const [hasSpecialistQual, setHasSpecialistQual] = useState(false);

  // Interactive Prelims Score Calculator state
  const [correctQ, setCorrectQ] = useState(70);
  const [wrongQ, setWrongQ] = useState(20);

  const unattemptedQ = Math.max(0, 100 - correctQ - wrongQ);
  const netPrelimsScore = Math.round((correctQ - wrongQ * 0.25) * 100) / 100;

  const activeProfile =
    ELIGIBILITY_PROFILES.find((p) => p.id === selectedProfileId) || ELIGIBILITY_PROFILES[0];

  const isEligible = (() => {
    if (!hasMarathi) return false;
    if (activeProfile.requiresGraduation && !hasGraduation) return false;
    if (activeProfile.requiresTyping && !hasTypingCert) return false;
    if (activeProfile.technicalNote && !activeProfile.requiresGraduation && !hasSpecialistQual) {
      return false;
    }
    if (activeProfile.id === "junior_chemist" && !hasSpecialistQual) return false;
    return true;
  })();

  const filteredCadres = GROUP_C_CADRES.filter((c) => {
    const q = cadreQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      c.post.toLowerCase().includes(q) ||
      c.department.toLowerCase().includes(q) ||
      (c.mainsExtraFocus?.toLowerCase().includes(q) ?? false)
    );
  });

  const show = (section: GuideTab) => tab === "all" || tab === section;

  return (
    <div className="space-y-8">
      {/* Official Verification Banner */}
      <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 text-xs text-amber-950">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <strong>Stable Study Material vs Notification-Specific Rules:</strong> MPSC can revise
            vacancies, age limits, typing/physical rules, paper schemes and dates via advertisements
            and corrigenda. Always treat the active recruitment notice on official portals as final.
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <a
            href={OFFICIAL_MPSC_LINKS.mainPortal}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-amber-950 text-xs font-bold hover:bg-amber-100"
          >
            mpsc.gov.in <ExternalLink className="w-3 h-3" />
          </a>
          <a
            href={OFFICIAL_MPSC_LINKS.onlineApplication}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#7a0d27] text-white text-xs font-bold hover:bg-[#5e091e]"
          >
            mpsconline.gov.in <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>

      {/* Section Navigation Tabs — single horizontal swipe bar on mobile, wrapped bar on desktop */}
      <div className="flex lg:flex-wrap gap-1.5 sm:gap-2 overflow-x-auto lg:overflow-visible bg-white p-2 rounded-2xl border border-[#eadcdf] shadow-2xs sticky top-[66px] sm:top-20 z-20">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3 sm:px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
              tab === t.id
                ? "bg-[#7a0d27] text-white shadow-sm"
                : "text-[#4b383d] hover:bg-[#fdf2f4] hover:text-[#7a0d27]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 0: MASTER 11-SUBJECT DIRECTORY (PRELIMS + MAINS PAPER 1 & 2) */}
      {show("all_subjects") && (
        <section className="space-y-4">
          <MpscMasterSubjectsDirectory isLoggedIn={effectiveLoggedIn} />
        </section>
      )}

      {/* TAB 1: OVERVIEW, POSTS & SELECTION PROCESS */}
      {show("overview") && (
        <section className="space-y-8">
          <div className="bg-white rounded-2xl border border-[#eadcdf] p-6 shadow-sm space-y-4">
            <h2 className="text-xl font-extrabold text-[#1f1216] border-l-4 border-[#7a0d27] pl-3">
              1. What is MPSC? (महाराष्ट्र लोकसेवा आयोग)
            </h2>
            <p className="text-xs sm:text-sm text-[#4b383d] leading-relaxed">
              <strong>Maharashtra Public Service Commission (MPSC)</strong> is a constitutional
              body conducting recruitment for Maharashtra Government services, publishing syllabuses,
              declaring answer keys/cut-offs, and recommending candidates for appointment.{" "}
              <strong>Important:</strong> Group B and Group C are separate recruitment examinations
              with overlapping Prelims subjects and distinct notified cadres.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border border-[#eadcdf] rounded-xl overflow-hidden">
                <thead className="bg-[#faf6f2] text-[#7a0d27]">
                  <tr>
                    <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Feature</th>
                    <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Group B (Non-Gazetted)</th>
                    <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Group C Services</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f1e5e8]">
                  {GROUP_COMPARISON_ROWS.map((row) => (
                    <tr key={row.feature}>
                      <td className="p-3 font-bold text-[#1f1216]">{row.feature}</td>
                      <td className="p-3 text-[#4b383d]">{row.groupB}</td>
                      <td className="p-3 text-[#4b383d]">{row.groupC}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Group B Posts */}
          <div className="space-y-4">
            <h2 className="text-xl font-extrabold text-[#1f1216] border-l-4 border-[#7a0d27] pl-3">
              2A. MPSC Group B (Non-Gazetted) Principal Posts
            </h2>
            <div className="grid md:grid-cols-3 gap-4">
              {GROUP_B_POSTS.map((p) => (
                <div
                  key={p.code}
                  className="bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-sm space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#fdf2f4] border border-[#e7c5ce] text-[#7a0d27] text-xs font-extrabold">
                      {p.code}
                    </span>
                    <span className="text-[11px] font-semibold text-[#6e5a60]">Group B</span>
                  </div>
                  <h3 className="font-bold text-sm text-[#1f1216]">{p.name}</h3>
                  <div className="text-xs font-semibold text-[#7a0d27]">{p.nameMr}</div>
                  <div className="text-[11px] font-medium text-[#5a464c]">{p.department}</div>
                  <p className="text-xs text-[#4b383d] leading-relaxed pt-1 border-t border-[#f5ebee]">
                    {p.work}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Group C 25+ Cadres Directory */}
          <div className="bg-white rounded-2xl border border-[#eadcdf] p-6 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-extrabold text-[#1f1216]">
                  2B. MPSC Group C Cadres Directory (Expanded 2026 List)
                </h2>
                <p className="text-xs text-[#6e5a60] mt-0.5">
                  November 2026 Group C corrigendum expanded recruitment to 27 cadres. Search by post
                  name, department, or specialist Mains subject:
                </p>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-[#6e5a60] absolute left-3 top-2.5" />
                <input
                  value={cadreQuery}
                  onChange={(e) => setCadreQuery(e.target.value)}
                  placeholder="Filter Group C cadre..."
                  className="w-full pl-8 pr-3 py-2 rounded-xl border border-[#dec7cc] text-xs focus:outline-none focus:border-[#7a0d27]"
                />
              </div>
            </div>

            <div className="overflow-x-auto max-h-96 overflow-y-auto border border-[#f0e4e7] rounded-xl">
              <table className="w-full text-xs">
                <thead className="bg-[#faf6f2] text-[#7a0d27] sticky top-0">
                  <tr>
                    <th className="p-2.5 text-left font-bold border-b border-[#eadcdf]">Post / Cadre</th>
                    <th className="p-2.5 text-left font-bold border-b border-[#eadcdf]">Department</th>
                    <th className="p-2.5 text-left font-bold border-b border-[#eadcdf]">Qualification / Extra Focus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f5ebee]">
                  {filteredCadres.map((c) => (
                    <tr key={c.post} className="hover:bg-[#fdf2f4]/40">
                      <td className="p-2.5 font-bold text-[#1f1216]">{c.post}</td>
                      <td className="p-2.5 text-[#4b383d]">{c.department}</td>
                      <td className="p-2.5 text-[#4b383d]">
                        <div>{c.qualification}</div>
                        {c.mainsExtraFocus && (
                          <div className="text-[11px] text-[#7a0d27] font-medium mt-0.5">
                            Extra Focus: {c.mainsExtraFocus}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 5-Stage Selection Process */}
          <div className="bg-white rounded-2xl border border-[#eadcdf] p-6 shadow-sm space-y-4">
            <h2 className="text-xl font-extrabold text-[#1f1216] border-l-4 border-[#7a0d27] pl-3">
              3. Complete 5-Stage Selection Process
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {SELECTION_STAGES.map((st, idx) => (
                <div
                  key={st.stage}
                  className="rounded-xl bg-[#faf6f2] border border-[#eadcdf] p-4 space-y-1.5"
                >
                  <div className="w-6 h-6 rounded-full bg-[#7a0d27] text-[#e5b339] text-xs font-extrabold flex items-center justify-center">
                    {idx + 1}
                  </div>
                  <div className="font-bold text-xs text-[#1f1216]">{st.stage}</div>
                  <p className="text-[11px] text-[#5a464c] leading-relaxed">{st.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* TAB 2: INTERACTIVE ELIGIBILITY CHECKER, APPLICATION & DOCUMENTS */}
      {show("eligibility") && (
        <section id="eligibility" className="space-y-8">
          <div className="bg-white rounded-2xl border border-[#eadcdf] p-6 shadow-sm space-y-5">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-[#7a0d27]" />
              <h2 className="text-xl font-extrabold text-[#1f1216]">
                4. Interactive Eligibility Checker (Illustrative Guide)
              </h2>
            </div>

            <div className="grid md:grid-cols-2 gap-6 items-start">
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-bold text-[#1f1216] mb-1">
                    Select Target Post / Cadre
                  </label>
                  <select
                    value={selectedProfileId}
                    onChange={(e) => setSelectedProfileId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#dec7cc] bg-white text-xs font-semibold"
                  >
                    {ELIGIBILITY_PROFILES.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>

                <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#faf6f2] border border-[#eadcdf] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasGraduation}
                    onChange={(e) => setHasGraduation(e.target.checked)}
                    className="accent-[#7a0d27]"
                  />
                  <span>I hold a recognised Bachelor&apos;s degree (or final notified equivalent)</span>
                </label>

                <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#faf6f2] border border-[#eadcdf] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasMarathi}
                    onChange={(e) => setHasMarathi(e.target.checked)}
                    className="accent-[#7a0d27]"
                  />
                  <span>I satisfy Marathi language reading/writing/speaking requirements</span>
                </label>

                <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#faf6f2] border border-[#eadcdf] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasTypingCert}
                    onChange={(e) => setHasTypingCert(e.target.checked)}
                    className="accent-[#7a0d27]"
                  />
                  <span>I hold Typing qualification (Marathi 30 WPM / English 40 WPM)</span>
                </label>

                <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#faf6f2] border border-[#eadcdf] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasSpecialistQual}
                    onChange={(e) => setHasSpecialistQual(e.target.checked)}
                    className="accent-[#7a0d27]"
                  />
                  <span>I hold specialist degree/diploma/registration (Engg / Nursing / Chemistry / Agri)</span>
                </label>
              </div>

              <div className="rounded-2xl border border-[#e7c5ce] bg-[#fdf2f4]/50 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#7a0d27]">
                    {activeProfile.group === "GROUP_B" ? "Group B" : "Group C"} Requirement Check
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      isEligible
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-rose-100 text-rose-800"
                    }`}
                  >
                    {isEligible ? "Baseline Conditions Met" : "Missing Required Condition"}
                  </span>
                </div>
                <div className="text-sm font-bold text-[#1f1216]">{activeProfile.label}</div>
                <div className="text-xs text-[#4b383d] space-y-1.5">
                  <div>
                    <strong>Education:</strong> {activeProfile.typicalEducation}
                  </div>
                  <div>
                    <strong>Additional Conditions:</strong> {activeProfile.additionalConditions}
                  </div>
                  {activeProfile.technicalNote && (
                    <div className="p-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-900">
                      <strong>Specialist Note:</strong> {activeProfile.technicalNote}
                    </div>
                  )}
                  <div className="text-[11px] text-[#6e5a60] pt-2 border-t border-[#eadcdf]">
                    Age limits vary by post, category relaxation &amp; notification cut-off date (e.g.,
                    2025 Group C listed 38 yrs general max; verify active advertisement).
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Step-by-Step Application & Documents */}
          <div className="bg-white rounded-2xl border border-[#eadcdf] p-6 shadow-sm space-y-4">
            <h2 className="text-xl font-extrabold text-[#1f1216] border-l-4 border-[#7a0d27] pl-3">
              9. MPSC Online Application &amp; Required Documents Checklist
            </h2>
            <p className="text-xs text-[#4b383d]">
              Apply at{" "}
              <a
                href={OFFICIAL_MPSC_LINKS.onlineApplication}
                target="_blank"
                rel="noreferrer"
                className="text-[#7a0d27] font-bold underline"
              >
                mpsconline.gov.in
              </a>{" "}
              — complete your OTR profile, verify OTP, choose post preferences (you must meet
              eligibility for each selected cadre), pay fee and save confirmation receipt.
            </p>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {APPLICATION_DOCUMENTS.map((d) => (
                <div
                  key={d.doc}
                  className="p-3.5 rounded-xl bg-[#faf6f2] border border-[#eadcdf] space-y-1"
                >
                  <div className="text-xs font-bold text-[#1f1216] flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-[#7a0d27] shrink-0" />
                    {d.doc}
                  </div>
                  <div className="text-[11px] text-[#6e5a60]">{d.purpose}</div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* TAB 3: PRELIMS PATTERN, NEGATIVE MARKING CALCULATOR & 8 SUBJECTS */}
      {show("prelims") && (
        <section className="space-y-8">
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-[#eadcdf] p-6 shadow-sm space-y-4">
              <h2 className="text-xl font-extrabold text-[#1f1216] border-l-4 border-[#7a0d27] pl-3">
                5. Prelims Pattern (Group B &amp; Group C)
              </h2>
              <p className="text-xs text-[#4b383d] leading-relaxed">
                Both Group B Combined Prelims and Group C Combined Prelims are screening exams
                (prelims marks are generally NOT added to final merit). Both use 1 General Ability
                Test paper: <strong>100 MCQs • 100 Marks • 60 Minutes • −0.25 Negative Marking</strong>{" "}
                • Degree standard • Marathi &amp; English medium.
              </p>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-[#faf6f2] border border-[#eadcdf]">
                  <div className="font-bold text-[#7a0d27]">Correct Answer</div>
                  <div className="text-lg font-extrabold text-emerald-700">+1.00 mark</div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#faf6f2] border border-[#eadcdf]">
                  <div className="font-bold text-[#7a0d27]">Incorrect Answer</div>
                  <div className="text-lg font-extrabold text-rose-700">−0.25 mark</div>
                </div>
              </div>
            </div>

            {/* Interactive Score Calculator */}
            <div className="bg-white rounded-2xl border border-[#eadcdf] p-6 shadow-sm space-y-4">
              <div className="flex items-center gap-2">
                <Calculator className="w-5 h-5 text-[#7a0d27]" />
                <h3 className="text-base font-extrabold text-[#1f1216]">
                  Interactive Prelims Negative-Marking Calculator
                </h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="block font-bold text-[#1f1216] mb-1">Correct Qs</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={correctQ}
                    onChange={(e) => {
                      const val = Math.min(100, Math.max(0, Number(e.target.value) || 0));
                      setCorrectQ(val);
                      if (val + wrongQ > 100) setWrongQ(100 - val);
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-[#dec7cc] font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#1f1216] mb-1">Incorrect Qs</label>
                  <input
                    type="number"
                    min={0}
                    max={100 - correctQ}
                    value={wrongQ}
                    onChange={(e) =>
                      setWrongQ(Math.min(100 - correctQ, Math.max(0, Number(e.target.value) || 0)))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#dec7cc] font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#6e5a60] mb-1">Unattempted</label>
                  <div className="px-3 py-2 rounded-lg bg-[#faf6f2] border border-[#eadcdf] font-bold">
                    {unattemptedQ}
                  </div>
                </div>
              </div>
              <div className="p-4 rounded-xl bg-gradient-to-r from-[#7a0d27] to-[#56081b] text-white flex items-center justify-between">
                <div className="text-xs">
                  <div className="font-bold">Formula: {correctQ} − ({wrongQ} × 0.25)</div>
                  <div className="text-[11px] text-[#f5dce2]">Illustrative score (not a cut-off)</div>
                </div>
                <div className="text-2xl font-extrabold text-[#e5b339]">
                  {netPrelimsScore} / 100
                </div>
              </div>
            </div>
          </div>

          {/* Complete 8 Prelims Subjects */}
          <div className="space-y-4">
            <h2 className="text-xl font-extrabold text-[#1f1216] border-l-4 border-[#7a0d27] pl-3">
              Complete 8-Subject Prelims Syllabus Foundation
            </h2>
            <div className="grid md:grid-cols-2 gap-4">
              {PRELIMS_EIGHT_SUBJECTS.map((subj) => (
                <div
                  key={subj.title}
                  className="bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-sm space-y-3"
                >
                  <h3 className="font-extrabold text-sm text-[#7a0d27]">{subj.title}</h3>
                  <div className="space-y-2.5">
                    {subj.sections.map((sec) => (
                      <div key={sec.heading}>
                        <div className="text-xs font-bold text-[#1f1216] mb-1">{sec.heading}</div>
                        <ul className="space-y-1 text-xs text-[#4b383d]">
                          {sec.items.map((it) => (
                            <li key={it} className="flex items-start gap-1.5">
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#7a0d27] shrink-0 mt-0.5" />
                              <span>{it}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* TAB 4: MAINS 400-MARK SCHEME, PAPER 1 & PAPER 2 + ADDITIONAL TESTS */}
      {show("mains") && (
        <section className="space-y-8">
          <div className="bg-white rounded-2xl border border-[#eadcdf] p-6 shadow-sm space-y-4">
            <h2 className="text-xl font-extrabold text-[#1f1216] border-l-4 border-[#7a0d27] pl-3">
              6. Mains Examination (400 Marks Total — Group B &amp; Common Group C Scheme)
            </h2>
            <p className="text-xs text-[#4b383d] leading-relaxed">
              Mains determines written merit. Current combined Group B scheme uses two common
              objective MCQ papers (400 marks total), replacing the older separate STI taxation paper:
              <strong> Paper 1 (Marathi &amp; English: 100 Qs, 200 Marks, 60 min)</strong> and{" "}
              <strong>Paper 2 (General Studies &amp; Intelligence Test: 100 Qs, 200 Marks, 60 min)</strong>.
              For expanded 27 Group C cadres, check individual advertisement schemes.
            </p>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-[#faf6f2] border border-[#eadcdf] space-y-2">
                <div className="font-bold text-sm text-[#7a0d27]">
                  Paper 1: Marathi (100M) + English (100M)
                </div>
                <p className="text-xs text-[#4b383d] leading-relaxed">
                  <strong>Marathi (12th Std):</strong> Vocabulary, Synonyms/Antonyms, Grammar, Parts
                  of Speech, Sandhi &amp; Samas, Idioms/Proverbs, Sentence Correction, Comprehension.
                </p>
                <p className="text-xs text-[#4b383d] leading-relaxed">
                  <strong>English (Degree Std):</strong> Tenses, Articles, Prepositions,
                  Conjunctions, Subject-Verb Agreement, Active/Passive Voice, Direct/Indirect
                  Speech, Error Detection, Reading Comprehension.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[#faf6f2] border border-[#eadcdf] space-y-2">
                <div className="font-bold text-sm text-[#7a0d27]">
                  7. Additional Skill / Physical Tests Post-Mains
                </div>
                <ul className="text-xs text-[#4b383d] space-y-1.5">
                  <li>
                    <strong>PSI Physical &amp; Medical:</strong> Prescribed running, physical
                    endurance, height/chest standards &amp; interview rules per notification.
                  </li>
                  <li>
                    <strong>Typing (Clerk-Typist &amp; Tax Assistant):</strong> Commonly Marathi{" "}
                    <strong>30 WPM</strong> &amp; English <strong>40 WPM</strong>.
                  </li>
                  <li>
                    <strong>AMVI &amp; Technical Posts:</strong> Technical qualification, driving
                    licence &amp; practical skill requirements where prescribed.
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-extrabold text-[#1f1216] border-l-4 border-[#7a0d27] pl-3">
              Group B Mains Paper 2 — 10 Core Modules (Includes RTI 2005 &amp; RTS 2015 Acts)
            </h3>
            <div className="grid sm:grid-cols-2 gap-3">
              {MAINS_PAPER_2_MODULES.map((m) => (
                <div
                  key={m.title}
                  className="bg-white rounded-xl border border-[#eadcdf] p-4 space-y-1 shadow-2xs"
                >
                  <div className="font-bold text-xs text-[#7a0d27]">{m.title}</div>
                  <p className="text-xs text-[#4b383d] leading-relaxed">{m.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* HISTORY MODULE (26 Prelims + 29 Mains Chapters) */}
      {show("history") && (
        <section className="space-y-4">
          <MpscHistoryModuleClient isLoggedIn={effectiveLoggedIn} />
        </section>
      )}

      {/* GEOGRAPHY MODULE (40 Prelims + 32 Mains Chapters) */}
      {show("geography") && (
        <section className="space-y-4">
          <MpscGeographyModuleClient isLoggedIn={effectiveLoggedIn} />
        </section>
      )}

      {/* ECONOMY MODULE (44 Prelims + 40 Mains/STI Chapters) */}
      {show("economy") && (
        <section className="space-y-4">
          <MpscEconomyModuleClient isLoggedIn={effectiveLoggedIn} />
        </section>
      )}

      {/* SCIENCE MODULE (56 Chapters: Physics, Chemistry, Botany, Zoology, Hygiene & Tech) */}
      {show("science") && (
        <section className="space-y-4">
          <MpscScienceModuleClient isLoggedIn={effectiveLoggedIn} />
        </section>
      )}

      {/* ENVIRONMENT & ECOLOGY MODULE (49 Chapters) */}
      {show("environment") && (
        <section className="space-y-4">
          <MpscEnvironmentModuleClient isLoggedIn={effectiveLoggedIn} />
        </section>
      )}

      {/* CURRENT AFFAIRS FRAMEWORK (36 Chapters + Note Builder) */}
      {show("current_affairs") && (
        <section className="space-y-4">
          <MpscCurrentAffairsGuideClient isLoggedIn={effectiveLoggedIn} />
        </section>
      )}

      {/* ENGLISH GRAMMAR & LANGUAGE MODULE (26 Chapters) */}
      {show("english") && (
        <section className="space-y-4">
          <MpscEnglishModuleClient isLoggedIn={effectiveLoggedIn} />
        </section>
      )}

      {/* MARATHI GRAMMAR & LANGUAGE MODULE (28 Chapters) */}
      {show("marathi") && (
        <section className="space-y-4">
          <MpscMarathiModuleClient isLoggedIn={effectiveLoggedIn} />
        </section>
      )}

      {/* POLITY & GOVERNANCE MODULE (30 Chapters) */}
      {show("polity") && (
        <section className="space-y-4">
          <MpscPolityModuleClient isLoggedIn={effectiveLoggedIn} />
        </section>
      )}

      {/* MATHS & LOGICAL REASONING MODULE (34 Chapters) */}
      {show("aptitude") && (
        <section className="space-y-4">
          <MpscAptitudeModuleClient isLoggedIn={effectiveLoggedIn} />
        </section>
      )}

      {/* TAB 5: 2026 RECRUITMENT CYCLES, 5-PHASE ROADMAP, TIMETABLE & BOOKS */}
      {show("roadmap") && (
        <section id="cycles" className="space-y-8">
          <div className="space-y-4">
            <h2 className="text-xl font-extrabold text-[#1f1216] border-l-4 border-[#7a0d27] pl-3">
              11. Current Recruitment Cycles (Notification-Specific Status)
            </h2>
            <div className="grid md:grid-cols-2 gap-4">
              {RECRUITMENT_2026_CYCLES.map((c) => (
                <div
                  key={c.group}
                  className="bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-sm space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-sm text-[#1f1216]">{c.group}</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#fef7e5] border border-[#e5b339] text-[#7a0d27] text-[11px] font-bold">
                      {c.badge}
                    </span>
                  </div>
                  <div className="text-xs text-[#4b383d] space-y-1">
                    <div>
                      <strong>Advertisement:</strong> {c.advertisement}
                    </div>
                    <div>
                      <strong>Prelims Date:</strong> {c.prelimsDate}
                    </div>
                    <div>
                      <strong>Mains Status:</strong> {c.mainsStatus}
                    </div>
                    <div>
                      <strong>Posts:</strong> {c.posts}
                    </div>
                    <div className="text-[11px] text-[#6e5a60] pt-1 border-t border-[#f5ebee]">
                      Status checked on {c.checkedDate} — verify revised notices on mpsc.gov.in.
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 5-Phase Prep Roadmap */}
          <div className="bg-white rounded-2xl border border-[#eadcdf] p-6 shadow-sm space-y-4">
            <h2 className="text-xl font-extrabold text-[#1f1216] border-l-4 border-[#7a0d27] pl-3">
              12. Beginner to Advanced Preparation Strategy (5 Phases)
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {PREP_PHASES.map((ph) => (
                <div
                  key={ph.phase}
                  className="rounded-xl bg-[#faf6f2] border border-[#eadcdf] p-4 space-y-2"
                >
                  <div className="font-bold text-xs text-[#7a0d27]">{ph.phase}</div>
                  <div className="text-[11px] font-semibold text-[#1f1216]">{ph.goal}</div>
                  <ul className="space-y-1 text-[11px] text-[#4b383d]">
                    {ph.tasks.map((t) => (
                      <li key={t}>• {t}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            {/* Daily & Weekly Timetables */}
            <div className="grid md:grid-cols-2 gap-4 pt-2">
              <div className="rounded-xl border border-[#eadcdf] p-4 space-y-2">
                <div className="font-bold text-xs text-[#7a0d27] flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" /> Suggested Daily Timetable (6.5 Hours)
                </div>
                <div className="divide-y divide-[#f5ebee] text-xs">
                  {DAILY_TIMETABLE.map((d) => (
                    <div key={d.session} className="py-1.5 flex justify-between">
                      <span className="text-[#1f1216]">{d.session}</span>
                      <span className="font-bold text-[#7a0d27]">{d.duration}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="rounded-xl border border-[#eadcdf] p-4 space-y-2">
                <div className="font-bold text-xs text-[#7a0d27] flex items-center gap-1.5">
                  <ClipboardCheck className="w-3.5 h-3.5" /> Suggested Weekly Timetable
                </div>
                <div className="divide-y divide-[#f5ebee] text-xs">
                  {WEEKLY_TIMETABLE.map((w) => (
                    <div key={w.day} className="py-1.5 flex justify-between">
                      <span className="font-bold text-[#1f1216]">{w.day}</span>
                      <span className="text-[#4b383d]">{w.focus}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Recommended Books */}
          <div className="bg-white rounded-2xl border border-[#eadcdf] p-6 shadow-sm space-y-4">
            <h2 className="text-xl font-extrabold text-[#1f1216] border-l-4 border-[#7a0d27] pl-3">
              13. Recommended Study Books &amp; Official Sources
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {RECOMMENDED_BOOKS.map((b) => (
                <div
                  key={b.title}
                  className="p-3.5 rounded-xl bg-[#faf6f2] border border-[#eadcdf] space-y-1"
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#7a0d27]">
                    <BookOpen className="w-3.5 h-3.5 shrink-0" />
                    {b.title}
                  </div>
                  <div className="text-[11px] font-bold text-[#1f1216]">{b.author}</div>
                  <div className="text-[11px] text-[#5a464c]">{b.scope}</div>
                </div>
              ))}
            </div>
            <div className="text-xs text-[#4b383d] bg-[#fdf2f4] border border-[#e7c5ce] rounded-xl p-3">
              Also pair with: <strong>Maharashtra State Board Textbooks</strong>, Official MPSC
              PYQs, <strong>Maharashtra Government Budget &amp; Economic Survey</strong>, and official
              notifications on <strong>mpsc.gov.in</strong>.
            </div>
          </div>
        </section>
      )}

      {/* TAB 6: 12 FAQS & MYPREPMASTER LEARNING ARCHITECTURE */}
      {show("faqs") && (
        <section className="space-y-8">
          <div className="bg-white rounded-2xl border border-[#eadcdf] p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <HelpCircle className="w-5 h-5 text-[#7a0d27]" />
              <h2 className="text-xl font-extrabold text-[#1f1216]">
                15. Frequently Asked Questions (12 Key Exam Questions)
              </h2>
            </div>
            <div className="grid md:grid-cols-2 gap-3">
              {MPSC_GUIDE_FAQS.map((f, idx) => (
                <div
                  key={f.q}
                  className="p-4 rounded-xl bg-[#faf6f2] border border-[#eadcdf] space-y-1"
                >
                  <div className="text-xs font-bold text-[#7a0d27]">
                    Q{idx + 1}. {f.q}
                  </div>
                  <p className="text-xs text-[#4b383d] leading-relaxed">{f.a}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Learning Centre Navigation + Syllabus Versioning Policy */}
          <div className="bg-white rounded-2xl border border-[#eadcdf] p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-[#7a0d27]" />
              <h2 className="text-lg font-extrabold text-[#1f1216]">
                16. MyPrepMaster Learning Centre &amp; Notification-Based Versioning
              </h2>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {LEARNING_CENTRE_ARCHITECTURE.map((item) => (
                <Link
                  key={item.no}
                  href={effectiveLoggedIn && item.href === "/exams" ? "/exam-guide" : item.href}
                  className="p-3.5 rounded-xl bg-[#faf6f2] border border-[#eadcdf] hover:border-[#7a0d27] hover:bg-[#fdf2f4] transition-colors space-y-1"
                >
                  <div className="text-[11px] font-extrabold text-[#7a0d27]">MODULE {item.no}</div>
                  <div className="text-xs font-bold text-[#1f1216]">{item.title}</div>
                  <div className="text-[11px] text-[#5a464c]">{item.desc}</div>
                </Link>
              ))}
            </div>
            <div className="text-xs text-[#4b383d] p-4 rounded-xl bg-[#faf6f2] border border-[#eadcdf]">
              <strong>Admin Syllabus Versioning Policy:</strong> Every exam scheme &amp; syllabus
              version in MyPrepMaster stores the applicable recruitment year, advertisement number,
              official source URL, effective date, version number, and lifecycle status
              (Draft/Published/Archived) so historical student study plans are preserved cleanly when
              MPSC issues corrigenda.
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
