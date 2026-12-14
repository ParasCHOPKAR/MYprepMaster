"use client";

import { useEffect, useState } from "react";
import { AdminShell } from "@/components/layout/AdminShell";
import { Badge } from "@/components/ui/Badge";
import type { PlanCode, UserRole } from "@/types/domain";

interface AdminUserRow {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  status: "active" | "suspended";
  planCode: PlanCode;
  emailVerified: boolean;
  examGroup: string | null;
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");

  async function loadUsers() {
    const res = await fetch("/api/admin/users");
    const d = await res.json();
    if (!res.ok) {
      setError(d.error || "Super Admin access required");
      return;
    }
    setUsers(d.users || []);
  }

  useEffect(() => {
    let active = true;
    fetch("/api/admin/users")
      .then(async (res) => ({ ok: res.ok, d: await res.json() }))
      .then(({ ok, d }) => {
        if (!active) return;
        if (!ok) {
          setError(d.error || "Super Admin access required");
          return;
        }
        setUsers(d.users || []);
      });
    return () => {
      active = false;
    };
  }, []);

  async function updateUser(userId: string, patch: Record<string, string>) {
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, ...patch }),
    });
    if (res.ok) loadUsers();
  }

  const filtered = users.filter(
    (u) =>
      u.fullName.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Students &amp; Role Management</h1>
            <p className="text-xs text-slate-600 mt-0.5">
              Manage student accounts, staff roles (Content Editor, AI Reviewer, Super Admin), and subscription overrides.
            </p>
          </div>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or email..."
            className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs w-64"
          />
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
            {error}
          </div>
        )}

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Exam</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Plan</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3">
                    <div className="font-bold text-slate-900">{u.fullName}</div>
                    <div className="text-slate-500">{u.email}</div>
                  </td>
                  <td className="px-4 py-3">{u.examGroup || "—"}</td>
                  <td className="px-4 py-3">
                    <select
                      value={u.role}
                      onChange={(e) => updateUser(u.id, { role: e.target.value })}
                      className="px-2 py-1 rounded border border-slate-300 bg-white"
                    >
                      <option value="student">student</option>
                      <option value="content_editor">content_editor</option>
                      <option value="ai_reviewer">ai_reviewer</option>
                      <option value="super_admin">super_admin</option>
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={u.planCode}
                      onChange={(e) => updateUser(u.id, { planCode: e.target.value })}
                      className="px-2 py-1 rounded border border-slate-300 bg-white"
                    >
                      <option value="FREE">FREE</option>
                      <option value="STARTER">STARTER</option>
                      <option value="PREMIUM">PREMIUM</option>
                      <option value="AI_PREMIUM">AI_PREMIUM</option>
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={u.status === "active" ? "green" : "red"}>{u.status}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() =>
                        updateUser(u.id, {
                          status: u.status === "active" ? "suspended" : "active",
                        })
                      }
                      className="px-2.5 py-1 rounded-lg border border-slate-300 hover:bg-slate-50 font-semibold"
                    >
                      {u.status === "active" ? "Suspend" : "Restore"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
