"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Edit3,
  ExternalLink,
  FolderPlus,
  Layers,
  ListChecks,
  PauseCircle,
  PlayCircle,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Square,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { useAppStore } from "@/stores/app-store";
import { formatHm12h } from "@/lib/utils/routine-ui";
import { getIstDateKey } from "@/lib/utils/ist-time";
import {
  clearGlobalStudyTimerIfMatches,
  computeElapsedTimerSeconds,
  formatElapsedClock,
  launchGlobalStudyTimer,
  notifyStudyHistoryUpdated,
  readGlobalStudyTimer,
  STUDY_HISTORY_SYNC_EVENT,
  syncGlobalStudyTimerFromServerEntry,
  TIMER_SYNC_EVENT,
  type StoredFocusTimerState,
} from "@/lib/utils/timer";
import type {
  DailyPlanningMode,
  DailyStudyTask,
  DailyTaskPriority,
  DailyTaskStatus,
  StudySessionWindow,
} from "@/types/domain";
import type {
  CatalogChapterItem,
  CatalogSubjectItem,
  DailyTaskProgressSummary,
  DayCapacitySummary,
} from "@/services/daily-task-planner.service";

interface ApiPayload {
  studyDate: string;
  planningMode: DailyPlanningMode;
  examType: string;
  tasks: DailyStudyTask[];
  totalMatchingTasks?: number;
  allTasksCount: number;
  catalog?: {
    subjects: CatalogSubjectItem[];
    chaptersBySubject: Record<string, CatalogChapterItem[]>;
  };
  sessions: StudySessionWindow[];
  isWeeklyOffDay: boolean;
  capacity: DayCapacitySummary;
  progress: DailyTaskProgressSummary;
}

interface DraftTopicRow {
  localId: string;
  topicName: string;
  durationMinutes: number;
  priority: DailyTaskPriority;
  notes: string;
}

const PRIORITY_TONE: Record<DailyTaskPriority, "red" | "amber" | "slate"> = {
  HIGH: "red",
  MEDIUM: "amber",
  LOW: "slate",
};

const STATUS_BADGE: Record<
  DailyTaskStatus,
  { labelEn: string; labelMr: string; tone: "green" | "blue" | "amber" }
> = {
  COMPLETED: { labelEn: "Completed", labelMr: "पूर्ण", tone: "green" },
  IN_PROGRESS: { labelEn: "In Progress", labelMr: "सुरू आहे", tone: "blue" },
  PENDING: { labelEn: "Pending", labelMr: "प्रलंबित", tone: "amber" },
};

