"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  Pause,
  Play,
  PlusCircle,
  RotateCcw,
  Square,
  Target,
} from "lucide-react";
import { StudentShell } from "@/components/layout/StudentShell";
import { Badge } from "@/components/ui/Badge";
import { formatMinutes, todayIsoDate } from "@/lib/utils/format";
import {
  FOCUS_TIMER_STORAGE_KEY,
  notifyStudyHistoryUpdated,
  readGlobalStudyTimer,
  STUDY_HISTORY_SYNC_EVENT,
  syncGlobalStudyTimerFromServerEntry,
  TIMER_SYNC_EVENT,
  type StoredFocusTimerState,
} from "@/lib/utils/timer";
import { getIstDateKey } from "@/lib/utils/ist-time";
import type { StudySession } from "@/types/domain";

const TIMER_STORAGE_KEY = "mpsc_architect_focus_timer_v1";

const SUBJECT_OPTIONS = [
  { id: "sub_pol", label: "Indian Polity & Governance" },
  { id: "sub_hist", label: "History (India & Maharashtra)" },
  { id: "sub_geo", label: "Geography (Maharashtra, India & World)" },
  { id: "sub_econ", label: "Indian & Maharashtra Economy" },
  { id: "sub_sci", label: "General Science & Tech" },
  { id: "sub_env", label: "Environment & Ecology" },
  { id: "sub_ca", label: "Current Affairs" },
  { id: "sub_eng", label: "English Grammar & Language" },
  { id: "sub_mar", label: "Marathi Grammar & Language" },
  { id: "sub_csat", label: "Maths, Reasoning & CSAT" },
];

interface DailySummaryMetrics {
  plannedMinutes: number;
  actualMinutes: number;
  completionPct: number;
  mcqsAttempted: number;
  targetMcqs?: number;
  mcqsCompletionPct?: number;
  mcqsAccuracyPct: number;
  targetScorePct?: number;
  understandingAvg?: number | null;
  reviewNeededCount: number;
  missedSessionsCount: number;
  targetConsistencyDays?: number;
  preferredRestDay?: string;
  missSessionCause?: string;
  biggestProblems?: string[];
  customResources?: Array<{ title: string; verificationStatus: string }>;
}

interface StoredTimerState {
  running: boolean;
  accumulatedSec: number;
  startedAtMs: number | null;
  title: string;
  subjectId: string;
  chapterLabel: string;
  token: string;
  dailyTaskId?: string;
  sessionId?: string;
  timesheetEntryId?: string;
  plannedMinutes?: number;
}

