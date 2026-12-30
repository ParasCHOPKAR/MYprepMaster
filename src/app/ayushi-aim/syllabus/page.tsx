"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  FolderPlus,
  Plus,
  Search,
} from "lucide-react";
import { AyushiAimShell } from "@/components/ayushi/AyushiAimShell";
import { AYUSHI_TOPIC_STATUSES } from "@/services/ayushi-aim.service";
import { cn } from "@/lib/utils/format";
import { formatTrackedDurationHuman } from "@/lib/utils/ist-time";
import type {
  AyushiChapter,
  AyushiExam,
  AyushiExamVariant,
  AyushiSubject,
  AyushiTopic,
  AyushiTopicProgress,
  AyushiTopicStatus,
} from "@/types/domain";

interface SyllabusPayload {
  exam: AyushiExam | null;
  variants: AyushiExamVariant[];
  subjects: AyushiSubject[];
  chapters: AyushiChapter[];
  topics: AyushiTopic[];
  topicProgress: AyushiTopicProgress[];
  stats: {
    totalTopics: number;
    completedTopics: number;
    pendingTopics: number;
    completionPct: number;
  };
}

export default function AyushiSyllabusPage() {
  const [exams, setExams] = useState<AyushiExam[]>([]);
  const [variants, setVariants] = useState<AyushiExamVariant[]>([]);
  const [examId, setExamId] = useState("");
  const [variantId, setVariantId] = useState("");
  const [syllabus, setSyllabus] = useState<SyllabusPayload | null>(null);
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  // Quick Custom Addition Form
  const [showAddCustom, setShowAddCustom] = useState(false);
  const [newSubName, setNewSubName] = useState("");
  const [selectedSubForChap, setSelectedSubForChap] = useState("");
  const [newChapName, setNewChapName] = useState("");
  const [selectedChapForTop, setSelectedChapForTop] = useState("");
  const [newTopicName, setNewTopicName] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/ayushi-aim/exams", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d) return;
        setExams(d.exams || []);
        setVariants(d.variants || []);
        const primary =
          d.selectedExams?.find((u: { isPrimary: boolean }) => u.isPrimary) ||
          d.selectedExams?.[0];
        const nextExamId = primary?.examId || d.exams?.[0]?.id || "";
        setExamId(nextExamId);
        setVariantId(primary?.variantId || "");
      });
  }, []);

  const loadSyllabus = useCallback(async () => {
    if (!examId) return;
    const qs = new URLSearchParams({ examId });
    if (variantId) qs.set("variantId", variantId);
    const res = await fetch(`/api/ayushi-aim/syllabus?${qs.toString()}`, {
      cache: "no-store",
    });
    if (res.ok) {
      const payload = (await res.json()) as SyllabusPayload;
      setSyllabus(payload);
    }
  }, [examId, variantId]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadSyllabus();
    }, 0);
    return () => window.clearTimeout(id);
  }, [loadSyllabus]);

  async function updateTopicStatus(topicId: string, status: AyushiTopicStatus) {
    setBusyId(topicId);
    setError("");
    try {
      const res = await fetch("/api/ayushi-aim/syllabus", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update-topic-status", topicId, status }),
      });
      if (!res.ok) {
        const b = await res.json().catch(() => ({}));
        setError(b.error || "Could not update status");
        return;
      }
      await loadSyllabus();
    } finally {
      setBusyId(null);
    }
  }

  async function createCustomItem(
    action: "create-subject" | "create-chapter" | "create-topic",
    payload: Record<string, unknown>
  ) {
    setError("");
    const res = await fetch("/api/ayushi-aim/syllabus", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, ...payload }),
    });
    const d = await res.json();
    if (!res.ok) {
      setError(d.error || "Failed to add item");
      return;
    }
    setNewSubName("");
    setNewChapName("");
    setNewTopicName("");
    await loadSyllabus();
  }

  const progressByTopic = useMemo(() => {
    const map = new Map<string, AyushiTopicProgress>();
    for (const tp of syllabus?.topicProgress || []) {
      map.set(tp.topicId, tp);
    }
    return map;
  }, [syllabus?.topicProgress]);

  const currentExam = exams.find((e) => e.id === examId) || null;
  const examVariants = variants.filter((v) => v.examId === examId);

  return (
    <AyushiAimShell>
      <div className="space-y-5">
        <div className="rounded-2xl bg-white border border-[#eadcdf] p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#1f1216]">
                Exam &amp; Syllabus Progress
              </h1>
              <p className="text-xs sm:text-sm text-[#634f55]">
                Mark explicit mastery states independently from study timer hours. Timer completion never auto-marks a topic as completed.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddCustom((v) => !v)}
              className="inline-flex items-center gap-1.5 bg-[#7a0d27] hover:bg-[#5e091e] text-white font-bold px-3.5 py-2 rounded-xl text-xs"
            >
              <FolderPlus className="w-4 h-4 text-[#e5b339]" />
              {showAddCustom ? "Hide Custom Builder" : "+ Add Custom Subject / Topic"}
            </button>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <label className="space-y-1">
              <span className="text-xs font-bold text-[#523d43]">Examination</span>
              <select
                value={examId}
                onChange={(e) => {
                  const id = e.target.value;
                  setExamId(id);
                  const firstVar = variants.find((v) => v.examId === id);
                  setVariantId(firstVar?.id || "");
                }}
                className="w-full rounded-xl border border-[#dec6cb] px-3 py-2 text-xs font-semibold bg-white"
              >
                {exams.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.code} — {ex.name}
                  </option>
                ))}
              </select>
            </label>

            {currentExam?.hasVariants && examVariants.length > 0 && (
              <label className="space-y-1">
                <span className="text-xs font-bold text-[#523d43]">Recruitment Variant</span>
                <select
                  value={variantId}
                  onChange={(e) => setVariantId(e.target.value)}
                  className="w-full rounded-xl border border-[#dec6cb] px-3 py-2 text-xs font-semibold bg-white"
                >
                  {examVariants.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <label className="space-y-1">
              <span className="text-xs font-bold text-[#523d43]">Search Syllabus</span>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#7a0d27] absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search subjects, chapters, topics..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full rounded-xl border border-[#dec6cb] pl-8 pr-3 py-2 text-xs"
                />
              </div>
            </label>
          </div>

          {syllabus && (
            <div className="pt-3 border-t border-[#f0e4e7] space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                <div className="flex items-center gap-3">
                  <span className="text-[#1f1216]">
                    Topics: {syllabus.stats.completedTopics} Completed / {syllabus.stats.pendingTopics} Pending (Total {syllabus.stats.totalTopics})
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-[#faf6f2] border border-[#e3d2d6] text-[10px] text-[#523d43]">
                    Version: {syllabus.exam?.syllabusVersion || "v1.0"}
                  </span>
                </div>
                <span className="text-[#7a0d27]">{syllabus.stats.completionPct}% Complete</span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-[#f4e9ec] overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#7a0d27] to-emerald-600 transition-all"
                  style={{ width: `${syllabus.stats.completionPct}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-red-800">
            {error}
          </div>
        )}

        {/* Inline Custom Hierarchy Builder */}
        {showAddCustom && syllabus && (
          <div className="rounded-2xl bg-white border border-[#eadcdf] p-4 grid md:grid-cols-3 gap-4 shadow-xs">
            <div className="space-y-2">
              <div className="text-xs font-extrabold text-[#1f1216]">Add Custom Subject</div>
              <input
                type="text"
                placeholder="Subject Name"
                value={newSubName}
                onChange={(e) => setNewSubName(e.target.value)}
                className="w-full rounded-xl border border-[#dec6cb] px-3 py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={() =>
                  createCustomItem("create-subject", {
                    examId,
                    variantId: variantId || null,
                    name: newSubName,
                  })
                }
                className="inline-flex items-center gap-1 bg-[#7a0d27] text-white text-xs font-bold px-3 py-1.5 rounded-xl"
              >
                <Plus className="w-3.5 h-3.5" /> Add Subject
              </button>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-extrabold text-[#1f1216]">Add Custom Chapter</div>
              <select
                value={selectedSubForChap}
                onChange={(e) => setSelectedSubForChap(e.target.value)}
                className="w-full rounded-xl border border-[#dec6cb] px-2.5 py-1.5 text-xs"
              >
                <option value="">-- Select Subject --</option>
                {syllabus.subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Chapter Name"
                value={newChapName}
                onChange={(e) => setNewChapName(e.target.value)}
                className="w-full rounded-xl border border-[#dec6cb] px-3 py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={() =>
                  createCustomItem("create-chapter", {
                    subjectId: selectedSubForChap,
                    name: newChapName,
                  })
                }
                className="inline-flex items-center gap-1 bg-[#7a0d27] text-white text-xs font-bold px-3 py-1.5 rounded-xl"
              >
                <Plus className="w-3.5 h-3.5" /> Add Chapter
              </button>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-extrabold text-[#1f1216]">Add Custom Topic</div>
              <select
                value={selectedChapForTop}
                onChange={(e) => setSelectedChapForTop(e.target.value)}
                className="w-full rounded-xl border border-[#dec6cb] px-2.5 py-1.5 text-xs"
              >
                <option value="">-- Select Chapter --</option>
                {syllabus.chapters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Topic Name"
                value={newTopicName}
                onChange={(e) => setNewTopicName(e.target.value)}
                className="w-full rounded-xl border border-[#dec6cb] px-3 py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={() =>
                  createCustomItem("create-topic", {
                    chapterId: selectedChapForTop,
                    name: newTopicName,
                  })
                }
                className="inline-flex items-center gap-1 bg-[#7a0d27] text-white text-xs font-bold px-3 py-1.5 rounded-xl"
              >
                <Plus className="w-3.5 h-3.5" /> Add Topic
              </button>
            </div>
          </div>
        )}

        {/* Subjects -> Chapters -> Topics */}
        {syllabus && syllabus.subjects.length === 0 ? (
          <div className="rounded-2xl bg-white border border-dashed border-[#d9bbc2] p-8 text-center space-y-2">
            <BookOpen className="w-7 h-7 text-[#7a0d27] mx-auto" />
            <div className="text-sm font-extrabold text-[#1f1216]">
              No syllabus entries added for {currentExam?.code} yet.
            </div>
            <p className="text-xs text-[#6e5a60] max-w-lg mx-auto">
              Authorized admins can import official syllabus topics in Admin Syllabus CMS, or you can click &ldquo;+ Add Custom Subject / Topic&rdquo; above or create custom topics directly in your Daily Timesheet.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {syllabus?.subjects.map((sub) => {
              const subChaps = syllabus.chapters.filter((c) => c.subjectId === sub.id);
              const q = search.trim().toLowerCase();
              const subMatchesSearch = !q || sub.name.toLowerCase().includes(q);

              const matchingChaps = subChaps.filter((ch) => {
                if (subMatchesSearch || ch.name.toLowerCase().includes(q)) return true;
                return syllabus.topics.some(
                  (t) => t.chapterId === ch.id && t.name.toLowerCase().includes(q)
                );
              });

              if (q && matchingChaps.length === 0) return null;

              return (
                <div
                  key={sub.id}
                  className="rounded-2xl bg-white border border-[#eadcdf] p-4 sm:p-5 shadow-xs space-y-3"
                >
                  <div className="flex items-center justify-between border-b border-[#f0e4e7] pb-2.5">
                    <div className="font-extrabold text-base text-[#7a0d27] flex items-center gap-2">
                      <span>{sub.name}</span>
                      {sub.isCustom && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold">
                          Custom
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-semibold text-[#6e5a60]">
                      {subChaps.length} Chapter(s)
                    </span>
                  </div>

                  {matchingChaps.map((ch) => {
                    const chTopics = syllabus.topics.filter(
                      (t) =>
                        t.chapterId === ch.id &&
                        (!q ||
                          subMatchesSearch ||
                          ch.name.toLowerCase().includes(q) ||
                          t.name.toLowerCase().includes(q))
                    );

                    return (
                      <div key={ch.id} className="rounded-xl bg-[#faf6f2] border border-[#efe2e5] p-3 space-y-2">
                        <div className="font-bold text-sm text-[#1f1216]">{ch.name}</div>
                        {chTopics.length === 0 ? (
                          <div className="text-xs text-[#6e5a60]">No topics under this chapter yet.</div>
                        ) : (
                          <div className="space-y-2">
                            {chTopics.map((topic) => {
                              const tp = progressByTopic.get(topic.id);
                              const status: AyushiTopicStatus = tp?.status || "NOT_STARTED";
                              return (
                                <div
                                  key={topic.id}
                                  className="rounded-xl bg-white border border-[#eadcdf] px-3 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                                >
                                  <div className="space-y-0.5 min-w-0">
                                    <div className="flex items-center gap-1.5">
                                      {status === "COMPLETED" && (
                                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                                      )}
                                      <span className="font-bold text-xs sm:text-sm text-[#1f1216]">
                                        {topic.name}
                                      </span>
                                    </div>
                                    <div className="text-[11px] text-[#6e5a60] flex flex-wrap gap-3">
                                      <span>Sessions: {tp?.sessionsCount ?? 0}</span>
                                      <span>
                                        Tracked: {formatTrackedDurationHuman(tp?.totalActualSeconds ?? 0)}
                                      </span>
                                    </div>
                                  </div>

                                  <select
                                    disabled={busyId === topic.id}
                                    value={status}
                                    onChange={(e) =>
                                      updateTopicStatus(topic.id, e.target.value as AyushiTopicStatus)
                                    }
                                    className={cn(
                                      "rounded-xl border px-2.5 py-1.5 text-xs font-bold shrink-0",
                                      status === "COMPLETED"
                                        ? "bg-emerald-50 border-emerald-300 text-emerald-900"
                                        : "bg-white border-[#dec6cb] text-[#1f1216]"
                                    )}
                                  >
                                    {AYUSHI_TOPIC_STATUSES.map((st) => (
                                      <option key={st.value} value={st.value}>
                                        {st.label}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AyushiAimShell>
  );
}
