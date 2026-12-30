import { formatIstTimeFromIso, formatTrackedDurationHuman } from "@/lib/utils/ist-time";
import type { ExcelSheetDefinition } from "@/lib/utils/xlsx";
import type { MpscHistoryRecordRow } from "@/services/mpsc-history.service";
import type { DailyTimeEntry } from "@/types/domain";

export interface MpscHistorySheetInput {
  rangeMode: string;
  startDate: string;
  endDate: string;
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

export const MPSC_RECORD_SHEET_HEADERS = [
  "Study Date",
  "Source Type",
  "Exam",
  "Subject",
  "Chapter / Unit",
  "Topic / Task",
  "Session Slot",
  "Method / Type",
  "Planned (Min)",
  "Actual (Min)",
  "Actual Formatted",
  "Variance (Min)",
  "Status",
  "Notes",
];

export const MPSC_TIMER_SHEET_HEADERS = [
  "Study Date",
  "Task / Topic",
  "Source",
  "Category",
  "Status",
  "Started (IST)",
  "Ended (IST)",
  "Duration (Min)",
  "Duration (Sec)",
  "Duration Formatted",
  "Notes",
];

/**
 * Maps MPSC Study History tasks, plan sessions, and DailyTimeEntry timer logs
 * into multi-sheet OOXML Excel tables with live =SUM formulas.
 */
export function buildMpscHistoryExcelSheets(
  data: MpscHistorySheetInput
): ExcelSheetDefinition[] {
  const recordRows = data.records.map((rec) => {
    const variance = Math.round(((rec.actualMinutes || 0) - (rec.plannedMinutes || 0)) * 10) / 10;
    return [
      rec.studyDate,
      rec.kind === "DAILY_TASK" ? "Daily Task" : "Study Plan",
      rec.examLabel,
      rec.subjectName,
      rec.chapterName,
      rec.topicName,
      rec.sessionSlot,
      rec.methodType,
      rec.plannedMinutes || 0,
      rec.actualMinutes || 0,
      formatTrackedDurationHuman((rec.actualMinutes || 0) * 60),
      variance,
      rec.status.replace(/_/g, " "),
      rec.notes || "",
    ];
  });

  const lastRecordRow = Math.max(2, recordRows.length + 1);
  const totalVariance =
    Math.round((data.summary.recordActualMinutes - data.summary.totalPlannedMinutes) * 10) / 10;

  const recordsTotalsRow: Array<string | number | null> = [
    "TOTAL",
    `${data.records.length} Records`,
    "",
    "",
    "",
    "",
    "",
    "",
    recordRows.length > 0 ? `=SUM(I2:I${lastRecordRow})` : 0,
    recordRows.length > 0 ? `=SUM(J2:J${lastRecordRow})` : 0,
    formatTrackedDurationHuman(data.summary.recordActualMinutes * 60),
    totalVariance,
    `${data.summary.completedRecordsCount} Completed`,
    "",
  ];

  const timerRows = data.timeEntries.map((entry) => [
    entry.date,
    entry.taskTitle,
    entry.sourceType,
    entry.customCategory || entry.category,
    entry.status,
    formatIstTimeFromIso(entry.startedAtIso),
    entry.endedAtIso ? formatIstTimeFromIso(entry.endedAtIso) : entry.status,
    Math.round(((entry.durationSeconds || 0) / 60) * 10) / 10,
    entry.durationSeconds || 0,
    formatTrackedDurationHuman(entry.durationSeconds || 0),
    entry.notes || "",
  ]);

  const lastTimerRow = Math.max(2, timerRows.length + 1);
  const timerTotalsRow: Array<string | number | null> = [
    "TOTAL",
    `${data.timeEntries.length} Timer Logs`,
    "",
    "",
    "",
    "",
    "",
    timerRows.length > 0 ? `=SUM(H2:H${lastTimerRow})` : 0,
    timerRows.length > 0 ? `=SUM(I2:I${lastTimerRow})` : 0,
    formatTrackedDurationHuman(data.summary.timerTrackedSeconds),
    "",
  ];

  const attainmentPct =
    data.summary.totalPlannedMinutes > 0
      ? Math.round((data.summary.recordActualMinutes / data.summary.totalPlannedMinutes) * 100)
      : 0;

  const summaryRows: Array<Array<string | number>> = [
    ["Report Range Mode", data.rangeMode.toUpperCase()],
    ["Start Date", data.startDate],
    ["End Date", data.endDate],
    ["Study History Records", data.summary.recordsCount],
    ["Completed Records", data.summary.completedRecordsCount],
    ["Completed Timer Sessions", data.summary.sessionsCount],
    ["Total Planned Minutes", data.summary.totalPlannedMinutes],
    ["Total Planned Hours", Math.round((data.summary.totalPlannedMinutes / 60) * 100) / 100],
    ["Record Actual Minutes", data.summary.recordActualMinutes],
    ["Record Actual Hours", Math.round((data.summary.recordActualMinutes / 60) * 100) / 100],
    ["Timer Tracked Minutes", data.summary.timerTrackedMinutes],
    ["Timer Tracked Formatted", formatTrackedDurationHuman(data.summary.timerTrackedSeconds)],
    ["Plan Attainment (%)", attainmentPct],
  ];

  return [
    {
      name: "MPSC Study Sheet",
      headers: MPSC_RECORD_SHEET_HEADERS,
      rows: recordRows,
      totalsRow: recordsTotalsRow,
    },
    {
      name: "Timer Logs",
      headers: MPSC_TIMER_SHEET_HEADERS,
      rows: timerRows,
      totalsRow: timerTotalsRow,
    },
    {
      name: "Summary Totals",
      headers: ["Metric", "Value"],
      rows: summaryRows,
    },
  ];
}
