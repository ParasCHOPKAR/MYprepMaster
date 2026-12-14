"use client";

import { StudentShell } from "@/components/layout/StudentShell";
import { MpscEconomyModuleClient } from "@/components/exams/MpscEconomyModuleClient";

export default function EconomyModulePage() {
  return (
    <StudentShell>
      <div className="space-y-6">
        <div className="bg-gradient-to-r from-[#7a0d27] to-[#4c0717] text-white rounded-2xl p-6 shadow-md">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-[#e5b339] text-[#2b1016] text-[10px] font-extrabold uppercase tracking-wider mb-2">
            MPSC Economy &amp; STI Module &bull; 44 Prelims + 40 Mains/STI Chapters
          </div>
          <h1 className="text-2xl font-extrabold">
            Indian Economy &amp; Maharashtra Economy (Prelims + Mains + STI)
          </h1>
          <p className="text-xs text-[#f6dce2] mt-1 max-w-3xl">
            Structured across 11 Prelims Units (44 chapters), 9 Mains Units (36 chapters), plus STI
            Post-Specific Taxation &amp; GST Module (Chapters 37–40), interactive RBI/GST/Budget
            labs, 13 economic formulas, 10 institutions, and a 10-week study plan.
          </p>
        </div>

        <MpscEconomyModuleClient isLoggedIn />
      </div>
    </StudentShell>
  );
}
