"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bookmark, ExternalLink, Newspaper } from "lucide-react";
import { StudentShell } from "@/components/layout/StudentShell";
import { Badge } from "@/components/ui/Badge";
import { MpscCurrentAffairsGuideClient } from "@/components/exams/MpscCurrentAffairsGuideClient";
import { useAppStore } from "@/stores/app-store";
import type { CurrentAffair } from "@/types/domain";

const CATEGORIES = [
  "ALL",
  "MAHARASHTRA",
  "NATIONAL",
  "INTERNATIONAL",
  "ECONOMY",
  "SCIENCE_TECH",
  "ENVIRONMENT",
  "SCHEMES",
  "AWARDS",
];

export default function CurrentAffairsPage() {
  const { lang } = useAppStore();
  const [items, setItems] = useState<CurrentAffair[]>([]);
  const [category, setCategory] = useState("ALL");
  const [digestType, setDigestType] = useState("ALL");
  const [viewMode, setViewMode] = useState<"feed" | "framework">("feed");

  useEffect(() => {
    const q = new URLSearchParams({ category, digestType });
    fetch(`/api/current-affairs?${q.toString()}`)
      .then((r) => r.json())
      .then((d) => setItems(d.items || []));
  }, [category, digestType]);

  async function bookmarkCa(item: CurrentAffair) {
    await fetch("/api/bookmarks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        itemType: "CURRENT_AFFAIRS",
        itemId: item.id,
        title: item.titleEn,
        subtitle: `${item.category} • ${item.publishedDate}`,
        href: "/current-affairs",
      }),
    });
  }

  return (
    <StudentShell>
      <div className="space-y-6">
        <div className="bg-gradient-to-r from-[#7a0d27] to-[#4c0717] text-white rounded-2xl p-6 shadow-md flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-[#e5b339] text-[#2b1016] text-[10px] font-extrabold uppercase tracking-wider mb-2">
              चालू घडामोडी &bull; Verified News + 36-Chapter Framework
            </div>
            <h1 className="text-2xl font-extrabold">
              Bilingual Current Affairs Module
            </h1>
            <p className="text-xs text-[#f6dce2] mt-1">
              Daily, weekly &amp; monthly digests in English &amp; Marathi with official source attribution and MPSC 2027 note builder.
            </p>
          </div>
          <Link
            href="/practice"
            className="px-4 py-2 rounded-xl bg-white text-[#7a0d27] hover:bg-[#fdf2f4] text-xs font-extrabold"
          >
            Attempt Current Affairs Quiz →
          </Link>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setViewMode("feed")}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${
              viewMode === "feed"
                ? "bg-[#7a0d27] text-white"
                : "bg-white border border-[#e3cfd4] text-[#5e2937] hover:bg-[#fdf2f4]"
            }`}
          >
            Daily / Monthly Verified Feed
          </button>
          <button
            type="button"
            onClick={() => setViewMode("framework")}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${
              viewMode === "framework"
                ? "bg-[#7a0d27] text-white"
                : "bg-white border border-[#e3cfd4] text-[#5e2937] hover:bg-[#fdf2f4]"
            }`}
          >
            MPSC 2027 Syllabus Framework (36 Ch, Note Builder &amp; Mini Test)
          </button>
        </div>

        {viewMode === "framework" ? (
          <MpscCurrentAffairsGuideClient isLoggedIn />
        ) : (
          <>
            <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap gap-3 items-center">
          <select
            value={digestType}
            onChange={(e) => setDigestType(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
          >
            <option value="ALL">All Digests (Daily/Weekly/Monthly)</option>
            <option value="DAILY">Daily Updates</option>
            <option value="WEEKLY">Weekly Summary</option>
            <option value="MONTHLY">Monthly Summary</option>
          </select>

          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                  category === cat
                    ? "bg-blue-700 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {cat.replace("_", " ")}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          {items.map((ca) => (
            <article
              key={ca.id}
              className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge tone="blue">{ca.category}</Badge>
                  <Badge tone="slate">{ca.digestType}</Badge>
                  <span className="text-xs text-slate-500">{ca.publishedDate}</span>
                </div>
                <button
                  onClick={() => bookmarkCa(ca)}
                  className="text-xs text-slate-500 hover:text-amber-600 flex items-center gap-1"
                >
                  <Bookmark className="w-3.5 h-3.5" /> Bookmark
                </button>
              </div>

              {(lang === "EN" || lang === "BOTH") && (
                <div className="space-y-1">
                  <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <Newspaper className="w-4 h-4 text-blue-700 shrink-0" />
                    {ca.titleEn}
                  </h2>
                  <p className="text-sm text-slate-700 leading-relaxed">{ca.bodyEn}</p>
                </div>
              )}

              {(lang === "MR" || lang === "BOTH") && (
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                  <h3 className="text-sm font-bold text-slate-900">{ca.titleMr}</h3>
                  <p className="text-xs text-slate-700 leading-relaxed">{ca.bodyMr}</p>
                </div>
              )}

              <div className="text-[11px] text-slate-500 flex items-center gap-1.5 pt-1">
                <span>Source: {ca.sourceName}</span>
                <a
                  href={ca.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-blue-700 hover:underline inline-flex items-center gap-0.5"
                >
                  Verify <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </article>
          ))}
        </div>
          </>
        )}
      </div>
    </StudentShell>
  );
}
