"use client";

import { StudentShell } from "@/components/layout/StudentShell";
import { MpscPolityModuleClient } from "@/components/exams/MpscPolityModuleClient";

export default function PolityModulePage() {
  return (
    <StudentShell>
      <div className="space-y-6">
        <div className="bg-gradient-to-r from-[#7a0d27] to-[#4c0717] text-white rounded-2xl p-6 shadow-md">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-[#e5b339] text-[#2b1016] text-[10px] font-extrabold uppercase tracking-wider mb-2">
            MPSC Polity &amp; Governance &bull; 6 Units / 30 Chapters
          </div>
          <h1 className="text-2xl font-extrabold">
            Indian Polity, Constitution, Panchayat Raj, RTI &amp; RTS
          </h1>
          <p className="text-xs text-[#f6dce2] mt-1 max-w-3xl">
            Complete Group B &amp; Group C Prelims + Mains Paper 2 Constitution &amp; Administration
            curriculum covering Fundamental Rights, Parliament, Maharashtra Legislature, 73rd/74th
            Panchayat Raj, RTI Act 2005, and Maharashtra RTS Act 2015.
          </p>
        </div>

        <MpscPolityModuleClient isLoggedIn />
      </div>
    </StudentShell>
  );
}
