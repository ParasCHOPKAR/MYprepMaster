"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Download,
  Eye,
  KeyRound,
  Lock,
  Plus,
  RefreshCw,
  ShieldAlert,
  Trash2,
  UserCheck,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { Badge } from "@/components/ui/Badge";
import { normalizeModuleAccess, normalizePlanCode } from "@/lib/permissions/entitlements";
import { downloadCsvFile } from "@/lib/utils/csv";
import type {
  AuditLog,
  ModuleAccess,
  PaymentRecord,
  PlanCode,
  Subscription,
  UserRole,
} from "@/types/domain";

interface AdminUserRow {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  status: "active" | "suspended";
  planCode: PlanCode;
  moduleAccess?: ModuleAccess;
  preferredLanguage: "EN" | "HI" | "MR" | "BOTH";
  emailVerified: boolean;
  onboardingCompleted: boolean;
  isDemoAccount: boolean;
  isLocked: boolean;
  lockedUntil: string | null;
  failedLoginAttempts: number;
  examGroup: string | null;
  targetPostName: string | null;
  targetExamDate: string | null;
  dailyHoursTarget: number | null;
  activeSubscription: Subscription | null;
  paymentsCount: number;
  paidTotalInr: number;
  failedPaymentsCount: number;
  studyHoursLogged: number;
  completedTopicsCount: number;
  totalTopicsCount: number;
  testAttemptsCount: number;
  avgTestAccuracy: number;
  activeSessionsCount: number;
  aiRequestsThisMonth: number;
  ayushiSelectedExams?: string[];
  ayushiRecordsCount?: number;
  ayushiHoursLogged?: number;
  ayushiCompletedTopicsCount?: number;
  createdAt: string;
  lastLoginAt: string | null;
}

interface PendingRegRow {
  id: string;
  email: string;
  fullName: string;
  intendedPlanCode: string;
  attempts: number;
  lastSentAt: string;
  expiresAt: string;
}

interface UserDetailPayload {
  summary: AdminUserRow;
  goal: {
    examGroup: string;
    targetExamDate: string;
    dailyHours: number;
    preparationLevel?: string;
    goalFilter?: string;
  } | null;
  targetPost: { name: string; code: string } | null;
  studyPlansCount: number;
  latestPlan: { version: number; status: string; targetExamDate: string } | null;
  payments: PaymentRecord[];
  subscriptions: Subscription[];
  testAttempts: Array<{
    id: string;
    testTitle: string;
    status: string;
    score: number;
    maxScore: number;
    accuracy: number;
    startedAt: string;
  }>;
  activeSessions: Array<{ id: string; createdAt: string; expiresAt: string }>;
  auditLogs: AuditLog[];
}

type FilterTab =
  | "ALL"
  | "ACTIVE_SESSIONS"
  | "STUDENTS"
  | "PAID"
  | "FREE"
  | "LOCKED"
  | "STAFF"
  | "AYUSHI"
  | "PENDING_OTP";

