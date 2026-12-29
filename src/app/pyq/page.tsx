"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Archive, Search, Bookmark } from "lucide-react";
import { StudentShell } from "@/components/layout/StudentShell";
import { Badge } from "@/components/ui/Badge";
import { useAppStore } from "@/stores/app-store";
import type { Question, Subject } from "@/types/domain";

export default function PyqPage() {
  const { lang } = useAppStore();
  const [pyqs, setPyqs] = useState<Question[]>([]);
  const [years, setYears] = useState<number[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [distribution, setDistribution] = useState<
    Array<{ subjectId: string; nameEn: string; count: number }>
  >([]);
  const [year, setYear] = useState("ALL");
  const [subjectId, setSubjectId] = useState("ALL");
  const [examGroup, setExamGroup] = useState("ALL");
  const [search, setSearch] = useState("");
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});

  async function loadPyqs() {
    const q = new URLSearchParams({
      year,
      subjectId,
      examGroup,
      ...(search ? { q: search } : {}),
    });
    const res = await fetch(`/api/pyq?${q.toString()}`);
    if (res.ok) {
      const d = await res.json();
      setPyqs(d.pyqs || []);
      setYears(d.years || []);
      setSubjects(d.subjects || []);
      setDistribution(d.subjectDistribution || []);
    }
  }

  useEffect(() => {
    let active = true;
    const q = new URLSearchParams({ year, subjectId, examGroup });
    fetch(`/api/pyq?${q.toString()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active || !d) return;
        setPyqs(d.pyqs || []);
        setYears(d.years || []);
        setSubjects(d.subjects || []);
        setDistribution(d.subjectDistribution || []);
      });
    return () => {
      active = false;
    };
  }, [year, subjectId, examGroup]);

  async function bookmarkPyq(q: Question) {
    await fetch("/api/bookmarks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        itemType: "PYQ",
        itemId: q.id,
        title: q.textEn.slice(0, 80),
        subtitle: q.paperName || `PYQ ${q.year || ""}`,
        href: "/pyq",
      }),
    });
  }

  return (
    <StudentShell>
      <div className="space-y-6">
        <div className="bg-gradient-to-r from-[#7a0d27] to-[#4c0717] text-white rounded-2xl p-6 shadow-md flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-[#e5b339] text-[#2b1016] text-[10px] font-extrabold uppercase tracking-wider mb-2">
              Verified MPSC Paper Archive
            </div>
            <h1 className="text-2xl font-extrabold">
              Previous Year Question (PYQ) Archive
            </h1>
            <p className="text-xs text-[#f6dce2] mt-1">
              Official MPSC Group B &amp; Group C PYQs mapped to syllabus topics. Unofficial faculty explanations are clearly labelled.{" "}
              <Link href="/weightage" className="text-[#e5b339] font-extrabold underline">
                Open Subject Weightage Diagrams (2016–2025) →
              </Link>
            </p>
          </div>
          <Link
            href="/tests/test_pyq_2023_2024"
            className="px-4 py-2 rounded-xl bg-white text-[#7a0d27] hover:bg-[#fdf2f4] text-xs font-extrabold"
          >
            Attempt Timed PYQ Paper →
          </Link>
        </div>

        {/* Frequency Bar */}
        <div className="bg-white rounded-2xl border border-[#eadcdf] p-4 shadow-sm">
          <div className="text-xs font-bold text-slate-700 mb-2 flex items-center gap-1.5">
            <Archive className="w-4 h-4 text-blue-700" /> PYQ Subject Frequency Analysis
          </div>
          <div className="flex flex-wrap gap-2">
            {distribution.map((d) => (
              <span
                key={d.subjectId}
                className="px-3 py-1 rounded-full bg-slate-100 text-xs font-medium text-slate-800"
              >
                {d.nameEn}: <strong>{d.count}</strong>
              </span>
            ))}
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap gap-3 items-center">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && loadPyqs()}
              placeholder="Search PYQ keywords or paper name..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
          </div>
          <select
            value={year}
            onChange={(e) => setYear(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
          >
            <option value="ALL">All Years</option>
            {years.map((y) => (
              <option key={y} value={String(y)}>
                {y}
              </option>
            ))}
          </select>
          <select
            value={examGroup}
            onChange={(e) => setExamGroup(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
          >
            <option value="ALL">Group B &amp; C</option>
            <option value="GROUP_B">Group B</option>
            <option value="GROUP_C">Group C</option>
          </select>
          <select
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
          >
            <option value="ALL">All Subjects</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nameEn}
              </option>
            ))}
          </select>
          <button
            onClick={loadPyqs}
            className="px-4 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold"
          >
            Filter
          </button>
        </div>

        {/* PYQ Cards */}
        <div className="space-y-4">
          {pyqs.map((q) => {
            const show = Boolean(revealed[q.id]);
            return (
              <div
                key={q.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge tone="navy">OFFICIAL PYQ • {q.year}</Badge>
                    <span className="text-xs text-slate-500">{q.paperName}</span>
                  </div>
                  <button
                    onClick={() => bookmarkPyq(q)}
                    className="text-xs text-slate-500 hover:text-amber-600 flex items-center gap-1"
                  >
                    <Bookmark className="w-3.5 h-3.5" /> Bookmark
                  </button>
                </div>

                {(lang === "EN" || lang === "BOTH") && (
                  <p className="text-sm font-semibold text-slate-900 whitespace-pre-line">
                    {q.textEn}
                  </p>
                )}
                {(lang === "MR" || lang === "BOTH") && (
                  <p className="text-sm text-slate-700 whitespace-pre-line">{q.textMr}</p>
                )}

                <div className="grid sm:grid-cols-2 gap-2 text-xs">
                  {q.options.map((o) => {
                    const isRight = q.correctOptionIds.includes(o.id);
                    return (
                      <div
                        key={o.id}
                        className={`p-2.5 rounded-lg border ${
                          show && isRight
                            ? "bg-emerald-50 border-emerald-500 font-semibold"
                            : "border-slate-200"
                        }`}
                      >
                        <strong className="uppercase mr-1">{o.id}.</strong>
                        {lang === "MR" ? o.textMr : o.textEn}
                      </div>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between pt-1">
                  <button
                    onClick={() => setRevealed((p) => ({ ...p, [q.id]: !show }))}
                    className="text-xs font-semibold text-blue-700 hover:underline"
                  >
                    {show ? "Hide Answer Key & Explanation" : "Show Answer Key & Explanation"}
                  </button>
                  {q.topicId && (
                    <Link
                      href={`/study/${q.topicId}`}
                      className="text-xs text-slate-600 hover:underline"
                    >
                      Study Linked Topic →
                    </Link>
                  )}
                </div>

                {show && (
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1">
                    <div className="text-[11px] font-semibold text-slate-500">
                      Faculty Explanation (Unofficial Explanatory Note)
                    </div>
                    <div>{lang === "MR" ? q.explanationMr : q.explanationEn}</div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </StudentShell>
  );
}
