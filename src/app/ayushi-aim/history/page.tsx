"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Edit3, History, Trash2 } from "lucide-react";
import { AyushiAimShell } from "@/components/ayushi/AyushiAimShell";
import { AyushiHistoryExcelSheet } from "@/components/ayushi/AyushiHistoryExcelSheet";
import { AYUSHI_TOPIC_STATUSES } from "@/services/ayushi-aim.service";
import type { AyushiHistoryRangeMode } from "@/services/ayushi-aim-analytics.service";
import { cn, formatMinutes } from "@/lib/utils/format";
import { formatIstTimeFromIso, formatTrackedDurationHuman, getIstDateKey } from "@/lib/utils/ist-time";
import type {
  AyushiExam,
  AyushiStudyRecord,
  AyushiStudySessionLog,
  AyushiSubject,
  AyushiTopicStatus,
} from "@/types/domain";

interface HistoryPayload {
  rangeMode: AyushiHistoryRangeMode;
  startDate: string;
  endDate: string;
  summary: {
    recordsCount: number;
    sessionsCount: number;
    totalPlannedMinutes: number;
    totalActualSeconds: number;
    totalActualMinutes: number;
  };
  records: AyushiStudyRecord[];
  sessionLogs: AyushiStudySessionLog[];
}

export default function AyushiHistoryPage() {
  const [rangeMode, setRangeMode] = useState<AyushiHistoryRangeMode>("weekly");
  const [anchorDate, setAnchorDate] = useState(() => getIstDateKey());
  const [startDate, setStartDate] = useState(() => getIstDateKey());
  const [endDate, setEndDate] = useState(() => getIstDateKey());
  const [examId, setExamId] = useState("ALL");
  const [subjectId, setSubjectId] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [exams, setExams] = useState<AyushiExam[]>([]);
  const [subjects, setSubjects] = useState<AyushiSubject[]>([]);
  const [history, setHistory] = useState<HistoryPayload | null>(null);

  const [editingLog, setEditingLog] = useState<AyushiStudySessionLog | null>(null);
  const [deleteLog, setDeleteLog] = useState<AyushiStudySessionLog | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/ayushi-aim/exams", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.exams) setExams(d.exams);
      });
  }, []);

  useEffect(() => {
    if (examId === "ALL") return;
    let active = true;
    fetch(`/api/ayushi-aim/syllabus?examId=${encodeURIComponent(examId)}`, {
      cache: "no-store",
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active) setSubjects(d?.subjects || []);
      });
    return () => {
      active = false;
    };
  }, [examId]);

  const loadHistory = useCallback(async () => {
    const qs = new URLSearchParams({
      rangeMode,
      date: anchorDate,
      startDate,
      endDate,
      examId,
      subjectId,
      status: statusFilter,
    });
    const res = await fetch(`/api/ayushi-aim/history?${qs.toString()}`, {
      cache: "no-store",
    });
    if (res.ok) {
      setHistory(await res.json());
    }
  }, [anchorDate, endDate, examId, rangeMode, startDate, statusFilter, subjectId]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadHistory();
    }, 0);
    return () => window.clearTimeout(id);
  }, [loadHistory]);

  async function saveEditedLog(e: React.FormEvent) {
    e.preventDefault();
    if (!editingLog) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/ayushi-aim/history", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          logId: editingLog.id,
          durationMinutes: Number(editingLog.durationMinutes),
          notes: editingLog.notes,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        setError(d.error || "Could not update session log");
        return;
      }
      setEditingLog(null);
      await loadHistory();
    } finally {
      setBusy(false);
    }
  }

  async function confirmDeleteLog() {
    if (!deleteLog) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/ayushi-aim/history?logId=${encodeURIComponent(deleteLog.id)}`, {
        method: "DELETE",
      });
      const d = await res.json();
      if (!res.ok) {
        setError(d.error || "Could not delete session log");
        return;
      }
      setDeleteLog(null);
      await loadHistory();
    } finally {
      setBusy(false);
    }
  }

  async function saveExcelRecordRow(
    recordId: string,
    patch: {
      actualMinutes: number;
      completionStatus: Exclude<AyushiTopicStatus, "NOT_STARTED">;
      notes: string;
    }
  ) {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/ayushi-aim/records/${encodeURIComponent(recordId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const d = await res.json();
      if (!res.ok) {
        setError(d.error || "Could not update record from Excel sheet");
        return;
      }
      await loadHistory();
    } finally {
      setBusy(false);
    }
  }

  return (
    <AyushiAimShell>
      <div className="space-y-5">
        <div className="rounded-2xl bg-white border border-[#eadcdf] p-4 sm:p-5 shadow-xs space-y-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#1f1216]">
              Study History &amp; Session Audit Log
            </h1>
            <p className="text-xs sm:text-sm text-[#634f55]">
              Inspect Daily, Weekly, Monthly, or Custom Date Range planned vs actual sessions and refine manual entries anytime.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(["daily", "weekly", "monthly", "custom"] as AyushiHistoryRangeMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setRangeMode(mode)}
                className={cn(
                  "px-3.5 py-1.5 rounded-xl text-xs font-bold capitalize border transition-colors",
                  rangeMode === mode
                    ? "bg-[#7a0d27] text-white border-[#7a0d27]"
                    : "bg-[#faf6f2] text-[#523d43] border-[#e2d0d4] hover:bg-[#fdf2f4]"
                )}
              >
                {mode} View
              </button>
            ))}
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {rangeMode === "custom" ? (
              <>
                <label className="space-y-1">
                  <span className="text-[11px] font-bold text-[#523d43]">Start Date</span>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full rounded-xl border border-[#dec6cb] px-2.5 py-1.5 text-xs font-semibold"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-bold text-[#523d43]">End Date</span>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full rounded-xl border border-[#dec6cb] px-2.5 py-1.5 text-xs font-semibold"
                  />
                </label>
              </>
            ) : (
              <label className="space-y-1">
                <span className="text-[11px] font-bold text-[#523d43]">Reference Date</span>
                <input
                  type="date"
                  value={anchorDate}
                  onChange={(e) => setAnchorDate(e.target.value)}
                  className="w-full rounded-xl border border-[#dec6cb] px-2.5 py-1.5 text-xs font-semibold"
                />
              </label>
            )}

            <label className="space-y-1">
              <span className="text-[11px] font-bold text-[#523d43]">Exam</span>
              <select
                value={examId}
                onChange={(e) => {
                  const next = e.target.value;
                  setExamId(next);
                  setSubjectId("ALL");
                  if (next === "ALL") setSubjects([]);
                }}
                className="w-full rounded-xl border border-[#dec6cb] px-2.5 py-1.5 text-xs font-semibold bg-white"
              >
                <option value="ALL">All Exams</option>
                {exams.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.code}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-[11px] font-bold text-[#523d43]">Subject</span>
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="w-full rounded-xl border border-[#dec6cb] px-2.5 py-1.5 text-xs font-semibold bg-white"
              >
                <option value="ALL">All Subjects</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-[11px] font-bold text-[#523d43]">Topic Status</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full rounded-xl border border-[#dec6cb] px-2.5 py-1.5 text-xs font-semibold bg-white"
              >
                <option value="ALL">All Statuses</option>
                {AYUSHI_TOPIC_STATUSES.filter((s) => s.value !== "NOT_STARTED").map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-red-800">
            {error}
          </div>
        )}

        {history && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="rounded-2xl bg-white border border-[#eadcdf] p-4 shadow-xs">
              <div className="text-xs font-bold text-[#6e5a60]">Window</div>
              <div className="text-sm font-extrabold text-[#1f1216] mt-1">
                {history.startDate} → {history.endDate}
              </div>
            </div>
            <div className="rounded-2xl bg-white border border-[#eadcdf] p-4 shadow-xs">
              <div className="text-xs font-bold text-[#6e5a60]">Planned Total</div>
              <div className="text-xl font-extrabold text-[#1f1216] mt-1">
                {formatMinutes(history.summary.totalPlannedMinutes)}
              </div>
            </div>
            <div className="rounded-2xl bg-[#7a0d27] text-white p-4 shadow-xs">
              <div className="text-xs font-bold text-[#f7dce2]">Actual Tracked Total</div>
              <div className="text-xl font-extrabold mt-1">
                {formatTrackedDurationHuman(history.summary.totalActualSeconds)}
              </div>
            </div>
            <div className="rounded-2xl bg-white border border-[#eadcdf] p-4 shadow-xs">
              <div className="text-xs font-bold text-[#6e5a60]">Completed Sessions</div>
              <div className="text-xl font-extrabold text-[#1f1216] mt-1">
                {history.summary.sessionsCount}
              </div>
            </div>
          </div>
        )}

        {/* Auto-Filled Interactive Excel Sheet & Workbook Export */}
        {history && (
          <AyushiHistoryExcelSheet
            history={history}
            busy={busy}
            onSaveRecordCells={saveExcelRecordRow}
            onEditSessionLog={(log) => setEditingLog(log)}
            onDeleteSessionLog={(log) => setDeleteLog(log)}
          />
        )}

        {/* Session Logs */}
        <div className="rounded-2xl bg-white border border-[#eadcdf] p-4 sm:p-5 shadow-xs space-y-3">
          <h2 className="text-base font-extrabold text-[#1f1216] flex items-center gap-2">
            <History className="w-4 h-4 text-[#7a0d27]" />
            Recorded Study Session Logs ({history?.sessionLogs.length ?? 0})
          </h2>

          {history && history.sessionLogs.length === 0 ? (
            <div className="text-xs text-[#6e5a60] py-6 text-center">
              No session logs recorded in this range matching your filters.
            </div>
          ) : (
            <div className="space-y-2.5">
              {history?.sessionLogs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-xl bg-[#faf6f2] border border-[#efe2e5] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-[#7a0d27] text-[#e5b339] text-[10px] font-bold">
                        {log.entryType}
                      </span>
                      <span className="text-xs font-bold text-[#1f1216]">{log.topicName}</span>
                      <span className="text-[11px] text-[#6e5a60]">• {log.studyDate}</span>
                    </div>
                    <div className="text-[11px] text-[#543d43] flex flex-wrap gap-3">
                      <span>
                        Actual:{" "}
                        <strong>{formatTrackedDurationHuman(log.durationSeconds)}</strong>
                      </span>
                      <span>Method: {log.studyMethod.replace("_", " ")}</span>
                      <span>
                        Time: {formatIstTimeFromIso(log.startedAt)} →{" "}
                        {log.endedAt ? formatIstTimeFromIso(log.endedAt) : log.status}
                      </span>
                    </div>
                    {log.notes && (
                      <div className="text-[11px] text-[#6e5a60] italic">{log.notes}</div>
                    )}
                  </div>

                  {log.status !== "RUNNING" && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setEditingLog(log)}
                        className="p-1.5 rounded-lg bg-white border border-[#dec6cb] hover:bg-[#fdf2f4] text-[#7a0d27]"
                        title="Edit duration or notes"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteLog(log)}
                        className="p-1.5 rounded-lg bg-white border border-[#dec6cb] hover:bg-red-50 text-red-700"
                        title="Delete log"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Edit Log Modal */}
      {editingLog && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <form
            onSubmit={saveEditedLog}
            className="bg-white rounded-2xl border border-[#eadcdf] max-w-sm w-full p-5 space-y-3 shadow-xl"
          >
            <h3 className="text-base font-extrabold text-[#1f1216]">Edit Recorded Session Duration</h3>
            <label className="block space-y-1">
              <span className="text-xs font-bold text-[#523d43]">Duration (Minutes)</span>
              <input
                type="number"
                min={1}
                max={1440}
                step="0.5"
                value={editingLog.durationMinutes}
                onChange={(e) =>
                  setEditingLog({ ...editingLog, durationMinutes: Number(e.target.value) || 1 })
                }
                className="w-full rounded-xl border border-[#dec6cb] px-3 py-2 text-xs font-semibold"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-bold text-[#523d43]">Notes</span>
              <input
                type="text"
                value={editingLog.notes || ""}
                onChange={(e) => setEditingLog({ ...editingLog, notes: e.target.value })}
                className="w-full rounded-xl border border-[#dec6cb] px-3 py-2 text-xs"
              />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingLog(null)}
                className="px-3.5 py-2 rounded-xl border border-[#dec6cb] text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 rounded-xl bg-[#7a0d27] text-white text-xs font-bold"
              >
                Save Update
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Log Modal */}
      {deleteLog && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#eadcdf] max-w-sm w-full p-5 space-y-3 shadow-xl">
            <h3 className="text-base font-extrabold text-[#1f1216]">Delete Session Log?</h3>
            <p className="text-xs text-[#634f55]">
              Deleting this {formatTrackedDurationHuman(deleteLog.durationSeconds)} session will also recalculate parent record and syllabus topic hours.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteLog(null)}
                className="px-3.5 py-2 rounded-xl border border-[#dec6cb] text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={confirmDeleteLog}
                className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-bold"
              >
                Delete Log
              </button>
            </div>
          </div>
        </div>
      )}
    </AyushiAimShell>
  );
}
