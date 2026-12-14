"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Clock, FileSpreadsheet, PlayCircle, Award } from "lucide-react";
import { StudentShell } from "@/components/layout/StudentShell";
import { Badge } from "@/components/ui/Badge";
import type { Test, TestAttempt } from "@/types/domain";

export default function TestsDirectoryPage() {
  const [tests, setTests] = useState<Test[]>([]);
  const [attempts, setAttempts] = useState<TestAttempt[]>([]);

  useEffect(() => {
    fetch("/api/tests")
      .then((r) => r.json())
      .then((d) => {
        setTests(d.tests || []);
        setAttempts(d.attempts || []);
      });
  }, []);

  return (
    <StudentShell>
      <div className="space-y-6">
        <div className="bg-gradient-to-r from-[#7a0d27] to-[#4c0717] text-white rounded-2xl p-6 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-[#e5b339] text-[#2b1016] text-[10px] font-extrabold uppercase tracking-wider mb-2">
              MPSC Timed Examination Portal
            </div>
            <h1 className="text-2xl font-extrabold">
              Online Tests &amp; Mock Examination Engine
            </h1>
            <p className="text-xs text-[#f6dce2] mt-1">
              Server-timed examinations with question palette, auto-save, negative marking, and mistake classification.
            </p>
          </div>
          <Link
            href="/performance"
            className="px-4 py-2 rounded-xl bg-white text-[#7a0d27] hover:bg-[#fdf2f4] text-xs font-extrabold shrink-0"
          >
            View Analytics →
          </Link>
        </div>

        <div className="grid md:grid-cols-2 gap-5">
          {tests.map((test) => (
            <div
              key={test.id}
              className="bg-white rounded-2xl border border-[#eadcdf] hover:border-[#7a0d27]/40 p-5 shadow-sm flex flex-col justify-between gap-4 transition"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="blue">{test.testType.replace("_", " ")}</Badge>
                  <Badge tone={test.accessLevel === "FREE" ? "green" : "navy"}>
                    {test.accessLevel}
                  </Badge>
                </div>
                <h2 className="text-base font-extrabold text-[#1f1216]">{test.title}</h2>
                <p className="text-xs text-[#5d4249]">{test.instructions}</p>
                <div className="flex flex-wrap gap-3 text-xs text-[#6e5a60] pt-1">
                  <span className="flex items-center gap-1">
                    <FileSpreadsheet className="w-3.5 h-3.5 text-[#7a0d27]" /> {test.totalQuestions} Questions
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#7a0d27]" /> {test.durationMinutes} min
                  </span>
                  <span>
                    +{test.positiveMark} / -{test.negativeMark} marking
                  </span>
                </div>
              </div>

              <Link
                href={`/tests/${test.id}`}
                className="w-full py-2.5 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition"
              >
                <PlayCircle className="w-4 h-4" /> Start Examination
              </Link>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-sm space-y-3">
          <h2 className="font-extrabold text-[#1f1216] text-sm flex items-center gap-2">
            <Award className="w-4 h-4 text-[#7a0d27]" /> Your Recent Test Attempts
          </h2>
          {attempts.length === 0 ? (
            <p className="text-xs text-slate-500">No mock test attempts recorded yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {attempts.map((a) => {
                const t = tests.find((x) => x.id === a.testId);
                return (
                  <div key={a.id} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-bold text-slate-900">
                        {t?.title || a.testId}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Score: {a.score}/{a.maxScore} • Accuracy: {a.accuracy}% • {a.status}
                      </div>
                    </div>
                    {a.status !== "IN_PROGRESS" ? (
                      <Link
                        href={`/results/${a.id}`}
                        className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 text-xs font-semibold"
                      >
                        View Result
                      </Link>
                    ) : (
                      <Link
                        href={`/tests/${a.testId}`}
                        className="px-3 py-1.5 rounded-lg bg-amber-50 text-amber-700 text-xs font-semibold"
                      >
                        Resume
                      </Link>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </StudentShell>
  );
}
