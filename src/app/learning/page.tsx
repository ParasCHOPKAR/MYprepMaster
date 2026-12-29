"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BookOpen, CheckSquare, ExternalLink, FileText, Sparkles, Video } from "lucide-react";
import { StudentShell } from "@/components/layout/StudentShell";
import { Badge } from "@/components/ui/Badge";
import { MpscMasterSubjectsDirectory } from "@/components/exams/MpscMasterSubjectsDirectory";
import type { TodayTaskItem } from "@/services/command-centre.service";

export default function LearningCentrePage() {
  const [tasks, setTasks] = useState<TodayTaskItem[]>([]);

  useEffect(() => {
    let active = true;
    fetch("/api/today")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && d?.commandCentre?.todayTasks) {
          setTasks(d.commandCentre.todayTasks);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <StudentShell>
      <div className="space-y-6">
        <div className="bg-gradient-to-r from-[#5a081c] via-[#7a0d27] to-[#490616] text-white rounded-2xl p-6 shadow-md flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#e5b339] text-[#2b1016] text-[10px] font-extrabold uppercase tracking-wider mb-1">
              Unified Learning Centre
            </div>
            <h1 className="text-2xl font-extrabold">Notes, Videos, MCQs &amp; Verified Resources</h1>
            <p className="text-xs text-[#f6dce2] mt-1">
              Open today&apos;s recommended lessons or jump straight into any of the 11 complete MPSC Prelims + Mains subject hubs.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/today"
              className="px-4 py-2 rounded-xl bg-[#e5b339] text-[#2b1016] text-xs font-extrabold"
            >
              Today&apos;s Tasks →
            </Link>
            <Link
              href="/practice"
              className="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold"
            >
              Topic Practice MCQs
            </Link>
          </div>
        </div>

        {/* Recommended Today Lessons */}
        {tasks.length > 0 && (
          <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-sm space-y-3">
            <h2 className="text-sm font-extrabold text-[#1f1216] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#7a0d27]" /> Active Study Modules for Today
            </h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
              {tasks.map((t) => (
                <div
                  key={t.sessionId}
                  className="p-4 rounded-xl border border-[#eadcdf] bg-[#faf6f2] space-y-2 flex flex-col justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone="blue">{t.subjectName}</Badge>
                      <span className="text-[11px] font-bold text-[#7a0d27]">
                        {t.plannedMinutes} min
                      </span>
                    </div>
                    <div className="text-xs font-extrabold text-[#1f1216]">{t.topicTitle}</div>
                    <div className="text-[11px] text-[#5d4249] line-clamp-2">
                      {t.learningObjective}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-2 border-t border-[#eadcdf]">
                    {t.topicId ? (
                      <Link
                        href={`/study/${t.topicId}`}
                        className="text-xs font-bold text-[#7a0d27] hover:underline flex items-center gap-1"
                      >
                        <BookOpen className="w-3.5 h-3.5" /> Open Lesson
                      </Link>
                    ) : null}
                    <Link
                      href={t.topicId ? `/practice?topicId=${t.topicId}` : "/practice"}
                      className="text-xs font-bold text-blue-700 hover:underline flex items-center gap-1"
                    >
                      <CheckSquare className="w-3.5 h-3.5" /> Practice MCQs
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Quick Resource Tools */}
        <div className="grid sm:grid-cols-3 gap-4">
          <Link
            href="/notes"
            className="bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-sm hover:border-[#7a0d27]/40 transition space-y-1.5"
          >
            <FileText className="w-5 h-5 text-[#7a0d27]" />
            <div className="text-sm font-extrabold text-[#1f1216]">Personal Notes &amp; Mnemonics</div>
            <p className="text-xs text-[#6e5a60]">
              Write &amp; search your English, Hindi, or Marathi study notes by subject.
            </p>
          </Link>
          <Link
            href="/mistakes"
            className="bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-sm hover:border-[#7a0d27]/40 transition space-y-1.5"
          >
            <Video className="w-5 h-5 text-[#7a0d27]" />
            <div className="text-sm font-extrabold text-[#1f1216]">Mistake Notebook &amp; Error Review</div>
            <p className="text-xs text-[#6e5a60]">
              Turn wrong answers from MCQs and mocks into permanent revision cards.
            </p>
          </Link>
          <Link
            href="/syllabus"
            className="bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-sm hover:border-[#7a0d27]/40 transition space-y-1.5"
          >
            <ExternalLink className="w-5 h-5 text-[#7a0d27]" />
            <div className="text-sm font-extrabold text-[#1f1216]">Interactive Syllabus Checklist</div>
            <p className="text-xs text-[#6e5a60]">
              Track Not Started → Learning → Learned → Practised → Revised → Mastered.
            </p>
          </Link>
        </div>

        {/* All 11 Subject Hubs */}
        <MpscMasterSubjectsDirectory isLoggedIn />
      </div>
    </StudentShell>
  );
}
