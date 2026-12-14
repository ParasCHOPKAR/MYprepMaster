"use client";

import { StudentShell } from "@/components/layout/StudentShell";
import { MpscGeographyModuleClient } from "@/components/exams/MpscGeographyModuleClient";

export default function GeographyModulePage() {
  return (
    <StudentShell>
      <div className="space-y-6">
        <div className="bg-gradient-to-r from-[#7a0d27] to-[#4c0717] text-white rounded-2xl p-6 shadow-md">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-[#e5b339] text-[#2b1016] text-[10px] font-extrabold uppercase tracking-wider mb-2">
            MPSC Geography Learning Module &bull; 40 Prelims + 32 Mains Chapters
          </div>
          <h1 className="text-2xl font-extrabold">
            Physical, World, Indian &amp; Maharashtra Geography (Prelims + Mains)
          </h1>
          <p className="text-xs text-[#f6dce2] mt-1 max-w-3xl">
            Structured across 9 Prelims Units (40 chapters) and 8 Mains Paper 2 Units (32 chapters),
            plus 10 interactive Maharashtra map practice layers, Remote Sensing &amp; GIS, and a
            10-week study timetable.
          </p>
        </div>

        <MpscGeographyModuleClient isLoggedIn />
      </div>
    </StudentShell>
  );
}
