"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { StudentShell } from "@/components/layout/StudentShell";
import { Badge } from "@/components/ui/Badge";
import { MpscCompleteGuideClient } from "@/components/exams/MpscCompleteGuideClient";
import type { StudentCommandCentrePayload } from "@/services/command-centre.service";

export default function StudentExamGuidePage() {
  const [matrix, setMatrix] = useState<StudentCommandCentrePayload["examGuideMatrix"]>([]);

  useEffect(() => {
    let active = true;
    fetch("/api/today")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && d?.commandCentre?.examGuideMatrix) {
          setMatrix(d.commandCentre.examGuideMatrix);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <StudentShell>
      <div className="space-y-6">
        <div className="bg-gradient-to-r from-[#7a0d27] to-[#4c0717] text-white rounded-2xl p-6 shadow-md">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-[#e5b339] text-[#2b1016] text-[10px] font-extrabold uppercase tracking-wider mb-2">
            Interactive Examination Guide &bull; Prelims + Mains
          </div>
          <h1 className="text-2xl font-extrabold">
            MPSC Group B &amp; Group C – Interactive Subject &amp; Exam Guide
          </h1>
          <p className="text-xs text-[#f6dce2] mt-1 max-w-3xl">
            Official syllabus kept separate from expanded study curriculum. View your live subject completion %, available practice questions, PYQ counts, and revision status alongside Eligibility, Score Calculator &amp; 11-Subject Details.
          </p>
          <div className="pt-3">
            <Link
              href="/weightage"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white text-[#7a0d27] hover:bg-[#fdf2f4] text-xs font-extrabold"
            >
              Open 2016–2025 Subject Weightage &amp; Diagrams →
            </Link>
          </div>
        </div>

        {/* Live Subject Completion & Practice Matrix */}
        {matrix.length > 0 && (
          <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-extrabold text-[#1f1216]">
                  Live Subject Status Matrix (Connected to Syllabus, Practice &amp; Revisions)
                </h2>
                <p className="text-[11px] text-[#6e5a60]">
                  Official curriculum vs expanded topics are mapped cleanly per post.
                </p>
              </div>
              <Link href="/syllabus" className="text-xs font-bold text-[#7a0d27] hover:underline">
                Open Syllabus Checklist →
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#eadcdf] text-[#6e5a60]">
                    <th className="py-2 pr-3 font-semibold">Subject</th>
                    <th className="py-2 pr-3 font-semibold">Chapters / Topics</th>
                    <th className="py-2 pr-3 font-semibold">Completion</th>
                    <th className="py-2 pr-3 font-semibold">Practice Qs</th>
                    <th className="py-2 pr-3 font-semibold">PYQs</th>
                    <th className="py-2 font-semibold">Revision Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f3e8eb]">
                  {matrix.map((row) => (
                    <tr key={row.subjectId}>
                      <td className="py-2.5 pr-3 font-bold text-[#1f1216]">
                        {row.subjectName}
                      </td>
                      <td className="py-2.5 pr-3 text-[#5d4249]">
                        {row.chaptersCount} Ch &bull; {row.topicsCount} Topics
                      </td>
                      <td className="py-2.5 pr-3 font-bold text-[#7a0d27]">
                        {row.completionPct}%
                      </td>
                      <td className="py-2.5 pr-3 text-[#1f1216]">{row.practiceQuestionsCount}</td>
                      <td className="py-2.5 pr-3 text-[#1f1216]">{row.pyqCount}</td>
                      <td className="py-2.5">
                        <Badge
                          tone={
                            row.revisionStatus === "Up to date"
                              ? "green"
                              : row.revisionStatus === "Revision due"
                              ? "amber"
                              : "slate"
                          }
                        >
                          {row.revisionStatus}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <MpscCompleteGuideClient inStudentPortal isLoggedIn />
      </div>
    </StudentShell>
  );
}