function AdminUsersInner() {
  const searchParams = useSearchParams();
  const initialUserId = searchParams.get("userId") || "";

  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [pendingRegs, setPendingRegs] = useState<PendingRegRow[]>([]);
  const [detail, setDetail] = useState<UserDetailPayload | null>(null);

  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<FilterTab>("ALL");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Create user modal state
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState<UserRole>("student");
  const [newPlan, setNewPlan] = useState<"FREE" | "STARTER" | "AI_COACH" | "PRO">("FREE");
  const [newBilling, setNewBilling] = useState<"MONTHLY" | "ANNUAL">("MONTHLY");
  const [newModuleAccess, setNewModuleAccess] = useState<ModuleAccess>("MPSC_ONLY");

  // Detail modal edit state
  const [editName, setEditName] = useState("");
  const [editLang, setEditLang] = useState<"EN" | "HI" | "MR" | "BOTH">("BOTH");
  const [editPlan, setEditPlan] = useState<"FREE" | "STARTER" | "AI_COACH" | "PRO">("FREE");
  const [editBilling, setEditBilling] = useState<"MONTHLY" | "ANNUAL">("MONTHLY");
  const [editModuleAccess, setEditModuleAccess] = useState<ModuleAccess>("MPSC_ONLY");
  const [newUserPassword, setNewUserPassword] = useState("");

  const loadUsers = useCallback(async (inspectId?: string) => {
    setError("");
    const qs = inspectId ? `?userId=${encodeURIComponent(inspectId)}` : "";
    const res = await fetch(`/api/admin/users${qs}`, { cache: "no-store" });
    const d = await res.json();
    if (!res.ok) {
      setError(d.error || "Super Admin access required");
      return;
    }
    setUsers(d.users || []);
    setPendingRegs(d.pendingRegistrations || []);
    if (d.detail) {
      setDetail(d.detail);
      setEditName(d.detail.summary.fullName);
      setEditLang(d.detail.summary.preferredLanguage || "BOTH");
      setEditPlan(normalizePlanCode(d.detail.summary.planCode));
      setEditBilling(d.detail.summary.activeSubscription?.billingCycle || "MONTHLY");
      setEditModuleAccess(normalizeModuleAccess(d.detail.summary));
      setNewUserPassword("");
    }
  }, []);

  useEffect(() => {
    let active = true;
    const qs = initialUserId ? `?userId=${encodeURIComponent(initialUserId)}` : "";
    fetch(`/api/admin/users${qs}`, { cache: "no-store" })
      .then(async (res) => ({ ok: res.ok, d: await res.json() }))
      .then(({ ok, d }) => {
        if (!active) return;
        if (!ok) {
          setError(d.error || "Super Admin access required");
          return;
        }
        setUsers(d.users || []);
        setPendingRegs(d.pendingRegistrations || []);
        if (d.detail) {
          setDetail(d.detail);
          setEditName(d.detail.summary.fullName);
          setEditLang(d.detail.summary.preferredLanguage || "BOTH");
          setEditPlan(normalizePlanCode(d.detail.summary.planCode));
          setEditBilling(d.detail.summary.activeSubscription?.billingCycle || "MONTHLY");
          setEditModuleAccess(normalizeModuleAccess(d.detail.summary));
        }
      });
    return () => {
      active = false;
    };
  }, [initialUserId]);

  async function patchUser(userId: string, patch: Record<string, unknown>, feedback?: string) {
    setBusy(true);
    setMsg("");
    setError("");
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, ...patch }),
    });
    const d = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(d.error || "Failed to update user");
      return;
    }
    setMsg(feedback || "User account updated and synced to MongoDB.");
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("mpsc-user-updated"));
    }
    await loadUsers(detail?.summary.id === userId ? userId : undefined);
  }

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setMsg("");
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName: newName,
        email: newEmail,
        password: newPassword,
        role: newRole,
        planCode: newPlan,
        billingCycle: newBilling,
        moduleAccess: newModuleAccess,
      }),
    });
    const d = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(d.error || "Could not create user");
      return;
    }
    setMsg(`Created account for ${newEmail}.`);
    setCreateOpen(false);
    setNewName("");
    setNewEmail("");
    setNewPassword("");
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("mpsc-user-updated"));
    }
    await loadUsers();
  }

  async function handleDeleteUser(userId: string, email: string) {
    if (
      typeof window !== "undefined" &&
      !window.confirm(
        `Permanently delete user "${email}" and all of their sessions/records from the MongoDB database? This cannot be undone.`
      )
    ) {
      return;
    }
    setBusy(true);
    setError("");
    setMsg("");
    const res = await fetch(`/api/admin/users?userId=${encodeURIComponent(userId)}`, {
      method: "DELETE",
    });
    const d = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(d.error || "Could not delete user");
      return;
    }
    setMsg(`Permanently deleted ${email} from database and revoked all active sessions.`);
    if (detail?.summary.id === userId) {
      setDetail(null);
    }
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("mpsc-user-updated"));
    }
    await loadUsers();
  }

  const filtered = users.filter((u) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      u.fullName.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      (u.examGroup || "").toLowerCase().includes(q);
    if (!matchesSearch) return false;

    const norm = normalizePlanCode(u.planCode);
    switch (tab) {
      case "ACTIVE_SESSIONS":
        return u.activeSessionsCount > 0;
      case "STUDENTS":
        return u.role === "student";
      case "PAID":
        return u.role === "student" && norm !== "FREE";
      case "FREE":
        return u.role === "student" && norm === "FREE";
      case "LOCKED":
        return u.status !== "active" || u.isLocked;
      case "STAFF":
        return u.role !== "student";
      case "AYUSHI": {
        const m = normalizeModuleAccess(u);
        return m === "AYUSHI_ONLY" || m === "BOTH";
      }
      default:
        return true;
    }
  });

  const loggedInCount = users.filter((u) => u.activeSessionsCount > 0).length;
  const studentCount = users.filter((u) => u.role === "student").length;
  const paidCount = users.filter((u) => u.role === "student" && normalizePlanCode(u.planCode) !== "FREE").length;
  const lockedCount = users.filter((u) => u.status !== "active" || u.isLocked).length;
  const ayushiCount = users.filter((u) => {
    const m = normalizeModuleAccess(u);
    return m === "AYUSHI_ONLY" || m === "BOTH";
  }).length;

  function exportUsersCsv() {
    downloadCsvFile(
      `myprepmaster-users-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        "User ID",
        "Full Name",
        "Email",
        "Role",
        "Module Access",
        "Status",
        "Plan",
        "Email Verified",
        "Onboarded",
        "Target Exam",
        "Target Date",
        "Paid INR",
        "Study Hours",
        "Topics Completed",
        "Test Accuracy %",
        "Created At",
        "Last Login At",
      ],
      filtered.map((u) => [
        u.id,
        u.fullName,
        u.email,
        u.role,
        normalizeModuleAccess(u),
        u.status,
        normalizePlanCode(u.planCode),
        u.emailVerified ? "yes" : "no",
        u.onboardingCompleted ? "yes" : "no",
        u.examGroup || "",
        u.targetExamDate || "",
        u.paidTotalInr,
        u.studyHoursLogged,
        `${u.completedTopicsCount}/${u.totalTopicsCount}`,
        u.avgTestAccuracy,
        u.createdAt,
        u.lastLoginAt || "",
      ])
    );
  }

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
              Users, Registrations &amp; Role Management
            </h1>
            <p className="text-xs text-slate-600 mt-0.5">
              Inspect every student registration, study goal, payment history, active sessions, and staff permissions.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, exam..."
              className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs w-full sm:w-56"
            />
            <button
              type="button"
              onClick={() => loadUsers()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
            <button
              type="button"
              onClick={exportUsersCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white text-xs font-bold w-full sm:w-auto"
            >
              <Plus className="w-3.5 h-3.5" /> Create User / Staff
            </button>
          </div>
        </div>

        {/* KPI Bar */}
        <div className="grid grid-cols-2 min-[480px]:grid-cols-3 md:grid-cols-5 gap-2.5 sm:gap-3 text-xs">
          {[
            { label: "Total Active Users", val: users.length },
            { label: "Registered Students", val: studentCount },
            { label: "Paid Tier Students", val: paidCount },
            { label: "Pending Email OTP", val: pendingRegs.length },
            { label: "Locked / Suspended", val: lockedCount },
          ].map((k, idx) => (
            <div
              key={k.label}
              className={`bg-white rounded-xl border border-slate-200 p-3.5 min-w-0 ${
                idx === 4 ? "col-span-2 min-[480px]:col-span-1" : ""
              }`}
            >
              <div className="text-slate-500 font-medium">{k.label}</div>
              <div className="text-xl font-extrabold text-slate-900 mt-0.5">{k.val}</div>
            </div>
          ))}
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap gap-1.5 text-xs">
          {(
            [
              { id: "ALL", label: `All (${users.length})` },
              { id: "ACTIVE_SESSIONS", label: `Logged In (${loggedInCount})` },
              { id: "STUDENTS", label: `Students (${studentCount})` },
              { id: "PAID", label: `Paid Plans (${paidCount})` },
              { id: "FREE", label: "Free Tier" },
              { id: "LOCKED", label: `Locked/Suspended (${lockedCount})` },
              { id: "STAFF", label: "Admin & Staff" },
              { id: "AYUSHI", label: `Ayushi Aim Enabled (${ayushiCount})` },
              { id: "PENDING_OTP", label: `Pending OTP (${pendingRegs.length})` },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setTab(f.id)}
              className={`px-3 py-1.5 rounded-lg font-semibold border transition ${
                tab === f.id
                  ? "bg-[#7a0d27] text-white border-[#7a0d27]"
                  : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {msg && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-semibold">
            {msg}
          </div>
        )}
        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-semibold">
            {error}
          </div>
        )}

        {tab === "PENDING_OTP" ? (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            {/* Mobile Pending OTP Cards (< 768px) */}
            <div className="md:hidden divide-y divide-slate-100 text-xs">
              {pendingRegs.length === 0 ? (
                <div className="p-5 text-center text-slate-500">
                  No pending unverified OTP signups right now.
                </div>
              ) : (
                pendingRegs.map((pr) => (
                  <div key={pr.id} className="p-3.5 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="font-bold text-slate-900 break-words">{pr.fullName}</div>
                        <div className="text-slate-500 break-all">{pr.email}</div>
                      </div>
                      <Badge tone="amber">{pr.intendedPlanCode}</Badge>
                    </div>
                    <div className="text-[11px] text-slate-600 flex flex-wrap gap-x-3 gap-y-1">
                      <span>Attempts: {pr.attempts}/5</span>
                      <span>Sent: {pr.lastSentAt.slice(0, 16).replace("T", " ")}</span>
                      <span>Expires: {pr.expiresAt.slice(0, 16).replace("T", " ")}</span>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Desktop Pending OTP Table (>= 768px) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-amber-50 border-b border-amber-200 text-amber-950">
                  <tr>
                    <th className="px-4 py-3">Applicant</th>
                    <th className="px-4 py-3">Intended Plan</th>
                    <th className="px-4 py-3">OTP Attempts</th>
                    <th className="px-4 py-3">Last Sent</th>
                    <th className="px-4 py-3">Expires</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pendingRegs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                        No pending unverified OTP signups right now.
                      </td>
                    </tr>
                  ) : (
                    pendingRegs.map((pr) => (
                      <tr key={pr.id}>
                        <td className="px-4 py-3">
                          <div className="font-bold text-slate-900">{pr.fullName}</div>
                          <div className="text-slate-500">{pr.email}</div>
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone="amber">{pr.intendedPlanCode}</Badge>
                        </td>
                        <td className="px-4 py-3">{pr.attempts} / 5</td>
                        <td className="px-4 py-3">{pr.lastSentAt.slice(0, 19).replace("T", " ")}</td>
                        <td className="px-4 py-3">{pr.expiresAt.slice(0, 19).replace("T", " ")}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            {/* Mobile User Cards (< 768px) */}
            <div className="md:hidden divide-y divide-slate-100 text-xs">
              {filtered.length === 0 ? (
                <div className="p-5 text-center text-slate-500">No users match the current filter.</div>
              ) : (
                filtered.map((u) => {
                  const normPlan = normalizePlanCode(u.planCode);
                  return (
                    <div key={u.id} className="p-3.5 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="font-bold text-slate-900 flex flex-wrap items-center gap-1.5">
                            <span className="break-words">{u.fullName}</span>
                            {u.role !== "student" && <Badge tone="purple">{u.role}</Badge>}
                            {u.activeSessionsCount > 0 && (
                              <Badge tone="green">Logged In ({u.activeSessionsCount})</Badge>
                            )}
                          </div>
                          <div className="text-slate-500 break-all">{u.email}</div>
                          <div className="text-[11px] text-slate-400">
                            Joined {u.createdAt.slice(0, 10)} •{" "}
                            {u.lastLoginAt ? `Login ${u.lastLoginAt.slice(0, 10)}` : "No login yet"}
                          </div>
                        </div>
                        <div className="flex flex-col gap-1 items-end shrink-0">
                          <Badge tone={u.status === "active" ? "green" : "red"}>{u.status}</Badge>
                          {u.isLocked && <Badge tone="amber">LOCKED</Badge>}
                        </div>
                      </div>

                      <div className="bg-slate-50 rounded-xl p-2.5 text-[11px] text-slate-600 space-y-0.5">
                        <div className="flex flex-wrap justify-between gap-2">
                          <span className="font-semibold text-slate-800">
                            {u.examGroup || "No Goal"} {u.targetPostName ? `• ${u.targetPostName}` : ""}
                          </span>
                          <span className="font-bold text-slate-900">
                            ₹{u.paidTotalInr} ({u.paymentsCount} orders)
                          </span>
                        </div>
                        <div>
                          Topics: {u.completedTopicsCount}/{u.totalTopicsCount} • {u.studyHoursLogged}h •{" "}
                          {u.testAttemptsCount} tests
                        </div>
                        {(normalizeModuleAccess(u) !== "MPSC_ONLY" || (u.ayushiRecordsCount ?? 0) > 0) && (
                          <div className="text-[#7a0d27] font-semibold">
                            Ayushi Aim: {u.ayushiHoursLogged ?? 0}h • {u.ayushiRecordsCount ?? 0} rec
                            {u.ayushiSelectedExams?.length ? ` (${u.ayushiSelectedExams.join(", ")})` : ""}
                          </div>
                        )}
                        <div>
                          Verified: {u.emailVerified ? "Yes" : "No"} • Onboarded:{" "}
                          {u.onboardingCompleted ? "Yes" : "No"}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <div>
                          <label className="block font-semibold text-slate-500 text-[10px] mb-0.5">Role</label>
                          <select
                            aria-label={`Mobile role for ${u.email}`}
                            value={u.role}
                            onChange={(e) => patchUser(u.id, { role: e.target.value })}
                            className="w-full px-2 py-1.5 rounded-lg border border-slate-300 bg-white font-medium text-[11px]"
                          >
                            <option value="student">student</option>
                            <option value="content_editor">content_editor</option>
                            <option value="ai_reviewer">ai_reviewer</option>
                            <option value="super_admin">super_admin</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Plan</label>
                          <select
                            aria-label={`Mobile plan for ${u.email}`}
                            value={normPlan}
                            onChange={(e) => patchUser(u.id, { planCode: e.target.value })}
                            className="w-full px-2 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold text-[11px]"
                          >
                            <option value="FREE">FREE (₹0)</option>
                            <option value="STARTER">STARTER (₹99)</option>
                            <option value="AI_COACH">AI_COACH (₹199)</option>
                            <option value="PRO">PRO (₹299)</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Module Access</label>
                          <select
                            aria-label={`Mobile module access for ${u.email}`}
                            value={normalizeModuleAccess(u)}
                            onChange={(e) =>
                              patchUser(
                                u.id,
                                { moduleAccess: e.target.value },
                                `Updated module access for ${u.email}`
                              )
                            }
                            className="w-full px-2 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold text-[11px]"
                          >
                            <option value="MPSC_ONLY">MPSC Only (Default)</option>
                            <option value="AYUSHI_ONLY">Ayushi Aim Only</option>
                            <option value="BOTH">Both Modules</option>
                          </select>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <Link
                          href={`/admin/student-dashboard?userId=${encodeURIComponent(u.id)}&tab=${
                            tab === "AYUSHI" || normalizeModuleAccess(u) === "AYUSHI_ONLY" ? "AYUSHI" : "MPSC"
                          }`}
                          className="flex-1 py-1.5 px-3 rounded-lg bg-[#7a0d27] hover:bg-[#5e091e] text-white font-bold inline-flex items-center justify-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5 text-[#e5b339]" /> Dashboard
                        </Link>
                        {normalizeModuleAccess(u) === "BOTH" && (
                          <Link
                            href={`/admin/student-dashboard?userId=${encodeURIComponent(u.id)}&tab=AYUSHI`}
                            className="flex-1 py-1.5 px-3 rounded-lg bg-[#e5b339] hover:bg-[#d49a24] text-[#2b1016] font-extrabold inline-flex items-center justify-center gap-1"
                          >
                            Ayushi Aim
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={() => loadUsers(u.id)}
                          className="flex-1 py-1.5 px-3 rounded-lg bg-[#fdf2f4] border border-[#e7c5ce] text-[#7a0d27] font-bold hover:bg-[#fae4e8]"
                        >
                          Manage
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            patchUser(u.id, {
                              status: u.status === "active" ? "suspended" : "active",
                            })
                          }
                          className="flex-1 py-1.5 px-3 rounded-lg border border-slate-300 hover:bg-slate-50 font-semibold"
                        >
                          {u.status === "active" ? "Suspend" : "Restore"}
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleDeleteUser(u.id, u.email)}
                          className="py-1.5 px-3 rounded-lg border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold inline-flex items-center justify-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Delete
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Desktop Users Table (>= 768px) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="px-4 py-3">User Info</th>
                  <th className="px-4 py-3">Exam &amp; Progress</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Plan</th>
                  <th className="px-4 py-3">Module Access</th>
                  <th className="px-4 py-3">Payments</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((u) => {
                  const normPlan = normalizePlanCode(u.planCode);
                  return (
                    <tr key={u.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-900 flex flex-wrap items-center gap-1.5">
                          <span>{u.fullName}</span>
                          {u.role !== "student" && (
                            <Badge tone="purple">{u.role}</Badge>
                          )}
                          {u.activeSessionsCount > 0 && (
                            <Badge tone="green">Logged In</Badge>
                          )}
                        </div>
                        <div className="text-slate-500">{u.email}</div>
                        <div className="text-[11px] text-slate-400">
                          Joined {u.createdAt.slice(0, 10)} •{" "}
                          {u.lastLoginAt ? `Last login ${u.lastLoginAt.slice(0, 10)}` : "Never logged in"}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-[11px] text-slate-600">
                        <div className="font-semibold text-slate-800">
                          {u.examGroup || "No Goal"} {u.targetPostName ? `• ${u.targetPostName}` : ""}
                        </div>
                        <div>
                          Topics: {u.completedTopicsCount}/{u.totalTopicsCount} • {u.studyHoursLogged}h •{" "}
                          {u.testAttemptsCount} tests
                        </div>
                        {(normalizeModuleAccess(u) !== "MPSC_ONLY" || (u.ayushiRecordsCount ?? 0) > 0) && (
                          <div className="text-[#7a0d27] font-semibold">
                            Ayushi Aim: {u.ayushiHoursLogged ?? 0}h • {u.ayushiRecordsCount ?? 0} rec
                            {u.ayushiSelectedExams?.length ? ` (${u.ayushiSelectedExams.join(", ")})` : ""}
                          </div>
                        )}
                        <div>
                          Verified: {u.emailVerified ? "Yes" : "No"} • Onboarded:{" "}
                          {u.onboardingCompleted ? "Yes" : "No"}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          aria-label={`Role for ${u.email}`}
                          value={u.role}
                          onChange={(e) => patchUser(u.id, { role: e.target.value })}
                          className="px-2 py-1 rounded border border-slate-300 bg-white font-medium"
                        >
                          <option value="student">student</option>
                          <option value="content_editor">content_editor</option>
                          <option value="ai_reviewer">ai_reviewer</option>
                          <option value="super_admin">super_admin</option>
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          aria-label={`Plan for ${u.email}`}
                          value={normPlan}
                          onChange={(e) => patchUser(u.id, { planCode: e.target.value })}
                          className="px-2 py-1 rounded border border-slate-300 bg-white font-semibold"
                        >
                          <option value="FREE">FREE (₹0)</option>
                          <option value="STARTER">STARTER (₹99)</option>
                          <option value="AI_COACH">AI_COACH (₹199)</option>
                          <option value="PRO">PRO (₹299)</option>
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          aria-label={`Module access for ${u.email}`}
                          value={normalizeModuleAccess(u)}
                          onChange={(e) =>
                            patchUser(
                              u.id,
                              { moduleAccess: e.target.value },
                              `Updated module access for ${u.email}`
                            )
                          }
                          className="px-2 py-1 rounded border border-slate-300 bg-white font-semibold"
                        >
                          <option value="MPSC_ONLY">MPSC Only (Default)</option>
                          <option value="AYUSHI_ONLY">Ayushi Aim Only</option>
                          <option value="BOTH">Both Modules</option>
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-900">₹{u.paidTotalInr}</div>
                        <div className="text-[11px] text-slate-500">
                          {u.paymentsCount} order(s)
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col gap-1 items-start">
                          <Badge tone={u.status === "active" ? "green" : "red"}>
                            {u.status}
                          </Badge>
                          {u.isLocked && <Badge tone="amber">LOCKED</Badge>}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1.5">
                          <Link
                            href={`/admin/student-dashboard?userId=${encodeURIComponent(u.id)}&tab=${
                              tab === "AYUSHI" || normalizeModuleAccess(u) === "AYUSHI_ONLY" ? "AYUSHI" : "MPSC"
                            }`}
                            className="px-2.5 py-1 rounded-lg bg-[#7a0d27] hover:bg-[#5e091e] text-white font-bold inline-flex items-center gap-1"
                            title="View this user's live MPSC & Ayushi Aim dashboards"
                          >
                            <Eye className="w-3 h-3 text-[#e5b339]" /> View Dashboard
                          </Link>
                          {normalizeModuleAccess(u) !== "MPSC_ONLY" && (
                            <Link
                              href={`/admin/student-dashboard?userId=${encodeURIComponent(u.id)}&tab=AYUSHI`}
                              className="px-2.5 py-1 rounded-lg bg-[#e5b339] hover:bg-[#d49a24] text-[#2b1016] font-extrabold inline-flex items-center gap-1"
                              title="Open complete Ayushi Aim user dashboard"
                            >
                              Ayushi Aim
                            </Link>
                          )}
                          <button
                            type="button"
                            onClick={() => loadUsers(u.id)}
                            className="px-2.5 py-1 rounded-lg bg-[#fdf2f4] border border-[#e7c5ce] text-[#7a0d27] font-bold hover:bg-[#fae4e8]"
                          >
                            Manage
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              patchUser(u.id, {
                                status: u.status === "active" ? "suspended" : "active",
                              })
                            }
                            className="px-2.5 py-1 rounded-lg border border-slate-300 hover:bg-slate-50 font-semibold"
                          >
                            {u.status === "active" ? "Suspend" : "Restore"}
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleDeleteUser(u.id, u.email)}
                            className="px-2.5 py-1 rounded-lg border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold inline-flex items-center gap-1"
                            title="Delete user permanently from MongoDB"
                          >
                            <Trash2 className="w-3 h-3" /> Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Create User Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-3 sm:p-4">
          <div className="w-full max-w-md bg-white rounded-2xl border border-[#eadcdf] shadow-xl p-5 sm:p-6 space-y-4 max-h-[90dvh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-extrabold text-slate-900">
                Create New Verified User or Staff
              </h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateUser} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  required
                  minLength={2}
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Email</label>
                <input
                  required
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Password (min 8 chars)</label>
                <input
                  required
                  type="password"
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Role</label>
                  <select
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value as UserRole)}
                    className="w-full px-2 py-2 rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="student">student</option>
                    <option value="content_editor">content_editor</option>
                    <option value="ai_reviewer">ai_reviewer</option>
                    <option value="super_admin">super_admin</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Plan</label>
                  <select
                    value={newPlan}
                    onChange={(e) =>
                      setNewPlan(e.target.value as "FREE" | "STARTER" | "AI_COACH" | "PRO")
                    }
                    className="w-full px-2 py-2 rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="FREE">FREE</option>
                    <option value="STARTER">STARTER</option>
                    <option value="AI_COACH">AI_COACH</option>
                    <option value="PRO">PRO</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Cycle</label>
                  <select
                    value={newBilling}
                    onChange={(e) =>
                      setNewBilling(e.target.value as "MONTHLY" | "ANNUAL")
                    }
                    className="w-full px-2 py-2 rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="MONTHLY">MONTHLY</option>
                    <option value="ANNUAL">ANNUAL</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Module Access
                </label>
                <select
                  value={newModuleAccess}
                  onChange={(e) => setNewModuleAccess(e.target.value as ModuleAccess)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold"
                >
                  <option value="MPSC_ONLY">MPSC Only (Default)</option>
                  <option value="AYUSHI_ONLY">Ayushi Aim Only</option>
                  <option value="BOTH">Both (MPSC + Ayushi Aim)</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white font-bold"
              >
                {busy ? "Creating..." : "Create Account & Save to MongoDB"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* User Dossier & Control Drawer/Modal */}
      {detail && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-2.5 sm:p-4">
          <div className="w-full max-w-3xl bg-white rounded-2xl border border-[#eadcdf] shadow-2xl overflow-hidden max-h-[92dvh] flex flex-col">
            <div className="bg-gradient-to-r from-[#3b0512] to-[#7a0d27] text-white px-4 sm:px-5 py-3.5 sm:py-4 flex items-start sm:items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="text-[11px] uppercase tracking-wider font-bold text-[#e5b339]">
                  Full Account Inspector &amp; Control
                </div>
                <h2 className="text-sm sm:text-base font-extrabold break-all">
                  {detail.summary.fullName} ({detail.summary.email})
                </h2>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Link
                  href={`/admin/student-dashboard?userId=${encodeURIComponent(detail.summary.id)}`}
                  className="px-3 py-1.5 rounded-lg bg-[#e5b339] hover:bg-[#d49a24] text-[#2b1016] text-xs font-extrabold inline-flex items-center gap-1"
                >
                  <Eye className="w-3.5 h-3.5" /> Open Full Dashboard
                </Link>
                <button
                  type="button"
                  onClick={() => setDetail(null)}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-4 sm:p-5 overflow-y-auto space-y-4 sm:space-y-5 text-xs">
              {/* Overview Stats */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-slate-500">Current Plan</div>
                  <div className="font-extrabold text-sm text-[#7a0d27]">
                    {normalizePlanCode(detail.summary.planCode)}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-slate-500">Paid Total</div>
                  <div className="font-extrabold text-sm text-emerald-700">
                    ₹{detail.summary.paidTotalInr}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-slate-500">Study &amp; Tests</div>
                  <div className="font-extrabold text-sm text-slate-900">
                    {detail.summary.studyHoursLogged}h • {detail.summary.testAttemptsCount} tests
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-slate-500">Active Sessions</div>
                  <div className="font-extrabold text-sm text-slate-900">
                    {detail.activeSessions.length} active
                  </div>
                </div>
              </div>

              {/* Direct Profile & Plan Controls */}
              <div className="p-4 rounded-xl border border-slate-200 space-y-3">
                <div className="font-bold text-slate-900 text-sm">
                  Edit Profile, Language &amp; Plan
                </div>
                <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-2">
                  <input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    placeholder="Full Name"
                    className="px-2.5 py-2 rounded-lg border border-slate-300"
                  />
                  <select
                    value={editLang}
                    onChange={(e) =>
                      setEditLang(e.target.value as "EN" | "HI" | "MR" | "BOTH")
                    }
                    className="px-2.5 py-2 rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="BOTH">Bilingual (EN+MR)</option>
                    <option value="EN">English</option>
                    <option value="MR">Marathi</option>
                    <option value="HI">Hindi</option>
                  </select>
                  <select
                    value={editPlan}
                    onChange={(e) =>
                      setEditPlan(e.target.value as "FREE" | "STARTER" | "AI_COACH" | "PRO")
                    }
                    className="px-2.5 py-2 rounded-lg border border-slate-300 bg-white font-semibold"
                  >
                    <option value="FREE">FREE (₹0)</option>
                    <option value="STARTER">STARTER (₹99)</option>
                    <option value="AI_COACH">AI_COACH (₹199)</option>
                    <option value="PRO">PRO (₹299)</option>
                  </select>
                  <select
                    value={editBilling}
                    onChange={(e) =>
                      setEditBilling(e.target.value as "MONTHLY" | "ANNUAL")
                    }
                    className="px-2.5 py-2 rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="MONTHLY">MONTHLY</option>
                    <option value="ANNUAL">ANNUAL</option>
                  </select>
                  <select
                    aria-label="Detail Module Access"
                    value={editModuleAccess}
                    onChange={(e) => setEditModuleAccess(e.target.value as ModuleAccess)}
                    className="px-2.5 py-2 rounded-lg border border-slate-300 bg-white font-semibold"
                  >
                    <option value="MPSC_ONLY">MPSC Only (Default)</option>
                    <option value="AYUSHI_ONLY">Ayushi Aim Only</option>
                    <option value="BOTH">Both Modules</option>
                  </select>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      patchUser(
                        detail.summary.id,
                        {
                          fullName: editName,
                          preferredLanguage: editLang,
                          planCode: editPlan,
                          billingCycle: editBilling,
                          moduleAccess: editModuleAccess,
                        },
                        `Saved profile, ${editPlan} plan & ${editModuleAccess} access.`
                      )
                    }
                    className="px-3.5 py-2 rounded-lg bg-[#7a0d27] hover:bg-[#5e091e] text-white font-bold"
                  >
                    Save Profile &amp; Plan
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      patchUser(
                        detail.summary.id,
                        { emailVerified: !detail.summary.emailVerified },
                        "Updated email verification status."
                      )
                    }
                    className="px-3 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 font-semibold inline-flex items-center gap-1"
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    {detail.summary.emailVerified ? "Verified Email ✓" : "Mark Email Verified"}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      patchUser(
                        detail.summary.id,
                        { onboardingCompleted: !detail.summary.onboardingCompleted },
                        "Toggled onboarding status."
                      )
                    }
                    className="px-3 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 font-semibold"
                  >
                    Onboarding: {detail.summary.onboardingCompleted ? "Done" : "Pending"}
                  </button>
                </div>
              </div>

              {/* Security Actions: Unlock, Revoke Sessions, Reset Password, Delete */}
              <div className="p-4 rounded-xl border border-slate-200 space-y-3">
                <div className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-[#7a0d27]" /> Security &amp; Access Controls
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="password"
                    value={newUserPassword}
                    onChange={(e) => setNewUserPassword(e.target.value)}
                    placeholder="New password (min 8 chars)"
                    className="px-3 py-1.5 rounded-lg border border-slate-300 w-full sm:w-56"
                  />
                  <button
                    type="button"
                    disabled={busy || newUserPassword.length < 8}
                    onClick={() =>
                      patchUser(
                        detail.summary.id,
                        { resetPassword: newUserPassword },
                        "Password reset & old sessions revoked."
                      )
                    }
                    className="px-3 py-1.5 rounded-lg bg-slate-900 text-white font-semibold disabled:opacity-50 inline-flex items-center gap-1"
                  >
                    <KeyRound className="w-3.5 h-3.5" /> Reset Password
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      patchUser(detail.summary.id, { unlockAccount: true }, "Account unlocked cleanly.")
                    }
                    className="px-3 py-1.5 rounded-lg border border-amber-300 bg-amber-50 text-amber-900 font-semibold inline-flex items-center gap-1"
                  >
                    <Lock className="w-3.5 h-3.5" /> Unlock Account ({detail.summary.failedLoginAttempts} fails)
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      patchUser(
                        detail.summary.id,
                        { revokeSessions: true },
                        "All active sessions revoked."
                      )
                    }
                    className="px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 font-semibold"
                  >
                    Force Sign-Out Sessions
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleDeleteUser(detail.summary.id, detail.summary.email)}
                    className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete User from DB
                  </button>
                </div>
              </div>

              {/* Goal & Learning Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl border border-slate-200 space-y-1.5 min-w-0">
                  <div className="font-bold text-slate-900">Preparation Profile &amp; Goal</div>
                  {detail.goal ? (
                    <>
                      <div>Exam: <strong>{detail.goal.examGroup}</strong> ({detail.targetPost?.name || "Combined"})</div>
                      <div>Target Date: <strong>{detail.goal.targetExamDate}</strong></div>
                      <div>Daily Hours: <strong>{detail.goal.dailyHours}h/day</strong> • Plans: <strong>{detail.studyPlansCount}</strong></div>
                      <div>Goal Filter: <strong>{detail.goal.goalFilter || "Standard"}</strong></div>
                    </>
                  ) : (
                    <div className="text-slate-500">No active exam goal saved yet.</div>
                  )}
                </div>

                <div className="p-4 rounded-xl border border-slate-200 space-y-1.5 min-w-0">
                  <div className="font-bold text-slate-900">Payments &amp; Subscriptions</div>
                  {detail.payments.length === 0 ? (
                    <div className="text-slate-500">No payment transactions recorded.</div>
                  ) : (
                    detail.payments.slice(0, 5).map((p) => (
                      <div key={p.id} className="flex justify-between gap-2">
                        <span className="truncate">
                          {p.planCode} ₹{p.amountInr} ({p.gateway || "RAZORPAY"})
                        </span>
                        <Badge tone={p.status === "PAID" ? "green" : p.status === "FAILED" ? "red" : "amber"}>
                          {p.status}
                        </Badge>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}

export default function AdminUsersPage() {
  return (
    <Suspense
      fallback={
        <AdminShell>
          <div className="p-6 text-xs text-slate-500">Loading users console...</div>
        </AdminShell>
      }
    >
      <AdminUsersInner />
    </Suspense>
  );
}
