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
  Eye,
  Flame,
  Layers,
  RefreshCw,
  Search,
  Sparkles,
  Target,
  UserCheck,
} from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { Badge } from "@/components/ui/Badge";
import { normalizeModuleAccess, normalizePlanCode } from "@/lib/permissions/entitlements";
import { cn, formatMinutes } from "@/lib/utils/format";
import { formatIstTimeFromIso, formatTrackedDurationHuman, getIstDateKey } from "@/lib/utils/ist-time";
import type { StudentCommandCentrePayload } from "@/services/command-centre.service";
import type {
  AyushiExam,
  AyushiExamVariant,
  AyushiStudyRecord,
  AyushiStudySessionLog,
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
      startDate: string;
      endDate: string;
      summary: {
        recordsCount: number;
        sessionsCount: number;
        totalPlannedMinutes: number;
        totalActualSeconds: number;
      };
      sessionLogs: AyushiStudySessionLog[];
    };
    analytics: {
      totals: {
        totalActualSeconds: number;
        totalActualHours: number;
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
      examHours: Array<{ examId: string; examCode: string; plannedHours: number; actualHours: number }>;
      subjectHours: Array<{
        subjectId: string;
        subjectName: string;
        plannedHours: number;
        actualHours: number;
      }>;
    };
    topicProgress: AyushiTopicProgress[];
  };
}

function AdminStudentDashboardInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryUserId = searchParams.get("userId") || "";

  const [usersList, setUsersList] = useState<SelectableUser[]>([]);
  const [selectedUserId, setSelectedUserId] = useState(queryUserId);
  const [userSearch, setUserSearch] = useState("");
  const [dateFilter, setDateFilter] = useState(() => getIstDateKey());
  const [activeTab, setActiveTab] = useState<"MPSC" | "AYUSHI">("MPSC");
  const [snapshot, setSnapshot] = useState<AdminDashboardSnapshot | null>(null);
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
          const firstStudent = rows.find((u) => u.role === "student") || rows[0];
          setSelectedUserId(firstStudent.id);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [queryUserId]);

  const loadSnapshot = useCallback(async (uid: string, date: string) => {
    if (!uid) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const qs = new URLSearchParams({ date });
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
      if (data.selectableUsers?.length) {
        setUsersList(data.selectableUsers);
      }
      const mod = normalizeModuleAccess(data.user);
      setActiveTab(mod === "AYUSHI_ONLY" ? "AYUSHI" : "MPSC");
    } catch {
      setError("Network error loading student dashboard");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!selectedUserId) return;
    const id = window.setTimeout(() => {
      void loadSnapshot(selectedUserId, dateFilter);
    }, 0);
    return () => window.clearTimeout(id);
  }, [dateFilter, loadSnapshot, selectedUserId]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return usersList;
    return usersList.filter(
      (u) =>
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q)
    );
  }, [userSearch, usersList]);

  function handleSelectUser(uid: string) {
    setSelectedUserId(uid);
    router.replace(`/admin/student-dashboard?userId=${encodeURIComponent(uid)}`);
  }

  const targetUser = snapshot?.user;
  const modAccess = targetUser ? normalizeModuleAccess(targetUser) : "MPSC_ONLY";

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
                onClick={() => loadSnapshot(selectedUserId, dateFilter)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#e5b339] hover:bg-[#d49a24] text-[#2b1016] text-xs font-extrabold disabled:opacity-60"
              >
                <RefreshCw className={cn("w-3.5 h-3.5", loading && "animate-spin")} />
                Refresh Live Data
              </button>
            </div>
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
                onClick={() => setActiveTab("MPSC")}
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
                onClick={() => setActiveTab("AYUSHI")}
                className={cn(
                  "px-4 py-2 rounded-xl text-xs font-extrabold transition-colors flex items-center gap-1.5 border",
                  activeTab === "AYUSHI"
                    ? "bg-[#7a0d27] text-white border-[#7a0d27]"
                    : "bg-[#faf6f2] text-[#523d43] border-[#e2d0d4] hover:bg-[#fdf2f4]"
                )}
              >
                <Sparkles className="w-3.5 h-3.5" />
                Ayushi Aim Dashboard &amp; History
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
            {/* Ayushi Aim Selected Exams & Active Timer */}
            <div className="rounded-2xl bg-white border border-[#eadcdf] p-4 sm:p-5 shadow-xs space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold text-[#1f1216] flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-[#7a0d27]" />
                  Selected Ayushi Aim Examinations
                </h2>
                {snapshot.ayushi.dailyDashboard.activeTimer && (
                  <Badge tone="green">
                    Live Timer {snapshot.ayushi.dailyDashboard.activeTimer.log.status}:{" "}
                    {snapshot.ayushi.dailyDashboard.activeTimer.record.topicName}
                  </Badge>
                )}
              </div>

              {snapshot.ayushi.examsState.selectedExams.length === 0 ? (
                <p className="text-xs text-[#6e5a60]">
                  Student has not selected Ayushi Aim examinations yet.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {snapshot.ayushi.examsState.selectedExams.map((ue) => {
                    const ex = snapshot.ayushi.examsState.exams.find((e) => e.id === ue.examId);
                    const vr = ue.variantId
                      ? snapshot.ayushi.examsState.variants.find((v) => v.id === ue.variantId)
                      : null;
                    if (!ex) return null;
                    return (
                      <span
                        key={ue.id}
                        className="px-3 py-1 rounded-full bg-[#fdf2f4] border border-[#ebd0d6] text-xs font-bold text-[#7a0d27]"
                      >
                        {ex.code}
                        {vr ? ` • ${vr.name}` : ""}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Ayushi Aim Daily + Analytics KPI Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="rounded-2xl bg-white border border-[#eadcdf] p-4 shadow-xs space-y-1">
                <div className="flex items-center justify-between text-xs font-bold text-[#6e5a60]">
                  <span>Planned ({snapshot.date})</span>
                  <Target className="w-4 h-4 text-[#7a0d27]" />
                </div>
                <div className="text-2xl font-extrabold text-[#1f1216]">
                  {formatMinutes(snapshot.ayushi.dailyDashboard.kpis.plannedMinutesToday)}
                </div>
              </div>

              <div className="rounded-2xl bg-[#7a0d27] text-white p-4 shadow-xs space-y-1">
                <div className="flex items-center justify-between text-xs font-bold text-[#f7dce2]">
                  <span>Actual ({snapshot.date})</span>
                  <Clock className="w-4 h-4 text-[#e5b339]" />
                </div>
                <div className="text-2xl font-extrabold">
                  {formatTrackedDurationHuman(snapshot.ayushi.dailyDashboard.kpis.actualSecondsToday)}
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-[#eadcdf] p-4 shadow-xs space-y-1">
                <div className="flex items-center justify-between text-xs font-bold text-[#6e5a60]">
                  <span>Topics Completed</span>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="text-2xl font-extrabold text-emerald-700">
                  {snapshot.ayushi.analytics.totals.completedTopics}/
                  {snapshot.ayushi.analytics.totals.totalTopics}
                </div>
                <div className="text-[11px] text-[#6e5a60]">
                  Today: {snapshot.ayushi.dailyDashboard.kpis.completedTopicsToday}/
                  {snapshot.ayushi.dailyDashboard.kpis.totalTopicsToday}
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-[#eadcdf] p-4 shadow-xs space-y-1">
                <div className="flex items-center justify-between text-xs font-bold text-[#6e5a60]">
                  <span>Total Actual &amp; Consistency</span>
                  <Flame className="w-4 h-4 text-amber-600" />
                </div>
                <div className="text-2xl font-extrabold text-[#1f1216]">
                  {snapshot.ayushi.analytics.totals.totalActualHours}h
                </div>
                <div className="text-[11px] text-[#6e5a60]">
                  Consistency {snapshot.ayushi.analytics.totals.consistencyPct}% • Streak{" "}
                  {snapshot.ayushi.analytics.totals.currentStreakDays}d
                </div>
              </div>
            </div>

            {/* Ayushi Saved Study Records & Weekly Session Logs */}
            <div className="grid lg:grid-cols-2 gap-4">
              <div className="rounded-2xl bg-white border border-[#eadcdf] p-4 sm:p-5 shadow-xs space-y-3">
                <h2 className="text-sm font-extrabold text-[#1f1216] flex items-center gap-1.5">
                  <Activity className="w-4 h-4 text-[#7a0d27]" />
                  Daily Study Records ({snapshot.ayushi.dailyDashboard.records.length})
                </h2>
                {snapshot.ayushi.dailyDashboard.records.length === 0 ? (
                  <p className="text-xs text-[#6e5a60]">
                    No Ayushi Aim timesheet records on {snapshot.date}.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-72 overflow-y-auto">
                    {snapshot.ayushi.dailyDashboard.records.map((rec) => (
                      <div
                        key={rec.id}
                        className="p-3 rounded-xl bg-[#faf6f2] border border-[#efe2e5] text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#1f1216]">{rec.topicName}</span>
                          <Badge tone={rec.completionStatus === "COMPLETED" ? "green" : "amber"}>
                            {rec.completionStatus}
                          </Badge>
                        </div>
                        <div className="text-[11px] text-[#6e5a60]">
                          {rec.examName} • {rec.subjectName} / {rec.chapterName}
                        </div>
                        <div className="text-[11px] text-[#523d43]">
                          Planned: {formatMinutes(rec.plannedMinutes)} • Actual:{" "}
                          {formatTrackedDurationHuman(rec.actualSeconds)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl bg-white border border-[#eadcdf] p-4 sm:p-5 shadow-xs space-y-3">
                <h2 className="text-sm font-extrabold text-[#1f1216] flex items-center gap-1.5">
                  <BarChart3 className="w-4 h-4 text-[#7a0d27]" />
                  Recent Session Logs ({snapshot.ayushi.recentHistory.startDate} →{" "}
                  {snapshot.ayushi.recentHistory.endDate})
                </h2>
                {snapshot.ayushi.recentHistory.sessionLogs.length === 0 ? (
                  <p className="text-xs text-[#6e5a60]">No study sessions logged this week.</p>
                ) : (
                  <div className="space-y-2 max-h-72 overflow-y-auto">
                    {snapshot.ayushi.recentHistory.sessionLogs.map((sl) => (
                      <div
                        key={sl.id}
                        className="p-2.5 rounded-xl bg-[#faf6f2] border border-[#efe2e5] text-xs flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="font-bold truncate">{sl.topicName}</div>
                          <div className="text-[11px] text-[#6e5a60]">
                            {sl.studyDate} • {sl.entryType} • {formatIstTimeFromIso(sl.startedAt)}
                          </div>
                        </div>
                        <span className="font-bold text-[#7a0d27] shrink-0">
                          {formatTrackedDurationHuman(sl.durationSeconds)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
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
