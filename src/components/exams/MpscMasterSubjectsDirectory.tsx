"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Search } from "lucide-react";
import { toAuthGateHref } from "@/lib/auth/redirect-gate";
import { useAppStore } from "@/stores/app-store";
import {
  MPSC_ALL_11_SUBJECTS,
  MPSC_COMBINED_EXAM_SCHEME,
  type MasterExamStageFilter,
} from "@/lib/content/mpsc-master-subjects";

export function MpscMasterSubjectsDirectory({
  compact = false,
  isLoggedIn = false,
}: {
  compact?: boolean;
  isLoggedIn?: boolean;
}) {
  const { user: storeUser, setUser, setActivePlan, markMeSynced } = useAppStore();
  const [resolvedLoggedIn, setResolvedLoggedIn] = useState(false);
  const [stageFilter, setStageFilter] = useState<MasterExamStageFilter>("ALL");
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (isLoggedIn || storeUser) return;
    const lastSync = useAppStore.getState().lastMeSyncedAt;
    if (Date.now() - lastSync < 15_000) return;

    let active = true;
    fetch("/api/users/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active || !d?.user) return;
        setResolvedLoggedIn(true);
        setUser(d.user);
        markMeSynced();
        if (d.activePlan) setActivePlan(d.activePlan);
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, [isLoggedIn, storeUser, setUser, setActivePlan, markMeSynced]);

  const effectiveLoggedIn = Boolean(isLoggedIn || storeUser || resolvedLoggedIn);

  const q = query.trim().toLowerCase();
  const filteredSubjects = MPSC_ALL_11_SUBJECTS.filter((sub) => {
    const stageOk = stageFilter === "ALL" || sub.stages.includes(stageFilter);
    if (!stageOk) return false;
    if (!q) return true;
    return (
      sub.nameEn.toLowerCase().includes(q) ||
      sub.nameMr.includes(query.trim()) ||
      sub.stageBadge.toLowerCase().includes(q) ||
      sub.highlights.some((h) => h.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-5">
      {!compact && (
        <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-sm space-y-3">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#7a0d27]">
              Official Exam Scheme Snapshot
            </span>
            <h3 className="text-lg font-extrabold text-[#1f1216] mt-0.5">
              MPSC Group B &amp; Group C — Prelims + Mains Paper 1 &amp; Paper 2 Subject Blueprint
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border border-[#eadcdf] rounded-xl overflow-hidden">
              <thead className="bg-[#faf6f2] text-[#7a0d27]">
                <tr>
                  <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Stage</th>
                  <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Papers &amp; Marks</th>
                  <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Standard</th>
                  <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Subjects Covered</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1e5e8]">
                {MPSC_COMBINED_EXAM_SCHEME.map((row) => (
                  <tr key={row.stage}>
                    <td className="p-3 font-bold text-[#1f1216]">{row.stage}</td>
                    <td className="p-3 text-[#4b383d]">{row.papersAndMarks}</td>
                    <td className="p-3 text-[#4b383d] font-semibold">{row.standard}</td>
                    <td className="p-3 text-[#4b383d]">{row.subjectsCovered}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Stage Filter & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: "ALL", label: "All 11 Subjects" },
              { id: "PRELIMS", label: "Prelims Subjects (9)" },
              { id: "MAINS_P1", label: "Mains Paper 1 Languages (2)" },
              { id: "MAINS_P2", label: "Mains Paper 2 GS + Post-Specific (9)" },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStageFilter(f.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                stageFilter === f.id
                  ? "bg-[#7a0d27] text-white shadow-sm"
                  : "bg-white border border-[#e3cfd4] text-[#5e2937] hover:bg-[#fdf2f4]"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-3.5 h-3.5 text-[#8a6a73] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find subject, RTI, GST, Rivers, समास..."
            className="w-full pl-8 pr-3 py-2 rounded-xl bg-white border border-[#e3cfd4] text-xs focus:outline-none focus:ring-2 focus:ring-[#7a0d27]/25"
          />
        </div>
      </div>

      {/* 11-Subject Easy Cards Grid */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredSubjects.map((sub) => (
          <div
            key={sub.id}
            className="bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-sm flex flex-col justify-between gap-3 hover:border-[#7a0d27]/40 transition"
          >
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-[#e5b339] text-[#2b1016] text-[10px] font-extrabold">
                  {sub.stageBadge}
                </span>
                <span className="text-[11px] font-bold text-[#7a0d27]">{sub.chapterSummary}</span>
              </div>

              <div>
                <h4 className="text-sm font-extrabold text-[#1f1216]">{sub.nameEn}</h4>
                <div className="text-xs font-semibold text-[#6e4e57]">{sub.nameMr}</div>
                <div className="text-[11px] text-[#5d4249] mt-1">{sub.standardAndMarks}</div>
              </div>

              <ul className="space-y-1">
                {sub.highlights.map((hl) => (
                  <li key={hl} className="text-xs text-[#4a373c] flex items-start gap-1.5 leading-snug">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#7a0d27] shrink-0 mt-0.5" />
                    <span>{hl}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-2 border-t border-[#f3e8eb] flex items-center justify-between">
              <Link
                href={toAuthGateHref(sub.href, effectiveLoggedIn)}
                className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#7a0d27] hover:underline"
              >
                {effectiveLoggedIn ? "Open Full Chapters & Practice" : "Sign In to Open Chapters"}{" "}
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                href={toAuthGateHref("/practice", effectiveLoggedIn)}
                className="text-[11px] font-bold text-[#5e3942] hover:text-[#7a0d27]"
              >
                MCQs
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
