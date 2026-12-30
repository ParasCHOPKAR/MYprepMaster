"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Edit3, History, Trash2 } from "lucide-react";
import { StudentShell } from "@/components/layout/StudentShell";
import { MpscHistoryExcelSheet } from "@/components/mpsc/MpscHistoryExcelSheet";
import type {
  MpscHistoryRangeMode,
  MpscHistoryRecordRow,
} from "@/services/mpsc-history.service";
import { cn, formatMinutes } from "@/lib/utils/format";
import { formatIstTimeFromIso, formatTrackedDurationHuman, getIstDateKey } from "@/lib/utils/ist-time";
import type { DailyTimeEntry } from "@/types/domain";

interface MpscHistoryPayload {
  rangeMode: MpscHistoryRangeMode;
  startDate: string;
  endDate: string;
  subjects: Array<{ id: string; name: string; isCustom: boolean }>;
  summary: {
    recordsCount: number;
    completedRecordsCount: number;
    sessionsCount: number;
    totalPlannedMinutes: number;
    recordActualMinutes: number;
    timerTrackedSeconds: number;
    timerTrackedMinutes: number;
  };
  records: MpscHistoryRecordRow[];
  timeEntries: DailyTimeEntry[];
}

export default function MpscStudyHistoryPage() {
  const [rangeMode, setRangeMode] = useState<MpscHistoryRangeMode>("weekly");
  const [anchorDate, setAnchorDate] = useState(() => getIstDateKey());
  const [startDate, setStartDate] = useState(() => getIstDateKey());
  const [endDate, setEndDate] = useState(() => getIstDateKey());
  const [subjectId, setSubjectId] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [history, setHistory] = useState<MpscHistoryPayload | null>(null);
  const [editingEntry, setEditingEntry] = useState<DailyTimeEntry | null>(null);
  const [editMinutes, setEditMinutes] = useState("30");
  const [deleteEntry, setDeleteEntry] = useState<DailyTimeEntry | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const loadHistory = useCallback(async () => {
    const qs = new URLSearchParams({
      rangeMode,
      date: anchorDate,
      startDate,
      endDate,
      subjectId,
      status: statusFilter,
    });
    const res = await fetch(`/api/mpsc-history?${qs.toString()}`, {
      cache: "no-store",
    });
    if (res.ok) {
      setHistory(await res.json());
    }
  }, [anchorDate, endDate, rangeMode, startDate, statusFilter, subjectId]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadHistory();
    }, 0);
    return () => window.clearTimeout(id);
  }, [loadHistory]);

  async function saveExcelRecordRow(
    rec: MpscHistoryRecordRow,
    patch: { actualMinutes: number; status: string; notes: string }
  ) {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/mpsc-history", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: rec.kind,
          recordId: rec.id,
          actualMinutes: patch.actualMinutes,
          status: patch.status,
          notes: patch.notes,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        setError(d.error || "Could not update MPSC history row");
        return;
      }
      await loadHistory();
    } finally {
      setBusy(false);
    }
  }

  async function saveEditedEntry(e: React.FormEvent) {
    e.preventDefault();
    if (!editingEntry) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/mpsc-history", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "TIME_ENTRY",
          entryId: editingEntry.id,
          durationMinutes: Math.max(1, Number(editMinutes) || 1),
          notes: editingEntry.notes,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        setError(d.error || "Could not update timer log");
        return;
      }
      setEditingEntry(null);
      await loadHistory();
    } finally {
      setBusy(false);
    }
  }

  async function confirmDeleteEntry() {
    if (!deleteEntry) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(
        `/api/mpsc-history?entryId=${encodeURIComponent(deleteEntry.id)}`,
        { method: "DELETE" }
      );
      const d = await res.json();
      if (!res.ok) {
        setError(d.error || "Could not delete timer log");
        return;
      }
      setDeleteEntry(null);
      await loadHistory();
    } finally {
      setBusy(false);
    }
  }

  return (
    <StudentShell>
      <div className="space-y-5">
        <div className="rounded-2xl bg-white border border-[#eadcdf] p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#1f1216]">
                MPSC Study History &amp; Auto-Filled Excel Sheet
              </h1>
              <p className="text-xs sm:text-sm text-[#634f55]">
                Inspect Daily, Weekly, Monthly, or Custom Date Range tasks, plan sessions, and stopwatch logs — auto-filled into an editable Excel workbook.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/today"
                className="px-3 py-1.5 rounded-xl border border-[#dcc3c8] hover:bg-[#fdf2f4] text-xs font-bold text-[#7a0d27]"
              >
                Today&apos;s Study
              </Link>
              <Link
                href="/timesheet"
                className="px-3 py-1.5 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white text-xs font-bold"
              >
                Daily Timesheet
              </Link>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(["daily", "weekly", "monthly", "custom"] as MpscHistoryRangeMode[]).map((mode) => (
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

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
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
              <span className="text-[11px] font-bold text-[#523d43]">Subject</span>
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="w-full rounded-xl border border-[#dec6cb] px-2.5 py-1.5 text-xs font-semibold bg-white"
              >
                <option value="ALL">All MPSC &amp; Custom Subjects</option>
                {(history?.subjects || []).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} {s.isCustom ? "(Custom)" : ""}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-[11px] font-bold text-[#523d43]">Status</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full rounded-xl border border-[#dec6cb] px-2.5 py-1.5 text-xs font-semibold bg-white"
              >
                <option value="ALL">All Statuses</option>
                <option value="PENDING">Pending</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="COMPLETED">Completed</option>
                <option value="MISSED">Missed</option>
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
              <div className="text-xs font-bold text-[#f7dce2]">Timer Tracked Total</div>
              <div className="text-xl font-extrabold mt-1">
                {formatTrackedDurationHuman(history.summary.timerTrackedSeconds)}
              </div>
            </div>
            <div className="rounded-2xl bg-white border border-[#eadcdf] p-4 shadow-xs">
              <div className="text-xs font-bold text-[#6e5a60]">Records &amp; Sessions</div>
              <div className="text-xl font-extrabold text-[#1f1216] mt-1">
                {history.summary.completedRecordsCount}/{history.summary.recordsCount} •{" "}
                {history.summary.sessionsCount} logs
              </div>
            </div>
          </div>
        )}

        {/* Interactive Auto-Filled Excel Sheet */}
        {history && (
          <MpscHistoryExcelSheet
            history={history}
            busy={busy}
            onSaveRecordCells={saveExcelRecordRow}
            onEditTimeEntry={(entry) => {
              setEditingEntry(entry);
              setEditMinutes(
                String(Math.max(1, Math.round((entry.durationSeconds || 0) / 60)))
              );
            }}
            onDeleteTimeEntry={(entry) => setDeleteEntry(entry)}
          />
        )}

        {/* Timer & Timesheet Session Audit Cards */}
        <div className="rounded-2xl bg-white border border-[#eadcdf] p-4 sm:p-5 shadow-xs space-y-3">
          <h2 className="text-base font-extrabold text-[#1f1216] flex items-center gap-2">
            <History className="w-4 h-4 text-[#7a0d27]" />
            Recorded Timer &amp; Timesheet Logs ({history?.timeEntries.length ?? 0})
          </h2>

          {history && history.timeEntries.length === 0 ? (
            <div className="text-xs text-[#6e5a60] py-6 text-center">
              No timer logs recorded in this range matching your filters.
            </div>
          ) : (
            <div className="space-y-2.5">
              {history?.timeEntries.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-xl bg-[#faf6f2] border border-[#efe2e5] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-[#7a0d27] text-[#e5b339] text-[10px] font-bold">
                        {entry.sourceType}
                      </span>
                      <span className="text-xs font-bold text-[#1f1216]">{entry.taskTitle}</span>
                      <span className="text-[11px] text-[#6e5a60]">• {entry.date}</span>
                    </div>
                    <div className="text-[11px] text-[#543d43] flex flex-wrap gap-3">
                      <span>
                        Actual:{" "}
                        <strong>{formatTrackedDurationHuman(entry.durationSeconds)}</strong>
                      </span>
                      <span>Category: {entry.customCategory || entry.category}</span>
                      <span>
                        Time: {formatIstTimeFromIso(entry.startedAtIso)} →{" "}
                        {entry.endedAtIso ? formatIstTimeFromIso(entry.endedAtIso) : entry.status}
                      </span>
                    </div>
                    {entry.notes && (
                      <div className="text-[11px] text-[#6e5a60] italic">{entry.notes}</div>
                    )}
                  </div>

                  {entry.status !== "RUNNING" && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingEntry(entry);
                          setEditMinutes(
                            String(Math.max(1, Math.round((entry.durationSeconds || 0) / 60)))
                          );
                        }}
                        className="p-1.5 rounded-lg bg-white border border-[#dec6cb] hover:bg-[#fdf2f4] text-[#7a0d27]"
                        title="Edit duration or notes"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteEntry(entry)}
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

      {/* Edit Timer Log Modal */}
      {editingEntry && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <form
            onSubmit={saveEditedEntry}
            className="bg-white rounded-2xl border border-[#eadcdf] max-w-sm w-full p-5 space-y-3 shadow-xl"
          >
            <h3 className="text-base font-extrabold text-[#1f1216]">Edit Timer Log Duration</h3>
            <label className="block space-y-1">
              <span className="text-xs font-bold text-[#523d43]">Duration (Minutes)</span>
              <input
                type="number"
                min={1}
                max={1440}
                value={editMinutes}
                onChange={(e) => setEditMinutes(e.target.value)}
                className="w-full rounded-xl border border-[#dec6cb] px-3 py-2 text-xs font-semibold"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-bold text-[#523d43]">Notes</span>
              <input
                type="text"
                value={editingEntry.notes || ""}
                onChange={(e) =>
                  setEditingEntry({ ...editingEntry, notes: e.target.value })
                }
                className="w-full rounded-xl border border-[#dec6cb] px-3 py-2 text-xs"
              />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingEntry(null)}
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

      {/* Delete Timer Log Modal */}
      {deleteEntry && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#eadcdf] max-w-sm w-full p-5 space-y-3 shadow-xl">
            <h3 className="text-base font-extrabold text-[#1f1216]">Delete Timer Log?</h3>
            <p className="text-xs text-[#634f55]">
              Are you sure you want to remove{" "}
              <strong>{deleteEntry.taskTitle}</strong> (
              {formatTrackedDurationHuman(deleteEntry.durationSeconds)})?
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteEntry(null)}
                className="px-3.5 py-2 rounded-xl border border-[#dec6cb] text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={confirmDeleteEntry}
                className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-bold"
              >
                Delete Log
              </button>
            </div>
          </div>
        </div>
      )}
    </StudentShell>
  );
}
