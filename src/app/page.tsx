import Link from "next/link";
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  Bot,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Landmark,
  Layers,
  LayoutDashboard,
  MessageSquareText,
  Play,
  Settings,
  ShieldCheck,
  Target,
  Users,
} from "lucide-react";
import { readDbAsync } from "@/lib/db/store";
import { getSessionUser, isUserOnboardingCompleted, sanitizeUser } from "@/lib/auth/session";
import { normalizePlanCode } from "@/lib/permissions/entitlements";
import { PublicFooter, PublicHeader } from "@/components/layout/PublicHeaderFooter";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { MpscMasterSubjectsDirectory } from "@/components/exams/MpscMasterSubjectsDirectory";
import { FreeChatbotWidget } from "@/components/chat/FreeChatbotWidget";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const db = await readDbAsync();
  const plans = db.subscriptionPlans.filter((p) => p.isActive);
  const subjects = db.subjects.filter((s) => s.status === "PUBLISHED").slice(0, 8);
  const rawUser = await getSessionUser();
  const sessionUser = rawUser ? sanitizeUser(rawUser) : null;
  const activeNormPlan = sessionUser ? normalizePlanCode(sessionUser.planCode) : null;
  const isStaff = sessionUser ? sessionUser.role !== "student" : false;
  const onboardingDone = rawUser ? isUserOnboardingCompleted(db, rawUser) : false;
  const workspaceHref = isStaff
    ? "/admin"
    : rawUser && !onboardingDone
    ? "/onboarding"
    : "/dashboard";

  return (
    <div className="min-h-screen flex flex-col bg-[#faf6f2] text-[#1f1216]">
      <PublicHeader activeNav="home" initialUser={sessionUser} />

      {/* HERO SECTION (Matching reference layout: Cream left + Curved Maroon right with books & laptop) */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#fdfaf7] via-[#faf4ee] to-[#f7ebee] border-b border-[#eadcdf]">
        {/* Right-side diagonal/curved maroon graphic background */}
        <div
          className="hidden lg:block absolute inset-y-0 right-0 w-[50%] bg-gradient-to-br from-[#8c1130] via-[#710b24] to-[#4b0617]"
          style={{ clipPath: "polygon(14% 0, 100% 0, 100% 100%, 0% 100%)" }}
          aria-hidden="true"
        >
          {/* Subtle Parliament Dome & Maharashtra Map SVG line art */}
          <svg
            viewBox="0 0 640 420"
            className="w-full h-full opacity-20"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Parliament Dome Silhouette */}
            <path
              d="M110 140 C165 75, 295 75, 350 140 M135 140 L135 190 M170 140 L170 190 M205 140 L205 190 M240 140 L240 190 M275 140 L275 190 M310 140 L310 190 M95 190 L365 190"
              stroke="#fff4e0"
              strokeWidth="1.6"
            />
            <path d="M230 88 L230 50" stroke="#e5b339" strokeWidth="2" />
            <rect x="230" y="50" width="24" height="14" fill="#e5b339" fillOpacity="0.65" />
            {/* Stylized Maharashtra Map Outline */}
            <path
              d="M420 120 L465 95 L535 90 L585 118 L575 162 L525 182 L495 220 L445 235 L410 212 L392 175 L408 145 Z"
              stroke="#fff4e0"
              strokeWidth="1.8"
              strokeDasharray="4 3"
            />
          </svg>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-10 pb-16 lg:py-14 relative z-10 grid lg:grid-cols-12 gap-8 items-center">
          {/* Left Hero Content */}
          <div className="lg:col-span-6 space-y-5">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#e7cdd3] shadow-xs text-xs font-semibold text-[#5a2230]">
              <Award className="w-4 h-4 text-[#d49a24]" />
              <span>MPSC | Group B &amp; C | STI | Maharashtra Government Exams</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold tracking-tight leading-[1.15] text-[#1f1216]">
              Your Complete Preparation Partner for{" "}
              <span className="text-[#7a0d27]">MPSC &amp; Other Competitive Exams</span>
            </h1>

            <p className="text-sm sm:text-base text-[#5a464c] font-medium">
              Structured Study &bull; Practice Tests &bull; Expert Resources &bull; Real Exam Experience
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              {sessionUser ? (
                <>
                  <Link
                    href={workspaceHref}
                    className="inline-flex items-center gap-2 bg-[#7a0d27] hover:bg-[#5e091e] text-white font-semibold px-6 py-3 rounded-xl text-sm shadow-md shadow-[#7a0d27]/20 transition-colors"
                  >
                    <LayoutDashboard className="w-4 h-4 text-[#e5b339]" />
                    {isStaff ? "Open Admin Console" : "Open My Dashboard"}
                  </Link>
                  <Link
                    href="/settings"
                    className="inline-flex items-center gap-2 bg-white hover:bg-[#fdf2f4] border border-[#c99aa5] text-[#7a0d27] font-semibold px-6 py-3 rounded-xl text-sm transition-colors"
                  >
                    <Settings className="w-4 h-4" />
                    My Profile &amp; Account
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    href="/auth"
                    className="inline-flex items-center gap-2 bg-[#7a0d27] hover:bg-[#5e091e] text-white font-semibold px-6 py-3 rounded-xl text-sm shadow-md shadow-[#7a0d27]/20 transition-colors"
                  >
                    <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center">
                      <Play className="w-3 h-3 fill-white" />
                    </span>
                    Start Learning Free
                  </Link>
                  <Link
                    href="/onboarding"
                    className="inline-flex items-center gap-2 bg-white hover:bg-[#fdf2f4] border border-[#c99aa5] text-[#7a0d27] font-semibold px-6 py-3 rounded-xl text-sm transition-colors"
                  >
                    <CalendarDays className="w-4 h-4" />
                    Routine Setup Onboarding
                  </Link>
                </>
              )}
            </div>

            {sessionUser && (
              <div className="rounded-xl bg-white border border-[#e7cdd3] px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-xs">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-[#7a0d27] border border-[#e5b339] text-[#fff6df] text-xs font-extrabold flex items-center justify-center shrink-0">
                    {sessionUser.fullName
                      .trim()
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((p) => p[0] ?? "")
                      .join("")
                      .toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#1f1216] truncate">
                      Signed in as {sessionUser.fullName}
                    </div>
                    <div className="text-[11px] text-[#6e5a60] truncate">
                      {sessionUser.email} &bull;{" "}
                      <span className="font-bold text-[#7a0d27]">
                        {isStaff
                          ? sessionUser.role.replace("_", " ").toUpperCase()
                          : `${activeNormPlan?.replace("_", " ")} Plan`}
                      </span>
                    </div>
                  </div>
                </div>
                <Link
                  href="/settings"
                  className="text-xs font-bold text-[#7a0d27] hover:underline shrink-0"
                >
                  View Profile →
                </Link>
              </div>
            )}

            <div className="flex items-center gap-3 pt-2">
              <div className="flex -space-x-2">
                {["A", "S", "N"].map((ch, idx) => (
                  <div
                    key={ch}
                    className={`w-8 h-8 rounded-full border-2 border-white flex items-center justify-center text-xs font-bold text-white ${
                      idx === 0
                        ? "bg-[#7a0d27]"
                        : idx === 1
                        ? "bg-[#d49a24]"
                        : "bg-[#4b0718]"
                    }`}
                  >
                    {ch}
                  </div>
                ))}
              </div>
              <p className="text-xs text-[#4b383d] font-medium">
                Bilingual <span className="font-bold text-[#7a0d27]">English + मराठी</span>{" "}
                preparation built for MPSC aspirants across Maharashtra
              </p>
            </div>
          </div>

          {/* Right Hero Visual Composition: Books Stack + Laptop with MyPrepMaster Logo */}
          <div className="lg:col-span-6 flex items-end justify-center lg:justify-end pt-4 lg:pt-8">
            <div className="w-full max-w-[540px] rounded-2xl lg:rounded-3xl bg-gradient-to-br from-[#7a0d27] via-[#62091e] to-[#420513] lg:bg-none p-5 lg:p-0 shadow-xl lg:shadow-none relative">
              <div className="flex flex-col sm:flex-row items-center sm:items-end justify-center gap-4">
                {/* Stacked Subject Books */}
                <div className="w-52 shrink-0 space-y-1.5 drop-shadow-lg">
                  {[
                    { title: "Indian Polity", bg: "bg-[#5f0a1f]", text: "text-[#f8e7c4]", border: "border-[#9a314b]" },
                    { title: "Maharashtra GK", bg: "bg-[#e5b339]", text: "text-[#2b1016]", border: "border-[#f3cf72]" },
                    { title: "Economics", bg: "bg-[#7e122d]", text: "text-white", border: "border-[#b0405c]" },
                    { title: "General Science", bg: "bg-[#d78352]", text: "text-[#1f1216]", border: "border-[#f0ae86]" },
                    { title: "Reasoning & Maths", bg: "bg-[#430715]", text: "text-[#f5e7ea]", border: "border-[#7a283c]" },
                  ].map((bk, idx) => (
                    <div
                      key={bk.title}
                      style={{ marginLeft: `${idx % 2 === 0 ? 0 : 8}px` }}
                      className={`${bk.bg} ${bk.text} border-l-8 ${bk.border} rounded-r-md px-3.5 py-2 text-xs font-bold tracking-wide shadow-md`}
                    >
                      {bk.title}
                    </div>
                  ))}
                </div>

                {/* Laptop Frame displaying MyPrepMaster Brand Logo */}
                <div className="w-full max-w-[310px]">
                  <div className="rounded-t-2xl bg-[#1f1619] p-2.5 border-2 border-[#3b282e] shadow-2xl">
                    <div className="rounded-xl bg-white px-4 py-8 flex flex-col items-center justify-center">
                      <BrandLogo variant="full" className="h-20 sm:h-24 w-auto" />
                    </div>
                  </div>
                  <div className="h-3.5 bg-gradient-to-b from-[#d8cfd1] to-[#a99ca0] rounded-b-xl mx-[-8px] shadow-md flex items-center justify-center">
                    <div className="w-12 h-1 rounded-full bg-[#7a6b70]" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5-ITEM QUICK FEATURE BAR (Floating strip right below hero) */}
      <section className="max-w-6xl mx-auto px-4 w-full -mt-7 relative z-20">
        <div className="bg-white rounded-2xl border border-[#eadcdf] shadow-lg shadow-[#7a0d27]/5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-[#f1e5e8]">
          {[
            { href: "/syllabus", title: "Study", sub: "Chapter-wise learning", icon: BookOpen },
            { href: "/practice", title: "Practice", sub: "Topic-wise MCQs", icon: Target },
            { href: "/tests", title: "Mock Tests", sub: "Exam-like experience", icon: Layers },
            { href: "/performance", title: "Analysis", sub: "Track your progress", icon: BarChart3 },
            { href: "/ai-tutor", title: "AI Assistant", sub: "Doubt solving & smart guidance", icon: Bot },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.title}
                href={item.href}
                className="p-4 flex items-center gap-3 hover:bg-[#fdf2f4]/60 transition-colors first:rounded-tl-2xl last:rounded-br-2xl"
              >
                <div className="w-10 h-10 rounded-xl bg-[#fdf2f4] border border-[#f0d6dc] flex items-center justify-center text-[#7a0d27] shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-[#1f1216] truncate">{item.title}</div>
                  <div className="text-[11px] text-[#6e5a60] truncate">{item.sub}</div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* TARGET EXAM CARDS (Group B, Group C, Highlighted STI, ASO / PSI / Other) */}
      <section id="exams" className="max-w-7xl mx-auto px-4 sm:px-6 py-14 w-full space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="border-l-4 border-[#7a0d27] pl-3.5">
            <h2 className="text-2xl font-extrabold text-[#1f1216]">
              <span className="text-[#7a0d27]">Prepare</span> for Your Target Exam
            </h2>
            <p className="text-xs sm:text-sm text-[#6e5a60] mt-1">
              Choose your exam and get a personalized study plan, tests and resources.
            </p>
          </div>
          <Link
            href="/exams"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#7a0d27] hover:underline"
          >
            View All Exams <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              title: "MPSC Group B",
              sub: "Gazetted / Non-Gazetted Posts",
              href: "/auth?plan=STARTER",
              highlighted: false,
              icon: Landmark,
            },
            {
              title: "MPSC Group C",
              sub: "Clerical & Other Posts",
              href: "/auth?plan=STARTER",
              highlighted: false,
              icon: Users,
            },
            {
              title: "STI",
              sub: "State Tax Inspector",
              href: "/exams",
              highlighted: true,
              icon: Award,
            },
            {
              title: "ASO / PSI / Other",
              sub: "Other MPSC Examinations",
              href: "/exams",
              highlighted: false,
              icon: ShieldCheck,
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.title}
                href={card.href}
                className={`rounded-2xl p-5 border flex items-center justify-between gap-3 transition-all ${
                  card.highlighted
                    ? "bg-gradient-to-r from-[#7a0d27] to-[#57081c] text-white border-[#7a0d27] shadow-lg shadow-[#7a0d27]/20"
                    : "bg-white hover:bg-[#fdf2f4] text-[#1f1216] border-[#eadcdf] shadow-sm"
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                      card.highlighted
                        ? "bg-white/15 text-[#e5b339]"
                        : "bg-[#fdf2f4] text-[#7a0d27] border border-[#efd7dc]"
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-bold text-sm">{card.title}</div>
                    <div
                      className={`text-xs mt-0.5 ${
                        card.highlighted ? "text-[#f6dce2]" : "text-[#6e5a60]"
                      }`}
                    >
                      {card.sub}
                    </div>
                  </div>
                </div>
                <ArrowRight
                  className={`w-4 h-4 shrink-0 ${
                    card.highlighted ? "text-[#e5b339]" : "text-[#7a0d27]"
                  }`}
                />
              </Link>
            );
          })}
        </div>
      </section>

      {/* ALL 11 MPSC GROUP B & GROUP C SUBJECTS (PRELIMS + MAINS DIRECTORY) */}
      <section id="subjects-directory" className="max-w-7xl mx-auto px-4 sm:px-6 pb-14 w-full space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="border-l-4 border-[#7a0d27] pl-3.5">
            <h2 className="text-2xl font-extrabold text-[#1f1216]">
              <span className="text-[#7a0d27]">Complete</span> Prelims &amp; Mains Subject Blueprint
            </h2>
            <p className="text-xs sm:text-sm text-[#6e5a60] mt-1">
              Explore all 11 subjects of MPSC Group B &amp; Group C (Prelims + Mains Paper 1 &amp; Paper 2) with direct 1-click chapter modules.
            </p>
          </div>
          <Link
            href="/exams"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#7a0d27] hover:underline"
          >
            Open Full Exam Guide &amp; Score Calculator <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <MpscMasterSubjectsDirectory compact />
      </section>

      {/* WHY CHOOSE MYPREPMASTER? */}
      <section id="features" className="bg-white border-y border-[#eadcdf] py-12 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-3 border-l-4 border-[#7a0d27] pl-4 space-y-1.5">
            <h2 className="text-xl font-extrabold text-[#1f1216] leading-snug">
              Why Choose <span className="text-[#7a0d27] block">MyPrepMaster?</span>
            </h2>
            <p className="text-xs text-[#6e5a60] leading-relaxed">
              A smart, focused and result-oriented platform for MPSC aspirants.
            </p>
          </div>

          <div className="lg:col-span-9 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {[
              { title: "Exam Focused Content", icon: Target },
              { title: "Chapter-wise Practice", icon: Layers },
              { title: "Detailed Performance Analysis", icon: BarChart3 },
              { title: "Personalized Study Plan", icon: CalendarDays },
              { title: "Doubt Support (Marathi & English)", icon: MessageSquareText },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="p-4 rounded-xl bg-[#faf6f2] border border-[#eadcdf] text-center space-y-2.5 flex flex-col items-center justify-center"
                >
                  <div className="w-10 h-10 rounded-xl bg-white border border-[#eadcdf] text-[#7a0d27] flex items-center justify-center shadow-2xs">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="text-xs font-bold text-[#2b171c] leading-snug">{item.title}</div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SUBJECTS & REALITY-BASED STUDY PLAN */}
      <section id="subjects" className="max-w-7xl mx-auto px-4 sm:px-6 py-14 w-full space-y-8">
        <div className="grid lg:grid-cols-2 gap-8 items-start">
          <div className="space-y-4">
            <div className="border-l-4 border-[#7a0d27] pl-3.5">
              <h2 className="text-2xl font-extrabold text-[#1f1216]">
                One Reusable <span className="text-[#7a0d27]">Bilingual Topic Graph</span>
              </h2>
              <p className="text-xs text-[#6e5a60] mt-1">
                Study shared Group B &amp; Group C topics once — mapped cleanly across Prelims &amp; Mains.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {subjects.map((sub) => (
                <div
                  key={sub.id}
                  className="bg-white rounded-xl border border-[#eadcdf] p-3.5 shadow-2xs"
                >
                  <div className="text-xs font-bold text-[#1f1216]">{sub.nameEn}</div>
                  <div className="text-[11px] text-[#7a0d27] font-medium">{sub.nameMr}</div>
                </div>
              ))}
            </div>
          </div>

          <div
            id="study-plan"
            className="bg-gradient-to-br from-[#7a0d27] to-[#4c0617] text-white rounded-2xl p-6 sm:p-7 shadow-lg space-y-4"
          >
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#e5b339] text-[#2b1016] text-[11px] font-extrabold uppercase">
              <ClipboardCheck className="w-3.5 h-3.5" /> Reality-Based Study Planner
            </div>
            <h3 className="text-xl font-extrabold">
              Plans Built Around Your Work, College &amp; Commute
            </h3>
            <p className="text-xs text-[#f6dce2] leading-relaxed">
              Enter your exact Mon–Sun hours, preferred morning/evening windows, and unavailable
              days. Preview assumptions &amp; trade-offs before confirming, and recover missed days
              safely without destroying spaced revision or mock tests.
            </p>
            <ul className="space-y-2 text-xs text-[#fdf4f6]">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#e5b339] shrink-0" />
                Draft Plan Preview &amp; Version History
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#e5b339] shrink-0" />
                1/3/7/15/30/60-Day Adaptive Spaced Repetition
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#e5b339] shrink-0" />
                Student-Approved AI &amp; Recovery Proposals
              </li>
            </ul>
            <div className="pt-2">
              <Link
                href="/onboarding"
                className="inline-flex items-center gap-2 bg-[#e5b339] hover:bg-[#d49a24] text-[#2b1016] font-bold px-5 py-2.5 rounded-xl text-xs"
              >
                Preview Your Study Plan <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* PRICING SECTION (Matches Plan-Scoped Signup Flow) */}
      <section id="pricing" className="py-14 px-4 sm:px-6 max-w-7xl mx-auto w-full">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <div className="inline-block px-3 py-1 rounded-full bg-[#fef7e5] border border-[#edd086] text-[#8a5d07] text-[11px] font-bold uppercase tracking-wider mb-2">
            Transparent Plans
          </div>
          <h2 className="text-3xl font-extrabold text-[#1f1216]">
            Choose the Exact Plan You Need
          </h2>
          <p className="text-xs sm:text-sm text-[#6e5a60] mt-2">
            After signing in, your workspace displays only the features included in your selected plan.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {plans.map((plan) => {
            const isFeatured = plan.code === "PRO" || plan.code === "AI_PREMIUM";
            return (
              <div
                key={plan.id}
                className={`rounded-2xl p-6 flex flex-col border transition-all ${
                  isFeatured
                    ? "bg-gradient-to-b from-[#7a0d27] to-[#4d0718] text-white border-[#7a0d27] shadow-xl shadow-[#7a0d27]/15"
                    : "bg-white text-[#1f1216] border-[#eadcdf] shadow-sm"
                }`}
              >
                <div
                  className={`text-xs font-bold uppercase tracking-wider ${
                    isFeatured ? "text-[#e5b339]" : "text-[#7a0d27]"
                  }`}
                >
                  {plan.code.replace("_", " ")}
                </div>
                <h3 className="text-xl font-bold mt-1">{plan.name}</h3>
                <p
                  className={`text-xs mt-1 ${
                    isFeatured ? "text-[#f4d8df]" : "text-[#6e5a60]"
                  }`}
                >
                  {plan.tagline}
                </p>
                <div className="my-5">
                  <span className="text-3xl font-extrabold">₹{plan.monthlyPriceInr}</span>
                  <span className="text-xs opacity-75"> / month</span>
                  {plan.annualPriceInr > 0 && (
                    <div className="text-xs opacity-80 mt-1">
                      or ₹{plan.annualPriceInr}/year
                    </div>
                  )}
                </div>
                <ul className="space-y-2 text-xs flex-1 mb-6">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <CheckCircle2
                        className={`w-4 h-4 shrink-0 mt-0.5 ${
                          isFeatured ? "text-[#e5b339]" : "text-[#7a0d27]"
                        }`}
                      />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
                {sessionUser ? (
                  normalizePlanCode(plan.code) === activeNormPlan ? (
                    <Link
                      href={workspaceHref}
                      className={`w-full text-center py-2.5 rounded-xl text-sm font-bold transition-colors ${
                        isFeatured
                          ? "bg-[#e5b339] hover:bg-[#d49a24] text-[#2b1016]"
                          : "bg-emerald-700 hover:bg-emerald-800 text-white"
                      }`}
                    >
                      Active Plan &bull; Open Dashboard
                    </Link>
                  ) : (
                    <Link
                      href={`/subscription?upgrade=${plan.code}`}
                      className={`w-full text-center py-2.5 rounded-xl text-sm font-bold transition-colors ${
                        isFeatured
                          ? "bg-white/15 hover:bg-white/25 text-white border border-white/30"
                          : "border border-[#d8b8c0] text-[#7a0d27] hover:bg-[#fdf2f4]"
                      }`}
                    >
                      Switch to {plan.name}
                    </Link>
                  )
                ) : (
                  <Link
                    href={`/auth?plan=${plan.code}`}
                    className={`w-full text-center py-2.5 rounded-xl text-sm font-bold transition-colors ${
                      isFeatured
                        ? "bg-[#e5b339] hover:bg-[#d49a24] text-[#2b1016]"
                        : "bg-[#7a0d27] hover:bg-[#5e091e] text-white"
                    }`}
                  >
                    Choose {plan.name}
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="bg-white border-t border-[#eadcdf] py-14 px-4">
        <div className="max-w-4xl mx-auto space-y-6">
          <h2 className="text-2xl font-extrabold text-[#1f1216] text-center">
            Frequently Asked Questions
          </h2>
          <div className="grid md:grid-cols-2 gap-4">
            {[
              {
                q: "Does MyPrepMaster support both English and Marathi?",
                a: "Yes. Topics, notes, practice questions, PYQs, current affairs, and the AI Tutor support English, Marathi (मराठी), and side-by-side bilingual mode.",
              },
              {
                q: "What happens if I select Free, Starter, AI Coach, or Pro?",
                a: "Right after logging in, your sidebar, dashboard, and modules show only the plan you selected and its active features.",
              },
              {
                q: "Are AI evaluations and readiness scores official MPSC marks?",
                a: "No. AI Mains evaluations and readiness profiles are clearly labelled as practice estimates and never guarantee examination selection.",
              },
              {
                q: "What happens if I miss a study session?",
                a: "Completed progress is preserved. Adaptive Recovery proposes rescheduling missed tasks into spare capacity while protecting spaced revisions and mock tests.",
              },
            ].map((item) => (
              <div
                key={item.q}
                className="p-5 rounded-xl border border-[#eadcdf] bg-[#faf6f2]"
              >
                <div className="font-bold text-sm text-[#7a0d27]">{item.q}</div>
                <p className="text-xs text-[#4b383d] mt-1.5 leading-relaxed">{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <PublicFooter />
      <FreeChatbotWidget
        surface="home"
        initialLang={sessionUser?.preferredLanguage ?? "BOTH"}
        userName={sessionUser?.fullName}
      />
    </div>
  );
}
