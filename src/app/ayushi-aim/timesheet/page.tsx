"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  PlusCircle,
  Search,
  Trash2,
} from "lucide-react";
import { AyushiAimShell, type AyushiActiveTimerState } from "@/components/ayushi/AyushiAimShell";
import { AyushiTimerControls } from "@/components/ayushi/AyushiTimerBar";
import { AYUSHI_STUDY_METHODS, AYUSHI_TOPIC_STATUSES } from "@/services/ayushi-aim.service";
import { cn, formatMinutes } from "@/lib/utils/format";
import { getIstClockParts, getIstDateKey } from "@/lib/utils/ist-time";
import type {
  AyushiChapter,
  AyushiExam,
  AyushiExamVariant,
  AyushiStudyMethod,
  AyushiStudyRecord,
  AyushiSubject,
  AyushiTopic,
  AyushiTopicStatus,
  AyushiUserExam,
} from "@/types/domain";

function defaultCurrentHm(): string {
  const p = getIstClockParts();
  return `${String(p.hours24).padStart(2, "0")}:${String(p.minutes).padStart(2, "0")}`;
}

function addMinutesToHm(hm: string, addMin: number): string {
  const [hh, mm] = hm.split(":").map(Number);
  if (Number.isNaN(hh) || Number.isNaN(mm)) return "10:00";
  const total = (hh * 60 + mm + addMin) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

export default function AyushiTimesheetPage() {
  const [studyDate, setStudyDate] = useState(() => getIstDateKey());
  const [exams, setExams] = useState<AyushiExam[]>([]);
  const [variants, setVariants] = useState<AyushiExamVariant[]>([]);
  const [selectedExams, setSelectedExams] = useState<AyushiUserExam[]>([]);

  // Cascading Hierarchy State
  const [examId, setExamId] = useState("");
  const [variantId, setVariantId] = useState<string>("");
  const [subjects, setSubjects] = useState<AyushiSubject[]>([]);
  const [chapters, setChapters] = useState<AyushiChapter[]>([]);
  const [topics, setTopics] = useState<AyushiTopic[]>([]);

  const [subjectId, setSubjectId] = useState("");
  const [customSubjectMode, setCustomSubjectMode] = useState(false);
  const [customSubjectName, setCustomSubjectName] = useState("");

  const [chapterId, setChapterId] = useState("");
  const [customChapterMode, setCustomChapterMode] = useState(false);
  const [customChapterName, setCustomChapterName] = useState("");

  const [topicSearch, setTopicSearch] = useState("");
  const [topicId, setTopicId] = useState("");
  const [customTopicMode, setCustomTopicMode] = useState(false);
  const [customTopicName, setCustomTopicName] = useState("");

  const [plannedStartHm, setPlannedStartHm] = useState(() => defaultCurrentHm());
  const [plannedEndHm, setPlannedEndHm] = useState(() => addMinutesToHm(defaultCurrentHm(), 60));
  const [durationMode, setDurationMode] = useState<"AUTO" | "MANUAL">("AUTO");
  const [manualPlannedMinutes, setManualPlannedMinutes] = useState("60");
  const [studyMethod, setStudyMethod] = useState<AyushiStudyMethod>("CONCEPT_STUDY");
  const [notes, setNotes] = useState("");

  // Records & Live Timer State
  const [records, setRecords] = useState<AyushiStudyRecord[]>([]);
  const [activeTimer, setActiveTimer] = useState<AyushiActiveTimerState | null>(null);
  const [liveSec, setLiveSec] = useState(0);

  // Edit & Delete State
  const [editingRecord, setEditingRecord] = useState<AyushiStudyRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AyushiStudyRecord | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  const loadExamsAndRecords = useCallback(async () => {
    const [exRes, recRes] = await Promise.all([
      fetch("/api/ayushi-aim/exams", { cache: "no-store" }),
      fetch(`/api/ayushi-aim/records?date=${encodeURIComponent(studyDate)}`, { cache: "no-store" }),
    ]);

    if (exRes.ok) {
      const exData = await exRes.json();
      setExams(exData.exams || []);
      setVariants(exData.variants || []);
      setSelectedExams(exData.selectedExams || []);
      if (!examId && (exData.selectedExams?.length || exData.exams?.length)) {
        const primary =
          exData.selectedExams?.find((u: AyushiUserExam) => u.isPrimary) ||
          exData.selectedExams?.[0];
        const initialExamId = primary?.examId || exData.exams?.[0]?.id || "";
        setExamId(initialExamId);
        setVariantId(primary?.variantId || "");
      }
    }

    if (recRes.ok) {
      const recData = await recRes.json();
      setRecords(recData.records || []);
      setActiveTimer(recData.activeTimer || null);
      setLiveSec(recData.activeTimer?.elapsedSeconds ?? 0);
    }
  }, [examId, studyDate]);

  const loadSyllabusHierarchy = useCallback(async () => {
    if (!examId) return;
    const qs = new URLSearchParams({ examId });
    if (variantId) qs.set("variantId", variantId);
    const res = await fetch(`/api/ayushi-aim/syllabus?${qs.toString()}`, { cache: "no-store" });
    if (!res.ok) return;
    const data = await res.json();
    const subs: AyushiSubject[] = data.subjects || [];
    const chaps: AyushiChapter[] = data.chapters || [];
    const tops: AyushiTopic[] = data.topics || [];
    setSubjects(subs);
    setChapters(chaps);
    setTopics(tops);

    if (subs.length === 0) {
      setCustomSubjectMode(true);
      setCustomChapterMode(true);
      setCustomTopicMode(true);
    }
  }, [examId, variantId]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadExamsAndRecords();
    }, 0);
    const onSync = () => void loadExamsAndRecords();
    window.addEventListener("ayushi_timer_sync", onSync);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener("ayushi_timer_sync", onSync);
    };
  }, [loadExamsAndRecords]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadSyllabusHierarchy();
    }, 0);
    return () => window.clearTimeout(id);
  }, [loadSyllabusHierarchy]);

  useEffect(() => {
    const id = window.setInterval(() => {
      if (activeTimer?.log.status === "RUNNING") {
        const base = activeTimer.log.accumulatedSeconds || 0;
        const resumedMs = activeTimer.log.lastResumedAt
          ? Date.parse(activeTimer.log.lastResumedAt)
          : Date.now();
        setLiveSec(base + Math.max(0, Math.floor((Date.now() - resumedMs) / 1000)));
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeTimer]);

  const currentExam = useMemo(() => exams.find((e) => e.id === examId) || null, [exams, examId]);
  const examVariants = useMemo(
    () => variants.filter((v) => v.examId === examId),
    [variants, examId]
  );

  const visibleChapters = useMemo(
    () => chapters.filter((c) => c.subjectId === subjectId),
    [chapters, subjectId]
  );

  const visibleTopics = useMemo(() => {
    const q = topicSearch.trim().toLowerCase();
    return topics.filter(
      (t) =>
        t.chapterId === chapterId &&
        (!q || t.name.toLowerCase().includes(q))
    );
  }, [topics, chapterId, topicSearch]);

  const autoComputedMinutes = useMemo(() => {
    const [sh, sm] = plannedStartHm.split(":").map(Number);
    const [eh, em] = plannedEndHm.split(":").map(Number);
    if ([sh, sm, eh, em].some((n) => Number.isNaN(n))) return 45;
    const s = sh * 60 + sm;
    const e = eh * 60 + em;
    if (s === e) return 0;
    return e > s ? e - s : 1440 - s + e;
  }, [plannedStartHm, plannedEndHm]);

  async function handleSavePlannedRecord(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setFeedback("");

    if (!examId) {
      setError("Select an examination first.");
      return;
    }

    const plannedMinutes =
      durationMode === "MANUAL" ? Number(manualPlannedMinutes) : autoComputedMinutes;

    if (!Number.isFinite(plannedMinutes) || plannedMinutes < 1) {
      setError("Planned duration must be at least 1 minute (ensure start & end time differ).");
      return;
    }

    const payload: Record<string, unknown> = {
      studyDate,
      examId,
      variantId: currentExam?.hasVariants ? variantId || null : null,
      plannedStartHm,
      plannedEndHm,
      plannedMinutes,
      studyMethod,
      notes: notes.trim() || undefined,
      clientRequestToken: `rec_${studyDate}_${examId}_${Date.now()}`,
    };

    if (customSubjectMode || !subjectId) {
      if (customSubjectName.trim().length < 2) {
        setError("Enter a valid subject name or pick an existing subject.");
        return;
      }
      payload.customSubjectName = customSubjectName.trim();
    } else {
      payload.subjectId = subjectId;
    }

    if (customChapterMode || !chapterId) {
      if (customChapterName.trim().length < 2) {
        setError("Enter a valid chapter name or pick an existing chapter.");
        return;
      }
      payload.customChapterName = customChapterName.trim();
    } else {
      payload.chapterId = chapterId;
    }

    if (customTopicMode || !topicId) {
      if (customTopicName.trim().length < 2) {
        setError("Select a syllabus topic or enter a custom topic name.");
        return;
      }
      payload.topicName = customTopicName.trim();
    } else {
      payload.topicId = topicId;
    }

    setBusy(true);
    try {
      const res = await fetch("/api/ayushi-aim/records", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save planned study record");
        return;
      }
      setFeedback("Planned study entry saved! Start the live study timer when you begin.");
      setCustomTopicName("");
      setNotes("");
      await Promise.all([loadExamsAndRecords(), loadSyllabusHierarchy()]);
    } catch {
      setError("Network error while saving study record.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingRecord) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/ayushi-aim/records/${editingRecord.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studyDate: editingRecord.studyDate,
          topicName: editingRecord.topicName,
          plannedStartHm: editingRecord.plannedStartHm,
          plannedEndHm: editingRecord.plannedEndHm,
          plannedMinutes: editingRecord.plannedMinutes,
          studyMethod: editingRecord.studyMethod,
          completionStatus: editingRecord.completionStatus,
          notes: editingRecord.notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Update failed");
        return;
      }
      setEditingRecord(null);
      setFeedback("Study record updated.");
      await loadExamsAndRecords();
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/ayushi-aim/records/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not delete record");
        return;
      }
      setDeleteTarget(null);
      setFeedback("Study record removed.");
      await loadExamsAndRecords();
    } finally {
      setBusy(false);
    }
  }

  return (
    <AyushiAimShell>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#1f1216]">
              Daily Timesheet &amp; Live Study Tracker
            </h1>
            <p className="text-xs sm:text-sm text-[#634f55]">
              Decide your study targets before starting. Create multiple planned entries per day and run your live stopwatch or log manual study hours.
            </p>
          </div>
          {selectedExams.length > 0 && (
            <div className="text-xs font-bold text-[#7a0d27] bg-[#fdf2f4] border border-[#ebd0d6] px-3 py-1.5 rounded-xl">
              {selectedExams.length} Selected Exam(s) Ready
            </div>
          )}
        </div>

        {/* Planned Study Entry Form */}
        <form
          onSubmit={handleSavePlannedRecord}
          className="rounded-2xl bg-white border border-[#eadcdf] p-4 sm:p-6 shadow-xs space-y-4"
        >
          <div className="flex items-center justify-between gap-2 border-b border-[#f0e4e7] pb-3">
            <h2 className="text-base font-extrabold text-[#1f1216] flex items-center gap-2">
              <PlusCircle className="w-4 h-4 text-[#7a0d27]" />
              Plan New Study Session
            </h2>
            <span className="text-[11px] font-semibold text-[#6e5a60]">
              Dates &amp; times follow IST (Asia/Kolkata)
            </span>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {/* 1. Study Date */}
            <label className="space-y-1">
              <span className="text-xs font-bold text-[#523d43]">1. Study Date</span>
              <input
                type="date"
                required
                value={studyDate}
                onChange={(e) => setStudyDate(e.target.value)}
                className="w-full rounded-xl border border-[#dec6cb] px-3 py-2 text-xs sm:text-sm font-semibold bg-[#faf6f2]"
              />
            </label>

            {/* 2. Examination */}
            <label className="space-y-1">
              <span className="text-xs font-bold text-[#523d43]">2. Examination</span>
              <select
                required
                value={examId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setExamId(nextId);
                  const matchedUe = selectedExams.find((u) => u.examId === nextId);
                  const firstVar = variants.find((v) => v.examId === nextId);
                  setVariantId(matchedUe?.variantId || firstVar?.id || "");
                  setSubjectId("");
                  setChapterId("");
                  setTopicId("");
                }}
                className="w-full rounded-xl border border-[#dec6cb] px-3 py-2 text-xs sm:text-sm font-semibold bg-white"
              >
                {exams.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.code} — {ex.name}
                  </option>
                ))}
              </select>
            </label>

            {/* 3. Conditional Recruitment Variant */}
            {currentExam?.hasVariants && examVariants.length > 0 ? (
              <label className="space-y-1">
                <span className="text-xs font-bold text-[#523d43]">3. Recruitment Variant</span>
                <select
                  value={variantId}
                  onChange={(e) => {
                    setVariantId(e.target.value);
                    setSubjectId("");
                    setChapterId("");
                    setTopicId("");
                  }}
                  className="w-full rounded-xl border border-[#dec6cb] px-3 py-2 text-xs sm:text-sm font-semibold bg-white"
                >
                  {examVariants.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <div className="space-y-1">
                <span className="text-xs font-bold text-[#523d43]">3. Variant Scope</span>
                <div className="rounded-xl border border-[#ede2e5] bg-[#faf6f2] px-3 py-2 text-xs text-[#6e5a60]">
                  Standard Common Examination
                </div>
              </div>
            )}

            {/* 4. Subject */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#523d43]">4. Subject</span>
                <button
                  type="button"
                  onClick={() => {
                    setCustomSubjectMode((v) => !v);
                    setSubjectId("");
                  }}
                  className="text-[11px] font-bold text-[#7a0d27] hover:underline"
                >
                  {customSubjectMode && subjects.length > 0 ? "Choose Existing" : "+ Custom Subject"}
                </button>
              </div>
              {customSubjectMode || subjects.length === 0 ? (
                <input
                  type="text"
                  placeholder="Enter Subject (e.g. Medical Surgical Nursing)"
                  value={customSubjectName}
                  onChange={(e) => setCustomSubjectName(e.target.value)}
                  className="w-full rounded-xl border border-[#dec6cb] px-3 py-2 text-xs sm:text-sm"
                />
              ) : (
                <select
                  value={subjectId}
                  onChange={(e) => {
                    setSubjectId(e.target.value);
                    setChapterId("");
                    setTopicId("");
                  }}
                  className="w-full rounded-xl border border-[#dec6cb] px-3 py-2 text-xs sm:text-sm font-semibold bg-white"
                >
                  <option value="">-- Select Subject --</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} {s.isCustom ? "(Custom)" : ""}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* 5. Chapter */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#523d43]">5. Chapter</span>
                <button
                  type="button"
                  onClick={() => {
                    setCustomChapterMode((v) => !v);
                    setChapterId("");
                  }}
                  className="text-[11px] font-bold text-[#7a0d27] hover:underline"
                >
                  {customChapterMode && visibleChapters.length > 0 ? "Choose Existing" : "+ Custom Chapter"}
                </button>
              </div>
              {customChapterMode || visibleChapters.length === 0 ? (
                <input
                  type="text"
                  placeholder="Enter Chapter (e.g. Cardiovascular Care)"
                  value={customChapterName}
                  onChange={(e) => setCustomChapterName(e.target.value)}
                  className="w-full rounded-xl border border-[#dec6cb] px-3 py-2 text-xs sm:text-sm"
                />
              ) : (
                <select
                  value={chapterId}
                  onChange={(e) => {
                    setChapterId(e.target.value);
                    setTopicId("");
                  }}
                  className="w-full rounded-xl border border-[#dec6cb] px-3 py-2 text-xs sm:text-sm font-semibold bg-white"
                >
                  <option value="">-- Select Chapter --</option>
                  {visibleChapters.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} {c.isCustom ? "(Custom)" : ""}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* 6. Topic (searchable or custom) */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#523d43]">6. Topic (Syllabus or Custom)</span>
                <button
                  type="button"
                  onClick={() => {
                    setCustomTopicMode((v) => !v);
                    setTopicId("");
                  }}
                  className="text-[11px] font-bold text-[#7a0d27] hover:underline"
                >
                  {customTopicMode && visibleTopics.length > 0 ? "Pick From Syllabus" : "+ Custom Topic"}
                </button>
              </div>
              {customTopicMode || visibleTopics.length === 0 ? (
                <input
                  type="text"
                  placeholder="Enter exact topic to study..."
                  value={customTopicName}
                  onChange={(e) => setCustomTopicName(e.target.value)}
                  className="w-full rounded-xl border border-[#dec6cb] px-3 py-2 text-xs sm:text-sm"
                />
              ) : (
                <div className="space-y-1.5">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-[#7a0d27] absolute left-2.5 top-2.5" />
                    <input
                      type="text"
                      placeholder="Filter syllabus topics..."
                      value={topicSearch}
                      onChange={(e) => setTopicSearch(e.target.value)}
                      className="w-full rounded-xl border border-[#e7d6da] pl-8 pr-3 py-1.5 text-xs bg-[#faf6f2]"
                    />
                  </div>
                  <select
                    value={topicId}
                    onChange={(e) => setTopicId(e.target.value)}
                    className="w-full rounded-xl border border-[#dec6cb] px-3 py-2 text-xs sm:text-sm font-semibold bg-white"
                  >
                    <option value="">-- Select Syllabus Topic --</option>
                    {visibleTopics.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </div>

          {/* 7-10: Start Time, End/Duration, Method, Notes */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5 pt-2 border-t border-[#f3eaed]">
            <label className="space-y-1">
              <span className="text-xs font-bold text-[#523d43]">7. Planned Start Time</span>
              <input
                type="time"
                value={plannedStartHm}
                onChange={(e) => setPlannedStartHm(e.target.value)}
                className="w-full rounded-xl border border-[#dec6cb] px-3 py-2 text-xs sm:text-sm font-semibold"
              />
            </label>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#523d43]">
                  8. {durationMode === "AUTO" ? "Planned End Time" : "Manual Minutes"}
                </span>
                <button
                  type="button"
                  onClick={() => setDurationMode((m) => (m === "AUTO" ? "MANUAL" : "AUTO"))}
                  className="text-[11px] font-bold text-[#7a0d27] hover:underline"
                >
                  {durationMode === "AUTO" ? "Enter Duration" : "Use End Time"}
                </button>
              </div>
              {durationMode === "AUTO" ? (
                <div className="space-y-1">
                  <input
                    type="time"
                    value={plannedEndHm}
                    onChange={(e) => setPlannedEndHm(e.target.value)}
                    className="w-full rounded-xl border border-[#dec6cb] px-3 py-2 text-xs sm:text-sm font-semibold"
                  />
                  <div className="text-[11px] font-bold text-[#7a0d27]">
                    Auto Duration: {formatMinutes(autoComputedMinutes)}
                  </div>
                </div>
              ) : (
                <input
                  type="number"
                  min={1}
                  max={1440}
                  value={manualPlannedMinutes}
                  onChange={(e) => setManualPlannedMinutes(e.target.value)}
                  className="w-full rounded-xl border border-[#dec6cb] px-3 py-2 text-xs sm:text-sm font-semibold"
                />
              )}
            </div>

            <label className="space-y-1">
              <span className="text-xs font-bold text-[#523d43]">9. Study Method</span>
              <select
                value={studyMethod}
                onChange={(e) => setStudyMethod(e.target.value as AyushiStudyMethod)}
                className="w-full rounded-xl border border-[#dec6cb] px-3 py-2 text-xs sm:text-sm font-semibold bg-white"
              >
                {AYUSHI_STUDY_METHODS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-xs font-bold text-[#523d43]">10. Optional Notes</span>
              <input
                type="text"
                placeholder="Book pages / MCQ set target..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-xl border border-[#dec6cb] px-3 py-2 text-xs sm:text-sm"
              />
            </label>
          </div>

          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-red-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          {feedback && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs font-semibold text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{feedback}</span>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 bg-[#7a0d27] hover:bg-[#5e091e] disabled:opacity-60 text-white font-bold px-5 py-2.5 rounded-xl text-sm shadow-xs"
            >
              <PlusCircle className="w-4 h-4 text-[#e5b339]" />
              {busy ? "Saving Planned Entry..." : "Save Planned Study Record"}
            </button>
          </div>
        </form>

        {/* Daily Timesheet List */}
        <div className="space-y-3">
          <h2 className="text-base sm:text-lg font-extrabold text-[#1f1216]">
            Timesheet Entries for {studyDate} ({records.length})
          </h2>

          {records.length === 0 ? (
            <div className="rounded-2xl bg-white border border-dashed border-[#d9bbc2] p-6 text-center text-xs text-[#6e5a60]">
              No planned entries on {studyDate}. Use the form above to add your first study session.
            </div>
          ) : (
            <div className="space-y-3">
              {records.map((rec) => (
                <div
                  key={rec.id}
                  className={cn(
                    "rounded-2xl bg-white border p-4 sm:p-5 shadow-xs space-y-3",
                    activeTimer?.record.id === rec.id
                      ? "border-emerald-400 ring-1 ring-emerald-200"
                      : "border-[#eadcdf]"
                  )}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded-md bg-[#7a0d27] text-[#e5b339] text-[10px] font-extrabold">
                          {rec.examName}
                        </span>
                        {rec.variantName && (
                          <span className="text-[11px] font-semibold text-[#6e5a60]">
                            ({rec.variantName})
                          </span>
                        )}
                        <span className="text-xs font-bold text-[#7a0d27]">{rec.subjectName}</span>
                        <span className="text-xs text-[#6e5a60]">→ {rec.chapterName}</span>
                        {rec.isCustomTopic && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold">
                            Custom Topic
                          </span>
                        )}
                      </div>
                      <div className="text-base font-extrabold text-[#1f1216]">{rec.topicName}</div>
                      <div className="text-xs text-[#6e5a60] flex flex-wrap gap-3">
                        <span>
                          Planned: <strong>{formatMinutes(rec.plannedMinutes)}</strong>
                          {rec.plannedStartHm && rec.plannedEndHm
                            ? ` (${rec.plannedStartHm}–${rec.plannedEndHm})`
                            : ""}
                        </span>
                        <span>Method: {rec.studyMethod.replace("_", " ")}</span>
                        <span>Status: {rec.completionStatus.replace("_", " ")}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditingRecord(rec)}
                        className="p-2 rounded-xl border border-[#e3cfd4] hover:bg-[#faf6f2] text-[#7a0d27]"
                        title="Edit record"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(rec)}
                        className="p-2 rounded-xl border border-[#e3cfd4] hover:bg-red-50 text-red-700"
                        title="Delete record"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {rec.notes && (
                    <p className="text-xs text-[#543d43] bg-[#faf6f2] rounded-xl px-3 py-2 border border-[#efe2e5]">
                      {rec.notes}
                    </p>
                  )}

                  <AyushiTimerControls
                    record={rec}
                    activeTimer={activeTimer}
                    liveSeconds={liveSec}
                    onMutated={loadExamsAndRecords}
                    onError={(msg) => setError(msg)}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Edit Modal */}
      {editingRecord && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEdit}
            className="bg-white rounded-2xl border border-[#eadcdf] max-w-md w-full p-5 space-y-3.5 shadow-xl"
          >
            <h3 className="text-base font-extrabold text-[#1f1216]">Edit Planned Study Record</h3>
            <label className="block space-y-1">
              <span className="text-xs font-bold text-[#523d43]">Topic Name</span>
              <input
                type="text"
                required
                value={editingRecord.topicName}
                onChange={(e) =>
                  setEditingRecord({ ...editingRecord, topicName: e.target.value })
                }
                className="w-full rounded-xl border border-[#dec6cb] px-3 py-2 text-xs font-semibold"
              />
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <label className="space-y-1">
                <span className="text-xs font-bold text-[#523d43]">Planned Minutes</span>
                <input
                  type="number"
                  min={1}
                  max={1440}
                  value={editingRecord.plannedMinutes}
                  onChange={(e) =>
                    setEditingRecord({
                      ...editingRecord,
                      plannedMinutes: Number(e.target.value) || 15,
                    })
                  }
                  className="w-full rounded-xl border border-[#dec6cb] px-3 py-2 text-xs font-semibold"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-bold text-[#523d43]">Topic Status</span>
                <select
                  value={editingRecord.completionStatus}
                  onChange={(e) =>
                    setEditingRecord({
                      ...editingRecord,
                      completionStatus: e.target.value as Exclude<AyushiTopicStatus, "NOT_STARTED">,
                    })
                  }
                  className="w-full rounded-xl border border-[#dec6cb] px-3 py-2 text-xs font-semibold"
                >
                  {AYUSHI_TOPIC_STATUSES.filter((s) => s.value !== "NOT_STARTED").map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label className="block space-y-1">
              <span className="text-xs font-bold text-[#523d43]">Notes</span>
              <input
                type="text"
                value={editingRecord.notes || ""}
                onChange={(e) =>
                  setEditingRecord({ ...editingRecord, notes: e.target.value })
                }
                className="w-full rounded-xl border border-[#dec6cb] px-3 py-2 text-xs"
              />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingRecord(null)}
                className="px-3.5 py-2 rounded-xl border border-[#dec6cb] text-xs font-bold text-[#523d43]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 rounded-xl bg-[#7a0d27] text-white text-xs font-bold"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#eadcdf] max-w-sm w-full p-5 space-y-3 shadow-xl">
            <h3 className="text-base font-extrabold text-[#1f1216]">Delete Study Record?</h3>
            <p className="text-xs text-[#634f55]">
              Are you sure you want to delete <strong>{deleteTarget.topicName}</strong> ({deleteTarget.studyDate})? Its linked session logs will also be removed.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-3.5 py-2 rounded-xl border border-[#dec6cb] text-xs font-bold text-[#523d43]"
              >
                Keep Record
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </AyushiAimShell>
  );
}
