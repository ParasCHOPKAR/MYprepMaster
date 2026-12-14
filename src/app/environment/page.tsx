"use client";

import { StudentShell } from "@/components/layout/StudentShell";
import { MpscEnvironmentModuleClient } from "@/components/exams/MpscEnvironmentModuleClient";

export default function EnvironmentModulePage() {
  return (
    <StudentShell>
      <div className="space-y-6">
        <div className="bg-gradient-to-r from-[#7a0d27] to-[#4c0717] text-white rounded-2xl p-6 shadow-md">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-[#e5b339] text-[#2b1016] text-[10px] font-extrabold uppercase tracking-wider mb-2">
            MPSC Environment &amp; Ecology &bull; 8 Sections / 49 Chapters
          </div>
          <h1 className="text-2xl font-extrabold">
            Environment and Ecology – पर्यावरण आणि परिसंस्था (Prelims + Mains)
          </h1>
          <p className="text-xs text-[#f6dce2] mt-1 max-w-3xl">
            Complete Ecology, Biodiversity, Natural Resources, Pollution, Climate Change, Indian Laws
            &amp; International Conventions, Group B Mains topics, and Maharashtra Protected Areas
            (Tiger Reserves &amp; Ramsar Wetlands) with official-topic vs integrated metadata tags.
          </p>
        </div>

        <MpscEnvironmentModuleClient isLoggedIn />
      </div>
    </StudentShell>
  );
}
