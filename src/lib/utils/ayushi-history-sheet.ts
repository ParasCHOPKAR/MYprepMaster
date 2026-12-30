import { formatIstTimeFromIso, formatTrackedDurationHuman } from "@/lib/utils/ist-time";
import type { ExcelSheetDefinition } from "@/lib/utils/xlsx";
import type { AyushiStudyRecord, AyushiStudySessionLog } from "@/types/domain";

export interface AyushiHistorySheetInput {
  startDate: string;
  endDate: string;
  rangeMode: string;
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

export const RECORD_SHEET_HEADERS = [
  "Study Date",
  "Exam",
  "Variant",
  "Subject",
  "Chapter",
  "Topic",
  "Study Method",
  "Planned Start",
  "Planned End",
  "Planned (Min)",
  "Actual (Min)",
  "Actual Formatted",
  "Variance (Min)",
  "Status",
  "Notes",
];

export const SESSION_SHEET_HEADERS = [
  "Study Date",
  "Topic",
  "Entry Type",
  "Log Status",
  "Study Method",
  "Started (IST)",
  "Ended (IST)",
  "Duration (Min)",
  "Duration (Sec)",
  "Duration Formatted",
  "Notes",
];

/**
 * Converts live Ayushi Aim Study History records & session logs into auto-filled
 * Excel workbook sheets (Study Records, Session Logs, and Summary Totals).
 */
export function buildAyushiHistoryExcelSheets(
  data: AyushiHistorySheetInput
): ExcelSheetDefinition[] {
  const recordRows = data.records.map((rec) => {
    const actualMins = Math.round(((rec.actualSeconds || 0) / 60) * 10) / 10;
    const variance = Math.round((actualMins - (rec.plannedMinutes || 0)) * 10) / 10;
    return [
      rec.studyDate,
      rec.examName,
      rec.variantName || "Common",
      rec.subjectName,
      rec.chapterName,
      rec.topicName,
      rec.studyMethod.replace(/_/g, " "),
      rec.plannedStartHm || "—",
      rec.plannedEndHm || "—",
      rec.plannedMinutes || 0,
      actualMins,
      formatTrackedDurationHuman(rec.actualSeconds || 0),
      variance,
      rec.completionStatus.replace(/_/g, " "),
      rec.notes || "",
    ];
  });

  const totalRecordActualSec = data.records.reduce((s, r) => s + (r.actualSeconds || 0), 0);
  const totalRecordActualMin = Math.round((totalRecordActualSec / 60) * 10) / 10;
  const totalRecordPlannedMin = data.records.reduce((s, r) => s + (r.plannedMinutes || 0), 0);
  const totalVariance = Math.round((totalRecordActualMin - totalRecordPlannedMin) * 10) / 10;

  const lastDataRow = Math.max(2, recordRows.length + 1);
  const recordsTotalsRow: Array<string | number | null> = [
    "TOTAL",
    `${data.records.length} Entries`,
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    recordRows.length > 0 ? `=SUM(J2:J${lastDataRow})` : 0,
    recordRows.length > 0 ? `=SUM(K2:K${lastDataRow})` : 0,
    formatTrackedDurationHuman(totalRecordActualSec),
    totalVariance,
    `${data.records.filter((r) => r.completionStatus === "COMPLETED").length} Completed`,
    "",
  ];

  const sessionRows = data.sessionLogs.map((log) => [
    log.studyDate,
    log.topicName,
    log.entryType,
    log.status,
    log.studyMethod.replace(/_/g, " "),
    formatIstTimeFromIso(log.startedAt),
    log.endedAt ? formatIstTimeFromIso(log.endedAt) : log.status,
    Math.round(((log.durationSeconds || 0) / 60) * 10) / 10,
    log.durationSeconds || 0,
    formatTrackedDurationHuman(log.durationSeconds || 0),
    log.notes || "",
  ]);

  const lastSessionRow = Math.max(2, sessionRows.length + 1);
  const sessionsTotalsRow: Array<string | number | null> = [
    "TOTAL",
    `${data.sessionLogs.length} Sessions`,
    "",
    "",
    "",
    "",
    "",
    sessionRows.length > 0 ? `=SUM(H2:H${lastSessionRow})` : 0,
    sessionRows.length > 0 ? `=SUM(I2:I${lastSessionRow})` : 0,
    formatTrackedDurationHuman(data.summary.totalActualSeconds),
    "",
  ];

  const attainmentPct =
    data.summary.totalPlannedMinutes > 0
      ? Math.round((data.summary.totalActualMinutes / data.summary.totalPlannedMinutes) * 100)
      : 0;

  const summaryRows: Array<Array<string | number>> = [
    ["Report Range Mode", data.rangeMode.toUpperCase()],
    ["Start Date", data.startDate],
    ["End Date", data.endDate],
    ["Planned Study Records", data.summary.recordsCount],
    ["Completed Sessions", data.summary.sessionsCount],
    ["Total Planned Minutes", data.summary.totalPlannedMinutes],
    ["Total Planned Hours", Math.round((data.summary.totalPlannedMinutes / 60) * 100) / 100],
    ["Total Actual Minutes", data.summary.totalActualMinutes],
    ["Total Actual Hours", Math.round((data.summary.totalActualSeconds / 3600) * 100) / 100],
    ["Actual Study Formatted", formatTrackedDurationHuman(data.summary.totalActualSeconds)],
    ["Plan Attainment (%)", attainmentPct],
  ];

  return [
    {
      name: "Study History Sheet",
      headers: RECORD_SHEET_HEADERS,
      rows: recordRows,
      totalsRow: recordsTotalsRow,
    },
    {
      name: "Session Logs",
      headers: SESSION_SHEET_HEADERS,
      rows: sessionRows,
      totalsRow: sessionsTotalsRow,
    },
    {
      name: "Summary Totals",
      headers: ["Metric", "Value"],
      rows: summaryRows,
    },
  ];
}