export default function CalendarTimerPage() {
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [dailySummary, setDailySummary] = useState<DailySummaryMetrics | null>(null);
  const [seconds, setSeconds] = useState(0);
  const [running, setRunning] = useState(false);
  const [accumulatedSec, setAccumulatedSec] = useState(0);
  const [startedAtMs, setStartedAtMs] = useState<number | null>(null);

  const [timerTitle, setTimerTitle] = useState("");
  const [subjectId, setSubjectId] = useState("sub_pol");
  const [subjectOptions, setSubjectOptions] = useState(SUBJECT_OPTIONS);
  const [chapterLabel, setChapterLabel] = useState("");
  const [sessionType, setSessionType] = useState<"STUDY" | "REVISION" | "PRACTICE" | "MOCK">("STUDY");
  const [completionOutcome, setCompletionOutcome] = useState<"YES" | "PARTIAL" | "NO">("YES");
  const [understandingRating, setUnderstandingRating] = useState<1 | 2 | 3 | 4 | 5>(4);
  const [questionsAttempted, setQuestionsAttempted] = useState(0);
  const [correctAnswers, setCorrectAnswers] = useState(0);
  const [revisionRequired, setRevisionRequired] = useState(false);
  const [difficultyNotes, setDifficultyNotes] = useState("");
  const [nextStudyFocus, setNextStudyFocus] = useState("");
  const [timerNotes, setTimerNotes] = useState("");

  const [manualTitle, setManualTitle] = useState("");
  const [manualMinutes, setManualMinutes] = useState(45);
  const [manualSubjectId, setManualSubjectId] = useState("sub_geo");
  const [manualChapter, setManualChapter] = useState("");
  const [manualOutcome, setManualOutcome] = useState<"YES" | "PARTIAL" | "NO">("YES");
  const [manualRating, setManualRating] = useState<1 | 2 | 3 | 4 | 5>(4);
  const [manualMcqs, setManualMcqs] = useState(0);
  const [manualCorrect, setManualCorrect] = useState(0);
  const [manualRevision, setManualRevision] = useState(false);
  const [manualDifficulty, setManualDifficulty] = useState("");
  const [manualNextFocus, setManualNextFocus] = useState("");

  const [feedback, setFeedback] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [calendarView, setCalendarView] = useState<"MONTH" | "WEEK">("MONTH");
  const [timerMode, setTimerMode] = useState<"STOPWATCH" | "POMODORO" | "BREAK">("STOPWATCH");
  const [dragSessionId, setDragSessionId] = useState<string | null>(null);
  const [linkedTaskMeta, setLinkedTaskMeta] = useState<{
    dailyTaskId?: string;
    sessionId?: string;
    timesheetEntryId?: string;
    plannedMinutes?: number;
  }>({});
  const tokenRef = useRef<string>("");
  const dailyTaskIdRef = useRef<string | undefined>(undefined);
  const sessionIdRef = useRef<string | undefined>(undefined);
  const timesheetEntryIdRef = useRef<string | undefined>(undefined);
  const plannedMinutesRef = useRef<number | undefined>(undefined);
  const catalogLoadedRef = useRef<boolean>(false);

  const refreshData = useCallback(async () => {
    const [sessRes, anaRes, dtRes] = await Promise.all([
      fetch("/api/sessions", { cache: "no-store" }),
      fetch("/api/analytics", { cache: "no-store" }),
      fetch(`/api/daily-tasks?includeCatalog=${catalogLoadedRef.current ? "0" : "1"}`, { cache: "no-store" }),
    ]);
    if (sessRes.ok) {
      const d = await sessRes.json();
      setSessions(d.sessions || []);
    }
    if (anaRes.ok) {
      const a = await anaRes.json();
      setDailySummary(a.analytics?.dailySummary || null);
    }
    if (dtRes.ok) {
      const dt = await dtRes.json();
      const catSubs = dt?.catalog?.subjects as Array<{ id: string; nameEn: string }> | undefined;
      if (catSubs && catSubs.length > 0) {
        catalogLoadedRef.current = true;
        setSubjectOptions(catSubs.map((s) => ({ id: s.id, label: s.nameEn })));
      }
    }
  }, []);

  function persistTimer(state: StoredTimerState) {
    try {
      window.localStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify(state));
      window.dispatchEvent(new Event("mpsc_timer_sync"));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }

  function clearPersistedTimer() {
    try {
      window.localStorage.removeItem(TIMER_STORAGE_KEY);
      window.dispatchEvent(new Event("mpsc_timer_sync"));
    } catch {
      // Ignore
    }
  }

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/sessions", { cache: "no-store" }),
      fetch("/api/analytics", { cache: "no-store" }),
      fetch("/api/daily-tasks", { cache: "no-store" }),
      fetch("/api/timesheet", { cache: "no-store" }),
    ])
      .then(async ([sessRes, anaRes, dtRes, tsRes]) => {
        if (!active) return;
        if (sessRes.ok) {
          const d = await sessRes.json();
          setSessions(d.sessions || []);
        }
        if (anaRes.ok) {
          const a = await anaRes.json();
          setDailySummary(a.analytics?.dailySummary || null);
        }
        if (dtRes.ok) {
          const dt = await dtRes.json();
          const catSubs = dt?.catalog?.subjects as Array<{ id: string; nameEn: string }> | undefined;
          if (catSubs && catSubs.length > 0) {
            setSubjectOptions(catSubs.map((s) => ({ id: s.id, label: s.nameEn })));
          }
        }
        if (tsRes.ok) {
          const ts = await tsRes.json();
          const entry = ts?.timesheet?.activeTimerEntry ?? ts?.timesheet?.activeRunningEntry;
          if (entry) {
            syncGlobalStudyTimerFromServerEntry(entry);
            applyStoredTimer();
          }
        }
      })
      .catch(() => {});

    // Hydrate persisted focus timer & stay live-synced with Today's Study / Dashboard / IST Timesheet
    function applyStoredTimer() {
      const parsed = readGlobalStudyTimer() as StoredTimerState | null;
      if (!parsed) {
        setRunning(false);
        setAccumulatedSec(0);
        setStartedAtMs(null);
        setSeconds(0);
        tokenRef.current = "";
        dailyTaskIdRef.current = undefined;
        sessionIdRef.current = undefined;
        timesheetEntryIdRef.current = undefined;
        plannedMinutesRef.current = undefined;
        setLinkedTaskMeta({});
        return;
      }
      if (parsed.token) tokenRef.current = parsed.token;
      if (parsed.title) setTimerTitle(parsed.title);
      if (parsed.subjectId) setSubjectId(parsed.subjectId);
      if (parsed.chapterLabel) setChapterLabel(parsed.chapterLabel);
      dailyTaskIdRef.current = parsed.dailyTaskId;
      sessionIdRef.current = parsed.sessionId;
      timesheetEntryIdRef.current = parsed.timesheetEntryId;
      plannedMinutesRef.current = parsed.plannedMinutes;
      setLinkedTaskMeta({
        dailyTaskId: parsed.dailyTaskId,
        sessionId: parsed.sessionId,
        timesheetEntryId: parsed.timesheetEntryId,
        plannedMinutes: parsed.plannedMinutes,
      });
      const baseSec = parsed.accumulatedSec || 0;
      setAccumulatedSec(baseSec);
      if (parsed.running && parsed.startedAtMs) {
        const elapsed = Math.max(0, Math.floor((Date.now() - parsed.startedAtMs) / 1000));
        setStartedAtMs(parsed.startedAtMs);
        setRunning(true);
        setSeconds(baseSec + elapsed);
      } else {
        setStartedAtMs(null);
        setRunning(false);
        setSeconds(baseSec);
      }
    }

    Promise.resolve().then(() => {
      if (!active) return;
      setSelectedDate((prev) => prev || todayIsoDate());
      applyStoredTimer();
    });

    function handleTimerEvent() {
      if (active) applyStoredTimer();
    }
    function handleHistoryEvent() {
      if (active) {
        applyStoredTimer();
        refreshData();
      }
    }

    window.addEventListener(TIMER_SYNC_EVENT, handleTimerEvent);
    window.addEventListener("storage", handleTimerEvent);
    window.addEventListener(STUDY_HISTORY_SYNC_EVENT, handleHistoryEvent);

    return () => {
      active = false;
      window.removeEventListener(TIMER_SYNC_EVENT, handleTimerEvent);
      window.removeEventListener("storage", handleTimerEvent);
      window.removeEventListener(STUDY_HISTORY_SYNC_EVENT, handleHistoryEvent);
    };
  }, [refreshData]);

  useEffect(() => {
    if (!running || startedAtMs === null) return;
    const id = setInterval(() => {
      const elapsed = Math.max(0, Math.floor((Date.now() - startedAtMs) / 1000));
      setSeconds(accumulatedSec + elapsed);
    }, 1000);
    return () => clearInterval(id);
  }, [running, startedAtMs, accumulatedSec]);

  function startTimer() {
    if (!tokenRef.current) {
      tokenRef.current = `timer_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    }
    const now = Date.now();
    setStartedAtMs(now);
    setRunning(true);
    persistTimer({
      running: true,
      accumulatedSec,
      startedAtMs: now,
      title: timerTitle,
      subjectId,
      chapterLabel,
      token: tokenRef.current,
      dailyTaskId: dailyTaskIdRef.current,
      sessionId: sessionIdRef.current,
      timesheetEntryId: timesheetEntryIdRef.current,
      plannedMinutes: plannedMinutesRef.current,
    });

    // Resume paused server timer OR start a fresh linked IST Daily Timesheet entry
    if (timesheetEntryIdRef.current && accumulatedSec > 0) {
      fetch("/api/timesheet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "resume",
          entryId: timesheetEntryIdRef.current,
        }),
      }).catch(() => {});
    } else if (!timesheetEntryIdRef.current) {
      fetch("/api/timesheet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "start",
          taskTitle: timerTitle || "Focused Study Session",
          category: "STUDY_LEARNING",
          sourceType: dailyTaskIdRef.current || sessionIdRef.current ? "STUDY_PLAN" : "CUSTOM",
          sourceRefId: dailyTaskIdRef.current || sessionIdRef.current,
          plannedMinutes: plannedMinutesRef.current || 45,
          date: getIstDateKey(),
        }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((json) => {
          const entryId = json?.startedEntry?.id as string | undefined;
          if (!entryId) return;
          timesheetEntryIdRef.current = entryId;
          setLinkedTaskMeta((prev) => ({ ...prev, timesheetEntryId: entryId }));
          const cur = readGlobalStudyTimer() as StoredFocusTimerState | null;
          if (cur) {
            cur.timesheetEntryId = entryId;
            cur.token = `dte_${entryId}`;
            tokenRef.current = cur.token;
            window.localStorage.setItem(FOCUS_TIMER_STORAGE_KEY, JSON.stringify(cur));
            window.dispatchEvent(new Event(TIMER_SYNC_EVENT));
          }
        })
        .catch(() => {});
    }
  }

  function pauseTimer() {
    const extra = startedAtMs ? Math.max(0, Math.floor((Date.now() - startedAtMs) / 1000)) : 0;
    const nextAcc = accumulatedSec + extra;
    setAccumulatedSec(nextAcc);
    setStartedAtMs(null);
    setSeconds(nextAcc);
    setRunning(false);
    persistTimer({
      running: false,
      accumulatedSec: nextAcc,
      startedAtMs: null,
      title: timerTitle,
      subjectId,
      chapterLabel,
      token: tokenRef.current,
      dailyTaskId: dailyTaskIdRef.current,
      sessionId: sessionIdRef.current,
      timesheetEntryId: timesheetEntryIdRef.current,
      plannedMinutes: plannedMinutesRef.current,
    });
    if (timesheetEntryIdRef.current) {
      fetch("/api/timesheet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "pause",
          entryId: timesheetEntryIdRef.current,
        }),
      }).catch(() => {});
    }
  }

  function resetTimer() {
    setRunning(false);
    setAccumulatedSec(0);
    setStartedAtMs(null);
    setSeconds(0);
    tokenRef.current = "";
    dailyTaskIdRef.current = undefined;
    sessionIdRef.current = undefined;
    timesheetEntryIdRef.current = undefined;
    plannedMinutesRef.current = undefined;
    setLinkedTaskMeta({});
    clearPersistedTimer();
  }

  async function stopAndLog() {
    setErrorMsg("");
    setFeedback("");
    const extra =
      running && startedAtMs ? Math.max(0, Math.floor((Date.now() - startedAtMs) / 1000)) : 0;
    const totalSec = accumulatedSec + extra;
    setRunning(false);
    const mins = Math.max(1, Math.round(totalSec / 60));
    const safeAttempted = Math.max(0, Number(questionsAttempted) || 0);
    const safeCorrect = Math.min(safeAttempted, Math.max(0, Number(correctAnswers) || 0));
    const incorrect = Math.max(0, safeAttempted - safeCorrect);
    const needsRevision = revisionRequired || understandingRating <= 3;

    try {
      const res = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: timerTitle,
          subjectId,
          chapterLabel: chapterLabel || undefined,
          sessionType,
          minutes: mins,
          notes: timerNotes,
          completionOutcome,
          understandingRating,
          questionsAttempted: safeAttempted,
          correctAnswers: safeCorrect,
          incorrectAnswers: incorrect,
          revisionRequired: needsRevision,
          difficultyNotes: difficultyNotes || undefined,
          nextStudyFocus: nextStudyFocus || undefined,
          dailyTaskId: dailyTaskIdRef.current,
          sessionId: sessionIdRef.current,
          timesheetEntryId: timesheetEntryIdRef.current,
          clientSessionToken: tokenRef.current || `timer_${Date.now()}`,
        }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setErrorMsg(d.error || "Could not save study session. Your timer progress is preserved.");
        return;
      }
      setFeedback(
        `Saved ${mins} minute(s) • Outcome: ${completionOutcome} • Understanding: ${understandingRating}/5${
          needsRevision ? " • Added to tomorrow's Revision Queue" : ""
        } • Updated History, Daily Timesheet & Dashboard Overview.`
      );
      resetTimer();
      notifyStudyHistoryUpdated();
      setTimerNotes("");
      setChapterLabel("");
      setQuestionsAttempted(0);
      setCorrectAnswers(0);
      setRevisionRequired(false);
      setDifficultyNotes("");
      setNextStudyFocus("");
      refreshData();
    } catch {
      setErrorMsg("Network error while saving study session.");
    }
  }

  async function addManualLog(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    setFeedback("");
    const safeAttempted = Math.max(0, Number(manualMcqs) || 0);
    const safeCorrect = Math.min(safeAttempted, Math.max(0, Number(manualCorrect) || 0));
    const incorrect = Math.max(0, safeAttempted - safeCorrect);
    const needsRevision = manualRevision || manualRating <= 3;
    try {
      const res = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: manualTitle || "Manual Study Block",
          subjectId: manualSubjectId,
          chapterLabel: manualChapter || undefined,
          minutes: Number(manualMinutes),
          completionOutcome: manualOutcome,
          understandingRating: manualRating,
          questionsAttempted: safeAttempted,
          correctAnswers: safeCorrect,
          incorrectAnswers: incorrect,
          revisionRequired: needsRevision,
          difficultyNotes: manualDifficulty || undefined,
          nextStudyFocus: manualNextFocus || undefined,
          isManual: true,
          clientSessionToken: `manual_${Date.now()}`,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(d.error || "Could not log manual study block.");
        return;
      }
      setManualTitle("");
      setManualChapter("");
      setManualMcqs(0);
      setManualCorrect(0);
      setManualRevision(false);
      setManualDifficulty("");
      setManualNextFocus("");
      setFeedback(
        d.overlapWarning
          ? `Added ${manualMinutes}m (Manual). ${d.overlapWarning}`
          : `Added ${manualMinutes} minutes (Manual Entry)${
              needsRevision ? " & flagged for Revision Queue" : ""
            }.`
      );
      refreshData();
    } catch {
      setErrorMsg("Network error while adding manual study block.");
    }
  }

  async function deleteSession(sessionId: string) {
    setErrorMsg("");
    try {
      const res = await fetch(`/api/sessions?sessionId=${sessionId}`, { method: "DELETE" });
      if (res.ok) {
        setFeedback("Session record deleted.");
        refreshData();
      } else {
        const d = await res.json().catch(() => ({}));
        setErrorMsg(d.error || "Could not delete session.");
      }
    } catch {
      setErrorMsg("Network error while deleting session.");
    }
  }

  async function moveSessionToDate(sessionId: string, newDate: string) {
    if (!newDate) return;
    setErrorMsg("");
    try {
      const res = await fetch("/api/plans", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, newDate }),
      });
      if (res.ok) {
        setFeedback(`Rescheduled study block to ${newDate}.`);
        setSelectedDate(newDate);
        refreshData();
      } else {
        const d = await res.json().catch(() => ({}));
        setErrorMsg(d.error || "Could not move session date.");
      }
    } catch {
      setErrorMsg("Network error while moving session.");
    }
  }

  const displaySeconds =
    timerMode === "POMODORO"
      ? Math.max(0, 25 * 60 - seconds)
      : timerMode === "BREAK"
      ? Math.max(0, 5 * 60 - seconds)
      : seconds;
  const hh = String(Math.floor(displaySeconds / 3600)).padStart(2, "0");
  const mm = String(Math.floor((displaySeconds % 3600) / 60)).padStart(2, "0");
  const ss = String(displaySeconds % 60).padStart(2, "0");

  // Calendar Grid Computation (Selected Month & Week)
  const activeCalDate = selectedDate || todayIsoDate();
  const refDateObj = new Date(`${activeCalDate}T00:00:00.000Z`);
  const year = refDateObj.getUTCFullYear();
  const monthIdx = refDateObj.getUTCMonth();
  const daysInMonth = new Date(Date.UTC(year, monthIdx + 1, 0)).getUTCDate();
  const firstDow = (new Date(Date.UTC(year, monthIdx, 1)).getUTCDay() + 6) % 7; // Mon=0..Sun=6
  const monthLabel = refDateObj.toLocaleString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
  const monthDays: Array<string | null> = [
    ...Array.from({ length: firstDow }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => {
      const d = String(i + 1).padStart(2, "0");
      const m = String(monthIdx + 1).padStart(2, "0");
      return `${year}-${m}-${d}`;
    }),
  ];
  const weekDaysSlice = (() => {
    const dow = (refDateObj.getUTCDay() + 6) % 7;
    const startMs = refDateObj.getTime() - dow * 86400000;
    return Array.from({ length: 7 }, (_, i) => new Date(startMs + i * 86400000).toISOString().slice(0, 10));
  })();
  const visibleCalendarCells = calendarView === "MONTH" ? monthDays : weekDaysSlice;
  const sessionsForSelectedDate = sessions.filter((s) => s.date === activeCalDate);
  const selectedPlannedMins = sessionsForSelectedDate.reduce((a, b) => a + b.scheduledMinutes, 0);
  const selectedActualMins = sessionsForSelectedDate
    .filter((s) => s.status === "COMPLETED")
    .reduce((a, b) => a + (b.actualMinutes || b.scheduledMinutes), 0);

  return (
    <StudentShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-[#1f1216]">
              Study Timer &amp; Calendar
            </h1>
            <p className="text-xs text-[#6e5a60] mt-0.5">
              Track your real study hours, view daily tasks on the calendar, and reschedule missed sessions cleanly.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/timesheet"
              className="px-4 py-2 rounded-xl border border-[#e3cfd4] bg-white hover:bg-[#faf6f2] text-[#7a0d27] text-xs font-bold"
            >
              Daily Task Timesheet &amp; IST →
            </Link>
            <Link
              href="/my-plan"
              className="px-4 py-2 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white text-xs font-bold"
            >
              Open My Study Plan →
            </Link>
          </div>
        </div>

        {/* Today's Live Progress Strip */}
        {dailySummary && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                <div className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-[#7a0d27]" /> Planned vs Actual Today
                </div>
                <div className="text-lg font-extrabold text-slate-900 mt-1">
                  {formatMinutes(dailySummary.actualMinutes)} /{" "}
                  <span className="text-slate-500 text-sm">
                    {formatMinutes(dailySummary.plannedMinutes)}
                  </span>
                </div>
                <div className="text-[11px] text-emerald-700 font-semibold mt-0.5">
                  {dailySummary.completionPct}% daily completion
                </div>
              </div>
              <div className="bg-white rounded-2xl border border-[#eadcdf] p-4 shadow-xs">
                <div className="text-[11px] font-semibold text-[#6e5a60] flex items-center gap-1">
                  <Target className="w-3.5 h-3.5 text-[#7a0d27]" /> Today&apos;s MCQ vs Goal
                </div>
                <div className="text-lg font-extrabold text-slate-900 mt-1">
                  {dailySummary.mcqsAttempted} / {dailySummary.targetMcqs ?? 30} Qs
                </div>
                <div className="text-[11px] text-slate-600 mt-0.5">
                  Accuracy: <b>{dailySummary.mcqsAccuracyPct}%</b> (Target:{" "}
                  {dailySummary.targetScorePct ?? 65}%)
                </div>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                <div className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-amber-600" /> Recall &amp; Revisions
                </div>
                <div className="text-lg font-extrabold text-slate-900 mt-1">
                  {dailySummary.reviewNeededCount} flagged
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  {dailySummary.understandingAvg
                    ? `Avg understanding: ${dailySummary.understandingAvg}/5`
                    : "Queued when rating ≤ 3 or flagged"}
                </div>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                <div className="text-[11px] font-semibold text-slate-500">
                  Consistency &amp; Backlog
                </div>
                <div className="text-lg font-extrabold text-slate-900 mt-1">
                  {dailySummary.missedSessionsCount} missed
                </div>
                <div className="text-[11px] text-amber-700 mt-0.5">
                  {dailySummary.missedSessionsCount > 0 ? (
                    <Link href="/my-plan" className="underline font-semibold">
                      Trigger Adaptive Recovery
                    </Link>
                  ) : (
                    `Goal: ${dailySummary.targetConsistencyDays ?? 6} days/wk • Buffer: ${
                      dailySummary.preferredRestDay || "Sun Eve"
                    }`
                  )}
                </div>
              </div>
            </div>

            {(dailySummary.missSessionCause ||
              (dailySummary.biggestProblems && dailySummary.biggestProblems.length > 0)) && (
              <div className="p-3.5 rounded-2xl bg-[#faf6f2] border border-[#eadcdf] text-xs text-[#4b383d] flex flex-wrap items-center justify-between gap-2">
                <div>
                  <b className="text-[#7a0d27]">Your Architect Focus Reminders:</b>{" "}
                  {dailySummary.biggestProblems?.length
                    ? `Bottlenecks (${dailySummary.biggestProblems.join(", ")}) prioritised • `
                    : ""}
                  {dailySummary.missSessionCause
                    ? `Common blocker: "${dailySummary.missSessionCause}" • `
                    : ""}
                  Rest Window: {dailySummary.preferredRestDay || "Sunday Evening"}
                </div>
                <Link
                  href="/onboarding"
                  className="font-bold text-[#7a0d27] hover:underline shrink-0"
                >
                  Edit Onboarding Targets →
                </Link>
              </div>
            )}
          </div>
        )}

        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 font-medium">
            {errorMsg}
          </div>
        )}
        {feedback && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium">
            {feedback}
          </div>
        )}

        {/* Interactive Monthly / Weekly Calendar + Drag-and-Drop Scheduler */}
        <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-extrabold text-[#1f1216]">
                {monthLabel} &bull; Interactive Study Calendar
              </h2>
              <p className="text-[11px] text-[#6e5a60]">
                Click any date to inspect planned vs recorded study time, or drag any pending task below onto a date cell to reschedule.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCalendarView("WEEK")}
                className={`px-3 py-1 rounded-lg text-xs font-bold ${
                  calendarView === "WEEK"
                    ? "bg-[#7a0d27] text-white"
                    : "bg-[#faf6f2] border border-[#eadcdf] text-[#5e3942]"
                }`}
              >
                Week view
              </button>
              <button
                type="button"
                onClick={() => setCalendarView("MONTH")}
                className={`px-3 py-1 rounded-lg text-xs font-bold ${
                  calendarView === "MONTH"
                    ? "bg-[#7a0d27] text-white"
                    : "bg-[#faf6f2] border border-[#eadcdf] text-[#5e3942]"
                }`}
              >
                Month view
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 sm:gap-1.5 text-center text-[11px]">
            {["M", "T", "W", "T", "F", "S", "S"].map((lbl, idx) => (
              <div key={`${lbl}-${idx}`} className="font-bold text-[#6e5a60] py-1">
                {lbl}
              </div>
            ))}
            {visibleCalendarCells.map((dt, idx) => {
              if (!dt) return <div key={`empty-${idx}`} className="h-10 sm:h-12" />;
              const daySessions = sessions.filter((s) => s.date === dt);
              const isSelected = dt === activeCalDate;
              const hasDone = daySessions.some((s) => s.status === "COMPLETED");
              const hasPending = daySessions.some((s) => s.status === "PENDING");
              return (
                <button
                  key={dt}
                  type="button"
                  onClick={() => setSelectedDate(dt)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (dragSessionId) {
                      moveSessionToDate(dragSessionId, dt);
                      setDragSessionId(null);
                    }
                  }}
                  className={`h-10 sm:h-12 rounded-xl border p-0.5 sm:p-1 flex flex-col items-center justify-center transition ${
                    isSelected
                      ? "bg-[#7a0d27] text-white border-[#7a0d27] font-extrabold shadow-sm"
                      : "bg-[#faf6f2] hover:bg-[#fdf2f4] border-[#eadcdf] text-[#1f1216]"
                  }`}
                >
                  <span>{Number(dt.slice(8))}</span>
                  <div className="flex gap-1 mt-0.5">
                    {hasDone && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />}
                    {hasPending && <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="p-3.5 rounded-xl bg-[#faf6f2] border border-[#eadcdf] flex flex-wrap items-center justify-between gap-3 text-xs">
            <div>
              <span className="font-extrabold text-[#7a0d27]">Selected day – {activeCalDate}:</span>{" "}
              Planned: <b>{formatMinutes(selectedPlannedMins)}</b> &bull; Recorded:{" "}
              <b>{formatMinutes(selectedActualMins)}</b> ({sessionsForSelectedDate.length} task
              {sessionsForSelectedDate.length === 1 ? "" : "s"})
            </div>
            <div className="flex flex-wrap gap-1.5">
              {sessionsForSelectedDate.slice(0, 4).map((s) => (
                <span
                  key={s.id}
                  draggable={s.status !== "COMPLETED"}
                  onDragStart={() => setDragSessionId(s.id)}
                  title={s.status !== "COMPLETED" ? "Drag onto any calendar day to reschedule" : undefined}
                  className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold ${
                    s.status === "COMPLETED"
                      ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                      : "bg-white border-[#d8b8c0] text-[#1f1216] cursor-grab"
                  }`}
                >
                  {s.title.slice(0, 26)} ({s.scheduledMinutes}m)
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Persistent Live Focus Timer + Pomodoro Mode */}
          <div className="bg-slate-900 text-white rounded-2xl p-4 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-1 bg-slate-800 p-1 rounded-lg text-[10px] font-bold">
                {(
                  [
                    { id: "STOPWATCH", label: "Stopwatch" },
                    { id: "POMODORO", label: "Pomodoro 25m" },
                    { id: "BREAK", label: "Break 5m" },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      resetTimer();
                      setTimerMode(m.id);
                    }}
                    className={`px-2 py-1 rounded ${
                      timerMode === m.id ? "bg-sky-500 text-slate-950" : "text-slate-300"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={resetTimer}
                className="text-[11px] text-slate-400 hover:text-white flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" /> Reset
              </button>
            </div>
            <div className="text-4xl sm:text-5xl font-mono font-bold tracking-tight">
              {hh}:{mm}:{ss}
            </div>
            {(linkedTaskMeta.dailyTaskId || linkedTaskMeta.sessionId || linkedTaskMeta.timesheetEntryId) && (
              <div className="p-2.5 rounded-xl bg-emerald-950/70 border border-emerald-700/70 text-[11px] text-emerald-200 flex flex-wrap items-center justify-between gap-2">
                <span>
                  Synced Live:{" "}
                  <b>
                    {linkedTaskMeta.dailyTaskId
                      ? "Today's Daily Task"
                      : linkedTaskMeta.sessionId
                      ? "Today's Guided Plan"
                      : "IST Daily Timesheet"}
                  </b>
                  {linkedTaskMeta.plannedMinutes ? ` (${linkedTaskMeta.plannedMinutes} min target)` : ""}
                </span>
                <div className="flex gap-2">
                  <Link href="/today" className="underline hover:text-white font-semibold">
                    Today
                  </Link>
                  <Link href="/timesheet" className="underline hover:text-white font-semibold">
                    Timesheet
                  </Link>
                  <Link href="/dashboard" className="underline hover:text-white font-semibold">
                    Overview
                  </Link>
                </div>
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-2.5">
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-xs text-white"
              >
                {subjectOptions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
              <select
                value={sessionType}
                onChange={(e) =>
                  setSessionType(e.target.value as "STUDY" | "REVISION" | "PRACTICE" | "MOCK")
                }
                className="px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-xs text-white"
              >
                <option value="STUDY">Concept Study</option>
                <option value="REVISION">Spaced Revision</option>
                <option value="PRACTICE">MCQ Practice</option>
                <option value="MOCK">Mock Review</option>
              </select>
            </div>

            <input
              value={timerTitle}
              onChange={(e) => setTimerTitle(e.target.value)}
              placeholder="Enter study session title or topic"
              className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-xs text-white"
            />

            <input
              value={chapterLabel}
              onChange={(e) => setChapterLabel(e.target.value)}
              placeholder="Chapter or subtopic"
              className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-xs text-white"
            />

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Completed?</label>
                <select
                  value={completionOutcome}
                  onChange={(e) => setCompletionOutcome(e.target.value as "YES" | "PARTIAL" | "NO")}
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-white"
                >
                  <option value="YES">Yes, Finished</option>
                  <option value="PARTIAL">Partially Done</option>
                  <option value="NO">Still Pending</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Understanding (1-5)</label>
                <select
                  value={understandingRating}
                  onChange={(e) => setUnderstandingRating(Number(e.target.value) as 1 | 2 | 3 | 4 | 5)}
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-white"
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n}/5
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">MCQs Tried</label>
                <input
                  type="number"
                  min={0}
                  max={500}
                  value={questionsAttempted}
                  onChange={(e) => setQuestionsAttempted(Number(e.target.value))}
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">MCQs Correct</label>
                <input
                  type="number"
                  min={0}
                  max={questionsAttempted}
                  value={correctAnswers}
                  onChange={(e) => setCorrectAnswers(Number(e.target.value))}
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-white"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-2">
              <input
                value={difficultyNotes}
                onChange={(e) => setDifficultyNotes(e.target.value)}
                placeholder="Difficult areas / doubts..."
                className="px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-xs text-white"
              />
              <input
                value={nextStudyFocus}
                onChange={(e) => setNextStudyFocus(e.target.value)}
                placeholder="Next study focus..."
                className="px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-xs text-white"
              />
            </div>

            <textarea
              value={timerNotes}
              onChange={(e) => setTimerNotes(e.target.value)}
              rows={2}
              placeholder="Quick study notes..."
              className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-xs text-white"
            />

            <label className="flex items-center gap-2 text-xs text-slate-200">
              <input
                type="checkbox"
                checked={revisionRequired || understandingRating <= 3}
                onChange={(e) => setRevisionRequired(e.target.checked)}
              />
              Schedule automatic revision item (auto-enabled when understanding &le; 3)
            </label>

            <div className="flex flex-wrap gap-2">
              {!running ? (
                <button
                  onClick={startTimer}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-semibold flex items-center gap-1.5"
                >
                  <Play className="w-4 h-4" /> Start Timer
                </button>
              ) : (
                <button
                  onClick={pauseTimer}
                  className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-xs font-semibold flex items-center gap-1.5"
                >
                  <Pause className="w-4 h-4" /> Pause
                </button>
              )}
              <button
                onClick={stopAndLog}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold flex items-center gap-1.5"
              >
                <Square className="w-4 h-4" /> Stop &amp; Save Structured Log
              </button>
            </div>
          </div>

          {/* Manual Structured Study Entry */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h2 className="font-bold text-slate-900 flex items-center gap-2 text-sm">
              <PlusCircle className="w-4 h-4 text-[#7a0d27]" />
              Log Offline / Book Study Session
            </h2>
            <form onSubmit={addManualLog} className="space-y-3">
              <div className="grid sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Subject
                  </label>
                  <select
                    value={manualSubjectId}
                    onChange={(e) => setManualSubjectId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                  >
                    {subjectOptions.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Actual Minutes Studied
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={600}
                    value={manualMinutes}
                    onChange={(e) => setManualMinutes(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Topic / Activity Title
                </label>
                <input
                  value={manualTitle}
                  onChange={(e) => setManualTitle(e.target.value)}
                  required
                  placeholder="Enter topic or study activity title"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Chapter / Subtopic
                </label>
                <input
                  value={manualChapter}
                  onChange={(e) => setManualChapter(e.target.value)}
                  placeholder="Enter chapter or subtopic (optional)"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div>
                  <label className="block text-[10px] font-semibold text-slate-600 mb-1">
                    Completed?
                  </label>
                  <select
                    value={manualOutcome}
                    onChange={(e) => setManualOutcome(e.target.value as "YES" | "PARTIAL" | "NO")}
                    className="w-full px-2 py-1.5 rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="YES">Yes, Finished</option>
                    <option value="PARTIAL">Partially Done</option>
                    <option value="NO">Still Pending</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-600 mb-1">
                    Understanding
                  </label>
                  <select
                    value={manualRating}
                    onChange={(e) => setManualRating(Number(e.target.value) as 1 | 2 | 3 | 4 | 5)}
                    className="w-full px-2 py-1.5 rounded-lg border border-slate-300 bg-white"
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>
                        {n}/5
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-600 mb-1">
                    MCQs Tried
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={500}
                    value={manualMcqs}
                    onChange={(e) => setManualMcqs(Number(e.target.value))}
                    className="w-full px-2 py-1.5 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-600 mb-1">
                    Correct
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={manualMcqs}
                    value={manualCorrect}
                    onChange={(e) => setManualCorrect(Number(e.target.value))}
                    className="w-full px-2 py-1.5 rounded-lg border border-slate-300"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-2">
                <input
                  value={manualDifficulty}
                  onChange={(e) => setManualDifficulty(e.target.value)}
                  placeholder="Difficult areas..."
                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
                />
                <input
                  value={manualNextFocus}
                  onChange={(e) => setManualNextFocus(e.target.value)}
                  placeholder="Next focus..."
                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={manualRevision || manualRating <= 3}
                  onChange={(e) => setManualRevision(e.target.checked)}
                />
                Flag for spaced revision (+1 day)
              </label>

              <button
                type="submit"
                className="w-full bg-[#7a0d27] hover:bg-[#5e091e] text-white text-xs font-semibold px-4 py-2.5 rounded-xl"
              >
                Save Structured Manual Study Entry
              </button>
            </form>
          </div>
        </div>

        {/* Backlog & Rescheduling Manager (Phase 2) */}
        {(() => {
          const today = todayIsoDate();
          const backlogSessions = sessions.filter(
            (s) => s.status === "MISSED" || (s.status === "PENDING" && s.date < today)
          );
          if (backlogSessions.length === 0) return null;
          return (
            <div className="bg-amber-50/90 rounded-2xl border border-amber-300 p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-extrabold text-amber-950 text-sm">
                    Overdue &amp; Missed Session Backlog ({backlogSessions.length})
                  </h2>
                  <p className="text-[11px] text-amber-900">
                    Move individual missed blocks to today or let AI Study Architect safely place them into spare capacity without displacing revisions or mocks.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await fetch("/api/sessions?scope=unstarted-backlog", {
                        method: "DELETE",
                      });
                      const d = await res.json().catch(() => null);
                      setFeedback(
                        d?.removedCount
                          ? `Cleared ${d.removedCount} unstarted overdue block(s) while preserving your real study history.`
                          : "No unstarted backlog blocks to clear."
                      );
                      notifyStudyHistoryUpdated();
                      refreshData();
                    }}
                    className="px-3.5 py-2 rounded-xl border border-amber-400 bg-white hover:bg-amber-100 text-amber-950 text-xs font-bold"
                  >
                    Clear Unstarted Backlog (0m)
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await fetch("/api/plans", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ action: "reschedule" }),
                      });
                      const d = await res.json();
                      setFeedback(d.message || "Backlog rescheduled cleanly.");
                      notifyStudyHistoryUpdated();
                      refreshData();
                    }}
                    className="px-4 py-2 rounded-xl bg-amber-700 hover:bg-amber-800 text-white text-xs font-extrabold"
                  >
                    Auto-Reschedule Backlog Safely
                  </button>
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-2.5">
                {backlogSessions.slice(0, 6).map((bs) => (
                  <div
                    key={bs.id}
                    className="p-3 rounded-xl bg-white border border-amber-200 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 truncate">{bs.title}</div>
                      <div className="text-[11px] text-amber-800">
                        Missed on {bs.date} &bull; {bs.scheduledMinutes}m ({bs.sessionType})
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => moveSessionToDate(bs.id, today)}
                      className="px-3 py-1.5 rounded-lg bg-[#7a0d27] hover:bg-[#5e091e] text-white text-[11px] font-bold shrink-0"
                    >
                      Move to Today
                    </button>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}

        {/* Real Completed Study History & Active Upcoming Schedule (Sorted Newest History First) */}
        {(() => {
          const todayKey = todayIsoDate();
          const completedOrTracked = [...sessions]
            .filter((s) => s.status === "COMPLETED" || (s.actualMinutes || 0) > 0)
            .sort(
              (a, b) =>
                b.date.localeCompare(a.date) ||
                (b.completedAt || "").localeCompare(a.completedAt || "")
            );
          const upcomingScheduled = [...sessions]
            .filter((s) => s.status === "PENDING" && s.date >= todayKey)
            .sort((a, b) => a.date.localeCompare(b.date));
          const displayList = [...completedOrTracked, ...upcomingScheduled].slice(0, 25);

          return (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-bold text-slate-900 text-sm">
                    Real Study History &amp; Upcoming Schedule ({completedOrTracked.length} logged,{" "}
                    {upcomingScheduled.length} upcoming)
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Shows your actual completed &amp; tracked study sessions newest-first, followed by today &amp; upcoming blocks.
                  </p>
                </div>
                {upcomingScheduled.some(
                  (s) => !s.isManual && !s.dailyTaskId && (s.actualMinutes || 0) === 0
                ) && (
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await fetch("/api/sessions?scope=unstarted-auto", {
                        method: "DELETE",
                      });
                      const d = await res.json().catch(() => null);
                      setFeedback(
                        d?.removedCount
                          ? `Removed ${d.removedCount} unstarted auto-generated block(s); real history kept.`
                          : "No auto-generated blocks to remove."
                      );
                      notifyStudyHistoryUpdated();
                      refreshData();
                    }}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-[11px] font-bold"
                  >
                    Clear Unstarted Auto-Blocks
                  </button>
                )}
              </div>

              {displayList.length === 0 ? (
                <div className="p-6 rounded-xl bg-slate-50 border border-dashed border-slate-300 text-center text-xs text-slate-500">
                  No real study sessions or upcoming scheduled blocks yet. Start the Focus Timer above or log a Daily Study Task in Today&apos;s Study.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {displayList.map((s) => (
                    <div
                      key={s.id}
                      draggable={s.status !== "COMPLETED"}
                      onDragStart={() => setDragSessionId(s.id)}
                      className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="text-xs font-semibold text-slate-900 flex flex-wrap items-center gap-1.5">
                          <span>{s.title}</span>
                          {s.chapterLabel && (
                            <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px]">
                              {s.chapterLabel}
                            </span>
                          )}
                          {s.isManual && (
                            <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-semibold">
                              Manual
                            </span>
                          )}
                          {s.revisionRequired && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-semibold">
                              Revision Queued
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {s.date} • {s.sessionType} • Scheduled {formatMinutes(s.scheduledMinutes)} • Actual{" "}
                          {formatMinutes(s.actualMinutes)}
                          {s.completionOutcome ? ` • Outcome: ${s.completionOutcome}` : ""}
                          {s.understandingRating ? ` • Understanding: ${s.understandingRating}/5` : ""}
                          {typeof s.questionsAttempted === "number" && s.questionsAttempted > 0
                            ? ` • MCQs: ${s.correctAnswers ?? 0}/${s.questionsAttempted}`
                            : ""}
                        </div>
                        {(s.difficultyNotes || s.nextStudyFocus) && (
                          <div className="text-[11px] text-slate-600">
                            {s.difficultyNotes ? `Difficulties: ${s.difficultyNotes} ` : ""}
                            {s.nextStudyFocus ? `• Next: ${s.nextStudyFocus}` : ""}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Badge
                          tone={
                            s.status === "COMPLETED"
                              ? "green"
                              : s.status === "MISSED"
                              ? "red"
                              : "amber"
                          }
                        >
                          {s.status === "COMPLETED" ? "Done" : s.status === "MISSED" ? "Missed" : "Upcoming"}
                        </Badge>
                        <button
                          onClick={() => deleteSession(s.id)}
                          className="text-[11px] text-rose-600 hover:underline font-semibold"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })()}
      </div>
    </StudentShell>
  );
}
