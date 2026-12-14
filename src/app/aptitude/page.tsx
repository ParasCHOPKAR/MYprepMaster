"use client";

import { StudentShell } from "@/components/layout/StudentShell";
import { MpscAptitudeModuleClient } from "@/components/exams/MpscAptitudeModuleClient";

export default function AptitudeModulePage() {
  return (
    <StudentShell>
      <div className="space-y-6">
        <div className="bg-gradient-to-r from-[#7a0d27] to-[#4c0717] text-white rounded-2xl p-6 shadow-md">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-[#e5b339] text-[#2b1016] text-[10px] font-extrabold uppercase tracking-wider mb-2">
            MPSC Quantitative Aptitude &amp; Reasoning &bull; 34 Chapters (18 + 16)
          </div>
          <h1 className="text-2xl font-extrabold">
            Mathematics, Arithmetic &amp; Logical Reasoning (अंकगणित व बुद्धिमत्ता चाचणी)
          </h1>
          <p className="text-xs text-[#f6dce2] mt-1 max-w-3xl">
            Complete Group B &amp; Group C Prelims + Mains Mental Ability syllabus across 18 Arithmetic
            chapters and 16 Reasoning chapters, with Marathi shortcuts, CI–SI &amp; Clock angle
            calculators, and 5-MCQ practice test.
          </p>
        </div>

        <MpscAptitudeModuleClient isLoggedIn />
      </div>
    </StudentShell>
  );
}
