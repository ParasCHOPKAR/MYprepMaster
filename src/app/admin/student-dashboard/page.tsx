"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  BarChart3,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileSpreadsheet,
  Flame,
  Layers,
  RefreshCw,
  Search,
  Sparkles,
  Target,
  TrendingUp,
  UserCheck,
} from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { Badge } from "@/components/ui/Badge";
import { normalizeModuleAccess, normalizePlanCode } from "@/lib/permissions/entitlements";
import { buildAyushiHistoryExcelSheets } from "@/lib/utils/ayushi-history-sheet";
import { downloadCsvFile } from "@/lib/utils/csv";
import { addDaysIso, cn, formatMinutes } from "@/lib/utils/format";
import { formatIstTimeFromIso, formatTrackedDurationHuman, getIstDateKey } from "@/lib/utils/ist-time";
import { downloadXlsxWorkbook } from "@/lib/utils/xlsx";
import type { StudentCommandCentrePayload } from "@/services/command-centre.service";
import type {
  AyushiChapter,
  AyushiExam,
  AyushiExamVariant,
  AyushiStudyRecord,
  AyushiStudySessionLog,
  AyushiSubject,
  AyushiTopic,
  AyushiTopicProgress,
  AyushiUserExam,
  DailyStudyTask,
  DailyTimeEntry,
  ModuleAccess,
  PlanCode,
  UserRole,
} from "@/types/domain";

interface SelectableUser {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  planCode: PlanCode;
  moduleAccess: ModuleAccess;
  ayushiRecordsCount?: number;
  ayushiHoursLogged?: number;
  ayushiExamsCount?: number;
}

interface AdminDashboardSnapshot {
  date: string;
  user: SelectableUser & {
    status: "active" | "suspended";
    emailVerified: boolean;
    onboardingCompleted: boolean;
    lastLoginAt: string | null;
    studyHoursLogged: number;
    completedTopicsCount: number;
    totalTopicsCount: number;
    avgTestAccuracy: number;
    paidTotalInr: number;
    ayushiSelectedExams?: string[];
    ayushiRecordsCount?: number;
    ayushiHoursLogged?: number;
    ayushiCompletedTopicsCount?: number;
  };
  selectableUsers: SelectableUser[];
  mpsc: {
    commandCentre: StudentCommandCentrePayload;
    dailyTasksForDate: DailyStudyTask[];
    dailyTimeEntriesForDate: DailyTimeEntry[];
    recentTestAttempts: Array<{
      id: string;
      testId: string;
      testTitle: string;
      status: string;
      score: number;
      maxScore: number;
      accuracy: number;
      startedAt: string;
    }>;
    commitmentsCount: number;
  };
  ayushi: {
    examsState: {
      exams: AyushiExam[];
      variants: AyushiExamVariant[];
      selectedExams: AyushiUserExam[];
      recordsByExam?: Record<string, number>;
      hasCompletedOnboarding: boolean;
    };
    dailyDashboard: {
      date: string;
      kpis: {
        plannedMinutesToday: number;
        plannedHoursToday: number;
        actualSecondsToday: number;
        actualHoursToday: number;
        sessionsCountToday: number;
        totalTopicsToday: number;
        completedTopicsToday: number;
        pendingTopicsToday: number;
        activeSessionsCount: number;
        dailyCompletionPct: number;
      };
      activeTimer: {
        log: AyushiStudySessionLog;
        record: AyushiStudyRecord;
        elapsedSeconds: number;
      } | null;
      records: AyushiStudyRecord[];
    };
    recentHistory: {
      rangeMode: "daily" | "weekly" | "monthly" | "custom";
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
    };
    analytics: {
      range: { startDate: string; endDate: string; spanDays: number };
      totals: {
        totalActualSeconds: number;
        totalActualHours: number;
        totalPlannedMinutes: number;
        totalPlannedHours: number;
        weeklyActualHours: number;
        monthlyActualHours: number;
        activeStudyDays: number;
        consistencyPct: number;
        currentStreakDays: number;
        totalTopics: number;
        completedTopics: number;
        remainingTopics: number;
      };
      dailySeries: Array<{
        date: string;
        plannedMinutes: number;
        actualMinutes: number;
        plannedHours: number;
        actualHours: number;
      }>;
      weeklySeries: Array<{ weekStart: string; plannedHours: number; actualHours: number }>;
      monthlySeries: Array<{ month: string; plannedHours: number; actualHours: number }>;
      examHours: Array<{ examId: string; examCode: string; plannedHours: number; actualHours: number }>;
      subjectHours: Array<{
        subjectId: string;
        subjectName: string;
        plannedHours: number;
        actualHours: number;
      }>;
      chapterCompletion: Array<{
        chapterId: string;
        chapterName: string;
        totalTopics: number;
        completedTopics: number;
        completionPct: number;
      }>;
      studyMethods: Array<{ method: string; actualHours: number }>;
    };
    topicProgress: AyushiTopicProgress[];
    syllabusByExam: Array<{
      exam: AyushiExam;
      variants: AyushiExamVariant[];
      subjects: AyushiSubject[];
      chapters: AyushiChapter[];
      topics: AyushiTopic[];
      topicProgress: AyushiTopicProgress[];
      stats: {
        totalTopics: number;
        completedTopics: number;
        pendingTopics: number;
        completionPct: number;
      };
    }>;
    selectableSubjects: Array<{ id: string; name: string }>;
    totalAyushiRecordsCount: number;
  };
}

const AYUSHI_STATUS_CLASSES: Record<string, string> = {
  NOT_STARTED: "bg-slate-100 text-slate-700 border-slate-200",
  PLANNED: "bg-slate-100 text-slate-800 border-slate-200",
  IN_PROGRESS: "bg-amber-50 text-amber-800 border-amber-200",
  STUDIED: "bg-sky-50 text-sky-800 border-sky-200",
  REVISED: "bg-indigo-50 text-indigo-800 border-indigo-200",
  COMPLETED: "bg-emerald-50 text-emerald-800 border-emerald-200",
};

function AdminStudentDashboardInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryUserId = searchParams.get("userId") || "";
  const queryTabParam = searchParams.get("tab");
  const requestedTab: "MPSC" | "AYUSHI" | null =
    queryTabParam === "AYUSHI" ? "AYUSHI" : queryTabParam === "MPSC" ? "MPSC" : null;

  const [usersList, setUsersList] = useState<SelectableUser[]>([]);
  const [selectedUserId, setSelectedUserId] = useState(queryUserId);
  const [moduleFilter, setModuleFilter] = useState<"ALL" | "AYUSHI" | "MPSC">(
    requestedTab === "AYUSHI" ? "AYUSHI" : "ALL"
  );
  const [userSearch, setUserSearch] = useState("");
  const [dateFilter, setDateFilter] = useState(() => getIstDateKey());
  const [activeTab, setActiveTab] = useState<"MPSC" | "AYUSHI">(requestedTab || "MPSC");
  const [ayushiSection, setAyushiSection] = useState<
    "ALL" | "DAILY" | "SYLLABUS" | "HISTORY" | "ANALYTICS"
  >("ALL");
  const [historyRangeMode, setHistoryRangeMode] = useState<
    "daily" | "weekly" | "monthly" | "custom"
  >("weekly");
  const [historyStartDate, setHistoryStartDate] = useState(() => addDaysIso(getIstDateKey(), -6));
  const [historyEndDate, setHistoryEndDate] = useState(() => getIstDateKey());
  const [ayushiExamFilter, setAyushiExamFilter] = useState("ALL");
  const [ayushiSubjectFilter, setAyushiSubjectFilter] = useState("ALL");
  const [ayushiStatusFilter, setAyushiStatusFilter] = useState("ALL");
  const [historySubTab, setHistorySubTab] = useState<"RECORDS" | "LOGS">("RECORDS");
  const [snapshot, setSnapshot] = useState<AdminDashboardSnapshot | null>(null);
  const [liveTimerSec, setLiveTimerSec] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Load selectable users first if URL doesn't specify a userId
  useEffect(() => {
    let active = true;
    fetch("/api/admin/users", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active || !d?.users) return;
        const rows: SelectableUser[] = d.users;
        setUsersList(rows);
        if (!queryUserId && rows.length > 0) {
          const ayushiUser = rows.find(
            (u) => normalizeModuleAccess(u) !== "MPSC_ONLY" || (u.ayushiRecordsCount ?? 0) > 0
          );
          const firstStudent =
            (requestedTab === "AYUSHI" ? ayushiUser : null) ||
            rows.find((u) => u.role === "student") ||
            rows[0];
          if (firstStudent) setSelectedUserId(firstStudent.id);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [queryUserId, requestedTab]);

  const loadSnapshot = useCallback(
    async (uid: string, opts?: { preserveTab?: boolean }) => {
      if (!uid) {
        setLoading(false);
        return;
      }
      setLoading(true);
      setError("");
      try {
        const qs = new URLSearchParams({
          date: dateFilter,
          historyRangeMode,
          ayushiExamId: ayushiExamFilter,
          ayushiSubjectId: ayushiSubjectFilter,
          ayushiStatus: ayushiStatusFilter,
        });
        if (historyRangeMode === "custom") {
          qs.set("historyStartDate", historyStartDate);
          qs.set("historyEndDate", historyEndDate);
        }
        const res = await fetch(
          `/api/admin/users/${encodeURIComponent(uid)}/dashboard?${qs.toString()}`,
          { cache: "no-store" }
        );
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Unable to load user dashboard snapshot");
          return;
        }
        setSnapshot(data);
        setLiveTimerSec(data?.ayushi?.dailyDashboard?.activeTimer?.elapsedSeconds ?? 0);
        if (data.selectableUsers?.length) {
          setUsersList(data.selectableUsers);
        }
        if (!opts?.preserveTab) {
          const mod = normalizeModuleAccess(data.user);
          if (requestedTab) {
            setActiveTab(requestedTab);
          } else if (mod === "AYUSHI_ONLY") {
            setActiveTab("AYUSHI");
          } else if ((data.ayushi?.totalAyushiRecordsCount ?? 0) > 0 && mod === "BOTH") {
            setActiveTab((prev) => (prev === "MPSC" ? "AYUSHI" : prev));
          }
        }
      } catch {
        setError("Network error loading student dashboard");
      } finally {
        setLoading(false);
      }
    },
    [
      ayushiExamFilter,
      ayushiStatusFilter,
      ayushiSubjectFilter,
      dateFilter,
      historyEndDate,
      historyRangeMode,
      historyStartDate,
      requestedTab,
    ]
  );

  useEffect(() => {
    if (!selectedUserId) return;
    const isInitialForUser = snapshot?.user.id !== selectedUserId;
    const id = window.setTimeout(() => {
      void loadSnapshot(selectedUserId, { preserveTab: !isInitialForUser });
    }, 0);
    return () => window.clearTimeout(id);
  }, [loadSnapshot, selectedUserId, snapshot?.user.id]);

  // Live 1s ticker when inspected user currently has a RUNNING Ayushi Aim timer
  useEffect(() => {
    const activeTimer = snapshot?.ayushi?.dailyDashboard?.activeTimer;
    if (!activeTimer || activeTimer.log.status !== "RUNNING") return;
    const id = window.setInterval(() => {
      const base = activeTimer.log.accumulatedSeconds || 0;
      const resumedMs = activeTimer.log.lastResumedAt
        ? Date.parse(activeTimer.log.lastResumedAt)
        : Date.now();
      setLiveTimerSec(base + Math.max(0, Math.floor((Date.now() - resumedMs) / 1000)));
    }, 1000);
    return () => window.clearInterval(id);
  }, [snapshot?.ayushi?.dailyDashboard?.activeTimer]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return usersList.filter((u) => {
      const mod = normalizeModuleAccess(u);
      const hasAyushi = mod !== "MPSC_ONLY" || (u.ayushiRecordsCount ?? 0) > 0 || (u.ayushiExamsCount ?? 0) > 0;
      if (moduleFilter === "AYUSHI" && !hasAyushi) return false;
      if (moduleFilter === "MPSC" && mod === "AYUSHI_ONLY") return false;
      if (!q) return true;
      return (
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q)
      );
    });
  }, [moduleFilter, userSearch, usersList]);

  function handleSelectUser(uid: string) {
    setAyushiExamFilter("ALL");
    setAyushiSubjectFilter("ALL");
    setAyushiStatusFilter("ALL");
    setSelectedUserId(uid);
    router.replace(
      `/admin/student-dashboard?userId=${encodeURIComponent(uid)}&tab=${activeTab}`
    );
  }

  function handleSwitchMainTab(nextTab: "MPSC" | "AYUSHI") {
    setActiveTab(nextTab);
    if (selectedUserId) {
      router.replace(
        `/admin/student-dashboard?userId=${encodeURIComponent(selectedUserId)}&tab=${nextTab}`
      );
    }
  }

  const targetUser = snapshot?.user;
  const modAccess = targetUser ? normalizeModuleAccess(targetUser) : "MPSC_ONLY";
  const ayushiUsersCount = useMemo(
    () =>
      usersList.filter(
        (u) =>
          normalizeModuleAccess(u) !== "MPSC_ONLY" ||
          (u.ayushiRecordsCount ?? 0) > 0 ||
          (u.ayushiExamsCount ?? 0) > 0
      ).length,
    [usersList]
  );

  return (
    <AdminShell>
      <div className="space-y-5">
        {/* Top Inspector Header & Student Switcher */}
        <div className="rounded-2xl bg-gradient-to-r from-[#3b0512] via-[#680b21] to-[#7a0d27] text-white p-4 sm:p-5 shadow-md space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#e5b339]">
                <Eye className="w-3.5 h-3.5" />
                Admin Read-Only Student Dashboard Inspector
              </div>
              <h1 className="text-lg sm:text-xl font-extrabold text-white">
                {targetUser
                  ? `Viewing Dashboard: ${targetUser.fullName}`
                  : "Inspect Any User Dashboard"}
              </h1>
              {targetUser && (
                <p className="text-xs text-[#f6d9e0] flex flex-wrap items-center gap-2">
                  <span>{targetUser.email}</span>
                  <span>•</span>
                  <span>{normalizePlanCode(targetUser.planCode)} Plan</span>
                  <span>•</span>
                  <span>
                    Module:{" "}
                    <strong>
                      {modAccess === "BOTH"
                        ? "Both (MPSC + Ayushi Aim)"
                        : modAccess === "AYUSHI_ONLY"
                        ? "Ayushi Aim Only"
                        : "MPSC Only"}
                    </strong>
                  </span>
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/admin/users"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white border border-white/20"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Users
              </Link>
              <button
                type="button"
                disabled={!selectedUserId || loading}
                onClick={() => loadSnapshot(selectedUserId, { preserveTab: true })}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#e5b339] hover:bg-[#d49a24] text-[#2b1016] text-xs font-extrabold disabled:opacity-60"
              >
                <RefreshCw className={cn("w-3.5 h-3.5", loading && "animate-spin")} />
                Refresh Live Data
              </button>
            </div>
          </div>

          {/* Quick Module Filter Pills for Selecting Ayushi Aim vs MPSC Users */}
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: "ALL", label: `All Users (${usersList.length})` },
                { id: "AYUSHI", label: `Ayushi Aim Users (${ayushiUsersCount})` },
                { id: "MPSC", label: "MPSC Users" },
              ] as const
            ).map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => {
                  setModuleFilter(pill.id);
                  if (pill.id === "AYUSHI") {
                    handleSwitchMainTab("AYUSHI");
                    const match = usersList.find(
                      (u) =>
                        normalizeModuleAccess(u) !== "MPSC_ONLY" ||
                        (u.ayushiRecordsCount ?? 0) > 0 ||
                        (u.ayushiExamsCount ?? 0) > 0
                    );
                    if (
                      match &&
                      selectedUserId !== match.id &&
                      normalizeModuleAccess(snapshot?.user || { moduleAccess: "MPSC_ONLY" }) === "MPSC_ONLY" &&
                      (snapshot?.ayushi?.totalAyushiRecordsCount ?? 0) === 0
                    ) {
                      handleSelectUser(match.id);
                    }
                  }
                }}
                className={cn(
                  "px-3 py-1 rounded-full text-[11px] font-bold border transition",
                  moduleFilter === pill.id
                    ? "bg-[#e5b339] text-[#2b1016] border-[#e5b339]"
                    : "bg-white/10 text-white border-white/20 hover:bg-white/20"
                )}
              >
                {pill.label}
              </button>
            ))}
          </div>

          {/* Search & Switch Student + Date */}
          <div className="grid sm:grid-cols-3 gap-2.5 pt-2 border-t border-white/15">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#f3ced6] absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search student name or email..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                className="w-full rounded-xl bg-white/10 border border-white/20 pl-8 pr-3 py-2 text-xs text-white placeholder:text-[#f1c7d0]"
              />
            </div>

            <select
              aria-label="Select Student Dashboard"
              value={selectedUserId}
              onChange={(e) => handleSelectUser(e.target.value)}
              className="rounded-xl bg-white text-[#1f1216] px-3 py-2 text-xs font-bold"
            >
              {filteredUsers.length === 0 ? (
                <option value="">No matching users found</option>
              ) : (
                filteredUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.fullName} ({u.email}) — {u.moduleAccess}
                    {(u.ayushiRecordsCount ?? 0) > 0 || (u.ayushiHoursLogged ?? 0) > 0
                      ? ` • Ayushi ${u.ayushiHoursLogged ?? 0}h/${u.ayushiRecordsCount ?? 0} rec`
                      : ""}
                  </option>
                ))
              )}
            </select>

            <label className="flex items-center gap-2 rounded-xl bg-white/10 border border-white/20 px-3 py-1.5 text-xs">
              <Calendar className="w-3.5 h-3.5 text-[#e5b339] shrink-0" />
              <span className="text-[#f5dce1] font-semibold">Date:</span>
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="bg-transparent text-white font-bold flex-1 focus:outline-none [color-scheme:dark]"
              />
            </label>
          </div>
        </div>

        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-semibold text-rose-800">
            {error}
          </div>
        )}

        {/* Module View Switcher */}
        {snapshot && (
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-[#eadcdf] p-3 shadow-xs">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleSwitchMainTab("MPSC")}
                className={cn(
                  "px-4 py-2 rounded-xl text-xs font-extrabold transition-colors flex items-center gap-1.5 border",
                  activeTab === "MPSC"
                    ? "bg-[#7a0d27] text-white border-[#7a0d27]"
                    : "bg-[#faf6f2] text-[#523d43] border-[#e2d0d4] hover:bg-[#fdf2f4]"
                )}
              >
                <BookOpen className="w-3.5 h-3.5" />
                MPSC Command Centre
                {modAccess === "AYUSHI_ONLY" && (
                  <span className="ml-1 px-1.5 py-0.5 rounded bg-black/15 text-[10px]">
                    Locked for Student
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => handleSwitchMainTab("AYUSHI")}
                className={cn(
                  "px-4 py-2 rounded-xl text-xs font-extrabold transition-colors flex items-center gap-1.5 border",
                  activeTab === "AYUSHI"
                    ? "bg-[#7a0d27] text-white border-[#7a0d27]"
                    : "bg-[#faf6f2] text-[#523d43] border-[#e2d0d4] hover:bg-[#fdf2f4]"
                )}
              >
                <Sparkles className="w-3.5 h-3.5" />
                Ayushi Aim Complete Dashboard ({snapshot.ayushi.totalAyushiRecordsCount ?? 0} rec)
                {modAccess === "MPSC_ONLY" && (
                  <span className="ml-1 px-1.5 py-0.5 rounded bg-black/15 text-[10px]">
                    Locked for Student
                  </span>
                )}
              </button>
            </div>

            <Link
              href={`/admin/users?userId=${encodeURIComponent(snapshot.user.id)}`}
              className="text-xs font-bold text-[#7a0d27] hover:underline inline-flex items-center gap-1"
            >
              <UserCheck className="w-3.5 h-3.5" />
              Edit Role / Plan / Module Access →
            </Link>
          </div>
        )}

        {loading && !snapshot ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5 animate-pulse">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-24 rounded-2xl bg-white border border-[#eadcdf]" />
            ))}
          </div>
        ) : snapshot && activeTab === "MPSC" ? (
          <div className="space-y-5">
            {/* MPSC Five Key Dashboard Answers */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
              <div className="rounded-2xl bg-white border border-[#eadcdf] p-4 shadow-xs space-y-1">
                <div className="text-[11px] font-bold text-[#6e5a60]">Target Exam</div>
                <div className="text-sm font-extrabold text-[#1f1216]">
                  {snapshot.mpsc.commandCentre.fiveQuestions.targetExamLabel}
                </div>
                <div className="text-[11px] text-[#7a0d27] font-semibold">
                  {snapshot.mpsc.commandCentre.fiveQuestions.targetPostLabel} •{" "}
                  {snapshot.mpsc.commandCentre.fiveQuestions.paceStatus}
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-[#eadcdf] p-4 shadow-xs space-y-1">
                <div className="text-[11px] font-bold text-[#6e5a60]">Prep Progress</div>
                <div className="text-2xl font-extrabold text-[#7a0d27]">
                  {snapshot.mpsc.commandCentre.fiveQuestions.preparationProgressPct}%
                </div>
                <div className="text-[11px] text-[#6e5a60]">
                  {snapshot.mpsc.commandCentre.planOverview.completedTopics}/
                  {snapshot.mpsc.commandCentre.planOverview.totalTopics} topics
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-[#eadcdf] p-4 shadow-xs space-y-1">
                <div className="text-[11px] font-bold text-[#6e5a60]">Today Study Time</div>
                <div className="text-2xl font-extrabold text-[#1f1216]">
                  {formatMinutes(snapshot.mpsc.commandCentre.fiveQuestions.studyTimeTodayMinutes)}
                </div>
                <div className="text-[11px] text-[#6e5a60]">
                  Planned:{" "}
                  {formatMinutes(snapshot.mpsc.commandCentre.fiveQuestions.studyPlannedTodayMinutes)}
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-[#eadcdf] p-4 shadow-xs space-y-1">
                <div className="text-[11px] font-bold text-[#6e5a60]">Today Tasks</div>
                <div className="text-2xl font-extrabold text-emerald-700">
                  {snapshot.mpsc.commandCentre.fiveQuestions.tasksCompletedCount}/
                  {snapshot.mpsc.commandCentre.fiveQuestions.tasksTotalCount}
                </div>
                <div className="text-[11px] text-[#6e5a60]">
                  {snapshot.mpsc.commandCentre.fiveQuestions.tasksCompletionPct}% completed
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-[#eadcdf] p-4 shadow-xs space-y-1">
                <div className="text-[11px] font-bold text-[#6e5a60]">Accuracy &amp; Streak</div>
                <div className="text-2xl font-extrabold text-[#1f1216]">
                  {snapshot.mpsc.commandCentre.fiveQuestions.practiceAccuracyPct}%
                </div>
                <div className="text-[11px] text-[#6e5a60]">
                  Streak: {snapshot.mpsc.commandCentre.fiveQuestions.studyStreakDays} day(s)
                </div>
              </div>
            </div>

            {/* Plan Overview + Today Tasks */}
            <div className="grid lg:grid-cols-2 gap-4">
              <div className="rounded-2xl bg-white border border-[#eadcdf] p-4 sm:p-5 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-extrabold text-[#1f1216]">
                    Active MPSC Plan &amp; Routine Overview
                  </h2>
                  <Badge tone="purple">
                    v{snapshot.mpsc.commandCentre.planOverview.planVersion} •{" "}
                    {snapshot.mpsc.commandCentre.planOverview.planStatus}
                  </Badge>
                </div>
                <div className="grid grid-cols-2 gap-2.5 text-xs bg-[#faf6f2] p-3 rounded-xl border border-[#efe2e5]">
                  <div>
                    <span className="text-[#6e5a60]">Target Date:</span>{" "}
                    <strong>{snapshot.mpsc.commandCentre.planOverview.targetExamDate}</strong>
                  </div>
                  <div>
                    <span className="text-[#6e5a60]">Phase:</span>{" "}
                    <strong>{snapshot.mpsc.commandCentre.planOverview.currentPhase}</strong>
                  </div>
                  <div>
                    <span className="text-[#6e5a60]">Logged Till Date:</span>{" "}
                    <strong>{snapshot.mpsc.commandCentre.planOverview.totalStudyHoursTillDate}h</strong>
                  </div>
                  <div>
                    <span className="text-[#6e5a60]">Routine Commitments:</span>{" "}
                    <strong>{snapshot.mpsc.commitmentsCount} blocks</strong>
                  </div>
                </div>
                <div className="space-y-1.5 max-h-56 overflow-y-auto">
                  {snapshot.mpsc.commandCentre.planOverview.subjectAllocations.map((sa) => (
                    <div
                      key={sa.subjectId}
                      className="flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg border border-[#f0e4e7]"
                    >
                      <span className="font-bold text-[#1f1216] truncate">{sa.subjectName}</span>
                      <span className="text-[#6e5a60] shrink-0">
                        {sa.completionPct}% • {sa.loggedHoursTillDate}h ({sa.weeklyHours}h/wk)
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-[#eadcdf] p-4 sm:p-5 shadow-xs space-y-3">
                <h2 className="text-sm font-extrabold text-[#1f1216]">
                  Today&apos;s Scheduled &amp; Self-Created Study Tasks ({snapshot.date})
                </h2>
                {snapshot.mpsc.dailyTasksForDate.length === 0 &&
                snapshot.mpsc.commandCentre.todayTasks.length === 0 ? (
                  <p className="text-xs text-[#6e5a60]">No study tasks logged for {snapshot.date}.</p>
                ) : (
                  <div className="space-y-2 max-h-72 overflow-y-auto">
                    {snapshot.mpsc.dailyTasksForDate.map((dt) => (
                      <div
                        key={dt.id}
                        className="p-2.5 rounded-xl bg-[#faf6f2] border border-[#efe2e5] flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-[#1f1216] truncate">{dt.topicName}</div>
                          <div className="text-[11px] text-[#6e5a60]">
                            {dt.subjectName} • {dt.chapterName} ({dt.durationMinutes}m planned)
                          </div>
                        </div>
                        <Badge
                          tone={
                            dt.status === "COMPLETED"
                              ? "green"
                              : dt.status === "IN_PROGRESS"
                              ? "amber"
                              : "slate"
                          }
                        >
                          {dt.status}
                        </Badge>
                      </div>
                    ))}
                    {snapshot.mpsc.commandCentre.todayTasks.map((tt) => (
                      <div
                        key={tt.sessionId}
                        className="p-2.5 rounded-xl border border-[#eadcdf] flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-[#1f1216] truncate">{tt.topicTitle}</div>
                          <div className="text-[11px] text-[#6e5a60]">
                            {tt.subjectName} • {tt.plannedMinutes}m planned / {tt.completedMinutes}m done
                          </div>
                        </div>
                        <Badge tone="slate">{tt.status}</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Mock Test Attempts & Timesheet Entries */}
            <div className="grid lg:grid-cols-2 gap-4">
              <div className="rounded-2xl bg-white border border-[#eadcdf] p-4 sm:p-5 shadow-xs space-y-2.5">
                <h2 className="text-sm font-extrabold text-[#1f1216]">Recent Mock Test Attempts</h2>
                {snapshot.mpsc.recentTestAttempts.length === 0 ? (
                  <p className="text-xs text-[#6e5a60]">No mock tests attempted yet.</p>
                ) : (
                  <div className="space-y-1.5">
                    {snapshot.mpsc.recentTestAttempts.map((a) => (
                      <div
                        key={a.id}
                        className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#faf6f2] border border-[#efe2e5] text-xs"
                      >
                        <span className="font-bold truncate pr-2">{a.testTitle}</span>
                        <span className="shrink-0 font-semibold text-[#7a0d27]">
                          {a.score}/{a.maxScore} ({a.accuracy}%)
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl bg-white border border-[#eadcdf] p-4 sm:p-5 shadow-xs space-y-2.5">
                <h2 className="text-sm font-extrabold text-[#1f1216]">
                  MPSC Timesheet Entries on {snapshot.date}
                </h2>
                {snapshot.mpsc.dailyTimeEntriesForDate.length === 0 ? (
                  <p className="text-xs text-[#6e5a60]">No MPSC timer entries recorded on this date.</p>
                ) : (
                  <div className="space-y-1.5">
                    {snapshot.mpsc.dailyTimeEntriesForDate.map((entry) => (
                      <div
                        key={entry.id}
                        className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#faf6f2] border border-[#efe2e5] text-xs"
                      >
                        <span className="font-bold truncate">{entry.taskTitle}</span>
                        <span className="shrink-0 text-[#6e5a60]">
                          {formatTrackedDurationHuman(entry.durationSeconds)} ({entry.status})
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : snapshot ? (
          <div className="space-y-5">
            {/* Complete Ayushi Aim User Inspector Sub-Navigation & Exam Filter */}
            <div className="rounded-2xl bg-white border border-[#eadcdf] p-3.5 shadow-xs flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: "ALL", label: "Complete Dashboard (All)" },
                    { id: "DAILY", label: "1. Daily & Timesheet" },
                    { id: "SYLLABUS", label: `2. Exam & Syllabus (${snapshot.ayushi.syllabusByExam.length})` },
                    { id: "HISTORY", label: `3. Study History & Excel (${snapshot.ayushi.recentHistory.records.length})` },
                    { id: "ANALYTICS", label: "4. Analytics & Charts" },
                  ] as const
                ).map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setAyushiSection(sub.id)}
                    className={cn(
                      "px-3 py-1.5 rounded-xl text-xs font-bold border transition",
                      ayushiSection === sub.id
                        ? "bg-[#7a0d27] text-white border-[#7a0d27]"
                        : "bg-[#faf6f2] text-[#523d43] border-[#e7d6da] hover:bg-[#fdf2f4]"
                    )}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <select
                  aria-label="Filter Ayushi Aim by Exam"
                  value={ayushiExamFilter}
                  onChange={(e) => setAyushiExamFilter(e.target.value)}
                  className="rounded-xl border border-[#dec6cb] px-2.5 py-1.5 text-xs font-bold bg-[#faf6f2]"
                >
                  <option value="ALL">All Selected Exams</option>
                  {snapshot.ayushi.examsState.exams.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {ex.code} — {ex.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Ayushi Aim Selected Exams & Live Running Timer */}
            <div className="rounded-2xl bg-white border border-[#eadcdf] p-4 sm:p-5 shadow-xs space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold text-[#1f1216] flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-[#7a0d27]" />
                  Ayushi Aim Target Examinations &amp; Live Timer
                </h2>
                {snapshot.ayushi.dailyDashboard.activeTimer ? (
                  <Badge tone="green">
                    {snapshot.ayushi.dailyDashboard.activeTimer.log.status} •{" "}
                    {snapshot.ayushi.dailyDashboard.activeTimer.record.topicName} (
                    {formatTrackedDurationHuman(liveTimerSec)})
                  </Badge>
                ) : (
                  <Badge tone="slate">No Active Timer Running</Badge>
                )}
              </div>

              {snapshot.ayushi.examsState.selectedExams.length === 0 ? (
                <p className="text-xs text-[#6e5a60]">
                  Student has not completed Ayushi Aim exam selection yet (NORCET / CHO / RRB / CRPF / ESIC).
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {snapshot.ayushi.examsState.selectedExams.map((ue) => {
                    const ex = snapshot.ayushi.examsState.exams.find((e) => e.id === ue.examId);
                    const vr = ue.variantId
                      ? snapshot.ayushi.examsState.variants.find((v) => v.id === ue.variantId)
                      : null;
                    if (!ex) return null;
                    const recCnt = snapshot.ayushi.examsState.recordsByExam?.[ex.id] ?? 0;
                    return (
                      <span
                        key={ue.id}
                        className="px-3 py-1.5 rounded-xl bg-[#fdf2f4] border border-[#ebd0d6] text-xs font-bold text-[#7a0d27] inline-flex items-center gap-1.5"
                      >
                        <span>
                          {ex.code}
                          {vr ? ` • ${vr.name}` : ""}
                        </span>
                        {ue.isPrimary && (
                          <span className="px-1.5 py-0.5 rounded bg-[#7a0d27] text-white text-[10px]">
                            PRIMARY
                          </span>
                        )}
                        {ue.targetExamDate && (
                          <span className="text-[10px] text-[#523d43]">({ue.targetExamDate})</span>
                        )}
                        <span className="text-[10px] text-[#6e5a60]">{recCnt} rec</span>
                      </span>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Ayushi Aim Complete KPI Grid (8 Live MongoDB Cards) */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="rounded-2xl bg-white border border-[#eadcdf] p-4 shadow-xs space-y-1">
                <div className="flex items-center justify-between text-xs font-bold text-[#6e5a60]">
                  <span>Planned ({snapshot.date})</span>
                  <Target className="w-4 h-4 text-[#7a0d27]" />
                </div>
                <div className="text-2xl font-extrabold text-[#1f1216]">
                  {formatMinutes(snapshot.ayushi.dailyDashboard.kpis.plannedMinutesToday)}
                </div>
                <div className="text-[11px] text-[#6e5a60]">
                  {snapshot.ayushi.dailyDashboard.kpis.totalTopicsToday} record(s) planned
                </div>
              </div>

              <div className="rounded-2xl bg-[#7a0d27] text-white p-4 shadow-xs space-y-1">
                <div className="flex items-center justify-between text-xs font-bold text-[#f7dce2]">
                  <span>Actual Studied ({snapshot.date})</span>
                  <Clock className="w-4 h-4 text-[#e5b339]" />
                </div>
                <div className="text-2xl font-extrabold">
                  {formatTrackedDurationHuman(
                    snapshot.ayushi.dailyDashboard.kpis.actualSecondsToday +
                      (snapshot.ayushi.dailyDashboard.activeTimer?.log.status === "RUNNING"
                        ? Math.max(
                            0,
                            liveTimerSec - snapshot.ayushi.dailyDashboard.activeTimer.elapsedSeconds
                          )
                        : 0)
                  )}
                </div>
                <div className="text-[11px] text-[#f5dce2]">
                  Sessions: {snapshot.ayushi.dailyDashboard.kpis.sessionsCountToday} • Active:{" "}
                  {snapshot.ayushi.dailyDashboard.kpis.activeSessionsCount}
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-[#eadcdf] p-4 shadow-xs space-y-1">
                <div className="flex items-center justify-between text-xs font-bold text-[#6e5a60]">
                  <span>Syllabus Completion</span>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="text-2xl font-extrabold text-emerald-700">
                  {snapshot.ayushi.analytics.totals.completedTopics}/
                  {snapshot.ayushi.analytics.totals.totalTopics}
                </div>
                <div className="text-[11px] text-[#6e5a60]">
                  Today: {snapshot.ayushi.dailyDashboard.kpis.completedTopicsToday}/
                  {snapshot.ayushi.dailyDashboard.kpis.totalTopicsToday} done (
                  {snapshot.ayushi.dailyDashboard.kpis.dailyCompletionPct}%)
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-[#eadcdf] p-4 shadow-xs space-y-1">
                <div className="flex items-center justify-between text-xs font-bold text-[#6e5a60]">
                  <span>Range / Weekly / Monthly</span>
                  <Flame className="w-4 h-4 text-amber-600" />
                </div>
                <div className="text-2xl font-extrabold text-[#1f1216]">
                  {snapshot.ayushi.analytics.totals.totalActualHours}h
                </div>
                <div className="text-[11px] text-[#6e5a60]">
                  7d: <b>{snapshot.ayushi.analytics.totals.weeklyActualHours}h</b> • Month:{" "}
                  <b>{snapshot.ayushi.analytics.totals.monthlyActualHours}h</b> • Streak{" "}
                  <b>{snapshot.ayushi.analytics.totals.currentStreakDays}d</b> (
                  {snapshot.ayushi.analytics.totals.consistencyPct}%)
                </div>
              </div>
            </div>

            {/* SECTION 1: Daily Timesheet & Active Records */}
            {(ayushiSection === "ALL" || ayushiSection === "DAILY") && (
              <div className="rounded-2xl bg-white border border-[#eadcdf] p-4 sm:p-5 shadow-xs space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-extrabold text-[#1f1216] flex items-center gap-1.5">
                    <Activity className="w-4 h-4 text-[#7a0d27]" />
                    Daily Study Records / Timesheet ({snapshot.date}) —{" "}
                    {snapshot.ayushi.dailyDashboard.records.length} Entries
                  </h2>
                  <span className="text-[11px] text-[#6e5a60]">
                    Pending Today: {snapshot.ayushi.dailyDashboard.kpis.pendingTopicsToday} • Completed:{" "}
                    {snapshot.ayushi.dailyDashboard.kpis.completedTopicsToday}
                  </span>
                </div>
                {snapshot.ayushi.dailyDashboard.records.length === 0 ? (
                  <p className="text-xs text-[#6e5a60]">
                    No Ayushi Aim timesheet records logged on {snapshot.date}. Switch to{" "}
                    <strong>Study History &amp; Excel</strong> below to browse Weekly/Monthly/Custom dates.
                  </p>
                ) : (
                  <div className="grid sm:grid-cols-2 gap-2.5 max-h-96 overflow-y-auto">
                    {snapshot.ayushi.dailyDashboard.records.map((rec) => (
                      <div
                        key={rec.id}
                        className="p-3.5 rounded-xl bg-[#faf6f2] border border-[#efe2e5] text-xs space-y-1.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-extrabold text-[#1f1216]">{rec.topicName}</div>
                            <div className="text-[11px] text-[#6e5a60]">
                              {rec.examName}
                              {rec.variantName ? ` (${rec.variantName})` : ""} • {rec.subjectName} /{" "}
                              {rec.chapterName}
                            </div>
                          </div>
                          <span
                            className={cn(
                              "px-2 py-0.5 rounded-full border text-[10px] font-extrabold shrink-0",
                              AYUSHI_STATUS_CLASSES[rec.completionStatus] || AYUSHI_STATUS_CLASSES.PLANNED
                            )}
                          >
                            {rec.completionStatus}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#523d43] flex flex-wrap gap-x-3 gap-y-0.5">
                          <span>Method: <b>{rec.studyMethod.replace(/_/g, " ")}</b></span>
                          {(rec.plannedStartHm || rec.plannedEndHm) && (
                            <span>Slot: <b>{rec.plannedStartHm || "—"} – {rec.plannedEndHm || "—"}</b></span>
                          )}
                          <span>Planned: <b>{formatMinutes(rec.plannedMinutes)}</b></span>
                          <span>Actual: <b className="text-[#7a0d27]">{formatTrackedDurationHuman(rec.actualSeconds)}</b></span>
                        </div>
                        {rec.notes && (
                          <div className="text-[11px] text-[#6e5a60] bg-white rounded-lg px-2.5 py-1.5 border border-[#eadcdf]">
                            Notes: {rec.notes}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* SECTION 2: Exam & Syllabus Topic-Level Progress */}
            {(ayushiSection === "ALL" || ayushiSection === "SYLLABUS") && (
              <div className="rounded-2xl bg-white border border-[#eadcdf] p-4 sm:p-5 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-extrabold text-[#1f1216] flex items-center gap-1.5">
                      <BookOpen className="w-4 h-4 text-[#7a0d27]" />
                      Ayushi Aim Exam &amp; Syllabus Progress ({snapshot.ayushi.syllabusByExam.length} Exam(s))
                    </h2>
                    <p className="text-[11px] text-[#6e5a60]">
                      Exact topic statuses (Not Started, Planned, In Progress, Studied, Revised, Completed) and accumulated time per topic.
                    </p>
                  </div>
                </div>

                {snapshot.ayushi.syllabusByExam.length === 0 ? (
                  <p className="text-xs text-[#6e5a60]">
                    No active syllabus exams configured for this user yet.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {snapshot.ayushi.syllabusByExam.map((syl) => {
                      const progMap = new Map(syl.topicProgress.map((tp) => [tp.topicId, tp]));
                      return (
                        <div
                          key={syl.exam.id}
                          className="rounded-xl border border-[#eadcdf] bg-[#faf6f2]/60 p-3.5 sm:p-4 space-y-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#eadcdf] pb-2.5">
                            <div>
                              <div className="text-sm font-extrabold text-[#7a0d27]">
                                {syl.exam.code} — {syl.exam.name}
                              </div>
                              <div className="text-[11px] text-[#6e5a60]">
                                {syl.subjects.length} Subject(s) &bull; {syl.chapters.length} Chapter(s) &bull;{" "}
                                {syl.stats.completedTopics}/{syl.stats.totalTopics} Topics Completed
                              </div>
                            </div>
                            <Badge tone="maroon">{syl.stats.completionPct}% Mastered</Badge>
                          </div>

                          <div className="h-2 rounded-full bg-white border border-[#eadcdf] overflow-hidden">
                            <div
                              className="h-full bg-[#7a0d27] transition-all"
                              style={{ width: `${syl.stats.completionPct}%` }}
                            />
                          </div>

                          {syl.subjects.length === 0 ? (
                            <p className="text-xs text-[#6e5a60]">
                              No subjects/chapters created under {syl.exam.code} yet.
                            </p>
                          ) : (
                            <div className="grid lg:grid-cols-2 gap-3 max-h-96 overflow-y-auto pr-1">
                              {syl.subjects.map((sub) => {
                                const subChaps = syl.chapters.filter((c) => c.subjectId === sub.id);
                                const subTopics = syl.topics.filter((t) => t.subjectId === sub.id);
                                const subDone = subTopics.filter(
                                  (t) => progMap.get(t.id)?.status === "COMPLETED"
                                ).length;
                                const subPct =
                                  subTopics.length > 0
                                    ? Math.round((subDone / subTopics.length) * 100)
                                    : 0;
                                return (
                                  <div
                                    key={sub.id}
                                    className="rounded-xl bg-white border border-[#eadcdf] p-3 space-y-2 text-xs"
                                  >
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="font-extrabold text-[#1f1216]">
                                        {sub.name} {sub.isCustom ? "(Custom)" : ""}
                                      </span>
                                      <span className="font-bold text-[#7a0d27]">
                                        {subDone}/{subTopics.length} ({subPct}%)
                                      </span>
                                    </div>
                                    <div className="space-y-1.5">
                                      {subChaps.map((ch) => {
                                        const chTopics = subTopics.filter((t) => t.chapterId === ch.id);
                                        return (
                                          <div
                                            key={ch.id}
                                            className="p-2 rounded-lg bg-[#faf6f2] border border-[#efe2e5] space-y-1"
                                          >
                                            <div className="text-[11px] font-bold text-[#4b383d]">
                                              {ch.name} ({chTopics.length} topics)
                                            </div>
                                            {chTopics.length > 0 && (
                                              <div className="space-y-1">
                                                {chTopics.map((tp) => {
                                                  const p = progMap.get(tp.id);
                                                  const st = p?.status || "NOT_STARTED";
                                                  return (
                                                    <div
                                                      key={tp.id}
                                                      className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] bg-white px-2 py-1 rounded border border-[#f0e4e7]"
                                                    >
                                                      <span className="truncate font-medium text-[#1f1216]">
                                                        {tp.name}
                                                      </span>
                                                      <div className="flex items-center gap-1.5 shrink-0">
                                                        {p && p.totalActualSeconds > 0 && (
                                                          <span className="text-[10px] text-[#6e5a60]">
                                                            {formatTrackedDurationHuman(p.totalActualSeconds)} ({p.sessionsCount}s)
                                                          </span>
                                                        )}
                                                        <span
                                                          className={cn(
                                                            "px-1.5 py-0.5 rounded border text-[9px] font-extrabold",
                                                            AYUSHI_STATUS_CLASSES[st] || AYUSHI_STATUS_CLASSES.NOT_STARTED
                                                          )}
                                                        >
                                                          {st.replace(/_/g, " ")}
                                                        </span>
                                                      </div>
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
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* SECTION 3: Complete Study History, Filters & Auto-Filled Excel Export */}
            {(ayushiSection === "ALL" || ayushiSection === "HISTORY") && (
              <div className="rounded-2xl bg-white border border-[#eadcdf] p-4 sm:p-5 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f0e4e7] pb-3">
                  <div>
                    <h2 className="text-sm font-extrabold text-[#1f1216] flex items-center gap-1.5">
                      <FileSpreadsheet className="w-4 h-4 text-[#7a0d27]" />
                      Ayushi Aim Complete Study History &amp; Auto-Filled Excel Workbook (
                      {snapshot.ayushi.recentHistory.startDate} → {snapshot.ayushi.recentHistory.endDate})
                    </h2>
                    <p className="text-[11px] text-[#6e5a60]">
                      Planned Total: <b>{formatMinutes(snapshot.ayushi.recentHistory.summary.totalPlannedMinutes)}</b> • Actual Studied:{" "}
                      <b className="text-[#7a0d27]">{formatTrackedDurationHuman(snapshot.ayushi.recentHistory.summary.totalActualSeconds)}</b> •{" "}
                      {snapshot.ayushi.recentHistory.summary.recordsCount} records &bull;{" "}
                      {snapshot.ayushi.recentHistory.summary.sessionsCount} completed logs
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const sheets = buildAyushiHistoryExcelSheets(snapshot.ayushi.recentHistory);
                        downloadXlsxWorkbook(
                          `ayushi-${snapshot.user.fullName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${snapshot.ayushi.recentHistory.startDate}-to-${snapshot.ayushi.recentHistory.endDate}.xlsx`,
                          sheets
                        );
                      }}
                      className="px-3 py-1.5 rounded-xl bg-[#e5b339] hover:bg-[#d49a24] text-[#2b1016] text-xs font-extrabold inline-flex items-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" /> Download Excel (.xlsx)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const sheets = buildAyushiHistoryExcelSheets(snapshot.ayushi.recentHistory);
                        const s = sheets[historySubTab === "RECORDS" ? 0 : 1];
                        downloadCsvFile(
                          `ayushi-${historySubTab.toLowerCase()}-${snapshot.ayushi.recentHistory.startDate}.csv`,
                          s.headers,
                          s.rows
                        );
                      }}
                      className="px-3 py-1.5 rounded-xl border border-[#dec6cb] hover:bg-[#faf6f2] text-[#7a0d27] text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      Export CSV
                    </button>
                  </div>
                </div>

                {/* History Filter Controls */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                  <select
                    aria-label="Ayushi History Range Mode"
                    value={historyRangeMode}
                    onChange={(e) =>
                      setHistoryRangeMode(e.target.value as "daily" | "weekly" | "monthly" | "custom")
                    }
                    className="rounded-xl border border-[#dec6cb] px-2.5 py-2 font-bold bg-[#faf6f2]"
                  >
                    <option value="daily">Daily (Selected Date)</option>
                    <option value="weekly">Weekly (7 Days)</option>
                    <option value="monthly">Monthly (30 Days)</option>
                    <option value="custom">Custom Range</option>
                  </select>

                  {historyRangeMode === "custom" ? (
                    <>
                      <input
                        type="date"
                        value={historyStartDate}
                        onChange={(e) => setHistoryStartDate(e.target.value)}
                        className="rounded-xl border border-[#dec6cb] px-2.5 py-2 font-semibold"
                      />
                      <input
                        type="date"
                        value={historyEndDate}
                        onChange={(e) => setHistoryEndDate(e.target.value)}
                        className="rounded-xl border border-[#dec6cb] px-2.5 py-2 font-semibold"
                      />
                    </>
                  ) : null}

                  <select
                    aria-label="Filter Ayushi History by Subject"
                    value={ayushiSubjectFilter}
                    onChange={(e) => setAyushiSubjectFilter(e.target.value)}
                    className="rounded-xl border border-[#dec6cb] px-2.5 py-2 font-semibold bg-white"
                  >
                    <option value="ALL">All Subjects</option>
                    {snapshot.ayushi.selectableSubjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Filter Ayushi History by Status"
                    value={ayushiStatusFilter}
                    onChange={(e) => setAyushiStatusFilter(e.target.value)}
                    className="rounded-xl border border-[#dec6cb] px-2.5 py-2 font-semibold bg-white"
                  >
                    <option value="ALL">All Statuses</option>
                    <option value="PLANNED">Planned</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="STUDIED">Studied</option>
                    <option value="REVISED">Revised</option>
                    <option value="COMPLETED">Completed</option>
                  </select>

                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setHistorySubTab("RECORDS")}
                      className={cn(
                        "flex-1 py-2 px-2.5 rounded-xl font-bold border text-[11px]",
                        historySubTab === "RECORDS"
                          ? "bg-[#7a0d27] text-white border-[#7a0d27]"
                          : "bg-[#faf6f2] text-[#523d43] border-[#dec6cb]"
                      )}
                    >
                      Records ({snapshot.ayushi.recentHistory.records.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setHistorySubTab("LOGS")}
                      className={cn(
                        "flex-1 py-2 px-2.5 rounded-xl font-bold border text-[11px]",
                        historySubTab === "LOGS"
                          ? "bg-[#7a0d27] text-white border-[#7a0d27]"
                          : "bg-[#faf6f2] text-[#523d43] border-[#dec6cb]"
                      )}
                    >
                      Timer Logs ({snapshot.ayushi.recentHistory.sessionLogs.length})
                    </button>
                  </div>
                </div>

                {historySubTab === "RECORDS" ? (
                  snapshot.ayushi.recentHistory.records.length === 0 ? (
                    <p className="text-xs text-[#6e5a60] py-2">
                      No study records match this date range/filter. Try switching to Monthly (30 Days) or Custom Range.
                    </p>
                  ) : (
                    <div className="overflow-x-auto border border-[#eadcdf] rounded-xl">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#faf6f2] border-b border-[#eadcdf] text-[#523d43]">
                          <tr>
                            <th className="px-3 py-2">Date</th>
                            <th className="px-3 py-2">Exam / Variant</th>
                            <th className="px-3 py-2">Subject &amp; Chapter</th>
                            <th className="px-3 py-2">Topic</th>
                            <th className="px-3 py-2">Method</th>
                            <th className="px-3 py-2 text-right">Planned</th>
                            <th className="px-3 py-2 text-right">Actual</th>
                            <th className="px-3 py-2">Status</th>
                            <th className="px-3 py-2">Notes</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#f3e8eb]">
                          {snapshot.ayushi.recentHistory.records.map((rec) => (
                            <tr key={rec.id} className="hover:bg-[#faf6f2]/60">
                              <td className="px-3 py-2 font-mono text-[11px] whitespace-nowrap">
                                {rec.studyDate}
                              </td>
                              <td className="px-3 py-2 text-[11px] font-semibold">
                                {rec.examName}
                                {rec.variantName ? ` (${rec.variantName})` : ""}
                              </td>
                              <td className="px-3 py-2 text-[11px]">
                                <b>{rec.subjectName}</b>
                                <div className="text-[#6e5a60]">{rec.chapterName}</div>
                              </td>
                              <td className="px-3 py-2 font-bold text-[#1f1216]">{rec.topicName}</td>
                              <td className="px-3 py-2 text-[11px]">
                                {rec.studyMethod.replace(/_/g, " ")}
                              </td>
                              <td className="px-3 py-2 text-right whitespace-nowrap">
                                {formatMinutes(rec.plannedMinutes)}
                              </td>
                              <td className="px-3 py-2 text-right font-bold text-[#7a0d27] whitespace-nowrap">
                                {formatTrackedDurationHuman(rec.actualSeconds)}
                              </td>
                              <td className="px-3 py-2">
                                <span
                                  className={cn(
                                    "px-2 py-0.5 rounded-full border text-[10px] font-extrabold",
                                    AYUSHI_STATUS_CLASSES[rec.completionStatus] || AYUSHI_STATUS_CLASSES.PLANNED
                                  )}
                                >
                                  {rec.completionStatus}
                                </span>
                              </td>
                              <td className="px-3 py-2 text-[11px] text-[#6e5a60] max-w-[180px] truncate">
                                {rec.notes || "—"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )
                ) : snapshot.ayushi.recentHistory.sessionLogs.length === 0 ? (
                  <p className="text-xs text-[#6e5a60] py-2">
                    No timer/manual session logs found in this range.
                  </p>
                ) : (
                  <div className="overflow-x-auto border border-[#eadcdf] rounded-xl">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#faf6f2] border-b border-[#eadcdf] text-[#523d43]">
                        <tr>
                          <th className="px-3 py-2">Date</th>
                          <th className="px-3 py-2">Topic</th>
                          <th className="px-3 py-2">Method</th>
                          <th className="px-3 py-2">Type</th>
                          <th className="px-3 py-2">Start → End (IST)</th>
                          <th className="px-3 py-2 text-right">Duration</th>
                          <th className="px-3 py-2">Status</th>
                          <th className="px-3 py-2">Notes</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#f3e8eb]">
                        {snapshot.ayushi.recentHistory.sessionLogs.map((sl) => (
                          <tr key={sl.id} className="hover:bg-[#faf6f2]/60">
                            <td className="px-3 py-2 font-mono text-[11px] whitespace-nowrap">
                              {sl.studyDate}
                            </td>
                            <td className="px-3 py-2 font-bold text-[#1f1216]">{sl.topicName}</td>
                            <td className="px-3 py-2 text-[11px]">
                              {sl.studyMethod.replace(/_/g, " ")}
                            </td>
                            <td className="px-3 py-2 text-[11px]">{sl.entryType}</td>
                            <td className="px-3 py-2 text-[11px] whitespace-nowrap">
                              {formatIstTimeFromIso(sl.startedAt)} →{" "}
                              {sl.endedAt ? formatIstTimeFromIso(sl.endedAt) : sl.status}
                            </td>
                            <td className="px-3 py-2 text-right font-bold text-[#7a0d27] whitespace-nowrap">
                              {formatTrackedDurationHuman(sl.durationSeconds)}
                            </td>
                            <td className="px-3 py-2">
                              <Badge tone={sl.status === "COMPLETED" ? "green" : "amber"}>
                                {sl.status}
                              </Badge>
                            </td>
                            <td className="px-3 py-2 text-[11px] text-[#6e5a60] max-w-[180px] truncate">
                              {sl.notes || "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* SECTION 4: Complete Ayushi Aim Analytics (Charts, Exam/Subject/Method/Chapter) */}
            {(ayushiSection === "ALL" || ayushiSection === "ANALYTICS") && (
              <div className="space-y-4">
                {/* Daily Planned vs Actual Hours Activity Trend */}
                <div className="rounded-2xl bg-white border border-[#eadcdf] p-4 sm:p-5 shadow-xs space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-sm font-extrabold text-[#1f1216] flex items-center gap-1.5">
                      <TrendingUp className="w-4 h-4 text-[#7a0d27]" />
                      Daily Planned vs Actual Study Hours ({snapshot.ayushi.analytics.range.startDate} →{" "}
                      {snapshot.ayushi.analytics.range.endDate})
                    </h2>
                    <span className="text-[11px] text-[#6e5a60]">
                      Active Days: <b>{snapshot.ayushi.analytics.totals.activeStudyDays}</b> /{" "}
                      {snapshot.ayushi.analytics.range.spanDays} ({snapshot.ayushi.analytics.totals.consistencyPct}%)
                    </span>
                  </div>
                  <div className="overflow-x-auto pb-1">
                    {(() => {
                      const series = snapshot.ayushi.analytics.dailySeries.slice(-21);
                      const maxHrs = Math.max(
                        1,
                        ...series.map((d) => Math.max(d.plannedHours, d.actualHours))
                      );
                      return (
                        <div
                          className="grid gap-1.5 items-end h-32 pt-2 border-b border-[#f0e4e7] pb-2 min-w-[460px]"
                          style={{
                            gridTemplateColumns: `repeat(${Math.max(1, series.length)}, minmax(0, 1fr))`,
                          }}
                        >
                          {series.map((d) => {
                            const actPct =
                              d.actualHours > 0
                                ? Math.max(10, Math.round((d.actualHours / maxHrs) * 100))
                                : 4;
                            return (
                              <div
                                key={d.date}
                                title={`${d.date}: Planned ${d.plannedHours}h • Actual ${d.actualHours}h`}
                                className="flex flex-col items-center justify-end h-full gap-1"
                              >
                                <span className="text-[9px] font-bold text-[#7a0d27]">
                                  {d.actualHours > 0 ? `${d.actualHours}h` : ""}
                                </span>
                                <div
                                  className={cn(
                                    "w-full rounded-t",
                                    d.actualHours > 0 ? "bg-[#7a0d27]" : "bg-[#f0e4e7]"
                                  )}
                                  style={{ height: `${actPct}%` }}
                                />
                                <span className="text-[9px] text-[#6e5a60]">{d.date.slice(5)}</span>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })()}
                  </div>
                </div>

                {/* Exam-wise, Subject-wise, Method Mix & Chapter Completion Breakdown */}
                <div className="grid lg:grid-cols-2 gap-4">
                  <div className="rounded-2xl bg-white border border-[#eadcdf] p-4 sm:p-5 shadow-xs space-y-3">
                    <h2 className="text-sm font-extrabold text-[#1f1216] flex items-center gap-1.5">
                      <BarChart3 className="w-4 h-4 text-[#7a0d27]" />
                      Exam-Wise &amp; Subject-Wise Study Hours
                    </h2>
                    <div className="space-y-3 text-xs">
                      <div className="space-y-1.5">
                        <div className="text-[11px] font-bold text-[#6e5a60] uppercase">By Examination</div>
                        {snapshot.ayushi.analytics.examHours.length === 0 ? (
                          <p className="text-xs text-[#6e5a60]">No exam hours logged in this range.</p>
                        ) : (
                          snapshot.ayushi.analytics.examHours.map((eh) => (
                            <div
                              key={eh.examId}
                              className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#faf6f2] border border-[#efe2e5]"
                            >
                              <span className="font-bold text-[#1f1216]">{eh.examCode}</span>
                              <span className="text-[#7a0d27] font-extrabold">
                                {eh.actualHours}h actual <span className="text-[#6e5a60] font-normal">/ {eh.plannedHours}h planned</span>
                              </span>
                            </div>
                          ))
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <div className="text-[11px] font-bold text-[#6e5a60] uppercase">By Subject</div>
                        {snapshot.ayushi.analytics.subjectHours.length === 0 ? (
                          <p className="text-xs text-[#6e5a60]">No subject hours logged in this range.</p>
                        ) : (
                          <div className="max-h-52 overflow-y-auto space-y-1.5">
                            {snapshot.ayushi.analytics.subjectHours.map((sh) => (
                              <div
                                key={sh.subjectId}
                                className="flex items-center justify-between px-3 py-1.5 rounded-lg border border-[#f0e4e7]"
                              >
                                <span className="font-semibold truncate pr-2">{sh.subjectName}</span>
                                <span className="shrink-0 font-bold text-[#7a0d27]">
                                  {sh.actualHours}h <span className="text-[#6e5a60] font-normal">({sh.plannedHours}h plan)</span>
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-white border border-[#eadcdf] p-4 sm:p-5 shadow-xs space-y-3">
                    <h2 className="text-sm font-extrabold text-[#1f1216]">
                      Study Methods &amp; Chapter Completion
                    </h2>
                    <div className="space-y-3 text-xs">
                      <div className="space-y-1.5">
                        <div className="text-[11px] font-bold text-[#6e5a60] uppercase">Study Method Split</div>
                        {snapshot.ayushi.analytics.studyMethods.length === 0 ? (
                          <p className="text-xs text-[#6e5a60]">No completed sessions logged yet.</p>
                        ) : (
                          <div className="flex flex-wrap gap-2">
                            {snapshot.ayushi.analytics.studyMethods.map((sm) => (
                              <span
                                key={sm.method}
                                className="px-2.5 py-1 rounded-lg bg-[#faf6f2] border border-[#eadcdf] font-semibold"
                              >
                                {sm.method.replace(/_/g, " ")}: <b className="text-[#7a0d27]">{sm.actualHours}h</b>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <div className="text-[11px] font-bold text-[#6e5a60] uppercase">
                          Chapter Completion ({snapshot.ayushi.analytics.chapterCompletion.length})
                        </div>
                        {snapshot.ayushi.analytics.chapterCompletion.length === 0 ? (
                          <p className="text-xs text-[#6e5a60]">No chapter progress recorded yet.</p>
                        ) : (
                          <div className="max-h-52 overflow-y-auto space-y-1.5">
                            {snapshot.ayushi.analytics.chapterCompletion.slice(0, 12).map((cc) => (
                              <div key={cc.chapterId} className="space-y-1 p-2 rounded-lg bg-[#faf6f2] border border-[#efe2e5]">
                                <div className="flex items-center justify-between text-[11px]">
                                  <span className="font-bold truncate pr-2">{cc.chapterName}</span>
                                  <span className="font-extrabold text-[#7a0d27] shrink-0">
                                    {cc.completedTopics}/{cc.totalTopics} ({cc.completionPct}%)
                                  </span>
                                </div>
                                <div className="h-1.5 rounded-full bg-white overflow-hidden">
                                  <div
                                    className="h-full bg-[#7a0d27]"
                                    style={{ width: `${cc.completionPct}%` }}
                                  />
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : null}
      </div>
    </AdminShell>
  );
}

export default function AdminStudentDashboardPage() {
  return (
    <Suspense
      fallback={
        <AdminShell>
          <div className="p-6 text-xs text-slate-500">Loading Student Dashboard Inspector...</div>
        </AdminShell>
      }
    >
      <AdminStudentDashboardInner />
    </Suspense>
  );
}
