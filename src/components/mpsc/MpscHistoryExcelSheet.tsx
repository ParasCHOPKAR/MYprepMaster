"use client";

import React, { useMemo, useState } from "react";
import {
  Check,
  Download,
  Edit3,
  FileSpreadsheet,
  FileText,
  Trash2,
} from "lucide-react";
import {
  buildMpscHistoryExcelSheets,
  type MpscHistorySheetInput,
} from "@/lib/utils/mpsc-history-sheet";
import { downloadCsvFile } from "@/lib/utils/csv";
import { colIndexToLetters, downloadXlsxWorkbook } from "@/lib/utils/xlsx";
import { cn } from "@/lib/utils/format";
import type { MpscHistoryRecordRow } from "@/services/mpsc-history.service";
import type { DailyTimeEntry } from "@/types/domain";

interface RowDraft {
  actualMinutes: string;
  status: string;
  notes: string;
}

export function MpscHistoryExcelSheet({
  history,
  busy,
  onSaveRecordCells,
  onEditTimeEntry,
  onDeleteTimeEntry,
}: {
  history: MpscHistorySheetInput;
  busy: boolean;
  onSaveRecordCells: (
    rec: MpscHistoryRecordRow,
    patch: { actualMinutes: number; status: string; notes: string }
  ) => Promise<void>;
  onEditTimeEntry: (entry: DailyTimeEntry) => void;
  onDeleteTimeEntry: (entry: DailyTimeEntry) => void;
}) {
  const [sheetTab, setSheetTab] = useState<0 | 1 | 2>(0);
  const [drafts, setDrafts] = useState<Record<string, RowDraft>>({});

  const sheets = useMemo(() => buildMpscHistoryExcelSheets(history), [history]);
  const activeSheet = sheets[sheetTab] || sheets[0];

  function getRowDraft(rec: MpscHistoryRecordRow): RowDraft {
    if (drafts[rec.id]) return drafts[rec.id];
    return {
      actualMinutes: String(rec.actualMinutes || 0),
      status: rec.status,
      notes: rec.notes || "",
    };
  }

  function updateRowDraft(rec: MpscHistoryRecordRow, patch: Partial<RowDraft>) {
    setDrafts((prev) => {
      const base = prev[rec.id] || {
        actualMinutes: String(rec.actualMinutes || 0),
        status: rec.status,
        notes: rec.notes || "",
      };
      return { ...prev, [rec.id]: { ...base, ...patch } };
    });
  }

  function hasUnsavedEdits(rec: MpscHistoryRecordRow): boolean {
    const d = drafts[rec.id];
    if (!d) return false;
    return (
      d.actualMinutes !== String(rec.actualMinutes || 0) ||
      d.status !== rec.status ||
      d.notes !== (rec.notes || "")
    );
  }

  async function saveRow(rec: MpscHistoryRecordRow) {
    const d = getRowDraft(rec);
    const mins = Math.max(0, Number(d.actualMinutes) || 0);
    await onSaveRecordCells(rec, {
      actualMinutes: mins,
      status: d.status,
      notes: d.notes,
    });
    setDrafts((prev) => {
      const next = { ...prev };
      delete next[rec.id];
      return next;
    });
  }

  function handleExportExcel() {
    const fname = `mpsc-study-history-${history.startDate}-to-${history.endDate}.xlsx`;
    downloadXlsxWorkbook(fname, sheets);
  }

  function handleExportCsv() {
    const slug = activeSheet.name.toLowerCase().replace(/\s+/g, "-");
    const fname = `mpsc-${slug}-${history.startDate}-to-${history.endDate}.csv`;
    const rows = activeSheet.totalsRow
      ? [...activeSheet.rows, activeSheet.totalsRow]
      : activeSheet.rows;
    downloadCsvFile(fname, activeSheet.headers, rows);
  }

  const totalVariance =
    Math.round((history.summary.recordActualMinutes - history.summary.totalPlannedMinutes) * 10) / 10;

  return (
    <div className="rounded-2xl bg-white border border-[#eadcdf] shadow-xs overflow-hidden">
      {/* Toolbar */}
      <div className="bg-gradient-to-r from-[#4a0717] to-[#7a0d27] text-white px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-white/15 border border-[#e5b339]/40 flex items-center justify-center text-[#e5b339]">
            <FileSpreadsheet className="w-4 h-4" />
          </div>
          <div>
            <div className="text-sm font-extrabold">
              Auto-Filled MPSC Study History Excel Sheet
            </div>
            <div className="text-[11px] text-[#f5d4dc]">
              Synced with your MPSC Daily Tasks, Plan Sessions &amp; IST Timesheet ({history.startDate} → {history.endDate})
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex items-center gap-1.5 bg-[#e5b339] hover:bg-[#d49a24] text-[#2b1016] font-extrabold px-3.5 py-2 rounded-xl text-xs shadow-xs transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            Download Excel (.xlsx)
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 bg-white/15 hover:bg-white/25 border border-white/25 text-white font-bold px-3 py-2 rounded-xl text-xs transition-colors"
          >
            <FileText className="w-3.5 h-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Worksheet Tabs */}
      <div className="bg-[#faf6f2] border-b border-[#eadcdf] px-3 pt-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1">
          {sheets.map((s, idx) => (
            <button
              key={s.name}
              type="button"
              onClick={() => setSheetTab(idx as 0 | 1 | 2)}
              className={cn(
                "px-3.5 py-1.5 text-xs font-extrabold rounded-t-xl border border-b-0 transition-colors",
                sheetTab === idx
                  ? "bg-white text-[#7a0d27] border-[#dec6cb]"
                  : "bg-transparent text-[#6e5a60] border-transparent hover:text-[#1f1216]"
              )}
            >
              {s.name} ({s.rows.length})
            </button>
          ))}
        </div>
        {sheetTab === 0 && (
          <span className="text-[11px] font-semibold text-[#6e5a60] pb-1.5">
            Tip: Edit Actual (Min), Status, or Notes directly in cells and click Save
          </span>
        )}
      </div>

      {/* Spreadsheet Grid */}
      <div className="overflow-x-auto max-h-[540px] overflow-y-auto">
        {sheetTab === 0 && (
          <table className="w-full border-collapse text-xs min-w-[1140px]">
            <thead className="sticky top-0 z-10">
              <tr className="bg-[#f3eaed] text-[#6e5a60] text-[10px] font-bold">
                <th className="border border-[#dec6cb] px-2 py-1 text-center w-10">#</th>
                {activeSheet.headers.map((_, ci) => (
                  <th key={ci} className="border border-[#dec6cb] px-2 py-1 text-center">
                    {colIndexToLetters(ci)}
                  </th>
                ))}
                <th className="border border-[#dec6cb] px-2 py-1 text-center">O</th>
              </tr>
              <tr className="bg-[#7a0d27] text-white">
                <th className="border border-[#5e091e] px-2 py-2 text-center font-bold">Row</th>
                {activeSheet.headers.map((h) => (
                  <th
                    key={h}
                    className="border border-[#5e091e] px-2.5 py-2 text-left font-bold whitespace-nowrap"
                  >
                    {h}
                  </th>
                ))}
                <th className="border border-[#5e091e] px-2.5 py-2 text-center font-bold whitespace-nowrap">
                  Save Row
                </th>
              </tr>
            </thead>

            <tbody>
              {history.records.length === 0 ? (
                <tr>
                  <td
                    colSpan={activeSheet.headers.length + 2}
                    className="px-4 py-8 text-center text-xs text-[#6e5a60] border border-[#eadcdf]"
                  >
                    No MPSC study tasks or scheduled plan blocks match this filter window.
                  </td>
                </tr>
              ) : (
                history.records.map((rec, idx) => {
                  const d = getRowDraft(rec);
                  const draftActual = Number(d.actualMinutes) || 0;
                  const variance = Math.round((draftActual - (rec.plannedMinutes || 0)) * 10) / 10;
                  const dirty = hasUnsavedEdits(rec);
                  const sheetRow = activeSheet.rows[idx] || [];
                  const statusChoices =
                    rec.kind === "DAILY_TASK"
                      ? [
                          { val: "PENDING", label: "Pending" },
                          { val: "IN_PROGRESS", label: "In Progress" },
                          { val: "COMPLETED", label: "Completed" },
                        ]
                      : [
                          { val: "PENDING", label: "Pending" },
                          { val: "COMPLETED", label: "Completed" },
                          { val: "MISSED", label: "Missed" },
                        ];

                  return (
                    <tr
                      key={`${rec.kind}_${rec.id}`}
                      className={cn(
                        "hover:bg-[#fdf7f8]",
                        idx % 2 === 1 ? "bg-[#fcf9fa]" : "bg-white"
                      )}
                    >
                      <td className="border border-[#e6d6da] px-2 py-1.5 text-center font-bold text-[#6e5a60] bg-[#faf6f2]">
                        {idx + 1}
                      </td>
                      <td className="border border-[#e6d6da] px-2.5 py-1.5 whitespace-nowrap font-semibold">
                        {String(sheetRow[0] ?? "")}
                      </td>
                      <td className="border border-[#e6d6da] px-2.5 py-1.5 whitespace-nowrap font-bold text-[#7a0d27]">
                        {String(sheetRow[1] ?? "")}
                      </td>
                      <td className="border border-[#e6d6da] px-2.5 py-1.5 whitespace-nowrap">
                        {String(sheetRow[2] ?? "")}
                      </td>
                      <td className="border border-[#e6d6da] px-2.5 py-1.5 min-w-[130px]">
                        {String(sheetRow[3] ?? "")}
                      </td>
                      <td className="border border-[#e6d6da] px-2.5 py-1.5 min-w-[130px]">
                        {String(sheetRow[4] ?? "")}
                      </td>
                      <td className="border border-[#e6d6da] px-2.5 py-1.5 font-semibold min-w-[160px]">
                        {String(sheetRow[5] ?? "")}
                      </td>
                      <td className="border border-[#e6d6da] px-2.5 py-1.5 whitespace-nowrap">
                        {String(sheetRow[6] ?? "")}
                      </td>
                      <td className="border border-[#e6d6da] px-2.5 py-1.5 whitespace-nowrap">
                        {String(sheetRow[7] ?? "")}
                      </td>
                      <td className="border border-[#e6d6da] px-2.5 py-1.5 text-right font-mono font-semibold">
                        {rec.plannedMinutes || 0}
                      </td>
                      <td className="border border-[#e6d6da] px-1.5 py-1 text-right">
                        <input
                          type="number"
                          min={0}
                          max={1440}
                          aria-label={`Actual minutes for ${rec.topicName}`}
                          value={d.actualMinutes}
                          onChange={(e) =>
                            updateRowDraft(rec, { actualMinutes: e.target.value })
                          }
                          className="w-16 rounded border border-[#dec6cb] px-1.5 py-0.5 text-right font-mono font-bold text-[#1f1216] bg-[#faf6f2]"
                        />
                      </td>
                      <td className="border border-[#e6d6da] px-2.5 py-1.5 whitespace-nowrap font-semibold">
                        {String(sheetRow[10] ?? "")}
                      </td>
                      <td
                        className={cn(
                          "border border-[#e6d6da] px-2.5 py-1.5 text-right font-mono font-bold whitespace-nowrap",
                          variance >= 0 ? "text-emerald-700" : "text-amber-700"
                        )}
                      >
                        {variance >= 0 ? `+${variance}` : variance}
                      </td>
                      <td className="border border-[#e6d6da] px-1.5 py-1">
                        <select
                          aria-label={`Status for ${rec.topicName}`}
                          value={d.status}
                          onChange={(e) =>
                            updateRowDraft(rec, { status: e.target.value })
                          }
                          className="rounded border border-[#dec6cb] bg-white px-1.5 py-0.5 text-[11px] font-bold"
                        >
                          {statusChoices.map((st) => (
                            <option key={st.val} value={st.val}>
                              {st.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="border border-[#e6d6da] px-1.5 py-1 min-w-[140px]">
                        <input
                          type="text"
                          placeholder="Add note..."
                          value={d.notes}
                          onChange={(e) =>
                            updateRowDraft(rec, { notes: e.target.value })
                          }
                          className="w-full rounded border border-[#e3d1d5] px-2 py-0.5 text-[11px]"
                        />
                      </td>
                      <td className="border border-[#e6d6da] px-2 py-1 text-center">
                        <button
                          type="button"
                          disabled={busy || !dirty}
                          onClick={() => saveRow(rec)}
                          className={cn(
                            "inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors",
                            dirty
                              ? "bg-[#7a0d27] hover:bg-[#5e091e] text-white"
                              : "bg-[#f4ecef] text-[#9b8289] cursor-default"
                          )}
                        >
                          <Check className="w-3 h-3" /> Save
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>

            <tfoot>
              <tr className="bg-[#fdf2f4] font-extrabold text-[#7a0d27]">
                <td className="border border-[#dec6cb] px-2 py-2 text-center">Σ</td>
                <td className="border border-[#dec6cb] px-2.5 py-2">TOTAL</td>
                <td className="border border-[#dec6cb] px-2.5 py-2">
                  {history.records.length} Records
                </td>
                <td colSpan={6} className="border border-[#dec6cb] px-2.5 py-2 text-right text-[11px]">
                  Auto-Calculated Totals (=SUM)
                </td>
                <td className="border border-[#dec6cb] px-2.5 py-2 text-right font-mono">
                  {history.summary.totalPlannedMinutes}
                </td>
                <td className="border border-[#dec6cb] px-2.5 py-2 text-right font-mono">
                  {history.summary.recordActualMinutes}
                </td>
                <td className="border border-[#dec6cb] px-2.5 py-2 whitespace-nowrap">
                  {String(sheets[0].totalsRow?.[10] ?? "")}
                </td>
                <td className="border border-[#dec6cb] px-2.5 py-2 text-right font-mono">
                  {totalVariance >= 0 ? `+${totalVariance}` : totalVariance}
                </td>
                <td colSpan={3} className="border border-[#dec6cb] px-2.5 py-2">
                  {history.summary.completedRecordsCount} Completed
                </td>
              </tr>
            </tfoot>
          </table>
        )}

        {sheetTab === 1 && (
          <table className="w-full border-collapse text-xs min-w-[960px]">
            <thead className="sticky top-0 z-10">
              <tr className="bg-[#f3eaed] text-[#6e5a60] text-[10px] font-bold">
                <th className="border border-[#dec6cb] px-2 py-1 text-center w-10">#</th>
                {activeSheet.headers.map((_, ci) => (
                  <th key={ci} className="border border-[#dec6cb] px-2 py-1 text-center">
                    {colIndexToLetters(ci)}
                  </th>
                ))}
                <th className="border border-[#dec6cb] px-2 py-1 text-center">L</th>
              </tr>
              <tr className="bg-[#7a0d27] text-white">
                <th className="border border-[#5e091e] px-2 py-2 text-center font-bold">Row</th>
                {activeSheet.headers.map((h) => (
                  <th key={h} className="border border-[#5e091e] px-2.5 py-2 text-left font-bold whitespace-nowrap">
                    {h}
                  </th>
                ))}
                <th className="border border-[#5e091e] px-2.5 py-2 text-center font-bold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {history.timeEntries.length === 0 ? (
                <tr>
                  <td
                    colSpan={activeSheet.headers.length + 2}
                    className="px-4 py-8 text-center text-xs text-[#6e5a60] border border-[#eadcdf]"
                  >
                    No IST timer or manual timesheet logs in this filter window.
                  </td>
                </tr>
              ) : (
                history.timeEntries.map((entry, idx) => {
                  const row = activeSheet.rows[idx] || [];
                  return (
                    <tr key={entry.id} className={idx % 2 === 1 ? "bg-[#fcf9fa]" : "bg-white"}>
                      <td className="border border-[#e6d6da] px-2 py-1.5 text-center font-bold text-[#6e5a60] bg-[#faf6f2]">
                        {idx + 1}
                      </td>
                      {row.map((cell, ci) => (
                        <td
                          key={ci}
                          className={cn(
                            "border border-[#e6d6da] px-2.5 py-1.5",
                            typeof cell === "number" && "text-right font-mono font-semibold"
                          )}
                        >
                          {String(cell ?? "")}
                        </td>
                      ))}
                      <td className="border border-[#e6d6da] px-2 py-1 text-center whitespace-nowrap">
                        {entry.status !== "RUNNING" && (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onEditTimeEntry(entry)}
                              className="p-1 rounded border border-[#dec6cb] hover:bg-[#fdf2f4] text-[#7a0d27]"
                              title="Edit duration or notes"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteTimeEntry(entry)}
                              className="p-1 rounded border border-[#dec6cb] hover:bg-red-50 text-red-700"
                              title="Delete log"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            <tfoot>
              <tr className="bg-[#fdf2f4] font-extrabold text-[#7a0d27]">
                <td className="border border-[#dec6cb] px-2 py-2 text-center">Σ</td>
                <td className="border border-[#dec6cb] px-2.5 py-2">TOTAL</td>
                <td colSpan={6} className="border border-[#dec6cb] px-2.5 py-2">
                  {history.timeEntries.length} Timer Logs
                </td>
                <td className="border border-[#dec6cb] px-2.5 py-2 text-right font-mono">
                  {history.summary.timerTrackedMinutes}
                </td>
                <td className="border border-[#dec6cb] px-2.5 py-2 text-right font-mono">
                  {history.summary.timerTrackedSeconds}
                </td>
                <td colSpan={2} className="border border-[#dec6cb] px-2.5 py-2">
                  {String(sheets[1].totalsRow?.[9] ?? "")}
                </td>
              </tr>
            </tfoot>
          </table>
        )}

        {sheetTab === 2 && (
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="bg-[#7a0d27] text-white">
                <th className="border border-[#5e091e] px-2 py-2 text-center w-12">Row</th>
                <th className="border border-[#5e091e] px-3 py-2 text-left">Metric (Col A)</th>
                <th className="border border-[#5e091e] px-3 py-2 text-left">Auto-Calculated Value (Col B)</th>
              </tr>
            </thead>
            <tbody>
              {activeSheet.rows.map((r, idx) => (
                <tr key={idx} className={idx % 2 === 1 ? "bg-[#fcf9fa]" : "bg-white"}>
                  <td className="border border-[#e6d6da] px-2 py-2 text-center font-bold text-[#6e5a60] bg-[#faf6f2]">
                    {idx + 1}
                  </td>
                  <td className="border border-[#e6d6da] px-3 py-2 font-bold text-[#1f1216]">
                    {String(r[0] ?? "")}
                  </td>
                  <td className="border border-[#e6d6da] px-3 py-2 font-mono font-semibold text-[#7a0d27]">
                    {String(r[1] ?? "")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
