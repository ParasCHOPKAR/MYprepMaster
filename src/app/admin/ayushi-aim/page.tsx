"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BookOpen, CheckCircle2, Eye, FileUp, Plus, ShieldCheck, Sparkles, ToggleLeft, ToggleRight, Trash2 } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { normalizeModuleAccess } from "@/lib/permissions/entitlements";
import type {
  AyushiChapter,
  AyushiExam,
  AyushiExamVariant,
  AyushiSubject,
  AyushiTopic,
  ModuleAccess,
} from "@/types/domain";

interface AyushiAdminUserItem {
  id: string;
  fullName: string;
  email: string;
  moduleAccess?: ModuleAccess;
  ayushiSelectedExams?: string[];
  ayushiRecordsCount?: number;
  ayushiHoursLogged?: number;
  ayushiCompletedTopicsCount?: number;
}

interface AdminAyushiCatalog {
  exams: AyushiExam[];
  variants: AyushiExamVariant[];
  subjects: AyushiSubject[];
  chapters: AyushiChapter[];
  topics: AyushiTopic[];
}

export default function AdminAyushiAimPage() {
  const [catalog, setCatalog] = useState<AdminAyushiCatalog | null>(null);
  const [ayushiUsers, setAyushiUsers] = useState<AyushiAdminUserItem[]>([]);
  const [selectedExamId, setSelectedExamId] = useState("ayex_norcet");
  const [selectedVariantId, setSelectedVariantId] = useState("");
  const [selectedSubjectId, setSelectedSubjectId] = useState("");
  const [selectedChapterId, setSelectedChapterId] = useState("");

  // Exam & Version Form
  const [newExamCode, setNewExamCode] = useState("");
  const [newExamName, setNewExamName] = useState("");
  const [newExamHasVariants, setNewExamHasVariants] = useState(false);
  const [versionInput, setVersionInput] = useState("");

  // Variant Form
  const [varCode, setVarCode] = useState("");
  const [varName, setVarName] = useState("");

  // Subject/Chapter/Topic Forms
  const [subjectName, setSubjectName] = useState("");
  const [chapterName, setChapterName] = useState("");
  const [topicName, setTopicName] = useState("");

  // Bulk Syllabus Importer (CSV or JSON)
  const [importText, setImportText] = useState("");
  const [importVersion, setImportVersion] = useState("v1.0-official");
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const loadCatalog = useCallback(async () => {
    const [catRes, usersRes] = await Promise.all([
      fetch("/api/admin/ayushi-aim", { cache: "no-store" }),
      fetch("/api/admin/users", { cache: "no-store" }),
    ]);
    if (catRes.ok) {
      const data = (await catRes.json()) as AdminAyushiCatalog;
      setCatalog(data);
      const activeExam = data.exams.find((e) => e.id === selectedExamId) || data.exams[0];
      if (activeExam) {
        setSelectedExamId(activeExam.id);
        setVersionInput(activeExam.syllabusVersion || "v1.0");
      }
    }
    if (usersRes.ok) {
      const uData = await usersRes.json();
      const allUsers = (uData?.users || []) as AyushiAdminUserItem[];
      setAyushiUsers(
        allUsers.filter(
          (u) => normalizeModuleAccess(u) !== "MPSC_ONLY" || (u.ayushiRecordsCount ?? 0) > 0
        )
      );
    }
  }, [selectedExamId]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadCatalog();
    }, 0);
    return () => window.clearTimeout(id);
  }, [loadCatalog]);

  async function postAdmin(payload: Record<string, unknown>, okMessage: string) {
    setBusy(true);
    setErrorMsg("");
    setStatusMsg("");
    try {
      const res = await fetch("/api/admin/ayushi-aim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Admin operation failed");
        return false;
      }
      if (data.catalog) setCatalog(data.catalog);
      setStatusMsg(okMessage);
      return true;
    } catch {
      setErrorMsg("Network error performing admin operation");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function handleImportSyllabus(e: React.FormEvent) {
    e.preventDefault();
    const raw = importText.trim();
    if (!raw) {
      setErrorMsg("Paste verified CSV lines or JSON array first.");
      return;
    }
    let items: Array<{
      examCode: string;
      variantCode?: string;
      subjectName: string;
      chapterName: string;
      topicName: string;
      difficulty?: "EASY" | "MEDIUM" | "HARD";
    }> = [];

    try {
      if (raw.startsWith("[")) {
        items = JSON.parse(raw);
      } else {
        // Parse CSV lines: examCode,variantCode,subjectName,chapterName,topicName[,difficulty]
        items = raw
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter((l) => l && !l.toLowerCase().startsWith("examcode"))
          .map((line) => {
            const cols = line.split(",").map((c) => c.trim());
            const difficulty: "EASY" | "MEDIUM" | "HARD" =
              cols[5] === "EASY" ? "EASY" : cols[5] === "HARD" ? "HARD" : "MEDIUM";
            return {
              examCode: cols[0] || "",
              variantCode: cols[1] || undefined,
              subjectName: cols[2] || "",
              chapterName: cols[3] || "",
              topicName: cols[4] || "",
              difficulty,
            };
          })
          .filter((row) => row.examCode && row.subjectName && row.chapterName && row.topicName);
      }
    } catch {
      setErrorMsg("Invalid JSON/CSV format. Use JSON array or CSV: examCode,variantCode,subject,chapter,topic");
      return;
    }

    if (items.length === 0) {
      setErrorMsg("No valid rows found in import input.");
      return;
    }

    const ok = await postAdmin(
      { action: "import-syllabus", syllabusVersion: importVersion, items },
      `Verified syllabus imported (${items.length} row(s) processed).`
    );
    if (ok) setImportText("");
  }

  const examVariants = useMemo(
    () => (catalog?.variants || []).filter((v) => v.examId === selectedExamId),
    [catalog?.variants, selectedExamId]
  );

  const examSubjects = useMemo(
    () => (catalog?.subjects || []).filter((s) => s.examId === selectedExamId),
    [catalog?.subjects, selectedExamId]
  );

  const subChapters = useMemo(
    () => (catalog?.chapters || []).filter((c) => c.subjectId === selectedSubjectId),
    [catalog?.chapters, selectedSubjectId]
  );

  const chapTopics = useMemo(
    () => (catalog?.topics || []).filter((t) => t.chapterId === selectedChapterId),
    [catalog?.topics, selectedChapterId]
  );

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="rounded-2xl bg-white border border-[#eadcdf] p-5 shadow-xs flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#1f1216]">
              Ayushi Aim — Exams &amp; Verified Syllabus CMS
            </h1>
            <p className="text-xs sm:text-sm text-[#634f55]">
              Manage NORCET, CHO, RRB, CRPF, ESIC recruitment variants, official verified syllabus hierarchy (Exam → Variant → Subject → Chapter → Topic), activation state, and syllabus version tags.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <Link
              href="/admin/student-dashboard?tab=AYUSHI"
              className="inline-flex items-center gap-1.5 bg-[#e5b339] hover:bg-[#d49a24] text-[#2b1016] text-xs font-extrabold px-4 py-2 rounded-xl"
            >
              <Eye className="w-4 h-4" />
              Inspect Ayushi User Dashboards
            </Link>
            <Link
              href="/admin/users"
              className="inline-flex items-center gap-1.5 bg-[#7a0d27] hover:bg-[#5e091e] text-white text-xs font-bold px-4 py-2 rounded-xl"
            >
              <ShieldCheck className="w-4 h-4 text-[#e5b339]" />
              Manage User Module Access →
            </Link>
          </div>
        </div>

        {/* Ayushi Aim Active Users & One-Click Dashboard Access */}
        <div className="rounded-2xl bg-white border border-[#eadcdf] p-4 sm:p-5 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold text-[#1f1216] flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#7a0d27]" />
                Ayushi Aim Users &amp; Live Dashboards ({ayushiUsers.length})
              </h2>
              <p className="text-[11px] text-[#634f55]">
                Open any Ayushi Aim student&apos;s complete Daily Dashboard, Timesheet, Exam &amp; Syllabus Progress, Study History Excel Sheet, and Analytics.
              </p>
            </div>
          </div>
          {ayushiUsers.length === 0 ? (
            <p className="text-xs text-[#6e5a60]">
              No users currently have Ayushi Aim module enabled. Use <strong>Manage User Module Access</strong> to grant{" "}
              <strong>Ayushi Aim Only</strong> or <strong>Both Modules</strong> to a user.
            </p>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
              {ayushiUsers.map((au) => (
                <div
                  key={au.id}
                  className="p-3 rounded-xl bg-[#faf6f2] border border-[#eadcdf] flex items-center justify-between gap-2.5"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="font-bold text-[#1f1216] truncate">{au.fullName}</div>
                    <div className="text-[11px] text-[#6e5a60] truncate">{au.email}</div>
                    <div className="text-[11px] text-[#4b383d]">
                      <b>{au.ayushiHoursLogged ?? 0}h</b> &bull; {au.ayushiRecordsCount ?? 0} rec &bull;{" "}
                      {au.ayushiSelectedExams?.length ? au.ayushiSelectedExams.join(", ") : "No exam set"}
                    </div>
                  </div>
                  <Link
                    href={`/admin/student-dashboard?userId=${encodeURIComponent(au.id)}&tab=AYUSHI`}
                    className="px-3 py-1.5 rounded-lg bg-[#7a0d27] hover:bg-[#5e091e] text-white font-bold inline-flex items-center gap-1 shrink-0 text-[11px]"
                  >
                    <Eye className="w-3.5 h-3.5 text-[#e5b339]" /> Open
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

        {errorMsg && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-xs font-semibold text-red-800">
            {errorMsg}
          </div>
        )}
        {statusMsg && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-semibold text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{statusMsg}</span>
          </div>
        )}

        {/* Exam Manager & Syllabus Version */}
        <div className="grid lg:grid-cols-2 gap-5">
          <div className="rounded-2xl bg-white border border-[#eadcdf] p-5 shadow-xs space-y-4">
            <h2 className="text-base font-extrabold text-[#1f1216]">
              1. Manage Exams &amp; Syllabus Versions
            </h2>
            <div className="space-y-2">
              {catalog?.exams.map((ex) => (
                <div
                  key={ex.id}
                  onClick={() => {
                    setSelectedExamId(ex.id);
                    setVersionInput(ex.syllabusVersion);
                    setSelectedVariantId("");
                    setSelectedSubjectId("");
                    setSelectedChapterId("");
                  }}
                  className={`p-3 rounded-xl border cursor-pointer flex items-center justify-between gap-2 ${
                    selectedExamId === ex.id
                      ? "bg-[#fdf2f4] border-[#7a0d27]"
                      : "bg-[#faf6f2] border-[#efe2e5]"
                  }`}
                >
                  <div>
                    <div className="font-extrabold text-xs text-[#1f1216]">
                      {ex.code} — {ex.name}
                    </div>
                    <div className="text-[11px] text-[#6e5a60]">
                      Version: <strong>{ex.syllabusVersion}</strong> • Variants:{" "}
                      {ex.hasVariants ? "Enabled" : "Common"}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      postAdmin(
                        {
                          action: "toggle-active",
                          entityType: "EXAM",
                          id: ex.id,
                          isActive: !ex.isActive,
                        },
                        `${ex.code} status updated`
                      );
                    }}
                    className="text-xs font-bold inline-flex items-center gap-1 text-[#7a0d27]"
                  >
                    {ex.isActive ? (
                      <ToggleRight className="w-5 h-5 text-emerald-600" />
                    ) : (
                      <ToggleLeft className="w-5 h-5 text-slate-400" />
                    )}
                    {ex.isActive ? "Active" : "Inactive"}
                  </button>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-[#f0e4e7] flex flex-wrap gap-2">
              <input
                type="text"
                placeholder="Update syllabus version"
                value={versionInput}
                onChange={(e) => setVersionInput(e.target.value)}
                className="flex-1 rounded-xl border border-[#dec6cb] px-3 py-1.5 text-xs"
              />
              <button
                type="button"
                disabled={busy || !versionInput.trim()}
                onClick={() =>
                  postAdmin(
                    {
                      action: "update-version",
                      examId: selectedExamId,
                      syllabusVersion: versionInput,
                    },
                    "Syllabus version updated"
                  )
                }
                className="bg-[#7a0d27] text-white text-xs font-bold px-3.5 py-1.5 rounded-xl"
              >
                Update Version
              </button>
            </div>

            <div className="pt-3 border-t border-[#f0e4e7] space-y-2">
              <div className="text-xs font-bold text-[#523d43]">Add New Examination</div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Code (e.g. DSSSB)"
                  value={newExamCode}
                  onChange={(e) => setNewExamCode(e.target.value)}
                  className="rounded-xl border border-[#dec6cb] px-3 py-1.5 text-xs"
                />
                <input
                  type="text"
                  placeholder="Full Exam Name"
                  value={newExamName}
                  onChange={(e) => setNewExamName(e.target.value)}
                  className="rounded-xl border border-[#dec6cb] px-3 py-1.5 text-xs"
                />
              </div>
              <div className="flex items-center justify-between">
                <label className="inline-flex items-center gap-1.5 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={newExamHasVariants}
                    onChange={(e) => setNewExamHasVariants(e.target.checked)}
                  />
                  Supports Recruitment Variants
                </label>
                <button
                  type="button"
                  disabled={busy || !newExamCode.trim() || !newExamName.trim()}
                  onClick={async () => {
                    const ok = await postAdmin(
                      {
                        action: "upsert-exam",
                        code: newExamCode,
                        name: newExamName,
                        hasVariants: newExamHasVariants,
                      },
                      "Examination added"
                    );
                    if (ok) {
                      setNewExamCode("");
                      setNewExamName("");
                    }
                  }}
                  className="inline-flex items-center gap-1 bg-[#7a0d27] text-white text-xs font-bold px-3 py-1.5 rounded-xl"
                >
                  <Plus className="w-3.5 h-3.5" /> Create Exam
                </button>
              </div>
            </div>
          </div>

          {/* 2. Variants & Syllabus Importer */}
          <div className="space-y-5">
            <div className="rounded-2xl bg-white border border-[#eadcdf] p-5 shadow-xs space-y-3">
              <h2 className="text-base font-extrabold text-[#1f1216]">
                2. Recruitment Variants for Selected Exam
              </h2>
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {examVariants.length === 0 ? (
                  <div className="text-xs text-[#6e5a60]">No variants configured under this exam.</div>
                ) : (
                  examVariants.map((v) => (
                    <div
                      key={v.id}
                      className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#faf6f2] border border-[#efe2e5] text-xs"
                    >
                      <span className="font-bold">
                        {v.code} — {v.name}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          postAdmin(
                            {
                              action: "toggle-active",
                              entityType: "VARIANT",
                              id: v.id,
                              isActive: !v.isActive,
                            },
                            "Variant state updated"
                          )
                        }
                        className="text-[11px] font-bold text-[#7a0d27]"
                      >
                        {v.isActive ? "Active" : "Inactive"}
                      </button>
                    </div>
                  ))
                )}
              </div>
              <div className="grid grid-cols-2 gap-2 pt-2">
                <input
                  type="text"
                  placeholder="Variant Code"
                  value={varCode}
                  onChange={(e) => setVarCode(e.target.value)}
                  className="rounded-xl border border-[#dec6cb] px-3 py-1.5 text-xs"
                />
                <input
                  type="text"
                  placeholder="Recruitment Post Name"
                  value={varName}
                  onChange={(e) => setVarName(e.target.value)}
                  className="rounded-xl border border-[#dec6cb] px-3 py-1.5 text-xs"
                />
              </div>
              <button
                type="button"
                disabled={busy || !varCode.trim() || !varName.trim()}
                onClick={async () => {
                  const ok = await postAdmin(
                    {
                      action: "upsert-variant",
                      examId: selectedExamId,
                      code: varCode,
                      name: varName,
                    },
                    "Recruitment variant added"
                  );
                  if (ok) {
                    setVarCode("");
                    setVarName("");
                  }
                }}
                className="inline-flex items-center gap-1 bg-[#7a0d27] text-white text-xs font-bold px-3 py-1.5 rounded-xl"
              >
                <Plus className="w-3.5 h-3.5" /> Add Variant
              </button>
            </div>

            <form
              onSubmit={handleImportSyllabus}
              className="rounded-2xl bg-white border border-[#eadcdf] p-5 shadow-xs space-y-3"
            >
              <h2 className="text-base font-extrabold text-[#1f1216] flex items-center gap-2">
                <FileUp className="w-4 h-4 text-[#7a0d27]" />
                Bulk Verified Syllabus Import (CSV or JSON)
              </h2>
              <p className="text-[11px] text-[#6e5a60]">
                Paste verified official rows as CSV lines (`examCode,variantCode,subjectName,chapterName,topicName`) or a JSON array. Leave variantCode blank for common exams.
              </p>
              <textarea
                rows={4}
                placeholder="NORCET,,Anatomy & Physiology,Cardiovascular System,Cardiac Cycle & Conduction"
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                className="w-full rounded-xl border border-[#dec6cb] p-2.5 text-xs font-mono"
              />
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={importVersion}
                  onChange={(e) => setImportVersion(e.target.value)}
                  placeholder="Syllabus Version Tag"
                  className="rounded-xl border border-[#dec6cb] px-3 py-1.5 text-xs flex-1"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="bg-[#7a0d27] text-white text-xs font-bold px-4 py-2 rounded-xl"
                >
                  Import Verified Syllabus
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* 3. Hierarchy Builder: Subject -> Chapter -> Topic */}
        <div className="rounded-2xl bg-white border border-[#eadcdf] p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-extrabold text-[#1f1216] flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#7a0d27]" />
              3. Syllabus Tree Editor (Subjects → Chapters → Topics)
            </h2>
            {examVariants.length > 0 && (
              <select
                value={selectedVariantId}
                onChange={(e) => setSelectedVariantId(e.target.value)}
                className="rounded-xl border border-[#dec6cb] px-3 py-1.5 text-xs font-semibold"
              >
                <option value="">All / Shared Across Variants</option>
                {examVariants.map((v) => (
                  <option key={v.id} value={v.id}>
                    Scope to Variant: {v.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            {/* Subjects Column */}
            <div className="rounded-xl bg-[#faf6f2] border border-[#efe2e5] p-3.5 space-y-2.5">
              <div className="text-xs font-extrabold text-[#7a0d27]">Subjects ({examSubjects.length})</div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  placeholder="New Subject"
                  value={subjectName}
                  onChange={(e) => setSubjectName(e.target.value)}
                  className="flex-1 rounded-lg border border-[#dec6cb] px-2.5 py-1.5 text-xs bg-white"
                />
                <button
                  type="button"
                  onClick={async () => {
                    if (!subjectName.trim()) return;
                    const ok = await postAdmin(
                      {
                        action: "upsert-subject",
                        examId: selectedExamId,
                        variantId: selectedVariantId || null,
                        name: subjectName,
                      },
                      "Subject created"
                    );
                    if (ok) setSubjectName("");
                  }}
                  className="bg-[#7a0d27] text-white text-xs font-bold px-2.5 rounded-lg"
                >
                  Add
                </button>
              </div>
              <div className="space-y-1.5 max-h-60 overflow-y-auto">
                {examSubjects.map((s) => (
                  <div
                    key={s.id}
                    onClick={() => {
                      setSelectedSubjectId(s.id);
                      setSelectedChapterId("");
                    }}
                    className={`p-2 rounded-lg border text-xs flex items-center justify-between cursor-pointer ${
                      selectedSubjectId === s.id
                        ? "bg-white border-[#7a0d27] font-bold"
                        : "bg-white/60 border-[#e7d6da]"
                    }`}
                  >
                    <span className="truncate">{s.name}</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        postAdmin(
                          { action: "delete-entity", entityType: "SUBJECT", id: s.id },
                          "Subject deleted"
                        );
                      }}
                      className="text-red-600 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Chapters Column */}
            <div className="rounded-xl bg-[#faf6f2] border border-[#efe2e5] p-3.5 space-y-2.5">
              <div className="text-xs font-extrabold text-[#7a0d27]">Chapters ({subChapters.length})</div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  placeholder={selectedSubjectId ? "New Chapter" : "Select Subject first"}
                  disabled={!selectedSubjectId}
                  value={chapterName}
                  onChange={(e) => setChapterName(e.target.value)}
                  className="flex-1 rounded-lg border border-[#dec6cb] px-2.5 py-1.5 text-xs bg-white disabled:opacity-60"
                />
                <button
                  type="button"
                  disabled={!selectedSubjectId}
                  onClick={async () => {
                    if (!chapterName.trim() || !selectedSubjectId) return;
                    const ok = await postAdmin(
                      {
                        action: "upsert-chapter",
                        subjectId: selectedSubjectId,
                        name: chapterName,
                      },
                      "Chapter created"
                    );
                    if (ok) setChapterName("");
                  }}
                  className="bg-[#7a0d27] text-white text-xs font-bold px-2.5 rounded-lg disabled:opacity-50"
                >
                  Add
                </button>
              </div>
              <div className="space-y-1.5 max-h-60 overflow-y-auto">
                {subChapters.map((c) => (
                  <div
                    key={c.id}
                    onClick={() => setSelectedChapterId(c.id)}
                    className={`p-2 rounded-lg border text-xs flex items-center justify-between cursor-pointer ${
                      selectedChapterId === c.id
                        ? "bg-white border-[#7a0d27] font-bold"
                        : "bg-white/60 border-[#e7d6da]"
                    }`}
                  >
                    <span className="truncate">{c.name}</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        postAdmin(
                          { action: "delete-entity", entityType: "CHAPTER", id: c.id },
                          "Chapter deleted"
                        );
                      }}
                      className="text-red-600 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Topics Column */}
            <div className="rounded-xl bg-[#faf6f2] border border-[#efe2e5] p-3.5 space-y-2.5">
              <div className="text-xs font-extrabold text-[#7a0d27]">Topics ({chapTopics.length})</div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  placeholder={selectedChapterId ? "New Topic" : "Select Chapter first"}
                  disabled={!selectedChapterId}
                  value={topicName}
                  onChange={(e) => setTopicName(e.target.value)}
                  className="flex-1 rounded-lg border border-[#dec6cb] px-2.5 py-1.5 text-xs bg-white disabled:opacity-60"
                />
                <button
                  type="button"
                  disabled={!selectedChapterId}
                  onClick={async () => {
                    if (!topicName.trim() || !selectedChapterId) return;
                    const ok = await postAdmin(
                      {
                        action: "upsert-topic",
                        chapterId: selectedChapterId,
                        name: topicName,
                      },
                      "Topic created"
                    );
                    if (ok) setTopicName("");
                  }}
                  className="bg-[#7a0d27] text-white text-xs font-bold px-2.5 rounded-lg disabled:opacity-50"
                >
                  Add
                </button>
              </div>
              <div className="space-y-1.5 max-h-60 overflow-y-auto">
                {chapTopics.map((t) => (
                  <div
                    key={t.id}
                    className="p-2 rounded-lg border bg-white/80 border-[#e7d6da] text-xs flex items-center justify-between"
                  >
                    <span className="truncate">{t.name}</span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          postAdmin(
                            {
                              action: "toggle-active",
                              entityType: "TOPIC",
                              id: t.id,
                              isActive: !t.isActive,
                            },
                            "Topic active state updated"
                          )
                        }
                        className="text-[10px] font-bold text-[#7a0d27]"
                      >
                        {t.isActive ? "On" : "Off"}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          postAdmin(
                            { action: "delete-entity", entityType: "TOPIC", id: t.id },
                            "Topic deleted"
                          )
                        }
                        className="text-red-600 p-0.5"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
