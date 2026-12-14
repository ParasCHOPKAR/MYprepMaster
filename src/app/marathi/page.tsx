"use client";

import { StudentShell } from "@/components/layout/StudentShell";
import { MpscMarathiModuleClient } from "@/components/exams/MpscMarathiModuleClient";

export default function MarathiModulePage() {
  return (
    <StudentShell>
      <div className="space-y-6">
        <div className="bg-gradient-to-r from-[#7a0d27] to-[#4c0717] text-white rounded-2xl p-6 shadow-md">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-[#e5b339] text-[#2b1016] text-[10px] font-extrabold uppercase tracking-wider mb-2">
            MPSC Mains Paper 1 (50Q / 100M) &bull; 28 Bilingual Chapters
          </div>
          <h1 className="text-2xl font-extrabold">
            Marathi Grammar and Language – मराठी व्याकरण व भाषा
          </h1>
          <p className="text-xs text-[#f6dce2] mt-1 max-w-3xl">
            Complete 28-chapter Marathi curriculum across Grammar (18 Ch), Vocabulary (5 Ch),
            Proverbs &amp; Idioms (2 Ch), and Reading Comprehension &amp; Language Skills (3 Ch)
            with flashcards, मो. रा. वाळिंबे / बाळासाहेब शिंदे book guide, 30-day plan &amp; 5-question test.
          </p>
        </div>

        <MpscMarathiModuleClient isLoggedIn />
      </div>
    </StudentShell>
  );
}
