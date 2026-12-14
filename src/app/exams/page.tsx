import Link from "next/link";
import { PublicFooter, PublicHeader } from "@/components/layout/PublicHeaderFooter";
import { MpscCompleteGuideClient } from "@/components/exams/MpscCompleteGuideClient";
import { FreeChatbotWidget } from "@/components/chat/FreeChatbotWidget";
import { getSessionUser, sanitizeUser } from "@/lib/auth/session";
import { readDbAsync } from "@/lib/db/store";

export const dynamic = "force-dynamic";

export default async function ExamsOverviewPage() {
  const db = await readDbAsync();
  const posts = db.posts.filter((p) => p.status === "ACTIVE");
  const exams = db.exams.filter((e) => e.status === "ACTIVE");
  const rawUser = await getSessionUser();
  const sessionUser = rawUser ? sanitizeUser(rawUser) : null;

  return (
    <div className="min-h-screen flex flex-col bg-[#faf6f2] text-[#1f1216]">
      <PublicHeader activeNav="exams" initialUser={sessionUser} />
      <main className="max-w-6xl mx-auto px-4 py-10 space-y-10 w-full">
        {/* Hero Intro */}
        <div className="bg-gradient-to-br from-[#7a0d27] via-[#62091e] to-[#460615] text-white rounded-3xl p-7 sm:p-9 shadow-lg space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#e5b339] text-[#2b1016] text-[11px] font-extrabold uppercase tracking-wider">
            MyPrepMaster &bull; Beginner to Advanced &bull; Prelims + Mains
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
            MPSC Group B &amp; Group C – Complete Exam Guide
          </h1>
          <p className="text-xs sm:text-sm text-[#f7dde3] max-w-3xl leading-relaxed">
            Everything from the ground up: MPSC constitutional role, Group B (STI, ASO, PSI) &amp;
            27 Group C cadres, 5-stage selection process, eligibility checker, Prelims 100-mark
            screening &amp; Mains 400-mark schemes, 8 Prelims subjects, RTI &amp; Public Services
            Acts, 2026 cycles, 5-phase strategy, books &amp; FAQs.
          </p>
        </div>

        {/* Interactive 16-Section Exam Guide */}
        <MpscCompleteGuideClient />

        {/* Live Configured Platform Database Summary */}
        <section className="space-y-4">
          <h2 className="text-xl font-extrabold text-[#1f1216] border-l-4 border-[#7a0d27] pl-3">
            Configured Target Posts &amp; Paper Rules in MyPrepMaster
          </h2>
          <div className="grid md:grid-cols-3 gap-4">
            {posts.map((p) => (
              <div
                key={p.id}
                className="bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-sm space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded bg-[#fdf2f4] border border-[#e7c5ce] text-[#7a0d27] text-xs font-bold">
                    {p.code}
                  </span>
                  <span className="text-xs font-semibold text-[#6e5a60]">
                    {p.examGroup === "GROUP_B" ? "Group B" : "Group C"}
                  </span>
                </div>
                <h3 className="font-bold text-[#1f1216] text-sm">{p.name}</h3>
                <div className="text-xs text-[#7a0d27] font-medium">{p.nameMr}</div>
                <p className="text-xs text-[#4b383d]">{p.description}</p>
                <div className="text-[11px] text-[#6e5a60] pt-2 border-t border-[#f5ebee]">
                  <div>Eligibility: {p.eligibilityRef}</div>
                  <div>Source: {p.notificationRef}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="grid md:grid-cols-3 gap-4 pt-2">
            {exams.map((ex) => (
              <div
                key={ex.id}
                className="bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-sm space-y-2"
              >
                <div className="text-xs font-bold text-[#7a0d27]">{ex.code}</div>
                <h3 className="font-bold text-sm text-[#1f1216]">{ex.name}</h3>
                <div className="text-xs text-[#4b383d] space-y-1 pt-1">
                  <div>Stage: {ex.stage}</div>
                  <div>Questions: {ex.questionCount}</div>
                  <div>Duration: {ex.durationMinutes} min</div>
                  <div>Total Marks: {ex.totalMarks}</div>
                  <div>Negative Marking: -{ex.negativeMarkingRatio} per wrong</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <div className="bg-gradient-to-r from-[#7a0d27] to-[#4b0718] text-white rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h3 className="font-bold text-lg">Ready to build your personalised study plan?</h3>
            <p className="text-xs text-[#f6dce2] mt-1">
              Select Group B, Group C, or both during onboarding to preview your shared &amp; unique
              syllabus map.
            </p>
          </div>
          <Link
            href={sessionUser ? "/dashboard" : "/register"}
            className="px-5 py-2.5 rounded-xl bg-[#e5b339] hover:bg-[#d49a24] text-[#2b1016] text-sm font-bold shrink-0"
          >
            {sessionUser ? "Open My Dashboard" : "Start Free Preparation"}
          </Link>
        </div>
      </main>
      <PublicFooter />
      <FreeChatbotWidget
        surface="home"
        initialLang={sessionUser?.preferredLanguage ?? "BOTH"}
        userName={sessionUser?.fullName}
      />
    </div>
  );
}