export function DailyStudyTaskPlanner({
  variant = "full",
  onTasksChanged,
}: {
  variant?: "full" | "dashboard";
  onTasksChanged?: () => void;
}) {
  const { lang } = useAppStore();
  const isMr = lang === "MR";
  const router = useRouter();

  const [selectedDate, setSelectedDate] = useState<string>(() => getIstDateKey());
  const [viewScope, setViewScope] = useState<"day" | "all">("day");
  const [statusFilter, setStatusFilter] = useState<"ALL" | DailyTaskStatus>("ALL");
  const [subjectFilter, setSubjectFilter] = useState<string>("ALL");
  const [taskSearchInput, setTaskSearchInput] = useState<string>("");
  const [debouncedTaskSearch, setDebouncedTaskSearch] = useState<string>("");
  const [taskPage, setTaskPage] = useState<number>(1);
  const catalogCacheRef = useRef<ApiPayload["catalog"] | undefined>(undefined);

  const [data, setData] = useState<ApiPayload | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [busyKey, setBusyKey] = useState<string>("");
  const [feedbackMsg, setFeedbackMsg] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [activeTimer, setActiveTimer] = useState<StoredFocusTimerState | null>(null);
  const [timerElapsedSec, setTimerElapsedSec] = useState<number>(0);

  // Toggle creation form in dashboard mode (open by default on full mode)
  const [creatorOpen, setCreatorOpen] = useState<boolean>(variant === "full");

  // Task Builder State (Create My Own Study Plan)
  const [subjectSearch, setSubjectSearch] = useState<string>("");
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>("sub_polity");
  const [selectedChapterId, setSelectedChapterId] = useState<string>("");
  const [sessionIndex, setSessionIndex] = useState<number>(0);
  const [customSessionTimeOverride, setCustomSessionTimeOverride] = useState<boolean>(false);
  const [manualSessionName, setManualSessionName] = useState<string>("Morning");
  const [manualStartHm, setManualStartHm] = useState<string>("06:00");
  const [manualEndHm, setManualEndHm] = useState<string>("08:00");
  const [draftTopics, setDraftTopics] = useState<DraftTopicRow[]>([
    { localId: "dt_1", topicName: "", durationMinutes: 45, priority: "HIGH", notes: "" },
  ]);

  // Custom Subject / Chapter Inline Forms
  const [addingCustomSubject, setAddingCustomSubject] = useState<boolean>(false);
  const [newCustomSubjectEn, setNewCustomSubjectEn] = useState<string>("");
  const [addingCustomChapter, setAddingCustomChapter] = useState<boolean>(false);
  const [newCustomChapterEn, setNewCustomChapterEn] = useState<string>("");

  // Edit / Reschedule Task Modal State
  const [editingTask, setEditingTask] = useState<DailyStudyTask | null>(null);
  const [editTopicName, setEditTopicName] = useState<string>("");
  const [editStudyDate, setEditStudyDate] = useState<string>("");
  const [editDuration, setEditDuration] = useState<number>(45);
  const [editPriority, setEditPriority] = useState<DailyTaskPriority>("MEDIUM");
  const [editStatus, setEditStatus] = useState<DailyTaskStatus>("PENDING");
  const [editSessionName, setEditSessionName] = useState<string>("Morning");
  const [editNotes, setEditNotes] = useState<string>("");

  const [expandedSubjects, setExpandedSubjects] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const id = window.setTimeout(() => {
      setDebouncedTaskSearch(taskSearchInput.trim());
      setTaskPage(1);
    }, 200);
    return () => window.clearTimeout(id);
  }, [taskSearchInput]);

  const applyPayloadDefaults = useCallback((json: ApiPayload) => {
    setErrorMsg("");
    if (json.catalog) {
      catalogCacheRef.current = json.catalog;
    }
    const mergedCatalog = json.catalog || catalogCacheRef.current;
    setData({ ...json, catalog: mergedCatalog });
    const subs = mergedCatalog?.subjects || [];
    if (subs.length > 0) {
      setSelectedSubjectId((prevSub) => {
        const validSub = subs.some((s) => s.id === prevSub) ? prevSub : subs[0].id;
        const chs = mergedCatalog?.chaptersBySubject[validSub] || [];
        if (chs.length > 0) {
          setSelectedChapterId((prevCh) =>
            prevCh && chs.some((c) => c.id === prevCh) ? prevCh : chs[0].id
          );
        }
        return validSub;
      });
    }
  }, []);

  const loadPlannerData = useCallback(async (forceCatalog = false) => {
    try {
      const hasCatalog = Boolean(catalogCacheRef.current?.subjects?.length) && !forceCatalog;
      const q = new URLSearchParams({
        date: selectedDate,
        scope: viewScope,
        includeCatalog: hasCatalog ? "0" : "1",
        ...(viewScope === "all" ? { page: String(taskPage), limit: "25" } : {}),
        ...(statusFilter !== "ALL" ? { status: statusFilter } : {}),
        ...(subjectFilter !== "ALL" ? { subjectId: subjectFilter } : {}),
        ...(debouncedTaskSearch ? { q: debouncedTaskSearch } : {}),
      });
      const res = await fetch(`/api/daily-tasks?${q.toString()}`, { cache: "no-store" });
      if (!res.ok) {
        const d = await res.json().catch(() => null);
        setErrorMsg(d?.error || "Could not load daily study tasks.");
        setLoading(false);
        return;
      }
      const json: ApiPayload = await res.json();
      applyPayloadDefaults(json);
    } catch {
      setErrorMsg("Network error loading daily task planner.");
    } finally {
      setLoading(false);
    }
  }, [selectedDate, viewScope, statusFilter, subjectFilter, debouncedTaskSearch, taskPage, applyPayloadDefaults]);

  useEffect(() => {
    let active = true;
    const hasCatalog = Boolean(catalogCacheRef.current?.subjects?.length);
    const q = new URLSearchParams({
      date: selectedDate,
      scope: viewScope,
      includeCatalog: hasCatalog ? "0" : "1",
      ...(viewScope === "all" ? { page: String(taskPage), limit: "25" } : {}),
      ...(statusFilter !== "ALL" ? { status: statusFilter } : {}),
      ...(subjectFilter !== "ALL" ? { subjectId: subjectFilter } : {}),
      ...(debouncedTaskSearch ? { q: debouncedTaskSearch } : {}),
    });
    fetch(`/api/daily-tasks?${q.toString()}`, { cache: "no-store" })
      .then(async (res) => {
        if (!active) return;
        if (!res.ok) {
          const d = await res.json().catch(() => null);
          setErrorMsg(d?.error || "Could not load daily study tasks.");
          setLoading(false);
          return;
        }
        const json: ApiPayload = await res.json();
        if (!active) return;
        applyPayloadDefaults(json);
        setLoading(false);
      })
      .catch(() => {
        if (active) {
          setErrorMsg("Network error loading daily task planner.");
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [selectedDate, viewScope, statusFilter, subjectFilter, debouncedTaskSearch, taskPage, applyPayloadDefaults]);

  const filteredCatalogSubjects = useMemo(() => {
    const subs = data?.catalog?.subjects || [];
    const q = subjectSearch.trim().toLowerCase();
    if (!q) return subs;
    return subs.filter(
      (s) => s.nameEn.toLowerCase().includes(q) || s.nameMr.toLowerCase().includes(q)
    );
  }, [data?.catalog?.subjects, subjectSearch]);

  const currentSubjectChapters = useMemo(() => {
    return data?.catalog?.chaptersBySubject[selectedSubjectId] || [];
  }, [data?.catalog?.chaptersBySubject, selectedSubjectId]);

  const sessions = useMemo(() => {
    if (data?.sessions && data.sessions.length > 0) return data.sessions;
    return [
      { sessionName: "Morning", startTime: "06:00", endTime: "08:00", durationMinutes: 120 },
      { sessionName: "Afternoon", startTime: "14:00", endTime: "15:00", durationMinutes: 60 },
      { sessionName: "Evening", startTime: "18:00", endTime: "20:00", durationMinutes: 120 },
      { sessionName: "Night", startTime: "21:00", endTime: "22:00", durationMinutes: 60 },
    ];
  }, [data?.sessions]);

  const selectedSessionWindow = sessions[sessionIndex] || sessions[0];
  const selectedSessionAllocatedMinutes = useMemo(() => {
    const name = customSessionTimeOverride ? manualSessionName : selectedSessionWindow?.sessionName;
    if (!name) return 0;
    return (data?.tasks || [])
      .filter((t) => t.studyDate === selectedDate && t.sessionName === name)
      .reduce((sum, t) => sum + t.durationMinutes, 0);
  }, [data?.tasks, selectedDate, customSessionTimeOverride, manualSessionName, selectedSessionWindow]);
  const selectedSessionCapacityMinutes = customSessionTimeOverride
    ? 120
    : selectedSessionWindow?.durationMinutes ?? 60;
  const selectedSessionRemainingMinutes = Math.max(
    0,
    selectedSessionCapacityMinutes - selectedSessionAllocatedMinutes
  );
  const draftTotalMinutes = draftTopics.reduce(
    (sum, t) => sum + (t.topicName.trim() ? Number(t.durationMinutes || 0) : 0),
    0
  );
  const projectedPlannedMinutes = (data?.capacity.plannedMinutes ?? 0) + draftTotalMinutes;
  const availableMinutes = data?.capacity.availableMinutes ?? 0;
  const draftExceedsAvailable =
    availableMinutes > 0 && projectedPlannedMinutes > availableMinutes;

  function handleSubjectChange(nextSubId: string) {
    setSelectedSubjectId(nextSubId);
    const chs = data?.catalog?.chaptersBySubject[nextSubId] || [];
    setSelectedChapterId(chs[0]?.id || "");
  }

  function addDraftTopicRow() {
    setDraftTopics((prev) => [
      ...prev,
      {
        localId: `dt_${Date.now()}_${prev.length}`,
        topicName: "",
        durationMinutes: 45,
        priority: "MEDIUM",
        notes: "",
      },
    ]);
  }

  function updateDraftTopicRow(localId: string, patch: Partial<DraftTopicRow>) {
    setDraftTopics((prev) =>
      prev.map((row) => (row.localId === localId ? { ...row, ...patch } : row))
    );
  }

  function removeDraftTopicRow(localId: string) {
    setDraftTopics((prev) => (prev.length > 1 ? prev.filter((r) => r.localId !== localId) : prev));
  }

  async function handleAddCustomSubject() {
    const trimmed = newCustomSubjectEn.trim();
    if (trimmed.length < 2) {
      setErrorMsg("Please enter a subject name (at least 2 characters).");
      return;
    }
    setBusyKey("custom_sub");
    setErrorMsg("");
    const res = await fetch("/api/custom-subjects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nameEn: trimmed }),
    });
    const d = await res.json().catch(() => null);
    setBusyKey("");
    if (!res.ok) {
      setErrorMsg(d?.error || "Could not create custom subject.");
      return;
    }
    setNewCustomSubjectEn("");
    setAddingCustomSubject(false);
    if (d?.subject?.id) {
      setSelectedSubjectId(d.subject.id);
      setSelectedChapterId("");
    }
    setFeedbackMsg(`Added subject "${trimmed}". Now add a chapter below!`);
    await loadPlannerData(true);
  }

  async function handleAddCustomChapter() {
    const trimmed = newCustomChapterEn.trim();
    if (trimmed.length < 2) {
      setErrorMsg("Please enter a chapter title (at least 2 characters).");
      return;
    }
    setBusyKey("custom_ch");
    setErrorMsg("");
    const res = await fetch("/api/custom-chapters", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subjectId: selectedSubjectId, titleEn: trimmed }),
    });
    const d = await res.json().catch(() => null);
    setBusyKey("");
    if (!res.ok) {
      setErrorMsg(d?.error || "Could not create custom chapter.");
      return;
    }
    setNewCustomChapterEn("");
    setAddingCustomChapter(false);
    if (d?.chapter?.id) {
      setSelectedChapterId(d.chapter.id);
    }
    setFeedbackMsg(`Added chapter "${trimmed}".`);
    await loadPlannerData(true);
  }

  async function handleSaveSelfTasks(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    setFeedbackMsg("");

    const validTopics = draftTopics
      .filter((t) => t.topicName.trim().length >= 2)
      .map((t) => ({
        topicName: t.topicName.trim(),
        durationMinutes: Math.max(5, Math.min(600, Number(t.durationMinutes) || 45)),
        priority: t.priority,
        notes: t.notes.trim() || undefined,
      }));

    if (validTopics.length === 0) {
      setErrorMsg("Please enter at least one topic name (e.g., Article 12 – Definition of State).");
      return;
    }

    const sub = data?.catalog?.subjects.find((s) => s.id === selectedSubjectId);
    const ch = currentSubjectChapters.find((c) => c.id === selectedChapterId);

    const resolvedSessionName = customSessionTimeOverride
      ? manualSessionName.trim() || "Custom Session"
      : selectedSessionWindow.sessionName;
    const resolvedStart = customSessionTimeOverride
      ? manualStartHm
      : selectedSessionWindow.startTime;
    const resolvedEnd = customSessionTimeOverride
      ? manualEndHm
      : selectedSessionWindow.endTime;

    setBusyKey("save_tasks");
    const idempotencyKey = `dt_${selectedDate}_${Date.now()}`;
    const res = await fetch("/api/daily-tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "create",
        studyDate: selectedDate,
        subjectId: selectedSubjectId,
        subjectName: sub?.nameEn,
        chapterId: ch?.id || `custom_ch_${selectedSubjectId}`,
        chapterName: ch?.titleEn || sub?.nameEn || "General Study",
        topics: validTopics,
        sessionName: resolvedSessionName,
        sessionStartTime: resolvedStart,
        sessionEndTime: resolvedEnd,
        idempotencyKey,
      }),
    });
    const json = await res.json().catch(() => null);
    setBusyKey("");
    if (!res.ok) {
      setErrorMsg(json?.error || "Could not save daily study tasks.");
      return;
    }

    setDraftTopics([
      { localId: `dt_${Date.now()}`, topicName: "", durationMinutes: 45, priority: "MEDIUM", notes: "" },
    ]);
    setFeedbackMsg(
      `Saved ${validTopics.length} topic${validTopics.length === 1 ? "" : "s"} to your ${selectedDate} study schedule (${resolvedSessionName}).`
    );
    notifyStudyHistoryUpdated();
    onTasksChanged?.();
    await loadPlannerData();
  }

  async function handleSwitchPlanningMode(mode: DailyPlanningMode) {
    setBusyKey("switch_mode");
    setErrorMsg("");
    await fetch("/api/daily-tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "set-planning-mode", mode }),
    });
    setBusyKey("");
    setFeedbackMsg(
      mode === "CUSTOM_SELF"
        ? "Switched to My Own Study Plan — your existing tasks remain completely safe."
        : "Switched to MyPrepMaster Suggestions — click 'Generate Suggested Tasks' anytime."
    );
    await loadPlannerData();
  }

  async function handleGenerateSuggestions() {
    setBusyKey("gen_suggestions");
    setErrorMsg("");
    setFeedbackMsg("");
    const res = await fetch("/api/daily-tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "generate-suggestions", studyDate: selectedDate }),
    });
    const json = await res.json().catch(() => null);
    setBusyKey("");
    if (!res.ok) {
      setErrorMsg(json?.error || "Could not generate suggestions.");
      return;
    }
    const added = json?.createdTasks?.length ?? 0;
    setFeedbackMsg(
      added > 0
        ? `Added ${added} MyPrepMaster suggested task(s) for ${selectedDate}. You can edit, mark progress, or remove any of them.`
        : `Your ${selectedDate} schedule is already filled — edit durations or add custom tasks anytime.`
    );
    notifyStudyHistoryUpdated();
    onTasksChanged?.();
    await loadPlannerData();
  }

  async function handleStartTaskTimer(
    task: DailyStudyTask,
    openTarget?: "calendar" | "timesheet"
  ) {
    setBusyKey(task.id);
    setErrorMsg("");

    // 1. Mark task IN_PROGRESS in DailyStudyTask DB
    const patchRes = await fetch(`/api/daily-tasks/${task.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "IN_PROGRESS" }),
    });
    if (!patchRes.ok) {
      setBusyKey("");
      setErrorMsg("Could not start task status.");
      return;
    }

    // 2. Start live IST entry in Daily Timesheet (syncs DB + auto-stops any previous task safely)
    let startedEntryId: string | undefined;
    try {
      const tsRes = await fetch("/api/timesheet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "start",
          taskTitle: `${task.subjectName}: ${task.topicName}`,
          category: "STUDY_LEARNING",
          sourceType: "STUDY_PLAN",
          sourceRefId: task.id,
          plannedMinutes: task.durationMinutes,
          date: getIstDateKey(),
        }),
      });
      if (tsRes.ok) {
        const tsJson = await tsRes.json().catch(() => null);
        startedEntryId = tsJson?.startedEntry?.id;
      }
    } catch {
      // Non-blocking fallback
    }

    // 3. Activate shared global Focus Timer (Calendar, Overview, Topbar Timer Pill)
    launchGlobalStudyTimer({
      title: `${task.subjectName}: ${task.topicName}`,
      subjectId: task.subjectId,
      chapterLabel: task.chapterName,
      dailyTaskId: task.id,
      timesheetEntryId: startedEntryId,
      plannedMinutes: task.durationMinutes,
      source: "TODAY_DAILY_TASK",
    });

    setBusyKey("");
    setFeedbackMsg(
      `Started "${task.topicName}" — Timer running live across Today's Study, Calendar Timer, IST Daily Timesheet & Dashboard Overview.`
    );
    notifyStudyHistoryUpdated();
    onTasksChanged?.();
    await loadPlannerData();

    if (openTarget === "calendar") {
      router.push("/calendar");
    } else if (openTarget === "timesheet") {
      router.push("/timesheet");
    }
  }

  async function handlePauseOrResumeTimer() {
    if (!activeTimer) return;
    setBusyKey("timer_toggle");
    setErrorMsg("");
    try {
      const action = activeTimer.running ? "pause" : "resume";
      if (activeTimer.timesheetEntryId) {
        const res = await fetch("/api/timesheet", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action, entryId: activeTimer.timesheetEntryId }),
        });
        if (res.ok) {
          const json = await res.json().catch(() => null);
          const updatedEntry = json?.pausedEntry || json?.resumedEntry || json?.timesheet?.activeTimerEntry;
          if (updatedEntry) {
            syncGlobalStudyTimerFromServerEntry(updatedEntry);
            setBusyKey("");
            return;
          }
        }
      }
      // Fallback local toggle when timer wasn't server-backed
      const now = Date.now();
      const nextAcc = computeElapsedTimerSeconds(activeTimer);
      window.localStorage.setItem(
        "mpsc_architect_focus_timer_v1",
        JSON.stringify({
          ...activeTimer,
          running: !activeTimer.running,
          accumulatedSec: nextAcc,
          startedAtMs: !activeTimer.running ? now : null,
        })
      );
      window.dispatchEvent(new Event(TIMER_SYNC_EVENT));
    } finally {
      setBusyKey("");
    }
  }

  async function handleQuickStatusChange(task: DailyStudyTask, status: DailyTaskStatus) {
    if (status === "IN_PROGRESS") {
      await handleStartTaskTimer(task);
      return;
    }
    const prevSnapshot = data;
    // Optimistic task list update with immediate rollback on error
    setData((prev) =>
      prev
        ? {
            ...prev,
            tasks: prev.tasks.map((t) =>
              t.id === task.id ? { ...t, status } : t
            ),
          }
        : prev
    );
    setBusyKey(task.id);
    setErrorMsg("");
    try {
      const res = await fetch(`/api/daily-tasks/${task.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        setData(prevSnapshot);
        setErrorMsg("Could not update task status.");
        return;
      }
      if (status === "COMPLETED") {
        clearGlobalStudyTimerIfMatches({ dailyTaskId: task.id });
        setFeedbackMsg(
          `Completed "${task.topicName}" — updated Dashboard Overview, Calendar History & Daily Timesheet.`
        );
      } else {
        setFeedbackMsg(`Reopened "${task.topicName}" to ${status.toLowerCase()}.`);
      }
      notifyStudyHistoryUpdated();
      onTasksChanged?.();
      await loadPlannerData();
    } catch {
      setData(prevSnapshot);
      setErrorMsg("Network error updating task status.");
    } finally {
      setBusyKey("");
    }
  }

  async function handleDeleteTask(task: DailyStudyTask) {
    const prevSnapshot = data;
    setData((prev) =>
      prev
        ? {
            ...prev,
            tasks: prev.tasks.filter((t) => t.id !== task.id),
          }
        : prev
    );
    setBusyKey(task.id);
    setErrorMsg("");
    try {
      const res = await fetch(`/api/daily-tasks?id=${encodeURIComponent(task.id)}&date=${selectedDate}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        setData(prevSnapshot);
        setErrorMsg("Could not delete task.");
        return;
      }
      clearGlobalStudyTimerIfMatches({ dailyTaskId: task.id });
      setFeedbackMsg(`Removed "${task.topicName}".`);
      notifyStudyHistoryUpdated();
      onTasksChanged?.();
      await loadPlannerData();
    } catch {
      setData(prevSnapshot);
      setErrorMsg("Network error deleting task.");
    } finally {
      setBusyKey("");
    }
  }

  function openEditModal(task: DailyStudyTask) {
    setEditingTask(task);
    setEditTopicName(task.topicName);
    setEditStudyDate(task.studyDate);
    setEditDuration(task.durationMinutes);
    setEditPriority(task.priority);
    setEditStatus(task.status);
    setEditSessionName(task.sessionName);
    setEditNotes(task.notes || "");
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingTask) return;
    setBusyKey("edit_save");
    setErrorMsg("");
    const matchedSlot = sessions.find((s) => s.sessionName === editSessionName);
    const res = await fetch(`/api/daily-tasks/${editingTask.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        topicName: editTopicName.trim(),
        studyDate: editStudyDate,
        durationMinutes: Number(editDuration),
        priority: editPriority,
        status: editStatus,
        sessionName: editSessionName,
        ...(matchedSlot
          ? { sessionStartTime: matchedSlot.startTime, sessionEndTime: matchedSlot.endTime }
          : {}),
        notes: editNotes.trim(),
      }),
    });
    setBusyKey("");
    if (!res.ok) {
      const d = await res.json().catch(() => null);
      setErrorMsg(d?.error || "Could not update task.");
      return;
    }
    setEditingTask(null);
    setFeedbackMsg(`Updated "${editTopicName.trim()}".`);
    notifyStudyHistoryUpdated();
    onTasksChanged?.();
    await loadPlannerData();
  }

  useEffect(() => {
    function syncTimerFromStorage() {
      const cur = readGlobalStudyTimer();
      setActiveTimer(cur);
      setTimerElapsedSec(computeElapsedTimerSeconds(cur));
    }
    function handleExternalHistorySync() {
      syncTimerFromStorage();
      void loadPlannerData();
    }
    Promise.resolve().then(syncTimerFromStorage);
    const interval = window.setInterval(syncTimerFromStorage, 1000);
    window.addEventListener(TIMER_SYNC_EVENT, syncTimerFromStorage);
    window.addEventListener("storage", syncTimerFromStorage);
    window.addEventListener(STUDY_HISTORY_SYNC_EVENT, handleExternalHistorySync);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener(TIMER_SYNC_EVENT, syncTimerFromStorage);
      window.removeEventListener("storage", syncTimerFromStorage);
      window.removeEventListener(STUDY_HISTORY_SYNC_EVENT, handleExternalHistorySync);
    };
  }, [loadPlannerData]);

  const prog = data?.progress;
  const tasksList = data?.tasks || [];
  const remainingTasksList = tasksList.filter((t) => t.status !== "COMPLETED");
  const completedTasksList = tasksList.filter((t) => t.status === "COMPLETED");

  return (
    <div className="space-y-5">
      {/* Header & Daily Progress Bar */}
      <div className="bg-white rounded-2xl border border-[#eadcdf] p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[#f1e5e8] pb-3.5">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#fdf2f4] border border-[#e7c5ce] text-[#7a0d27] text-[10px] font-extrabold uppercase tracking-wider mb-1">
              <ListChecks className="w-3 h-3" />
              {isMr ? "माझी दैनिक अभ्यास कार्ये" : "My Daily Study Tasks"} &bull;{" "}
              {data?.planningMode === "MYPREPMASTER_SUGGESTIONS"
                ? isMr ? "शिफारस केलेली योजना" : "MyPrepMaster Suggestions"
                : isMr ? "स्वतःची योजना" : "My Own Study Plan"}
            </div>
            <h2 className="text-base sm:text-lg font-extrabold text-[#1f1216]">
              {isMr ? `दैनिक अभ्यास प्रगती (${selectedDate})` : `Today's Study Progress (${selectedDate})`}
            </h2>
            <p className="text-[11px] text-[#6e5a60]">
              {isMr
                ? "केवळ आपण स्वतः पूर्ण केल्यावरच घटक पूर्ण मानला जातो."
                : "Topics count as completed only when you explicitly mark them Completed — never auto-completed when time passes."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => {
                if (e.target.value) setSelectedDate(e.target.value);
              }}
              className="px-2.5 py-1.5 rounded-xl border border-[#e3cfd4] bg-[#faf6f2] text-xs font-bold text-[#1f1216]"
              aria-label="Select study date"
            />
            {variant === "dashboard" && (
              <>
                <button
                  type="button"
                  onClick={() => setCreatorOpen((v) => !v)}
                  className="px-3 py-1.5 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white text-xs font-extrabold inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> {creatorOpen ? "Hide Task Form" : "Add Study Task"}
                </button>
                <Link
                  href="/today"
                  className="px-3 py-1.5 rounded-xl border border-[#e3cfd4] hover:bg-[#fdf2f4] text-[#7a0d27] text-xs font-bold"
                >
                  Open Full Planner →
                </Link>
              </>
            )}
          </div>
        </div>

        {loading && !data ? (
          <div className="space-y-3 animate-pulse" aria-busy="true">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-16 rounded-xl bg-[#faf6f2] border border-[#eadcdf]" />
              ))}
            </div>
            <div className="h-3 rounded-full bg-[#f4e8eb]" />
            <div className="h-24 rounded-xl bg-[#faf6f2] border border-[#eadcdf]" />
          </div>
        ) : (
          <>
            {/* 5 Progress Tiles */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
              <div className="p-3 rounded-xl bg-[#faf6f2] border border-[#eadcdf]">
                <div className="text-[11px] text-[#6e5a60] font-semibold">
                  {isMr ? "एकूण कार्ये" : "Total Tasks"}
                </div>
                <div className="text-xl font-extrabold text-[#1f1216] mt-0.5">
                  {prog?.totalTasks ?? 0}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                <div className="text-[11px] text-emerald-800 font-semibold">
                  {isMr ? "पूर्ण" : "Completed"}
                </div>
                <div className="text-xl font-extrabold text-emerald-900 mt-0.5">
                  {prog?.completedTasks ?? 0}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-blue-50 border border-blue-200">
                <div className="text-[11px] text-blue-800 font-semibold">
                  {isMr ? "सुरू असलेले" : "In Progress"}
                </div>
                <div className="text-xl font-extrabold text-blue-900 mt-0.5">
                  {prog?.inProgressTasks ?? 0}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
                <div className="text-[11px] text-amber-900 font-semibold">
                  {isMr ? "उर्वरित" : "Remaining"}
                </div>
                <div className="text-xl font-extrabold text-amber-950 mt-0.5">
                  {prog?.remainingTasks ?? 0}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#faf6f2] border border-[#eadcdf]">
                <div className="text-[11px] text-[#6e5a60] font-semibold">Planned / Tracked</div>
                <div className="text-base font-extrabold text-[#1f1216] mt-0.5">
                  {prog?.plannedHours ?? 0}h{" "}
                  <span className="text-[11px] font-semibold text-emerald-700">
                    ({prog?.actualTrackedHours ?? 0}h tracked)
                  </span>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-gradient-to-br from-[#7a0d27] to-[#4e0718] text-white">
                <div className="text-[11px] text-[#f8d77d] font-semibold">
                  {isMr ? "दैनिक पूर्णता" : "Daily Completion"}
                </div>
                <div className="text-xl font-extrabold mt-0.5">
                  {prog?.dailyCompletionPct ?? 0}%
                </div>
              </div>
            </div>

            {/* Visual Daily Progress Bar + Weekly/Monthly Comparison */}
            <div className="space-y-2">
              <div className="h-3 rounded-full bg-[#f4e8eb] overflow-hidden border border-[#e7d2d7]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#7a0d27] to-emerald-600 transition-all duration-300"
                  style={{ width: `${Math.min(100, prog?.dailyCompletionPct ?? 0)}%` }}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5d4249]">
                <span>
                  Weekly Rate (7d): <b>{prog?.weeklyStats.completionPct ?? 0}%</b> (
                  {prog?.weeklyStats.completedTasks ?? 0}/{prog?.weeklyStats.totalTasks ?? 0}) &bull;{" "}
                  Monthly Rate (30d): <b>{prog?.monthlyStats.completionPct ?? 0}%</b> (
                  {prog?.monthlyStats.completedTasks ?? 0}/{prog?.monthlyStats.totalTasks ?? 0})
                </span>
                <span>
                  All-time Topics Completed: <b>{prog?.overallStats.totalTopicsCompleted ?? 0}</b> of{" "}
                  <b>{prog?.overallStats.totalTopicsAdded ?? 0}</b>
                </span>
              </div>
            </div>

            {/* Live Cross-Synced Study Timer Banner */}
            {activeTimer && (activeTimer.running || timerElapsedSec > 0) && (
              <div className="p-3.5 rounded-xl bg-gradient-to-r from-[#5a081c] to-[#7a0d27] text-white flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <div className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#f8d77d]">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        activeTimer.running ? "bg-emerald-400 animate-ping" : "bg-amber-300"
                      }`}
                    />
                    {activeTimer.running ? "Live Study Timer" : "Paused Study Timer"} • Synced to Calendar, IST Timesheet &amp; Overview
                  </div>
                  <div className="text-xs sm:text-sm font-extrabold truncate">
                    {activeTimer.title}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <span className="px-3 py-1 rounded-lg bg-black/30 font-mono text-sm sm:text-base font-extrabold tabular-nums">
                    {formatElapsedClock(timerElapsedSec)}
                  </span>
                  <button
                    type="button"
                    disabled={busyKey === "timer_toggle"}
                    onClick={() => void handlePauseOrResumeTimer()}
                    className="px-3 py-1.5 rounded-lg bg-white text-[#7a0d27] hover:bg-[#fdf2f4] text-[11px] font-extrabold inline-flex items-center gap-1"
                  >
                    {activeTimer.running ? (
                      <>
                        <PauseCircle className="w-3.5 h-3.5" /> Pause
                      </>
                    ) : (
                      <>
                        <PlayCircle className="w-3.5 h-3.5" /> Resume
                      </>
                    )}
                  </button>
                  <Link
                    href="/calendar"
                    className="px-3 py-1.5 rounded-lg bg-[#e5b339] hover:bg-[#d49a24] text-[#2b1016] text-[11px] font-extrabold inline-flex items-center gap-1"
                  >
                    <ExternalLink className="w-3 h-3" /> Timer &amp; Calendar
                  </Link>
                  <Link
                    href="/timesheet"
                    className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[11px] font-bold inline-flex items-center gap-1"
                  >
                    <Clock className="w-3 h-3" /> IST Timesheet
                  </Link>
                  {activeTimer.dailyTaskId && (
                    <button
                      type="button"
                      disabled={busyKey === activeTimer.dailyTaskId}
                      onClick={() => {
                        const t = tasksList.find((x) => x.id === activeTimer.dailyTaskId);
                        if (t) {
                          void handleQuickStatusChange(t, "COMPLETED");
                        }
                      }}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-extrabold inline-flex items-center gap-1"
                    >
                      <Square className="w-3 h-3 fill-current" /> Stop &amp; Complete
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Capacity Warning Banner */}
            {data?.capacity.warningMessage && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-950 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span className="font-semibold">{data.capacity.warningMessage}</span>
              </div>
            )}

            {/* Planning Mode Switcher (Switch anytime without losing existing tasks) */}
            <div className="p-3 rounded-xl bg-[#faf6f2] border border-[#eadcdf] flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-bold text-[#1f1216] mr-1">
                  {isMr ? "अभ्यास योजना पद्धत:" : "Planning Mode:"}
                </span>
                <button
                  type="button"
                  disabled={busyKey === "switch_mode"}
                  onClick={() => handleSwitchPlanningMode("CUSTOM_SELF")}
                  className={`px-3 py-1.5 rounded-lg font-bold border transition ${
                    data?.planningMode !== "MYPREPMASTER_SUGGESTIONS"
                      ? "bg-[#7a0d27] text-white border-[#7a0d27]"
                      : "bg-white text-[#3b2329] border-[#e3cfd4] hover:border-[#7a0d27]"
                  }`}
                >
                  Create My Own Study Plan
                </button>
                <button
                  type="button"
                  disabled={busyKey === "switch_mode"}
                  onClick={() => handleSwitchPlanningMode("MYPREPMASTER_SUGGESTIONS")}
                  className={`px-3 py-1.5 rounded-lg font-bold border transition ${
                    data?.planningMode === "MYPREPMASTER_SUGGESTIONS"
                      ? "bg-[#7a0d27] text-white border-[#7a0d27]"
                      : "bg-white text-[#3b2329] border-[#e3cfd4] hover:border-[#7a0d27]"
                  }`}
                >
                  Take MyPrepMaster Suggestions
                </button>
              </div>
              <button
                type="button"
                disabled={busyKey === "gen_suggestions"}
                onClick={handleGenerateSuggestions}
                className="px-3 py-1.5 rounded-lg bg-[#e5b339] hover:bg-[#d49a24] text-[#2b1016] text-xs font-extrabold inline-flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {busyKey === "gen_suggestions"
                  ? "Generating..."
                  : "Suggest Tasks for This Day"}
              </button>
            </div>
          </>
        )}
      </div>

      {feedbackMsg && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-semibold">
          {feedbackMsg}
        </div>
      )}
      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 font-semibold">
          {errorMsg}
        </div>
      )}

      {/* Daily Study Sessions Overview + Custom Subject/Chapter/Multi-Topic Task Builder */}
      {creatorOpen && (
        <div className="grid lg:grid-cols-12 gap-5 items-start">
          {/* Left 4 cols: Student's Daily Study Sessions */}
          <div className="lg:col-span-4 bg-white rounded-2xl border border-[#eadcdf] p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-[#1f1216] flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-[#7a0d27]" />
                  {isMr ? "दैनिक अभ्यास सत्रे" : "Daily Study Sessions"}
                </h3>
                <p className="text-[11px] text-[#6e5a60]">
                  Available study budget:{" "}
                  <b>{((data?.capacity.availableMinutes ?? 360) / 60).toFixed(1)} hrs</b>
                </p>
              </div>
              <Link
                href="/settings/study"
                className="text-[11px] font-bold text-[#7a0d27] hover:underline"
              >
                Edit Routine
              </Link>
            </div>

            {data?.isWeeklyOffDay ? (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                {selectedDate} is configured as a Weekly Off / Busy Day in your routine. You can still schedule optional topics below.
              </div>
            ) : null}

            <div className="space-y-2">
              {sessions.map((s, idx) => {
                const sessionTasks = tasksList.filter((t) => t.sessionName === s.sessionName);
                const bookedMin = sessionTasks.reduce((sum, t) => sum + t.durationMinutes, 0);
                const selected = !customSessionTimeOverride && sessionIndex === idx;
                return (
                  <button
                    key={`${s.sessionName}-${s.startTime}`}
                    type="button"
                    onClick={() => {
                      setCustomSessionTimeOverride(false);
                      setSessionIndex(idx);
                    }}
                    className={`w-full text-left p-3 rounded-xl border transition space-y-1 ${
                      selected
                        ? "bg-[#fdf4f6] border-[#7a0d27] shadow-2xs"
                        : "bg-[#faf6f2]/75 border-[#eadcdf] hover:border-[#cfaab4]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-extrabold text-[#1f1216]">{s.sessionName}</span>
                      <span className="font-bold text-[#7a0d27]">
                        {Math.round((s.durationMinutes / 60) * 10) / 10} hr
                      </span>
                    </div>
                    <div className="text-[11px] text-[#5d4249]">
                      {formatHm12h(s.startTime)} – {formatHm12h(s.endTime)}
                    </div>
                    <div className="flex items-center justify-between text-[10px] pt-1">
                      <span className="text-[#6e5a60]">
                        {sessionTasks.length} task(s) assigned
                      </span>
                      <span
                        className={`font-bold ${
                          bookedMin > s.durationMinutes ? "text-amber-700" : "text-emerald-700"
                        }`}
                      >
                        {bookedMin}m / {s.durationMinutes}m planned
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right 8 cols: Self-Created Subject -> Chapter -> Multiple Topics Form */}
          <form
            onSubmit={handleSaveSelfTasks}
            className="lg:col-span-8 bg-white rounded-2xl border border-[#eadcdf] p-4 sm:p-5 shadow-xs space-y-4 text-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f1e5e8] pb-3">
              <div>
                <h3 className="text-sm sm:text-base font-extrabold text-[#1f1216] flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-[#7a0d27]" />
                  {isMr ? "स्वतःचे दैनंदिन अभ्यास घटक जोडा" : "Add Study Topics to Your Daily Plan"}
                </h3>
                <p className="text-[11px] text-[#6e5a60]">
                  Pick a subject &amp; chapter (or add your own custom ones), enter any topic name, and assign it to a session.
                </p>
              </div>
              <Badge tone={draftExceedsAvailable ? "red" : "green"}>
                Projected Day Total: {(projectedPlannedMinutes / 60).toFixed(1)}h /{" "}
                {(availableMinutes / 60).toFixed(1)}h
              </Badge>
            </div>

            {draftExceedsAvailable && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-950 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span>
                  Adding these topics will reach <b>{(projectedPlannedMinutes / 60).toFixed(1)} hrs</b> on {selectedDate}, which exceeds your{" "}
                  <b>{(availableMinutes / 60).toFixed(1)} hrs</b> daily availability. Adjust durations or assign some to tomorrow.
                </span>
              </div>
            )}

            {/* Subject & Chapter Row with Search + Custom Subject / Chapter */}
            <div className="grid sm:grid-cols-2 gap-3.5">
              {/* Subject Selection */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="font-extrabold text-[#1f1216]">1. Select Subject</label>
                  <button
                    type="button"
                    onClick={() => setAddingCustomSubject((v) => !v)}
                    className="text-[11px] font-extrabold text-[#7a0d27] hover:underline inline-flex items-center gap-1"
                  >
                    <FolderPlus className="w-3 h-3" /> + Custom Subject
                  </button>
                </div>
                <input
                  value={subjectSearch}
                  onChange={(e) => setSubjectSearch(e.target.value)}
                  placeholder="Search subjects (Polity, History, Marathi...)"
                  className="w-full px-3 py-1.5 rounded-lg border border-[#e3cfd4] bg-[#faf6f2] text-[11px]"
                />
                <select
                  value={selectedSubjectId}
                  onChange={(e) => handleSubjectChange(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#e3cfd4] bg-white font-semibold text-[#1f1216]"
                >
                  {filteredCatalogSubjects.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {isMr ? `${sub.nameMr} (${sub.nameEn})` : sub.nameEn}
                      {sub.isCustom ? " ★ Custom" : ""}
                    </option>
                  ))}
                </select>
                {addingCustomSubject && (
                  <div className="p-2.5 rounded-xl bg-[#faf6f2] border border-[#e3cfd4] flex gap-1.5">
                    <input
                      value={newCustomSubjectEn}
                      onChange={(e) => setNewCustomSubjectEn(e.target.value)}
                      placeholder="e.g. Maharashtra Municipal Acts"
                      className="flex-1 px-2.5 py-1.5 rounded-lg border border-[#e3cfd4] bg-white text-xs"
                    />
                    <button
                      type="button"
                      disabled={busyKey === "custom_sub"}
                      onClick={handleAddCustomSubject}
                      className="px-3 py-1.5 rounded-lg bg-[#7a0d27] text-white font-bold"
                    >
                      Add
                    </button>
                  </div>
                )}
              </div>

              {/* Chapter Selection */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="font-extrabold text-[#1f1216]">2. Select Chapter</label>
                  <button
                    type="button"
                    onClick={() => setAddingCustomChapter((v) => !v)}
                    className="text-[11px] font-extrabold text-[#7a0d27] hover:underline inline-flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> + Custom Chapter
                  </button>
                </div>
                <select
                  value={selectedChapterId}
                  onChange={(e) => setSelectedChapterId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#e3cfd4] bg-white font-semibold text-[#1f1216] mt-[31px]"
                >
                  {currentSubjectChapters.length === 0 ? (
                    <option value="">No chapters yet — click + Custom Chapter</option>
                  ) : (
                    currentSubjectChapters.map((ch) => (
                      <option key={ch.id} value={ch.id}>
                        {isMr ? `${ch.titleMr}` : ch.titleEn}
                        {ch.isCustom ? " ★ Custom" : ""}
                      </option>
                    ))
                  )}
                </select>
                {addingCustomChapter && (
                  <div className="p-2.5 rounded-xl bg-[#faf6f2] border border-[#e3cfd4] flex gap-1.5">
                    <input
                      value={newCustomChapterEn}
                      onChange={(e) => setNewCustomChapterEn(e.target.value)}
                      placeholder="e.g. Emergency Provisions (Part XVIII)"
                      className="flex-1 px-2.5 py-1.5 rounded-lg border border-[#e3cfd4] bg-white text-xs"
                    />
                    <button
                      type="button"
                      disabled={busyKey === "custom_ch"}
                      onClick={handleAddCustomChapter}
                      className="px-3 py-1.5 rounded-lg bg-[#7a0d27] text-white font-bold"
                    >
                      Add
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Study Session & Optional Custom Time */}
            <div className="p-3 rounded-xl bg-[#faf6f2] border border-[#eadcdf] space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-extrabold text-[#1f1216]">3. Assign to Study Session</span>
                <label className="flex items-center gap-1.5 text-[11px] font-semibold text-[#5d4249]">
                  <input
                    type="checkbox"
                    checked={customSessionTimeOverride}
                    onChange={(e) => setCustomSessionTimeOverride(e.target.checked)}
                  />
                  Custom session time
                </label>
              </div>
              {customSessionTimeOverride ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    value={manualSessionName}
                    onChange={(e) => setManualSessionName(e.target.value)}
                    placeholder="Session name (e.g. Early Morning)"
                    className="px-3 py-2 rounded-lg border border-[#e3cfd4] bg-white"
                  />
                  <input
                    type="time"
                    value={manualStartHm}
                    onChange={(e) => setManualStartHm(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-[#e3cfd4] bg-white"
                  />
                  <input
                    type="time"
                    value={manualEndHm}
                    onChange={(e) => setManualEndHm(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-[#e3cfd4] bg-white"
                  />
                </div>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {sessions.map((s, idx) => (
                    <button
                      key={`${s.sessionName}-${s.startTime}`}
                      type="button"
                      onClick={() => setSessionIndex(idx)}
                      className={`px-3 py-1.5 rounded-lg border font-bold text-[11px] transition ${
                        sessionIndex === idx
                          ? "bg-[#7a0d27] text-white border-[#7a0d27]"
                          : "bg-white text-[#3b2329] border-[#e3cfd4] hover:border-[#7a0d27]"
                      }`}
                    >
                      {s.sessionName} ({formatHm12h(s.startTime)}–{formatHm12h(s.endTime)})
                    </button>
                  ))}
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#eadcdf] text-[11px]">
                <span className="text-[#5d4249]">
                  Session Cap: <b>{selectedSessionCapacityMinutes}m</b> &bull; Allocated:{" "}
                  <b>{selectedSessionAllocatedMinutes}m</b> &bull;{" "}
                  <b
                    className={
                      draftTotalMinutes > selectedSessionRemainingMinutes
                        ? "text-amber-700"
                        : "text-emerald-700"
                    }
                  >
                    Remaining: {selectedSessionRemainingMinutes}m
                  </b>
                </span>
                {draftTotalMinutes > selectedSessionRemainingMinutes && (
                  <span className="text-amber-800 font-bold">
                    Draft ({draftTotalMinutes}m) exceeds this slot&apos;s remaining {selectedSessionRemainingMinutes}m
                  </span>
                )}
              </div>
            </div>

            {/* Multiple Topic Rows under Selected Subject & Chapter */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="font-extrabold text-[#1f1216]">
                  4. Enter Topic(s) Under Selected Chapter ({draftTopics.length})
                </label>
                <button
                  type="button"
                  onClick={addDraftTopicRow}
                  className="px-2.5 py-1 rounded-lg border border-[#7a0d27]/40 bg-[#fdf4f6] text-[#7a0d27] font-extrabold text-[11px] inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Another Topic
                </button>
              </div>

              <div className="space-y-2">
                {draftTopics.map((row, idx) => (
                  <div
                    key={row.localId}
                    className="p-3 rounded-xl border border-[#eadcdf] bg-[#faf6f2]/60 space-y-2"
                  >
                    <div className="grid sm:grid-cols-12 gap-2 items-center">
                      <div className="sm:col-span-6">
                        <input
                          value={row.topicName}
                          onChange={(e) =>
                            updateDraftTopicRow(row.localId, { topicName: e.target.value })
                          }
                          placeholder={`Topic ${idx + 1}: e.g. Article 12 – Definition of State`}
                          className="w-full px-3 py-2 rounded-lg border border-[#e3cfd4] bg-white font-semibold"
                        />
                      </div>
                      <div className="sm:col-span-3 flex items-center gap-1">
                        <input
                          type="number"
                          min={5}
                          max={600}
                          step={5}
                          value={row.durationMinutes}
                          onChange={(e) =>
                            updateDraftTopicRow(row.localId, {
                              durationMinutes: Number(e.target.value) || 30,
                            })
                          }
                          className="w-full px-2.5 py-2 rounded-lg border border-[#e3cfd4] bg-white text-center font-bold"
                        />
                        <span className="text-[11px] text-[#6e5a60] shrink-0">min</span>
                      </div>
                      <div className="sm:col-span-2">
                        <select
                          value={row.priority}
                          onChange={(e) =>
                            updateDraftTopicRow(row.localId, {
                              priority: e.target.value as DailyTaskPriority,
                            })
                          }
                          className="w-full px-2 py-2 rounded-lg border border-[#e3cfd4] bg-white font-bold"
                        >
                          <option value="HIGH">High</option>
                          <option value="MEDIUM">Medium</option>
                          <option value="LOW">Low</option>
                        </select>
                      </div>
                      <div className="sm:col-span-1 flex justify-end">
                        {draftTopics.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeDraftTopicRow(row.localId)}
                            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                            aria-label="Remove topic row"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                    <input
                      value={row.notes}
                      onChange={(e) =>
                        updateDraftTopicRow(row.localId, { notes: e.target.value })
                      }
                      placeholder="Optional study note / textbook page / PYQ target..."
                      className="w-full px-3 py-1.5 rounded-lg border border-[#eadcdf] bg-white text-[11px]"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#f1e5e8]">
              <span className="text-[11px] text-[#6e5a60]">
                Saves straight to your daily tasks for <b>{selectedDate}</b> ({draftTotalMinutes} min total).
              </span>
              <button
                type="submit"
                disabled={busyKey === "save_tasks"}
                className="px-5 py-2.5 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white font-extrabold inline-flex items-center gap-1.5 shadow-sm transition"
              >
                <CheckCircle2 className="w-4 h-4" />
                {busyKey === "save_tasks" ? "Saving Tasks..." : "Save to Daily Study Plan"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Filters & Subject-Wise Grouped Task Board */}
      <div className="bg-white rounded-2xl border border-[#eadcdf] p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[#f1e5e8] pb-3">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "ALL", label: "All Tasks" },
                { id: "PENDING", label: "Pending" },
                { id: "IN_PROGRESS", label: "In Progress" },
                { id: "COMPLETED", label: "Completed" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  statusFilter === f.id
                    ? "bg-[#7a0d27] text-white"
                    : "bg-[#faf6f2] border border-[#e3cfd4] text-[#4b232d] hover:bg-[#fdf2f4]"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#8a6a73] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                value={taskSearchInput}
                onChange={(e) => setTaskSearchInput(e.target.value)}
                placeholder="Search topic, chapter..."
                aria-label="Search daily study tasks"
                className="pl-8 pr-3 py-1.5 rounded-xl border border-[#e3cfd4] bg-[#faf6f2] font-medium w-44 sm:w-52"
              />
            </div>

            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-[#e3cfd4] bg-white font-semibold"
              aria-label="Filter by subject"
            >
              <option value="ALL">All Subjects</option>
              {(data?.catalog?.subjects || []).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nameEn}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => {
                setTaskPage(1);
                setViewScope((v) => (v === "day" ? "all" : "day"));
              }}
              className={`px-3 py-1.5 rounded-xl border font-bold ${
                viewScope === "all"
                  ? "bg-[#7a0d27] text-white border-[#7a0d27]"
                  : "bg-[#faf6f2] border-[#e3cfd4] text-[#4b232d]"
              }`}
            >
              {viewScope === "all" ? `All Dates (${data?.allTasksCount ?? 0})` : `Only ${selectedDate}`}
            </button>

            <button
              type="button"
              onClick={() => void loadPlannerData()}
              className="p-2 rounded-xl border border-[#e3cfd4] text-[#7a0d27] hover:bg-[#faf6f2]"
              title="Refresh tasks"
              aria-label="Refresh tasks"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Remaining vs Completed Clear List */}
        {tasksList.length === 0 ? (
          <div className="p-6 rounded-xl bg-[#faf6f2] border border-dashed border-[#d9bcc4] text-center space-y-2 text-xs">
            <div className="font-extrabold text-[#1f1216]">
              No daily tasks added for {selectedDate} matching these filters yet
            </div>
            <p className="text-[#6e5a60]">
              Add your own Subject → Chapter → Topics above, or click <b>Suggest Tasks for This Day</b> to receive tailored recommendations.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Subject-wise Group View (shown cleanly when viewing day summary) */}
            {prog && prog.subjectProgress.length > 0 && viewScope === "day" && statusFilter === "ALL" && (
              <div className="space-y-2.5">
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#7a0d27] flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5" /> Subject-Wise Tasks ({prog.subjectProgress.length} Subjects)
                </div>
                <div className="grid md:grid-cols-2 gap-3">
                  {prog.subjectProgress.map((sp) => {
                    const isOpen = expandedSubjects[sp.subjectId] ?? true;
                    return (
                      <div
                        key={sp.subjectId}
                        className="p-3.5 rounded-xl border border-[#eadcdf] bg-[#faf6f2]/65 space-y-2.5"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedSubjects((prev) => ({
                              ...prev,
                              [sp.subjectId]: !isOpen,
                            }))
                          }
                          className="w-full flex items-center justify-between gap-2 text-left"
                        >
                          <div>
                            <div className="font-extrabold text-xs text-[#1f1216]">
                              {sp.subjectName} &ndash; {sp.totalTasks} Task
                              {sp.totalTasks === 1 ? "" : "s"}
                            </div>
                            <div className="text-[11px] text-[#6e5a60]">
                              {sp.completedTasks}/{sp.totalTasks} Completed ({sp.completionPct}%) &bull;{" "}
                              {sp.plannedMinutes}m
                            </div>
                          </div>
                          {isOpen ? (
                            <ChevronUp className="w-4 h-4 text-[#7a0d27]" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-[#7a0d27]" />
                          )}
                        </button>

                        <div className="h-1.5 rounded-full bg-white border border-[#eadcdf] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-emerald-600 transition-all"
                            style={{ width: `${sp.completionPct}%` }}
                          />
                        </div>

                        {isOpen && (
                          <div className="space-y-1.5 pt-1">
                            {sp.tasks.map((t) => {
                              const st = STATUS_BADGE[t.status];
                              return (
                                <div
                                  key={t.id}
                                  className="p-2 rounded-lg bg-white border border-[#eadcdf] flex items-center justify-between gap-2 text-xs"
                                >
                                  <button
                                    type="button"
                                    disabled={busyKey === t.id}
                                    onClick={() =>
                                      handleQuickStatusChange(
                                        t,
                                        t.status === "COMPLETED" ? "PENDING" : "COMPLETED"
                                      )
                                    }
                                    className="flex items-center gap-2 min-w-0 text-left"
                                  >
                                    <CheckCircle2
                                      className={`w-4 h-4 shrink-0 ${
                                        t.status === "COMPLETED"
                                          ? "text-emerald-600"
                                          : t.status === "IN_PROGRESS"
                                          ? "text-blue-600"
                                          : "text-slate-300"
                                      }`}
                                    />
                                    <div className="min-w-0">
                                      <div
                                        className={`font-bold truncate ${
                                          t.status === "COMPLETED"
                                            ? "line-through text-slate-400"
                                            : "text-[#1f1216]"
                                        }`}
                                      >
                                        {t.topicName}
                                      </div>
                                      <div className="text-[10px] text-[#6e5a60] truncate">
                                        {t.chapterName} &bull; {t.sessionName} ({t.durationMinutes}m)
                                      </div>
                                    </div>
                                  </button>
                                  <Badge tone={st.tone}>
                                    {isMr ? st.labelMr : st.labelEn}
                                  </Badge>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Separate Remaining Tasks & Completed Tasks Actionable Cards */}
            {remainingTasksList.length > 0 && (
              <div className="space-y-2.5">
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#7a0d27]">
                  Remaining Tasks ({remainingTasksList.length})
                </div>
                <div className="space-y-2">
                  {remainingTasksList.map((task) => {
                    const st = STATUS_BADGE[task.status];
                    const busy = busyKey === task.id;
                    const isThisActive = activeTimer?.dailyTaskId === task.id;
                    const isThisRunning = Boolean(isThisActive && activeTimer?.running);
                    const isThisPaused = Boolean(isThisActive && !activeTimer?.running && timerElapsedSec > 0);
                    return (
                      <div
                        key={task.id}
                        className={`p-3.5 rounded-xl border transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                          isThisRunning
                            ? "border-emerald-400 bg-emerald-50/40 shadow-xs"
                            : isThisPaused
                            ? "border-amber-300 bg-amber-50/40 shadow-xs"
                            : "border-[#eadcdf] bg-white hover:border-[#cfaab4]"
                        }`}
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="px-2 py-0.5 rounded-full bg-[#fdf2f4] border border-[#e7c5ce] text-[#7a0d27] text-[10px] font-extrabold">
                              {task.subjectName}
                            </span>
                            <Badge tone={st.tone}>{isMr ? st.labelMr : st.labelEn}</Badge>
                            <Badge tone={PRIORITY_TONE[task.priority]}>{task.priority}</Badge>
                            {isThisRunning && (
                              <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-extrabold inline-flex items-center gap-1 animate-pulse">
                                <Clock className="w-2.5 h-2.5" /> Live {formatElapsedClock(timerElapsedSec)}
                              </span>
                            )}
                            {task.source === "MYPREPMASTER_SUGGESTED" && (
                              <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-900 text-[10px] font-bold">
                                Suggested
                              </span>
                            )}
                          </div>
                          <div className="text-sm font-extrabold text-[#1f1216]">{task.topicName}</div>
                          <div className="text-[11px] text-[#5d4249]">
                            {task.chapterName} &bull; {task.studyDate} &bull; {task.sessionName} (
                            {formatHm12h(task.sessionStartTime)}–{formatHm12h(task.sessionEndTime)}) &bull;{" "}
                            <b>{task.durationMinutes} min</b>
                            {(task.actualMinutes ?? 0) > 0 && (
                              <span className="ml-1.5 text-emerald-700 font-bold">
                                &bull; {task.actualMinutes}m tracked
                              </span>
                            )}
                          </div>
                          {task.notes && (
                            <div className="text-[11px] text-[#6e5a60] italic">Note: {task.notes}</div>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          {isThisRunning || isThisPaused ? (
                            <>
                              <button
                                type="button"
                                disabled={busyKey === "timer_toggle"}
                                onClick={() => void handlePauseOrResumeTimer()}
                                className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-extrabold inline-flex items-center gap-1 ${
                                  isThisRunning
                                    ? "bg-amber-50 hover:bg-amber-100 border-amber-300 text-amber-900"
                                    : "bg-emerald-50 hover:bg-emerald-100 border-emerald-300 text-emerald-900"
                                }`}
                              >
                                {isThisRunning ? (
                                  <>
                                    <PauseCircle className="w-3.5 h-3.5" /> Pause
                                  </>
                                ) : (
                                  <>
                                    <PlayCircle className="w-3.5 h-3.5" /> Resume
                                  </>
                                )}
                              </button>
                              <Link
                                href="/calendar"
                                className="px-2.5 py-1.5 rounded-lg bg-[#7a0d27] hover:bg-[#5e091e] text-white text-[11px] font-extrabold inline-flex items-center gap-1"
                              >
                                <ExternalLink className="w-3 h-3" /> Timer
                              </Link>
                            </>
                          ) : (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleStartTaskTimer(task)}
                              className="px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-800 text-[11px] font-bold inline-flex items-center gap-1"
                            >
                              <PlayCircle className="w-3.5 h-3.5" /> Start Timer
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleQuickStatusChange(task, "COMPLETED")}
                            className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-extrabold inline-flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> Mark Complete
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(task)}
                            className="px-2 py-1.5 rounded-lg border border-[#e3cfd4] hover:bg-[#faf6f2] text-[#3b2329] text-[11px] font-bold inline-flex items-center gap-1"
                            title="Edit or reschedule task"
                            aria-label="Edit or reschedule task"
                          >
                            <Edit3 className="w-3 h-3" /> Edit / Move
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleDeleteTask(task)}
                            className="p-1.5 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-700"
                            title="Delete task"
                            aria-label="Delete task"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {completedTasksList.length > 0 && (
              <div className="space-y-2.5 pt-2 border-t border-[#f1e5e8]">
                <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-800">
                  Completed Tasks ({completedTasksList.length})
                </div>
                <div className="space-y-2">
                  {completedTasksList.map((task) => {
                    const busy = busyKey === task.id;
                    return (
                      <div
                        key={task.id}
                        className="p-3 rounded-xl border border-emerald-200 bg-emerald-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-slate-600 line-through truncate">
                            {task.subjectName} &bull; {task.topicName}
                          </div>
                          <div className="text-[11px] text-emerald-800">
                            {task.chapterName} &bull; {task.durationMinutes} min ({task.sessionName})
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleQuickStatusChange(task, "PENDING")}
                            className="px-2.5 py-1 rounded-lg border border-[#e3cfd4] bg-white text-[11px] font-bold text-[#3b2329]"
                          >
                            Reopen Pending
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(task)}
                            className="p-1.5 rounded-lg border border-[#e3cfd4] bg-white text-[#3b2329]"
                            aria-label="Edit completed task"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleDeleteTask(task)}
                            className="p-1.5 rounded-lg border border-rose-200 bg-white text-rose-700"
                            aria-label="Delete completed task"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
        {/* Paginated Task History Footer (All Dates view) */}
        {viewScope === "all" && (data?.totalMatchingTasks ?? 0) > 25 && (
          <div className="flex items-center justify-between pt-3 border-t border-[#f1e5e8] text-xs">
            <span className="text-[#6e5a60]">
              Page {taskPage} of {Math.max(1, Math.ceil((data?.totalMatchingTasks ?? 0) / 25))} ({data?.totalMatchingTasks} matching tasks)
            </span>
            <div className="flex gap-1.5">
              <button
                type="button"
                disabled={taskPage <= 1}
                onClick={() => setTaskPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1 rounded-lg border border-[#e3cfd4] bg-white disabled:opacity-40 font-bold"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={taskPage >= Math.ceil((data?.totalMatchingTasks ?? 0) / 25)}
                onClick={() => setTaskPage((p) => p + 1)}
                className="px-3 py-1 rounded-lg border border-[#e3cfd4] bg-white disabled:opacity-40 font-bold"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Chapter-Wise & 7-Day Trend Charts (full /today mode only so Overview stays clean & focused) */}
      {variant === "full" && prog && (prog.chapterProgress.length > 0 || prog.weeklyStats.totalTasks > 0) && (
        <div className="grid lg:grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl border border-[#eadcdf] p-4 shadow-xs space-y-3">
            <h3 className="text-sm font-extrabold text-[#1f1216] flex items-center gap-1.5">
              <CalendarDays className="w-4 h-4 text-[#7a0d27]" />
              Chapter-Wise Completion ({selectedDate})
            </h3>
            {prog.chapterProgress.length === 0 ? (
              <p className="text-xs text-[#6e5a60]">Add topic tasks for {selectedDate} to see chapter progress.</p>
            ) : (
              <div className="space-y-2.5">
                {prog.chapterProgress.slice(0, 8).map((ch) => (
                  <div key={`${ch.subjectId}-${ch.chapterId}`} className="space-y-1 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#1f1216] truncate">
                        {ch.subjectName}: {ch.chapterName}
                      </span>
                      <span className="font-extrabold text-[#7a0d27] shrink-0">
                        {ch.completedTasks}/{ch.totalTasks} ({ch.completionPct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#faf6f2] border border-[#eadcdf] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#7a0d27]"
                        style={{ width: `${ch.completionPct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-[#eadcdf] p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between text-xs">
              <h3 className="text-sm font-extrabold text-[#1f1216]">7-Day Task Completion Rate</h3>
              <span className="font-bold text-emerald-700">
                {prog.weeklyStats.completedTasks}/{prog.weeklyStats.totalTasks} Done (
                {prog.weeklyStats.completionPct}%)
              </span>
            </div>
            <div className="grid grid-cols-7 gap-1.5 items-end h-28 pt-2">
              {prog.weeklyStats.dailyBars.map((bar) => (
                <div key={bar.date} className="flex flex-col items-center justify-end h-full gap-1 min-w-0">
                  <span className="text-[9px] font-bold text-[#6e5a60]">
                    {bar.total > 0 ? `${bar.pct}%` : "0"}
                  </span>
                  <div
                    className="w-full rounded-t-md bg-[#7a0d27]/85 min-h-[4px]"
                    style={{ height: `${Math.max(8, bar.pct)}%` }}
                    title={`${bar.date}: ${bar.completed}/${bar.total} completed`}
                  />
                  <span className="text-[9px] font-semibold text-[#5d4249] truncate">{bar.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Edit / Reschedule Task Modal */}
      {editingTask && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-3">
          <form
            onSubmit={handleSaveEdit}
            className="w-full max-w-md bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-2xl space-y-3.5 text-xs"
          >
            <div className="flex items-center justify-between border-b border-[#f1e5e8] pb-2">
              <h3 className="text-sm font-extrabold text-[#7a0d27]">Edit / Reschedule Study Task</h3>
              <button
                type="button"
                onClick={() => setEditingTask(null)}
                className="text-slate-500 hover:text-slate-800 font-bold"
              >
                Close ✕
              </button>
            </div>

            <div className="text-[11px] font-semibold text-[#5d4249]">
              {editingTask.subjectName} &bull; {editingTask.chapterName}
            </div>

            <label className="space-y-1 block">
              <span className="font-bold text-[#1f1216]">Topic Name</span>
              <input
                value={editTopicName}
                onChange={(e) => setEditTopicName(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-xl border border-[#e3cfd4]"
              />
            </label>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="space-y-1">
                <span className="font-bold text-[#1f1216]">Reschedule Date</span>
                <input
                  type="date"
                  value={editStudyDate}
                  onChange={(e) => setEditStudyDate(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-xl border border-[#e3cfd4]"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-[#1f1216]">Duration (min)</span>
                <input
                  type="number"
                  min={5}
                  max={600}
                  step={5}
                  value={editDuration}
                  onChange={(e) => setEditDuration(Number(e.target.value) || 30)}
                  className="w-full px-3 py-2 rounded-xl border border-[#e3cfd4]"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-[#1f1216]">Study Session</span>
                <select
                  value={editSessionName}
                  onChange={(e) => setEditSessionName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#e3cfd4] bg-white"
                >
                  {sessions.map((s) => (
                    <option key={s.sessionName} value={s.sessionName}>
                      {s.sessionName}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-bold text-[#1f1216]">Priority</span>
                <select
                  value={editPriority}
                  onChange={(e) => setEditPriority(e.target.value as DailyTaskPriority)}
                  className="w-full px-3 py-2 rounded-xl border border-[#e3cfd4] bg-white"
                >
                  <option value="HIGH">High</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="LOW">Low</option>
                </select>
              </label>
            </div>

            <label className="space-y-1 block">
              <span className="font-bold text-[#1f1216]">Status</span>
              <select
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value as DailyTaskStatus)}
                className="w-full px-3 py-2 rounded-xl border border-[#e3cfd4] bg-white font-bold"
              >
                <option value="PENDING">Pending</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="COMPLETED">Completed</option>
              </select>
            </label>

            <label className="space-y-1 block">
              <span className="font-bold text-[#1f1216]">Personal Notes</span>
              <input
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                placeholder="Optional reminder or source page..."
                className="w-full px-3 py-2 rounded-xl border border-[#e3cfd4]"
              />
            </label>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#f1e5e8]">
              <button
                type="button"
                onClick={() => setEditingTask(null)}
                className="px-4 py-2 rounded-xl border border-[#e3cfd4] font-bold text-[#5d4249]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyKey === "edit_save"}
                className="px-5 py-2 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white font-extrabold"
              >
                {busyKey === "edit_save" ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
