"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronRight, BookOpen, CheckCircle2, Clock, GitCompare, GraduationCap, Search } from "lucide-react";
import { StudentShell } from "@/components/layout/StudentShell";
import { Badge } from "@/components/ui/Badge";
import { MpscMasterSubjectsDirectory } from "@/components/exams/MpscMasterSubjectsDirectory";
import { useAppStore } from "@/stores/app-store";
import { formatMinutes } from "@/lib/utils/format";
import type { StudentCommandCentrePayload } from "@/services/command-centre.service";

interface SyllabusTopic {
  id: string;
  titleEn: string;
  titleMr: string;
  summaryEn: string;
  summaryMr: string;
  difficulty: string;
  estimatedMinutes: number;
  progressStatus: string;
  revision: { nextDueDate: string; stageIndex: number } | null;
  applicability?: {
    isShared: boolean;
    isUniqueToSinglePost: boolean;
    postCodes: string[];
    examGroups: string[];
  };
}

interface SyllabusChapter {
  id: string;
  titleEn: string;
  titleMr: string;
  totalTopics: number;
  completedTopics: number;
  remainingMinutes: number;
  topics: SyllabusTopic[];
}

interface SyllabusSubject {
  id: string;
  nameEn: string;
  nameMr: string;
  slug: string;
  color: string;
  totalTopics: number;
  completedTopics: number;
  progressPct: number;
  chapters: SyllabusChapter[];
}

interface Version {
  id: string;
  name: string;
  examGroup: string;
  stage: string;
  notificationYear: number;
}

