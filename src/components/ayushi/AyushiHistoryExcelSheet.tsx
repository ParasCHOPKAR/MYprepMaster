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
import { AYUSHI_TOPIC_STATUSES } from "@/services/ayushi-aim.service";
import {
  buildAyushiHistoryExcelSheets,
  type AyushiHistorySheetInput,
} from "@/lib/utils/ayushi-history-sheet";
import { downloadCsvFile } from "@/lib/utils/csv";
import { downloadXlsxWorkbook } from "@/lib/utils/xlsx";
import { cn } from "@/lib/utils/format";
import type {
  AyushiStudyRecord,
  AyushiStudySessionLog,
  AyushiTopicStatus,
} from "@/types/domain";

function colLetter(idx: number): string {
  let n = idx + 1;
  let s = "";
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

interface RowDraft {
  actualMinutes: string;
  completionStatus: Exclude<AyushiTopicStatus, "NOT_STARTED">;
  notes: string;
}

export function AyushiHistoryExcelSheet({
  history,
  busy,
  onSaveRecordCells,
  onEditSessionLog,
  onDeleteSessionLog,
}: {
  history: AyushiHistorySheetInput;
  busy: boolean;
  onSaveRecordCells: (
    recordId: string,
    patch: {
      actualMinutes: number;
      completionStatus: Exclude<AyushiTopicStatus, "NOT_STARTED">;
      notes: string;
    }
  ) => Promise<void>;
  onEditSessionLog: (log: AyushiStudySessionLog) => void;
  onDeleteSessionLog: (log: AyushiStudySessionLog) => void;
}) {
  const [sheetTab, setSheetTab] = useState<0 | 1 | 2>(0);
  const [drafts, setDrafts] = useState<Record<string, RowDraft>>({});

  const sheets = useMemo(() => buildAyushiHistoryExcelSheets(history), [history]);
  const activeSheet = sheets[sheetTab] || sheets[0];

  function getRowDraft(rec: AyushiStudyRecord): RowDraft {
    if (drafts[rec.id]) return drafts[rec.id];
    return {
      actualMinutes: String(Math.round(((rec.actualSeconds || 0) / 60) * 10) / 10),
      completionStatus: rec.completionStatus,
      notes: rec.notes || "",
    };
  }

  function updateRowDraft(rec: AyushiStudyRecord, patch: Partial<RowDraft>) {
    setDrafts((prev) => {
      const base = prev[rec.id] || {
        actualMinutes: String(Math.round(((rec.actualSeconds || 0) / 60) * 10) / 10),
        completionStatus: rec.completionStatus,
        notes: rec.notes || "",
      };
      return { ...prev, [rec.id]: { ...base, ...patch } };
    });
  }

  function hasUnsavedEdits(rec: AyushiStudyRecord): boolean {
    const d = drafts[rec.id];
    if (!d) return false;
    const origActual = String(Math.round(((rec.actualSeconds || 0) / 60) * 10) / 10);
    return (
      d.actualMinutes !== origActual ||
      d.completionStatus !== rec.completionStatus ||
      d.notes !== (rec.notes || "")
    );
  }

  async function saveRow(rec: AyushiStudyRecord) {
    const d = getRowDraft(rec);
    const mins = Math.max(0, Number(d.actualMinutes) || 0);
    await onSaveRecordCells(rec.id, {
      actualMinutes: mins,
      completionStatus: d.completionStatus,
      notes: d.notes,
    });
    setDrafts((prev) => {
      const next = { ...prev };
      delete next[rec.id];
      return next;
    });
  }

  function handleExportExcel() {
    const fname = `ayushi-aim-study-history-${history.startDate}-to-${history.endDate}.xlsx`;
    downloadXlsxWorkbook(fname, sheets);
  }

  function handleExportCsv() {
    const slug = activeSheet.name.toLowerCase().replace(/\s+/g, "-");
    const fname = `ayushi-aim-${slug}-${history.startDate}-to-${history.endDate}.csv`;
    const rows = activeSheet.totalsRow
      ? [...activeSheet.rows, activeSheet.totalsRow]
      : activeSheet.rows;
    downloadCsvFile(fname, activeSheet.headers, rows);
  }

  const totalRecordActualSec = history.records.reduce((s, r) => s + (r.actualSeconds || 0), 0);
  const totalRecordActualMin = Math.round((totalRecordActualSec / 60) * 10) / 10;
  const totalRecordPlannedMin = history.records.reduce((s, r) => s + (r.plannedMinutes || 0), 0);
  const totalVariance = Math.round((totalRecordActualMin - totalRecordPlannedMin) * 10) / 10;

  return (
    <div className="rounded-2xl bg-white border border-[#eadcdf] shadow-xs overflow-hidden">
      {/* Top Spreadsheet Toolbar */}
      <div className="bg-gradient-to-r from-[#4a0717] to-[#7a0d27] text-white px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-white/15 border border-[#e5b339]/40 flex items-center justify-center text-[#e5b339]">
            <FileSpreadsheet className="w-4 h-4" />
          </div>
          <div>
            <div className="text-sm font-extrabold">
              Auto-Filled Study History Excel Sheet
            </div>
            <div className="text-[11px] text-[#f5d4dc]">
              Synced with your real study history ({history.startDate} → {history.endDate}) • Edit cells or download formatted .xlsx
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

      {/* Worksheet Tabs Bar */}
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
            Tip: Edit Actual (Min), Status, or Notes in any row and click Save
          </span>
        )}
      </div>

      {/* Spreadsheet Grid */}
      <div className="overflow-x-auto max-h-[540px] overflow-y-auto">
        {sheetTab === 0 && (
          <table className="w-full border-collapse text-xs min-w-[1160px]">
            <thead className="sticky top-0 z-10">
              {/* Excel Column Letters Row */}
              <tr className="bg-[#f3eaed] text-[#6e5a60] text-[10px] font-bold">
                <th className="border border-[#dec6cb] px-2 py-1 text-center w-10">#</th>
                {activeSheet.headers.map((_, ci) => (
                  <th
                    key={ci}
                    className="border border-[#dec6cb] px-2 py-1 text-center"
                  >
                    {colLetter(ci)}
                  </th>
                ))}
                <th className="border border-[#dec6cb] px-2 py-1 text-center">P</th>
              </tr>
              {/* Column Titles Row */}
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
                    No study records in this date/exam filter. Change filters or add a study entry in Daily Timesheet to auto-fill this sheet.
                  </td>
                </tr>
              ) : (
                history.records.map((rec, idx) => {
                  const d = getRowDraft(rec);
                  const draftActual = Number(d.actualMinutes) || 0;
                  const variance = Math.round((draftActual - (rec.plannedMinutes || 0)) * 10) / 10;
                  const dirty = hasUnsavedEdits(rec);
                  const sheetRow = activeSheet.rows[idx] || [];

                  return (
                    <tr
                      key={rec.id}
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
                      <td className="border border-[#e6d6da] px-2.5 py-1.5 text-center whitespace-nowrap font-mono">
                        {String(sheetRow[7] ?? "")}
                      </td>
                      <td className="border border-[#e6d6da] px-2.5 py-1.5 text-center whitespace-nowrap font-mono">
                        {String(sheetRow[8] ?? "")}
                      </td>
                      <td className="border border-[#e6d6da] px-2.5 py-1.5 text-right font-mono font-semibold">
                        {rec.plannedMinutes || 0}
                      </td>
                      <td className="border border-[#e6d6da] px-1.5 py-1 text-right">
                        <input
                          type="number"
                          min={0}
                          max={1440}
                          step="0.5"
                          aria-label={`Actual minutes for ${rec.topicName}`}
                          value={d.actualMinutes}
                          onChange={(e) =>
                            updateRowDraft(rec, { actualMinutes: e.target.value })
                          }
                          className="w-16 rounded border border-[#dec6cb] px-1.5 py-0.5 text-right font-mono font-bold text-[#1f1216] bg-[#faf6f2]"
                        />
                      </td>
                      <td className="border border-[#e6d6da] px-2.5 py-1.5 whitespace-nowrap font-semibold">
                        {String(sheetRow[11] ?? "")}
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
                          value={d.completionStatus}
                          onChange={(e) =>
                            updateRowDraft(rec, {
                              completionStatus: e.target.value as Exclude<
                                AyushiTopicStatus,
                                "NOT_STARTED"
                              >,
                            })
                          }
                          className="rounded border border-[#dec6cb] bg-white px-1.5 py-0.5 text-[11px] font-bold"
                        >
                          {AYUSHI_TOPIC_STATUSES.filter(
                            (s) => s.value !== "NOT_STARTED"
                          ).map((st) => (
                            <option key={st.value} value={st.value}>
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
                  {history.records.length} Entries
                </td>
                <td colSpan={7} className="border border-[#dec6cb] px-2.5 py-2 text-right text-[11px]">
                  Auto-Calculated Totals (=SUM)
                </td>
                <td className="border border-[#dec6cb] px-2.5 py-2 text-right font-mono">
                  {totalRecordPlannedMin}
                </td>
                <td className="border border-[#dec6cb] px-2.5 py-2 text-right font-mono">
                  {totalRecordActualMin}
                </td>
                <td className="border border-[#dec6cb] px-2.5 py-2 whitespace-nowrap">
                  {String(sheets[0].totalsRow?.[11] ?? "")}
                </td>
                <td className="border border-[#dec6cb] px-2.5 py-2 text-right font-mono">
                  {totalVariance >= 0 ? `+${totalVariance}` : totalVariance}
                </td>
                <td colSpan={3} className="border border-[#dec6cb] px-2.5 py-2">
                  {history.records.filter((r) => r.completionStatus === "COMPLETED").length}{" "}
                  Completed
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
                    {colLetter(ci)}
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
              {history.sessionLogs.length === 0 ? (
                <tr>
                  <td
                    colSpan={activeSheet.headers.length + 2}
                    className="px-4 py-8 text-center text-xs text-[#6e5a60] border border-[#eadcdf]"
                  >
                    No session timer/manual logs recorded for these filters.
                  </td>
                </tr>
              ) : (
                history.sessionLogs.map((log, idx) => {
                  const row = activeSheet.rows[idx] || [];
                  return (
                    <tr key={log.id} className={idx % 2 === 1 ? "bg-[#fcf9fa]" : "bg-white"}>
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
                        {log.status !== "RUNNING" && (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onEditSessionLog(log)}
                              className="p-1 rounded border border-[#dec6cb] hover:bg-[#fdf2f4] text-[#7a0d27]"
                              title="Edit duration or notes"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteSessionLog(log)}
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
                  {history.sessionLogs.length} Sessions
                </td>
                <td className="border border-[#dec6cb] px-2.5 py-2 text-right font-mono">
                  {history.summary.totalActualMinutes}
                </td>
                <td className="border border-[#dec6cb] px-2.5 py-2 text-right font-mono">
                  {history.summary.totalActualSeconds}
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
