"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Shield, Trash2 } from "lucide-react";
import { StudentShell } from "@/components/layout/StudentShell";
import { Badge } from "@/components/ui/Badge";
import { useAppStore } from "@/stores/app-store";
import type { LanguagePref, NotificationPreference, UserConsent } from "@/types/domain";

export default function SettingsPage() {
  const router = useRouter();
  const { setUser, setLang } = useAppStore();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [preferredLanguage, setPreferredLanguage] = useState<LanguagePref>("BOTH");
  const [prefs, setPrefs] = useState<NotificationPreference | null>(null);
  const [consent, setConsent] = useState<UserConsent | null>(null);
  const [sessions, setSessions] = useState<
    Array<{ id: string; createdAt: string; expiresAt: string; isCurrent: boolean }>
  >([]);
  const [message, setMessage] = useState("");

  async function loadSessions() {
    const res = await fetch("/api/auth/sessions");
    if (res.ok) {
      const d = await res.json();
      setSessions(d.sessions || []);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/users/me")
      .then((r) => r.json())
      .then((d) => {
        if (active && d.user) {
          setFullName(d.user.fullName);
          setPhone(d.user.phone || "");
          setPreferredLanguage(d.user.preferredLanguage);
          setConsent(d.consent || null);
        }
      });
    fetch("/api/notifications")
      .then((r) => r.json())
      .then((d) => {
        if (active) setPrefs(d.preferences);
      });
    fetch("/api/auth/sessions")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && d) setSessions(d.sessions || []);
      });
    return () => {
      active = false;
    };
  }, []);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/users/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fullName, phone, preferredLanguage, consent }),
    });
    if (res.ok) {
      const d = await res.json();
      setUser(d.user);
      setLang(preferredLanguage);
      if (d.consent) setConsent(d.consent);
      setMessage("Profile, language, and privacy consents saved.");
    }
  }

  async function togglePref(key: keyof NotificationPreference) {
    if (!prefs) return;
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ preferences: next }),
    });
    setMessage("Notification preferences updated.");
  }

  async function updateQuietHours(quietStart: string, quietEnd: string) {
    if (!prefs) return;
    const next = { ...prefs, quietStart, quietEnd };
    setPrefs(next);
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ preferences: next }),
    });
    setMessage("Quiet hours saved.");
  }

  async function revokeOtherSessions() {
    const res = await fetch("/api/auth/sessions?others=true", { method: "DELETE" });
    if (res.ok) {
      const d = await res.json();
      setMessage(`Revoked ${d.revokedCount} other active session(s).`);
      loadSessions();
    }
  }

  async function deleteAccount() {
    if (!confirm("Are you sure you want to delete your account?")) return;
    const res = await fetch("/api/users/me", { method: "DELETE" });
    if (res.ok) {
      setUser(null);
      router.push("/");
    }
  }

  return (
    <StudentShell>
      <div className="space-y-6 max-w-3xl">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Profile, Privacy Consents &amp; Account Controls
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Manage bilingual defaults, quiet hours, privacy consents, active sessions, and JSON data export.
          </p>
        </div>

        {message && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium">
            {message}
          </div>
        )}

        <form
          onSubmit={saveProfile}
          className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
        >
          <h2 className="font-bold text-slate-900 text-sm">Profile &amp; Privacy Consents</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name</label>
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Phone (for OTP)</label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Default Study Language
            </label>
            <select
              value={preferredLanguage}
              onChange={(e) => setPreferredLanguage(e.target.value as LanguagePref)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
            >
              <option value="BOTH">Multilingual (English + मराठी + हिंदी)</option>
              <option value="EN">English</option>
              <option value="HI">हिंदी (Hindi)</option>
              <option value="MR">मराठी (Marathi)</option>
            </select>
          </div>

          {consent && (
            <div className="pt-3 border-t border-slate-100 space-y-2">
              <div className="text-xs font-bold text-slate-800">Optional Data Consents</div>
              {(
                [
                  { key: "aiMemory", label: "Allow Personal AI Memory (Goal, schedule & weak-topic context)" },
                  { key: "analytics", label: "Allow Pseudonymous Learning Analytics to improve planner quality" },
                  { key: "marketing", label: "Receive optional MPSC study digest & product updates" },
                ] as const
              ).map((item) => (
                <label key={item.key} className="flex items-center justify-between text-xs py-1">
                  <span className="text-slate-700">{item.label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(consent[item.key])}
                    onChange={() =>
                      setConsent((prev) =>
                        prev ? { ...prev, [item.key]: !prev[item.key] } : prev
                      )
                    }
                  />
                </label>
              ))}
            </div>
          )}

          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold"
          >
            Save Profile &amp; Consents
          </button>
        </form>

        {/* Notifications & Quiet Hours */}
        {prefs && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
            <h2 className="font-bold text-slate-900 text-sm">
              Notification Preferences &amp; Quiet Hours
            </h2>
            {(
              [
                { key: "inAppEnabled", label: "In-app Reminders & Notifications" },
                { key: "emailEnabled", label: "Email Alerts (OTP, Receipts & Summaries)" },
                { key: "dailyStudyReminder", label: "Morning Study Plan & Evening Check-in" },
                { key: "revisionDueReminder", label: "Spaced Revision Due Alerts" },
                { key: "currentAffairsDigest", label: "Daily Current Affairs Digest" },
                { key: "quietHoursEnabled", label: "Enable Quiet Hours (No non-urgent alerts)" },
              ] as const
            ).map((item) => (
              <label key={item.key} className="flex items-center justify-between text-xs py-1">
                <span className="text-slate-700">{item.label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(prefs[item.key])}
                  onChange={() => togglePref(item.key)}
                />
              </label>
            ))}

            {prefs.quietHoursEnabled && (
              <div className="flex items-center gap-3 pt-2 border-t border-slate-100 text-xs">
                <span className="text-slate-600 font-semibold">Quiet Window:</span>
                <input
                  type="time"
                  value={prefs.quietStart || "22:00"}
                  onChange={(e) => updateQuietHours(e.target.value, prefs.quietEnd || "06:00")}
                  className="px-2 py-1 rounded border border-slate-300"
                />
                <span>to</span>
                <input
                  type="time"
                  value={prefs.quietEnd || "06:00"}
                  onChange={(e) => updateQuietHours(prefs.quietStart || "22:00", e.target.value)}
                  className="px-2 py-1 rounded border border-slate-300"
                />
              </div>
            )}
          </div>
        )}

        {/* Active Sessions */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <Shield className="w-4 h-4 text-blue-700" /> Active Sessions ({sessions.length})
            </h2>
            {sessions.length > 1 && (
              <button
                onClick={revokeOtherSessions}
                className="text-xs font-semibold text-rose-700 hover:underline"
              >
                Sign out all other sessions
              </button>
            )}
          </div>
          <div className="space-y-2">
            {sessions.map((s) => (
              <div
                key={s.id}
                className="p-3 rounded-xl border border-slate-200 flex items-center justify-between text-xs"
              >
                <div>
                  <div className="font-semibold text-slate-900">
                    Session {s.id.slice(0, 12)}...
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Created {s.createdAt.slice(0, 10)} • Expires {s.expiresAt.slice(0, 10)}
                  </div>
                </div>
                {s.isCurrent && <Badge tone="green">Current</Badge>}
              </div>
            ))}
          </div>
        </div>

        {/* Data Export & Account Deletion */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="font-bold text-slate-900 text-sm">Data Portability &amp; Account Deletion</h2>
          <div className="flex flex-wrap gap-3">
            <a
              href="/api/users/me/export"
              className="px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" /> Export My Data (JSON)
            </a>
            <button
              onClick={deleteAccount}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete My Account
            </button>
          </div>
        </div>
      </div>
    </StudentShell>
  );
}