export default function SyllabusPage() {
  const { lang } = useAppStore();
  const [versions, setVersions] = useState<Version[]>([]);
  const [selectedVersion, setSelectedVersion] = useState("");
  const [overlapFilter, setOverlapFilter] = useState<"ALL" | "SHARED" | "UNIQUE">("ALL");
  const [masteryFilter, setMasteryFilter] = useState<"ALL" | "NOT_STARTED" | "IN_PROGRESS" | "NEEDS_REVISION" | "COMPLETED">("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState("");
  const [examGuideMatrix, setExamGuideMatrix] = useState<StudentCommandCentrePayload["examGuideMatrix"]>([]);
  const [subjects, setSubjects] = useState<SyllabusSubject[]>([]);
  const [updateNotice, setUpdateNotice] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [statusNotice, setStatusNotice] = useState("");

  async function refreshSyllabus() {
    const q = selectedVersion ? `?versionId=${selectedVersion}` : "";
    const r = await fetch(`/api/syllabus${q}`);
    if (r.ok) {
      const d = await r.json();
      setVersions(d.syllabusVersions || []);
      setSubjects(d.subjects || []);
      setUpdateNotice(d.syllabusUpdateNotice || null);
    }
  }

  async function updateTopicMastery(topicId: string, nextStatus: string) {
    setStatusNotice("");
    const res = await fetch("/api/progress", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topicId, status: nextStatus, addMinutes: 15 }),
    });
    if (res.ok) {
      setStatusNotice(`Updated topic mastery status to "${nextStatus.replace(/_/g, " ")}" (synced across Today, Plan & Analytics).`);
      refreshSyllabus();
    }
  }

  useEffect(() => {
    const id = window.setTimeout(() => {
      setDebouncedSearchQuery(searchQuery.trim().toLowerCase());
    }, 200);
    return () => window.clearTimeout(id);
  }, [searchQuery]);

  useEffect(() => {
    const q = selectedVersion ? `?versionId=${selectedVersion}` : "";
    Promise.all([
      fetch(`/api/syllabus${q}`).then((r) => r.json()),
      fetch("/api/today").then((r) => (r.ok ? r.json() : null)),
    ]).then(([d, td]) => {
      setVersions(d.syllabusVersions || []);
      setSubjects(d.subjects || []);
      setUpdateNotice(d.syllabusUpdateNotice || null);
      if (td?.commandCentre?.examGuideMatrix) {
        setExamGuideMatrix(td.commandCentre.examGuideMatrix);
      }
      if (d.subjects?.[0]) {
        setExpanded((prev) => ({ [d.subjects[0].id]: true, ...prev }));
      }
    });
  }, [selectedVersion]);

  function matchesOverlap(t: SyllabusTopic) {
    if (overlapFilter === "SHARED" && !t.applicability?.isShared) return false;
    if (overlapFilter === "UNIQUE" && !t.applicability?.isUniqueToSinglePost) return false;
    if (masteryFilter === "NOT_STARTED" && t.progressStatus !== "NOT_STARTED") return false;
    if (masteryFilter === "IN_PROGRESS" && !["IN_PROGRESS", "LEARNING_COMPLETED"].includes(t.progressStatus)) return false;
    if (masteryFilter === "NEEDS_REVISION" && t.progressStatus !== "NEEDS_REVISION") return false;
    if (
      masteryFilter === "COMPLETED" &&
      !["COMPLETED", "PRACTICE_COMPLETED", "REVISED", "MASTERED"].includes(t.progressStatus)
    ) {
      return false;
    }
    if (debouncedSearchQuery) {
      return (
        t.titleEn.toLowerCase().includes(debouncedSearchQuery) ||
        t.titleMr.toLowerCase().includes(debouncedSearchQuery) ||
        t.summaryEn.toLowerCase().includes(debouncedSearchQuery)
      );
    }
    return true;
  }

  return (
    <StudentShell>
      <div className="space-y-6">
        <div className="bg-gradient-to-r from-[#7a0d27] to-[#4c0717] text-white rounded-2xl p-6 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-[#e5b339] text-[#2b1016] text-[10px] font-extrabold uppercase tracking-wider mb-2">
              Unified Multi-Exam Syllabus &bull; All 11 MPSC Subjects
            </div>
            <h1 className="text-2xl font-extrabold">
              {lang === "MR" ? "अभ्यासक्रम एक्सप्लोरर (Syllabus Explorer)" : "MPSC Multi-Exam Topic Graph"}
            </h1>
            <p className="text-xs text-[#f6dce2] mt-1">
              Canonical topics studied once and mapped across Group B &amp; Group C Prelims and Mains.
            </p>
          </div>
          <select
            value={selectedVersion}
            onChange={(e) => setSelectedVersion(e.target.value)}
            className="px-3 py-2 rounded-xl border border-white/25 bg-white text-[#1f1216] text-xs font-bold"
          >
            <option value="">All Published Syllabus Versions</option>
            {versions.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>
        </div>

        {updateNotice && (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-900">
            <div className="flex items-center gap-2 font-medium">
              <GitCompare className="w-4 h-4 text-amber-700" />
              {updateNotice}
            </div>
            <Link
              href="/my-plan"
              className="px-3 py-1.5 rounded-lg bg-amber-700 text-white font-semibold"
            >
              Review Plan Migration
            </Link>
          </div>
        )}

        {/* Clean Quick Links to 11 Subject Modules (avoids back-to-back dark banners) */}
        <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#eadcdf] space-y-3 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-extrabold text-[#7a0d27]">
                Jump Straight to a Subject Module
              </div>
              <div className="text-[11px] text-[#6e5a60]">
                Open notes, chapter checklists, flashcards, and practice sets for any MPSC subject.
              </div>
            </div>
            <Link href="/exam-guide" className="text-xs font-bold text-[#7a0d27] hover:underline">
              Open 11-Subject Guide →
            </Link>
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              { href: "/polity", label: "Polity (30 Ch)" },
              { href: "/history", label: "History (26+29 Ch)" },
              { href: "/geography", label: "Geography (40+32 Ch)" },
              { href: "/economy", label: "Economy (44+40 Ch)" },
              { href: "/science", label: "Science (56 Ch)" },
              { href: "/environment", label: "Environment (49 Ch)" },
              { href: "/aptitude", label: "Maths & Reasoning (34 Ch)" },
              { href: "/current-affairs", label: "Current Affairs (36 Ch)" },
              { href: "/english", label: "English (26 Ch)" },
              { href: "/marathi", label: "Marathi (28 Ch)" },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="px-3 py-1.5 rounded-xl bg-[#faf6f2] hover:bg-[#fdf2f4] border border-[#eadcdf] hover:border-[#7a0d27]/40 text-[#4b232d] text-xs font-bold transition"
              >
                {item.label} →
              </Link>
            ))}
          </div>
        </div>

        {/* Interactive Master 11-Subject Prelims & Mains Blueprint Directory */}
        <MpscMasterSubjectsDirectory compact isLoggedIn />

        {/* Reading vs Mastery Policy Banner */}
        <div className="p-3.5 rounded-2xl bg-[#fdf4f6] border border-[#ebd2d8] text-xs text-[#4b232d] flex flex-wrap items-center justify-between gap-2">
          <span>
            <b>Mastery Tracking Rule:</b> Opening a lesson sets <i>Learning</i>, never <i>Mastered</i>. Progress through Not started → Learning → Learned → Practised → Revised → Mastered.
          </span>
          {statusNotice && <span className="font-bold text-emerald-700">{statusNotice}</span>}
        </div>

        {/* Exam Guide Integration Matrix */}
        {examGuideMatrix.length > 0 && (
          <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-extrabold text-[#1f1216] flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-[#7a0d27]" />
                Exam Guide Integration — Official Pattern, Weightage &amp; Coverage
              </div>
              <Link href="/exam-guide" className="text-xs font-bold text-[#7a0d27] hover:underline">
                Open Full 11-Subject Exam Guide →
              </Link>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
              {examGuideMatrix.slice(0, 4).map((eg) => (
                <div key={eg.subjectId} className="p-3 rounded-xl bg-[#faf6f2] border border-[#eadcdf] space-y-1">
                  <div className="font-extrabold text-[#1f1216] truncate">{eg.subjectName}</div>
                  <div className="text-[11px] text-[#7a0d27] font-semibold">
                    {eg.chaptersCount} Ch &bull; {eg.topicsCount} Topics &bull; {eg.pyqCount} PYQs
                  </div>
                  <div className="text-[11px] text-[#5d4249]">
                    Completion: <b>{eg.completionPct}%</b> &bull; {eg.revisionStatus}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Shared vs Unique + Interactive Search & Mastery Filter */}
        <div className="bg-white rounded-2xl border border-[#eadcdf] p-4 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: "ALL", label: "All Mapped Topics" },
                { id: "SHARED", label: "Shared Across Selected Posts" },
                { id: "UNIQUE", label: "Unique to Single Post" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setOverlapFilter(tab.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold ${
                  overlapFilter === tab.id
                    ? "bg-[#7a0d27] text-white"
                    : "bg-[#faf6f2] border border-[#e3cfd4] text-[#4b232d]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:w-56">
              <Search className="w-3.5 h-3.5 text-[#7a0d27] absolute left-3 top-2.5" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search syllabus topic..."
                className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-[#e3cfd4] text-xs"
              />
            </div>
            <select
              value={masteryFilter}
              onChange={(e) => setMasteryFilter(e.target.value as typeof masteryFilter)}
              className="px-3 py-1.5 rounded-xl border border-[#e3cfd4] bg-white text-xs font-semibold text-[#1f1216]"
            >
              <option value="ALL">All Mastery States</option>
              <option value="NOT_STARTED">Not Started</option>
              <option value="IN_PROGRESS">Learning / In Progress</option>
              <option value="NEEDS_REVISION">Needs Revision</option>
              <option value="COMPLETED">Practised / Mastered</option>
            </select>
          </div>
        </div>

        <div className="space-y-4">
          {subjects.map((sub) => {
            const isOpen = Boolean(expanded[sub.id]);
            const filteredChapters = sub.chapters
              .map((ch) => ({
                ...ch,
                topics: ch.topics.filter(matchesOverlap),
              }))
              .filter((ch) => ch.topics.length > 0);

            if (filteredChapters.length === 0) return null;

            return (
              <div
                key={sub.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"
              >
                <button
                  onClick={() => setExpanded((p) => ({ ...p, [sub.id]: !isOpen }))}
                  className="w-full px-5 py-4 flex items-center justify-between hover:bg-slate-50 text-left"
                >
                  <div className="flex items-center gap-3">
                    {isOpen ? (
                      <ChevronDown className="w-5 h-5 text-slate-500" />
                    ) : (
                      <ChevronRight className="w-5 h-5 text-slate-500" />
                    )}
                    <div
                      className="w-3 h-8 rounded-full"
                      style={{ backgroundColor: sub.color }}
                    />
                    <div>
                      <div className="font-bold text-slate-900 text-sm">
                        {sub.nameEn}{" "}
                        <span className="text-slate-500 font-normal">({sub.nameMr})</span>
                      </div>
                      <div className="text-xs text-slate-500">
                        {sub.completedTopics}/{sub.totalTopics} topics completed • {filteredChapters.length} chapters
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="hidden sm:block w-32 h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${sub.progressPct}%`, backgroundColor: sub.color }}
                      />
                    </div>
                    <Badge tone={sub.progressPct === 100 ? "green" : "blue"}>
                      {sub.progressPct}%
                    </Badge>
                  </div>
                </button>

                {isOpen && (
                  <div className="border-t border-slate-100 px-5 py-4 space-y-4 bg-slate-50/50">
                    {filteredChapters.map((ch) => (
                      <div
                        key={ch.id}
                        className="bg-white rounded-xl border border-slate-200 p-4 space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="text-sm font-bold text-slate-900">
                              {lang === "MR" ? ch.titleMr : ch.titleEn}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {ch.completedTopics}/{ch.totalTopics} topics • Est. remaining:{" "}
                              {formatMinutes(ch.remainingMinutes)}
                            </div>
                          </div>
                          <Badge tone="slate">Chapter</Badge>
                        </div>

                        <div className="space-y-2">
                          {ch.topics.map((topic) => (
                            <div
                              key={topic.id}
                              className="p-3 rounded-xl border border-slate-200 hover:border-blue-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                            >
                              <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  {topic.progressStatus === "COMPLETED" ? (
                                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                                  ) : (
                                    <BookOpen className="w-4 h-4 text-blue-600 shrink-0" />
                                  )}
                                  <Link
                                    href={`/study/${topic.id}`}
                                    className="text-xs font-bold text-slate-900 hover:text-blue-700"
                                  >
                                    {lang === "MR"
                                      ? topic.titleMr
                                      : lang === "EN"
                                      ? topic.titleEn
                                      : `${topic.titleEn} / ${topic.titleMr}`}
                                  </Link>
                                  {topic.applicability?.isShared && (
                                    <Badge tone="blue">Shared</Badge>
                                  )}
                                  {topic.applicability?.postCodes.map((pc) => (
                                    <span
                                      key={pc}
                                      className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-semibold"
                                    >
                                      {pc}
                                    </span>
                                  ))}
                                </div>
                                <p className="text-[11px] text-slate-500 pl-6">
                                  {lang === "MR" ? topic.summaryMr : topic.summaryEn}
                                </p>
                              </div>

                              <div className="flex flex-wrap items-center gap-2 pl-6 sm:pl-0 shrink-0">
                                <span className="text-[11px] text-slate-500 flex items-center gap-1">
                                  <Clock className="w-3 h-3" /> {topic.estimatedMinutes}m
                                </span>
                                <select
                                  aria-label="Topic mastery stage"
                                  value={topic.progressStatus}
                                  onChange={(e) => updateTopicMastery(topic.id, e.target.value)}
                                  className="px-2 py-1 rounded-lg border border-slate-300 bg-white text-[11px] font-semibold text-slate-800"
                                >
                                  <option value="NOT_STARTED">Not started</option>
                                  <option value="IN_PROGRESS">Learning</option>
                                  <option value="LEARNING_COMPLETED">Learned (Needs Practice)</option>
                                  <option value="PRACTICE_COMPLETED">Practised</option>
                                  <option value="REVISED">Revised</option>
                                  <option value="MASTERED">Mastered</option>
                                  <option value="NEEDS_REVISION">Needs Revision</option>
                                </select>
                                <Link
                                  href={`/practice?topicId=${topic.id}`}
                                  className="px-2.5 py-1.5 rounded-lg border border-[#e3cfd4] bg-[#faf6f2] hover:bg-[#fdf2f4] text-[#7a0d27] text-xs font-semibold"
                                >
                                  Practice
                                </Link>
                                <Link
                                  href={`/study/${topic.id}`}
                                  className="px-3 py-1.5 rounded-lg bg-[#7a0d27] hover:bg-[#5e091e] text-white text-xs font-semibold"
                                >
                                  Study
                                </Link>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </StudentShell>
  );
}
