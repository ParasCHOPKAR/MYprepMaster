"use client";

import { useEffect, useState } from "react";
import { AdminShell } from "@/components/layout/AdminShell";
import { Badge } from "@/components/ui/Badge";
import type { CurrentAffair } from "@/types/domain";

export default function AdminCurrentAffairsPage() {
  const [items, setItems] = useState<CurrentAffair[]>([]);
  const [titleEn, setTitleEn] = useState("");
  const [titleMr, setTitleMr] = useState("");
  const [summaryEn, setSummaryEn] = useState("");
  const [summaryMr, setSummaryMr] = useState("");
  const [category, setCategory] = useState("MAHARASHTRA");
  const [digestType, setDigestType] = useState("DAILY");
  const [sourceName, setSourceName] = useState("MahaDGIPR / PIB");
  const [sourceUrl, setSourceUrl] = useState("https://pib.gov.in");
  const [msg, setMsg] = useState("");

  async function refreshCa() {
    const res = await fetch("/api/admin/ai-review");
    if (res.ok) {
      const d = await res.json();
      setItems(d.currentAffairs || []);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/admin/ai-review")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && d) setItems(d.currentAffairs || []);
      });
    return () => {
      active = false;
    };
  }, []);

  async function addCa(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/ai-review", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entity: "CURRENT_AFFAIRS",
        data: { titleEn, titleMr, summaryEn, summaryMr, category, digestType, sourceName, sourceUrl },
      }),
    });
    if (res.ok) {
      setTitleEn("");
      setTitleMr("");
      setSummaryEn("");
      setSummaryMr("");
      setMsg("Current Affairs entry published.");
      refreshCa();
    }
  }

  return (
    <AdminShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Current Affairs CMS</h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Publish bilingual English &amp; Marathi updates with mandatory official source attribution.
          </p>
        </div>

        {msg && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
            {msg}
          </div>
        )}

        <form
          onSubmit={addCa}
          className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm grid grid-cols-1 md:grid-cols-2 gap-3"
        >
          <input value={titleEn} onChange={(e) => setTitleEn(e.target.value)} required placeholder="Headline (English)" className="w-full min-w-0 px-3 py-2 rounded-lg border border-slate-300 text-xs" />
          <input value={titleMr} onChange={(e) => setTitleMr(e.target.value)} placeholder="मथळा (मराठी)" className="w-full min-w-0 px-3 py-2 rounded-lg border border-slate-300 text-xs" />
          <textarea value={summaryEn} onChange={(e) => setSummaryEn(e.target.value)} required rows={2} placeholder="Summary (English)" className="w-full min-w-0 px-3 py-2 rounded-lg border border-slate-300 text-xs" />
          <textarea value={summaryMr} onChange={(e) => setSummaryMr(e.target.value)} rows={2} placeholder="सारांश (मराठी)" className="w-full min-w-0 px-3 py-2 rounded-lg border border-slate-300 text-xs" />
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full min-w-0 px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white">
            <option value="MAHARASHTRA">MAHARASHTRA</option>
            <option value="NATIONAL">NATIONAL</option>
            <option value="ECONOMY">ECONOMY</option>
            <option value="ENVIRONMENT">ENVIRONMENT</option>
            <option value="SCHEMES">SCHEMES</option>
            <option value="SCIENCE_TECH">SCIENCE_TECH</option>
          </select>
          <select value={digestType} onChange={(e) => setDigestType(e.target.value)} className="w-full min-w-0 px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white">
            <option value="DAILY">DAILY</option>
            <option value="WEEKLY">WEEKLY</option>
            <option value="MONTHLY">MONTHLY</option>
          </select>
          <input value={sourceName} onChange={(e) => setSourceName(e.target.value)} required placeholder="Source Name" className="w-full min-w-0 px-3 py-2 rounded-lg border border-slate-300 text-xs" />
          <input value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} required placeholder="Source URL" className="w-full min-w-0 px-3 py-2 rounded-lg border border-slate-300 text-xs" />
          <button className="md:col-span-2 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold">
            Publish Current Affairs Entry
          </button>
        </form>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm divide-y divide-slate-100">
          {items.map((ca) => (
            <div key={ca.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="min-w-0 flex-1">
                <div className="font-bold text-slate-900 break-words">{ca.titleEn}</div>
                <div className="text-slate-500 break-words">
                  {ca.publishedDate} • {ca.sourceName}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Badge tone="blue">{ca.category}</Badge>
                <Badge tone="green">{ca.publicationStatus}</Badge>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AdminShell>
  );
}
