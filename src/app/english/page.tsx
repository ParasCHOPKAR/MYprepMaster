"use client";

import { StudentShell } from "@/components/layout/StudentShell";
import { MpscEnglishModuleClient } from "@/components/exams/MpscEnglishModuleClient";

export default function EnglishModulePage() {
  return (
    <StudentShell>
      <div className="space-y-6">
        <div className="bg-gradient-to-r from-[#7a0d27] to-[#4c0717] text-white rounded-2xl p-6 shadow-md">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-[#e5b339] text-[#2b1016] text-[10px] font-extrabold uppercase tracking-wider mb-2">
            MPSC Mains Paper 1 (50Q / 100M) &bull; 26 Bilingual Chapters
          </div>
          <h1 className="text-2xl font-extrabold">
            English Grammar and Language – इंग्रजी व्याकरण व भाषा
          </h1>
          <p className="text-xs text-[#f6dce2] mt-1 max-w-3xl">
            Structured across Part A Grammar (15 chapters), Part B Vocabulary (6 chapters), and
            Part C Sentence Skills &amp; Reading Comprehension (5 chapters), with Marathi explanations,
            interactive Idiom/OWS/Phrasal flashcards, 5-question practice test, and 30-day timetable.
          </p>
        </div>

        <MpscEnglishModuleClient isLoggedIn />
      </div>
    </StudentShell>
  );
}
