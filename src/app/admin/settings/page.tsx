"use client";

import { useEffect, useState } from "react";
import { AdminShell } from "@/components/layout/AdminShell";
import type { FeatureFlag, PlatformSettings } from "@/types/domain";

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<PlatformSettings | null>(null);
  const [flags, setFlags] = useState<FeatureFlag[]>([]);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    fetch("/api/admin/ai-review")
      .then((r) => r.json())
      .then((d) => {
        setSettings(d.platformSettings || null);
        setFlags(d.featureFlags || []);
      });
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!settings) return;
    const res = await fetch("/api/admin/ai-review", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entity: "PLATFORM_SETTINGS", data: settings }),
    });
    setMsg(res.ok ? "Platform settings updated." : "Super Admin permissions required");
  }

  async function toggleFlag(flag: FeatureFlag) {
    const res = await fetch("/api/admin/ai-review", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entity: "FEATURE_FLAG",
        key: flag.key,
        enabled: !flag.enabled,
      }),
    });
    if (res.ok) {
      setFlags((prev) =>
        prev.map((f) => (f.key === flag.key ? { ...f, enabled: !flag.enabled } : f))
      );
      setMsg(`Feature flag "${flag.key}" ${!flag.enabled ? "enabled" : "disabled"}.`);
    } else {
      setMsg("Super Admin permissions required to toggle feature flags.");
    }
  }

  if (!settings) {
    return (
      <AdminShell>
        <div className="p-6 text-xs text-slate-500">Loading settings...</div>
      </AdminShell>
    );
  }

  return (
    <AdminShell>
      <div className="space-y-6 max-w-2xl">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
            Global Platform Settings &amp; Feature Flags
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Control branding, upload limits, AI quotas, feature rollouts, and legal disclaimers.
          </p>
        </div>

        {msg && (
          <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900">
            {msg}
          </div>
        )}

        <form
          onSubmit={save}
          className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-4 text-xs"
        >
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Brand Name</label>
            <input
              value={settings.brandName}
              onChange={(e) => setSettings({ ...settings, brandName: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Tagline</label>
            <input
              value={settings.tagline}
              onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Max Upload Size (MB)</label>
              <input
                type="number"
                value={settings.maxUploadMb}
                onChange={(e) => setSettings({ ...settings, maxUploadMb: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Support Email</label>
              <input
                value={settings.supportEmail}
                onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300"
              />
            </div>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Platform Disclaimer</label>
            <textarea
              rows={3}
              value={settings.disclaimerText}
              onChange={(e) => setSettings({ ...settings, disclaimerText: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300"
            />
          </div>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={settings.maintenanceMode}
              onChange={(e) => setSettings({ ...settings, maintenanceMode: e.target.checked })}
            />
            <span className="font-semibold text-slate-700">Maintenance Mode</span>
          </label>
          <button
            type="submit"
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-slate-900 text-white font-semibold"
          >
            Save Global Settings
          </button>
        </form>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-3">
          <h2 className="font-bold text-sm text-slate-900">Feature Flags</h2>
          {flags.map((flag) => (
            <div
              key={flag.key}
              className="p-3 rounded-xl border border-slate-200 flex flex-col min-[420px]:flex-row min-[420px]:items-center justify-between gap-2.5 text-xs"
            >
              <div className="min-w-0 flex-1">
                <div className="font-bold text-slate-900 break-words">{flag.label}</div>
                <div className="text-slate-500 break-words">{flag.description}</div>
              </div>
              <button
                type="button"
                onClick={() => toggleFlag(flag)}
                className={`px-3 py-1.5 rounded-lg font-semibold shrink-0 self-start min-[420px]:self-auto ${
                  flag.enabled
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-200 text-slate-700"
                }`}
              >
                {flag.enabled ? "Enabled" : "Disabled"}
              </button>
            </div>
          ))}
        </div>
      </div>
    </AdminShell>
  );
}
