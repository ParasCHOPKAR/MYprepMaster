"use client";

import { StudentShell } from "@/components/layout/StudentShell";
import { MpscHistoryModuleClient } from "@/components/exams/MpscHistoryModuleClient";

export default function HistoryModulePage() {
  return (
    <StudentShell>
      <div className="space-y-6">
        <div className="bg-gradient-to-r from-[#7a0d27] to-[#4c0717] text-white rounded-2xl p-6 shadow-md">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-[#e5b339] text-[#2b1016] text-[10px] font-extrabold uppercase tracking-wider mb-2">
            MPSC History Learning Module &bull; 26 Prelims + 29 Mains Chapters
          </div>
          <h1 className="text-2xl font-extrabold">
            Modern India &amp; Maharashtra History (Prelims + Mains)
          </h1>
          <p className="text-xs text-[#f6dce2] mt-1 max-w-3xl">
            Structured across 10 Prelims Units (26 chapters) and 6 Mains Paper 2 Units (29 chapters,
            1885–1947 awakening), plus 19 Maharashtra personalities, 1757–1947 timeline, and 10-week
            study sequence.
          </p>
        </div>

        <MpscHistoryModuleClient isLoggedIn />
      </div>
    </StudentShell>
  );
}
