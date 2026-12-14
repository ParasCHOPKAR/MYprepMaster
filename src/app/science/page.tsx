"use client";

import { StudentShell } from "@/components/layout/StudentShell";
import { MpscScienceModuleClient } from "@/components/exams/MpscScienceModuleClient";

export default function ScienceModulePage() {
  return (
    <StudentShell>
      <div className="space-y-6">
        <div className="bg-gradient-to-r from-[#7a0d27] to-[#4c0717] text-white rounded-2xl p-6 shadow-md">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-[#e5b339] text-[#2b1016] text-[10px] font-extrabold uppercase tracking-wider mb-2">
            MPSC General Science &amp; Tech &bull; 56 Chapters (46 Prelims + 10 Mains Tech)
          </div>
          <h1 className="text-2xl font-extrabold">
            General Science – सामान्य विज्ञान (Physics, Chemistry, Botany, Zoology, Hygiene &amp; Tech)
          </h1>
          <p className="text-xs text-[#f6dce2] mt-1 max-w-3xl">
            Complete Group B &amp; Group C Prelims + Mains Science &amp; Technology module with chapter
            completion tracking, ICT/GIS/Drone/Remote Sensing coverage, interactive Science Lab,
            5-question mini test, NCERT/State Board booklist, and 8-week timetable.
          </p>
        </div>

        <MpscScienceModuleClient isLoggedIn />
      </div>
    </StudentShell>
  );
}
