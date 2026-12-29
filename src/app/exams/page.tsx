import Link from "next/link";
import { PublicFooter, PublicHeader } from "@/components/layout/PublicHeaderFooter";
import { MpscCompleteGuideClient } from "@/components/exams/MpscCompleteGuideClient";
import { FreeChatbotWidget } from "@/components/chat/FreeChatbotWidget";
import { getSessionUserFromDb, sanitizeUser } from "@/lib/auth/session";
import { readDbAsync } from "@/lib/db/store";

export const dynamic = "force-dynamic";

export default async function ExamsOverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ group?: string; post?: string; tab?: string }>;
}) {
  const sp = await searchParams;
  const rawGroup = typeof sp.group === "string" ? sp.group.toUpperCase() : "";
  const groupFilter: "ALL" | "GROUP_B" | "GROUP_C" =
    rawGroup === "GROUP_B" || rawGroup === "GROUP_C"
      ? rawGroup
      : "ALL";
  const postFilter = typeof sp.post === "string" ? sp.post.toLowerCase() : "";
  const tabFilter = typeof sp.tab === "string" ? sp.tab.toLowerCase() : "";

  const db = await readDbAsync();
  const allPosts = db.posts.filter((p) => p.status === "ACTIVE");
  const posts =
    groupFilter === "ALL"
      ? allPosts
      : allPosts.filter((p) => p.examGroup === groupFilter);
  const allExams = db.exams.filter((e) => e.status === "ACTIVE");
  const exams =
    groupFilter === "ALL"
      ? allExams
      : allExams.filter((e) => e.examGroup === groupFilter);
  const rawUser = await getSessionUserFromDb(db);
  const sessionUser = rawUser ? sanitizeUser(rawUser) : null;

  return (
    <div className="min-h-screen flex flex-col bg-[#faf6f2] text-[#1f1216]">
      <PublicHeader activeNav="exams" initialUser={sessionUser} />
      <main className="max-w-6xl mx-auto px-4 py-10 space-y-10 w-full">
        {/* Hero Intro */}
        <div className="bg-gradient-to-br from-[#7a0d27] via-[#62091e] to-[#460615] text-white rounded-3xl p-7 sm:p-9 shadow-lg space-y-4">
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
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {[
              { href: "/exams", label: "All Combined Exams", active: groupFilter === "ALL" && !rawGroup },
              { href: "/exams?group=GROUP_B", label: "Group B (STI • ASO • PSI)", active: groupFilter === "GROUP_B" && postFilter !== "sti" },
              { href: "/exams?group=GROUP_B&post=sti", label: "STI Focus", active: postFilter === "sti" },
              { href: "/exams?group=GROUP_C", label: "Group C (Clerk & 27 Cadres)", active: groupFilter === "GROUP_C" },
            ].map((pill) => (
              <Link
                key={pill.label}
                href={pill.href}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition ${
                  pill.active
                    ? "bg-[#e5b339] text-[#2b1016]"
                    : "bg-white/15 hover:bg-white/25 text-white border border-white/20"
                }`}
              >
                {pill.label}
              </Link>
            ))}
          </div>
        </div>

        {/* Interactive 16-Section Exam Guide */}
        <MpscCompleteGuideClient
          key={`${groupFilter}-${postFilter}-${tabFilter}`}
          inStudentPortal={Boolean(sessionUser)}
          isLoggedIn={Boolean(sessionUser)}
          initialGroup={rawGroup === "ALL" || rawGroup === "GROUP_B" || rawGroup === "GROUP_C" ? rawGroup : undefined}
          initialPost={postFilter || undefined}
          initialTab={tabFilter || undefined}
        />

        {/* Live Configured Platform Database Summary */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-extrabold text-[#1f1216] border-l-4 border-[#7a0d27] pl-3">
              Configured Target Posts &amp; Paper Rules in MyPrepMaster
              {groupFilter !== "ALL" ? ` (${groupFilter === "GROUP_B" ? "Group B" : "Group C"})` : ""}
            </h2>
            {groupFilter !== "ALL" && (
              <Link href="/exams" className="text-xs font-bold text-[#7a0d27] hover:underline">
                Show All Group B &amp; C Posts →
              </Link>
            )}
          </div>
          <div className="grid md:grid-cols-3 gap-4">
            {posts.map((p) => {
              const isHighlighted = postFilter && p.code.toLowerCase() === postFilter;
              return (
                <div
                  key={p.id}
                  className={`bg-white rounded-2xl border p-5 shadow-sm space-y-2 ${
                    isHighlighted ? "border-[#7a0d27] ring-2 ring-[#7a0d27]/25" : "border-[#eadcdf]"
                  }`}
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
              );
            })}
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
          <div className="flex flex-wrap gap-2 shrink-0">
            <Link
              href="/onboarding"
              className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-sm font-bold"
            >
              24h Routine Setup
            </Link>
            <Link
              href={sessionUser ? "/dashboard" : "/auth"}
              className="px-5 py-2.5 rounded-xl bg-[#e5b339] hover:bg-[#d49a24] text-[#2b1016] text-sm font-bold"
            >
              {sessionUser ? "Open My Dashboard" : "Start Free Preparation"}
            </Link>
          </div>
        </div>
      </main>
      <PublicFooter initialUser={sessionUser} />
      <FreeChatbotWidget
        surface="home"
        initialLang={sessionUser?.preferredLanguage ?? "BOTH"}
        userName={sessionUser?.fullName}
      />
    </div>
  );
}
