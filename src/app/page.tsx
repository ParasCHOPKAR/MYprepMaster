import Image from "next/image";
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
  FileSpreadsheet,
  Globe2,
  GraduationCap,
  Landmark,
  Layers,
  LayoutDashboard,
  MessageSquareText,
  Play,
  Settings,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
} from "lucide-react";
import { readDbAsync } from "@/lib/db/store";
import { getSessionUserFromDb, isUserOnboardingCompleted, sanitizeUser } from "@/lib/auth/session";
import { toAuthGateHref } from "@/lib/auth/redirect-gate";
import { hasAyushiModuleAccess, hasMpscModuleAccess, normalizePlanCode } from "@/lib/permissions/entitlements";
import { PublicFooter, PublicHeader } from "@/components/layout/PublicHeaderFooter";
import { MpscMasterSubjectsDirectory } from "@/components/exams/MpscMasterSubjectsDirectory";
import { FreeChatbotWidget } from "@/components/chat/FreeChatbotWidget";
import { OpenTranslatorButton } from "@/components/i18n/SoftwareTranslator";
import { PricingGrid } from "@/components/payments/PricingGrid";
import { IntroVideosShowcase } from "@/components/home/IntroVideosShowcase";

export const dynamic = "force-dynamic";

const SUBJECT_LINK_MAP: Record<string, { route: string; tab: string }> = {
  sub_history: { route: "/history", tab: "history" },
  sub_geography: { route: "/geography", tab: "geography" },
  sub_polity: { route: "/polity", tab: "polity" },
  sub_economics: { route: "/economy", tab: "economy" },
  sub_science: { route: "/science", tab: "science" },
  sub_environment: { route: "/environment", tab: "environment" },
  sub_maths: { route: "/aptitude", tab: "aptitude" },
  sub_reasoning: { route: "/aptitude", tab: "aptitude" },
  sub_marathi: { route: "/marathi", tab: "marathi" },
  sub_english: { route: "/english", tab: "english" },
  sub_ca: { route: "/current-affairs", tab: "current_affairs" },
};

export default async function HomePage() {
  const db = await readDbAsync(true);
  const plans = db.subscriptionPlans.filter((p) => p.isActive);
  const subjects = db.subjects.filter((s) => s.status === "PUBLISHED").slice(0, 8);
  const rawUser = await getSessionUserFromDb(db);
  const sessionUser = rawUser ? sanitizeUser(rawUser) : null;
  const activeNormPlan = sessionUser ? normalizePlanCode(sessionUser.planCode) : null;
  const isStaff = sessionUser ? sessionUser.role !== "student" : false;
  const canSeeAyushi = Boolean(sessionUser && hasAyushiModuleAccess(sessionUser));
  const canSeeMpsc = !sessionUser || hasMpscModuleAccess(sessionUser);
  const onboardingDone = rawUser ? isUserOnboardingCompleted(db, rawUser) : false;
  const workspaceHref = isStaff
    ? "/admin"
    : !canSeeMpsc && canSeeAyushi
    ? "/ayushi-aim"
    : rawUser && !onboardingDone
    ? "/onboarding"
    : "/dashboard";
  const isAuthed = Boolean(sessionUser);
  const gate = (href: string) => toAuthGateHref(href, isAuthed);

  const userInitials = sessionUser
    ? sessionUser.fullName
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((p) => p[0] ?? "")
        .join("")
        .toUpperCase()
    : "";

  const userRoleOrPlanLabel = sessionUser
    ? isStaff
      ? sessionUser.role.replace("_", " ").toUpperCase()
      : `${activeNormPlan?.replace("_", " ")} Plan`
    : "";

  const heroHighlightCards = [
    {
      href: gate(sessionUser ? "/my-plan" : "/onboarding"),
      label: "Personalized Study Plan",
      icon: CalendarDays,
    },
    {
      href: gate(sessionUser ? "/exam-guide" : "/exams"),
      label: "11 Subjects Coverage",
      icon: BookOpen,
    },
    {
      href: gate("/tests"),
      label: "Mock Tests & Analysis",
      icon: BarChart3,
    },
    {
      href: gate("/ai-tutor"),
      label: "AI Study Assistant",
      icon: Bot,
    },
  ];

  const ribbonItems = [
    {
      href: gate("/syllabus"),
      title: "11 Subjects",
      sub: "Prelims + Mains Covered",
      icon: BookOpen,
    },
    { href: gate("/exams"), title: "Group B & C", sub: "STI • ASO • PSI • Clerk", icon: GraduationCap },
    {
      href: gate("/tests"),
      title: "Mocks & PYQs",
      sub: "Bilingual Test Engine",
      icon: FileSpreadsheet,
    },
    {
      href: gate(sessionUser ? (onboardingDone ? "/my-plan" : "/onboarding") : "/onboarding"),
      title: "24h Routine",
      sub: "5 Adaptive Study Plans",
      icon: CalendarDays,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#faf6f2] text-[#1f1216]">
      <PublicHeader activeNav="home" initialUser={sessionUser} />

      {/* HERO SECTION — Mobile Portrait Artwork (/images/hero_image_mobile_view.png) + Desktop Panoramic Banner (/images/hero_image.png) */}
      <section className="relative bg-[#faf6f2] md:bg-[#fdf9f4]">
        {/* Mobile Hero (< 768px) matched to /images/hero_image_mobile_view.png (1086x1448 / 3:4) */}
        <div className="md:hidden">
          <div className="relative overflow-hidden bg-[#fef2eb]">
            <div className="relative z-10 px-4 pt-4 sm:px-6 sm:pt-5 space-y-2.5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/95 backdrop-blur-xs border border-[#deb8c1] shadow-2xs text-[11px] font-bold text-[#611528]">
                <Award className="w-3.5 h-3.5 text-[#d49a24] shrink-0" />
                <span>MPSC Focused Preparation &bull; Group B &amp; C</span>
              </div>

              <h1 className="max-w-[300px] sm:max-w-[380px] text-[27px] min-[360px]:text-[31px] sm:text-4xl font-extrabold tracking-tight leading-[1.08] text-[#1f1216]">
                Your Complete{" "}
                <span className="text-[#7a0d27]">MPSC</span>{" "}
                Preparation{" "}
                <span className="relative inline-block">
                  Partner
                  <svg
                    viewBox="0 0 180 12"
                    className="w-full h-2.5 -mt-0.5 text-[#e5a823]"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M2 9 C48 2, 132 2, 178 8"
                      stroke="currentColor"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              </h1>

              <p className="max-w-[290px] min-[375px]:max-w-[305px] min-[430px]:max-w-[330px] sm:max-w-[400px] text-[12px] min-[375px]:text-[12.5px] sm:text-sm text-[#311f23] font-medium leading-[1.38] [text-shadow:0_1px_8px_rgba(254,242,235,0.95)]">
                Smart Study Plans &bull; Expert Content &bull; Mock Tests &bull; Performance
                Analysis &bull; AI Guidance &mdash; All in One Place
              </p>

              <div className="flex flex-wrap items-center gap-1.5 min-[410px]:gap-2 pt-0.5">
                {sessionUser ? (
                  <>
                    <Link
                      href={workspaceHref}
                      className="inline-flex items-center gap-1.5 bg-[#7a0d27] hover:bg-[#5e091e] text-white font-semibold px-3.5 min-[410px]:px-4 py-1.5 min-[410px]:py-2 rounded-full text-[11.5px] min-[410px]:text-[12.5px] whitespace-nowrap shadow-md shadow-[#7a0d27]/25 transition-colors"
                    >
                      <LayoutDashboard className="w-3.5 h-3.5 text-[#e5b339]" />
                      {isStaff ? "Open Admin Console" : "Open My Dashboard"}
                    </Link>
                    <Link
                      href="/settings"
                      className="inline-flex items-center gap-1.5 bg-white/95 hover:bg-[#fdf2f4] border border-[#b48490] text-[#2b171c] font-semibold px-3 min-[410px]:px-3.5 py-1.5 min-[410px]:py-2 rounded-full text-[11.5px] min-[410px]:text-[12.5px] whitespace-nowrap shadow-2xs transition-colors"
                    >
                      <Settings className="w-3.5 h-3.5 text-[#7a0d27]" />
                      My Profile &amp; Account
                    </Link>
                  </>
                ) : (
                  <>
                    <Link
                      href="/auth"
                      className="inline-flex items-center gap-1 min-[410px]:gap-1.5 bg-[#7a0d27] hover:bg-[#5e091e] text-white font-semibold px-3 min-[410px]:px-4 py-1.5 min-[410px]:py-2 rounded-full text-[11px] min-[375px]:text-[11.5px] min-[410px]:text-[12.5px] whitespace-nowrap shadow-md shadow-[#7a0d27]/25 transition-colors"
                    >
                      <span>Start Preparing Free</span>
                      <ArrowRight className="w-3 min-[410px]:w-3.5 h-3 min-[410px]:h-3.5 text-[#e5b339]" />
                    </Link>
                    <Link
                      href={gate("/onboarding")}
                      className="inline-flex items-center gap-1.5 bg-white/95 hover:bg-[#fdf2f4] border border-[#b48490] text-[#2b171c] font-semibold px-2.5 min-[375px]:px-3 min-[410px]:px-3.5 py-1 min-[410px]:py-1.5 rounded-full text-[11px] min-[375px]:text-[11.5px] min-[410px]:text-[12.5px] whitespace-nowrap shadow-2xs transition-colors"
                    >
                      <span className="w-4 h-4 min-[410px]:w-5 min-[410px]:h-5 rounded-full bg-[#7a0d27] text-white flex items-center justify-center shrink-0">
                        <Play className="w-2 min-[410px]:w-2.5 h-2 min-[410px]:h-2.5 fill-white ml-0.5" />
                      </span>
                      Try 24h Routine Builder
                    </Link>
                  </>
                )}
              </div>
            </div>

            <div className="relative w-full aspect-[3/4] -mt-[54%] min-[375px]:-mt-[59%] sm:-mt-[50%] pointer-events-none select-none">
              <Image
                src="/images/hero_image_mobile_view.webp"
                alt="MyPrepMaster bilingual MPSC books, laptop dashboard, mobile app, sunrise, and Maharashtra fort"
                fill
                loading="eager"
                sizes="(max-width: 767px) 100vw, 1px"
                className="object-cover object-bottom"
              />
              <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#fef2eb] via-[#fef2eb]/75 to-transparent" />
              <div className="absolute inset-x-0 top-0 h-[44%] bg-gradient-to-r from-[#fef2eb]/85 via-[#fef2eb]/45 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 h-5 bg-gradient-to-t from-[#faf6f2] to-transparent" />
            </div>
          </div>

          {/* Mobile Floating Rounded Maroon Feature Card */}
          <div className="relative z-20 px-3 min-[375px]:px-3.5 sm:px-6 -mt-1 pb-2 space-y-2.5">
            <div className="max-w-xl mx-auto rounded-[22px] bg-gradient-to-b from-[#7a0d27] via-[#6b0820] to-[#540517] text-white border border-[#96223e]/60 shadow-xl shadow-[#4d0516]/20 px-3 min-[375px]:px-3.5 sm:px-5 py-4">
              <div className="grid grid-cols-2 gap-x-2 min-[375px]:gap-x-3 gap-y-4">
                {ribbonItems.map((item, idx) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.title}
                      className={idx % 2 === 1 ? "border-l border-white/15 pl-2.5 min-[375px]:pl-3.5" : "pr-1"}
                    >
                      <Link
                        href={item.href}
                        className="flex items-center gap-2 min-[375px]:gap-2.5 rounded-xl p-1 -m-1 hover:bg-white/10 transition group min-w-0"
                      >
                        <span className="w-8 h-8 min-[400px]:w-9 min-[400px]:h-9 rounded-full bg-white/10 border border-[#e5b339]/45 flex items-center justify-center text-[#e5b339] shrink-0 group-hover:bg-[#e5b339] group-hover:text-[#2b1016] transition-colors">
                          <Icon className="w-3.5 h-3.5 min-[400px]:w-4 min-[400px]:h-4" />
                        </span>
                        <div className="min-w-0">
                          <div className="text-[11.5px] min-[375px]:text-[12.5px] font-extrabold text-[#fff4dc] leading-tight">
                            {item.title}
                          </div>
                          <div className="text-[9.5px] min-[375px]:text-[10px] min-[420px]:text-[11px] text-[#f3cfd8] leading-snug mt-0.5">
                            {item.sub}
                          </div>
                        </div>
                      </Link>
                    </div>
                  );
                })}
              </div>

              <div className="border-t border-white/15 mt-3.5 pt-3 flex justify-center">
                <OpenTranslatorButton className="inline-flex items-center gap-2.5 px-3 py-1 rounded-xl hover:bg-white/10 transition group text-left">
                  <span className="w-8 h-8 min-[400px]:w-9 min-[400px]:h-9 rounded-full bg-white/10 border border-[#e5b339]/45 flex items-center justify-center text-[#e5b339] shrink-0 group-hover:bg-[#e5b339] group-hover:text-[#2b1016] transition-colors">
                    <Globe2 className="w-3.5 h-3.5 min-[400px]:w-4 min-[400px]:h-4" />
                  </span>
                  <div>
                    <div className="text-[12.5px] font-extrabold text-[#fff4dc] leading-tight">
                      EN &bull; हिंदी &bull; मराठी
                    </div>
                    <div className="text-[10.5px] text-[#f3cfd8] leading-tight mt-0.5">
                      Open Live Translator
                    </div>
                  </div>
                </OpenTranslatorButton>
              </div>
            </div>

            {sessionUser && (
              <div className="max-w-xl mx-auto rounded-xl bg-white border border-[#e7cdd3] px-3 py-2 flex items-center justify-between gap-2 shadow-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-6 h-6 rounded-full bg-[#7a0d27] border border-[#e5b339] text-[#fff6df] text-[10px] font-extrabold flex items-center justify-center shrink-0">
                    {userInitials}
                  </div>
                  <div className="text-[11px] font-bold text-[#1f1216] truncate">
                    Signed in as {sessionUser.fullName} &bull;{" "}
                    <span className="text-[#7a0d27]">{userRoleOrPlanLabel}</span>
                  </div>
                </div>
                <Link
                  href="/settings"
                  className="text-[11px] font-bold text-[#7a0d27] hover:underline shrink-0"
                >
                  Profile →
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Tablet & Desktop Hero (>= 768px) matched to /images/hero_image.png (2172x724) proportions */}
        <div className="hidden md:block">
          <div className="relative overflow-hidden bg-[#fdf9f4] flex items-center md:aspect-[11/5] lg:aspect-[3/1]">
            <div className="absolute inset-0 pointer-events-none select-none" aria-hidden="true">
              <Image
                src="/images/hero_image.webp"
                alt="MyPrepMaster bilingual MPSC books, laptop, mobile app, sunrise, and Maharashtra fort"
                fill
                priority
                sizes="(min-width: 768px) 100vw, 1px"
                className="object-cover object-[82%_bottom] lg:object-center"
              />
              {/* Subtle left legibility wash while leaving the books, laptop, phone, sunrise, fort & desk unobstructed */}
              <div className="absolute inset-0 bg-gradient-to-r from-[#fdf9f4]/90 via-[#fdf9f4]/70 to-transparent lg:from-[#fdf9f4]/40 lg:via-transparent" />
            </div>

            <div className="max-w-7xl mx-auto w-full px-6 py-3 xl:py-5 relative z-10 grid md:grid-cols-12 gap-4 items-center">
              {/* Left Hero Copy & CTAs */}
              <div className="md:col-span-5 lg:col-span-5 max-w-[305px] lg:max-w-[405px] xl:max-w-[445px] space-y-1.5 xl:space-y-2.5">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 xl:px-3 xl:py-1 rounded-full bg-white/95 backdrop-blur-xs border border-[#e3c2ca] shadow-xs text-[10px] xl:text-[11px] font-bold text-[#611528]">
                  <Award className="w-3 h-3 xl:w-3.5 xl:h-3.5 text-[#d49a24] shrink-0" />
                  <span>MPSC Focused Preparation &bull; Group B &amp; C</span>
                </div>

                <h1 className="text-[26px] lg:text-[28px] xl:text-[38px] font-extrabold tracking-tight leading-[1.08] text-[#1f1216]">
                  Your Complete{" "}
                  <span className="text-[#7a0d27] relative inline-block">
                    MPSC
                    <svg
                      viewBox="0 0 180 12"
                      className="w-full h-2.5 -mt-1 text-[#e5a823]"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M2 9 C48 2, 132 2, 178 8"
                        stroke="currentColor"
                        strokeWidth="3.5"
                        strokeLinecap="round"
                      />
                    </svg>
                  </span>{" "}
                  Preparation Partner
                </h1>

                <p className="text-[11.5px] xl:text-[13px] text-[#453136] font-medium leading-snug">
                  Smart Study Plans &bull; Expert Content &bull; Mock Tests &bull; Performance
                  Analysis &bull; AI Guidance &mdash; All in One Place
                </p>

                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  {sessionUser ? (
                    <>
                      <Link
                        href={workspaceHref}
                        className="inline-flex items-center gap-1.5 bg-[#7a0d27] hover:bg-[#5e091e] text-white font-semibold px-3.5 py-1.5 xl:px-4 xl:py-2 rounded-xl text-xs xl:text-[13px] whitespace-nowrap shadow-md shadow-[#7a0d27]/25 transition-colors"
                      >
                        <LayoutDashboard className="w-3.5 h-3.5 xl:w-4 xl:h-4 text-[#e5b339]" />
                        {isStaff ? "Open Admin Console" : "Open My Dashboard"}
                      </Link>
                      <Link
                        href="/settings"
                        className="inline-flex items-center gap-1.5 bg-white/95 hover:bg-[#fdf2f4] border border-[#c99aa5] text-[#7a0d27] font-semibold px-3.5 py-1.5 xl:px-4 xl:py-2 rounded-xl text-xs xl:text-[13px] whitespace-nowrap shadow-2xs transition-colors"
                      >
                        <Settings className="w-3.5 h-3.5 xl:w-4 xl:h-4" />
                        My Profile &amp; Account
                      </Link>
                    </>
                  ) : (
                    <>
                      <Link
                        href="/auth"
                        className="inline-flex items-center gap-1.5 bg-[#7a0d27] hover:bg-[#5e091e] text-white font-semibold px-3.5 py-1.5 xl:px-4 xl:py-2 rounded-xl text-xs xl:text-[13px] whitespace-nowrap shadow-md shadow-[#7a0d27]/25 transition-colors"
                      >
                        <span>Start Preparing Free</span>
                        <ArrowRight className="w-3.5 h-3.5 xl:w-4 xl:h-4 text-[#e5b339]" />
                      </Link>
                      <Link
                        href={gate("/onboarding")}
                        className="inline-flex items-center gap-1.5 bg-white/95 hover:bg-[#fdf2f4] border border-[#c99aa5] text-[#7a0d27] font-semibold px-3.5 py-1.5 xl:px-4 xl:py-2 rounded-xl text-xs xl:text-[13px] whitespace-nowrap shadow-2xs transition-colors"
                      >
                        <span className="w-4 h-4 xl:w-5 xl:h-5 rounded-full bg-[#7a0d27] text-white flex items-center justify-center">
                          <Play className="w-2 h-2 xl:w-2.5 xl:h-2.5 fill-white ml-0.5" />
                        </span>
                        Try 24h Routine Builder
                      </Link>
                    </>
                  )}
                </div>

                {sessionUser && (
                  <div className="rounded-lg xl:rounded-xl bg-white/95 backdrop-blur-xs border border-[#e7cdd3] px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 shadow-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-6 h-6 rounded-full bg-[#7a0d27] border border-[#e5b339] text-[#fff6df] text-[10px] font-extrabold flex items-center justify-center shrink-0">
                        {userInitials}
                      </div>
                      <div className="min-w-0">
                        <div className="text-[11px] font-bold text-[#1f1216] truncate">
                          Signed in as {sessionUser.fullName} &bull;{" "}
                          <span className="text-[#7a0d27]">{userRoleOrPlanLabel}</span>
                        </div>
                      </div>
                    </div>
                    <Link
                      href="/settings"
                      className="text-[11px] font-bold text-[#7a0d27] hover:underline shrink-0"
                    >
                      Profile →
                    </Link>
                  </div>
                )}

                {/* 4 Crisp Highlight Links */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-1.5 pt-0.5">
                  {heroHighlightCards.map((feat) => {
                    const Icon = feat.icon;
                    return (
                      <Link
                        key={feat.label}
                        href={feat.href}
                        className="flex items-center gap-1 xl:gap-1.5 px-1.5 py-1 xl:px-2 xl:py-1.5 rounded-lg xl:rounded-xl bg-white/90 hover:bg-white border border-[#eadcdf] hover:border-[#7a0d27]/40 shadow-2xs transition group"
                      >
                        <span className="w-5 h-5 xl:w-6 xl:h-6 rounded-md xl:rounded-lg bg-[#fdf2f4] text-[#7a0d27] group-hover:bg-[#7a0d27] group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                          <Icon className="w-3 h-3 xl:w-3.5 xl:h-3.5" />
                        </span>
                        <span className="text-[9.5px] xl:text-[10px] font-bold text-[#2b171c] leading-[1.15]">
                          {feat.label}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </div>

              {/* Open right spacer so the background books, laptop, phone, sunrise, and fort stay unobstructed */}
              <div className="md:col-span-7 lg:col-span-7" aria-hidden="true" />
            </div>
          </div>

          {/* Seamless Curved Maroon Feature Strip Anchoring Below Desktop Hero */}
          <div className="relative z-20 -mt-3 rounded-t-[36px] bg-gradient-to-r from-[#6c071f] via-[#7a0d27] to-[#5e071c] text-white border-t border-[#94213e]/80 shadow-lg">
            <div className="max-w-7xl mx-auto px-6 py-3.5 grid md:grid-cols-3 lg:grid-cols-5 gap-4">
              {ribbonItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.title}
                    href={item.href}
                    className="flex items-center gap-2.5 px-2 py-1 rounded-xl hover:bg-white/10 transition group"
                  >
                    <span className="w-8 h-8 rounded-xl bg-white/10 border border-[#e5b339]/35 flex items-center justify-center text-[#e5b339] shrink-0 group-hover:bg-[#e5b339] group-hover:text-[#2b1016] transition-colors">
                      <Icon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-extrabold text-[#fff4dc] truncate">
                        {item.title}
                      </div>
                      <div className="text-[11px] text-[#f3cfd8] truncate">
                        {item.sub}
                      </div>
                    </div>
                  </Link>
                );
              })}
              <OpenTranslatorButton className="flex items-center gap-2.5 px-2 py-1 rounded-xl hover:bg-white/10 transition group text-left md:col-span-2 lg:col-span-1">
                <span className="w-8 h-8 rounded-xl bg-white/10 border border-[#e5b339]/35 flex items-center justify-center text-[#e5b339] shrink-0 group-hover:bg-[#e5b339] group-hover:text-[#2b1016] transition-colors">
                  <Globe2 className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-extrabold text-[#fff4dc] truncate">
                    EN • हिंदी • मराठी
                  </div>
                  <div className="text-[11px] text-[#f3cfd8] truncate">
                    Open Live Translator
                  </div>
                </div>
              </OpenTranslatorButton>
            </div>
          </div>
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
            href={gate("/exams")}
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
              href: gate("/exams?group=GROUP_B"),
              highlighted: false,
              icon: Landmark,
            },
            {
              title: "MPSC Group C",
              sub: "Clerk, Tax Asst. & 27 Services",
              href: gate("/exams?group=GROUP_C"),
              highlighted: false,
              icon: Users,
            },
            {
              title: "STI",
              sub: "State Tax Inspector",
              href: gate("/exams?group=GROUP_B&post=sti"),
              highlighted: true,
              icon: Award,
            },
            {
              title: "ASO / PSI / Other",
              sub: "All MPSC Combined Examinations",
              href: gate("/exams?group=ALL"),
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

        {/* Dedicated AYUSHI AIM Daily Study Tracking Highlight (Visible only when Admin grants access) */}
        {canSeeAyushi && (
        <div className="rounded-2xl bg-gradient-to-r from-[#57081c] via-[#7a0d27] to-[#460717] text-white p-5 sm:p-6 border border-[#e5b339]/40 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/10 border border-[#e5b339]/40 text-[11px] font-bold text-[#e5b339]">
              <Sparkles className="w-3.5 h-3.5" />
              AYUSHI AIM • Daily Study Tracker
            </div>
            <h3 className="text-lg sm:text-xl font-extrabold text-white">
              NORCET, CHO, RRB, CRPF &amp; ESIC — Independent Daily Timesheet &amp; Timer
            </h3>
            <p className="text-xs sm:text-sm text-[#f7dce2] max-w-2xl">
              Select your target exams &amp; recruitment variants, record daily timesheet plans, track exact focus sessions with Pause/Resume stopwatch, and view real analytics.
            </p>
          </div>
          <Link
            href={gate("/ayushi-aim")}
            className="inline-flex items-center justify-center gap-2 bg-[#e5b339] hover:bg-[#d49a24] text-[#2b1016] font-extrabold px-5 py-3 rounded-xl text-xs sm:text-sm whitespace-nowrap shadow-sm transition-colors shrink-0"
          >
            Open Ayushi Aim Tracker
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        )}

        {/* 3 Clear Steps Workflow Strip */}
        <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 sm:p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h3 className="text-sm font-extrabold text-[#1f1216] uppercase tracking-wider">
              How Your Daily Preparation Works in 3 Steps
            </h3>
            <Link
              href={sessionUser ? workspaceHref : "/auth"}
              className="text-xs font-bold text-[#7a0d27] hover:underline"
            >
              {sessionUser ? "Continue Studying →" : "Create Free Account →"}
            </Link>
          </div>
          <div className="grid md:grid-cols-3 gap-4">
            {[
              {
                step: "Step 1",
                title: "Map Your Real 24h Routine",
                desc: "Enter sleep, job/college & meals OR choose 1 of 5 templates so study blocks never clash with real life.",
                href: gate("/onboarding"),
                cta: "Setup Routine",
              },
              {
                step: "Step 2",
                title: "Preview 5 Feasible Plans",
                desc: "System calculates required syllabus hours, revision slots & mocks — pick the plan that fits your exam date.",
                href: gate(sessionUser ? "/my-plan" : "/onboarding/exam-setup"),
                cta: "Preview 5 Study Plans",
              },
              {
                step: "Step 3",
                title: "Execute Today's Study Daily",
                desc: "Follow today's exact topic checklist, track study timer minutes, solve PYQs, and watch readiness grow.",
                href: gate("/today"),
                cta: "Open Today's Study",
              },
            ].map((s) => (
              <Link
                key={s.step}
                href={s.href}
                className="p-4 rounded-xl bg-[#faf6f2] border border-[#eadcdf] hover:border-[#7a0d27] hover:bg-[#fdf2f4]/60 transition flex flex-col justify-between gap-3 group"
              >
                <div className="space-y-1">
                  <span className="inline-block px-2 py-0.5 rounded-md bg-[#7a0d27] text-[#e5b339] text-[10px] font-extrabold uppercase">
                    {s.step}
                  </span>
                  <div className="text-sm font-extrabold text-[#1f1216] group-hover:text-[#7a0d27]">
                    {s.title}
                  </div>
                  <p className="text-xs text-[#5d4249] leading-relaxed">{s.desc}</p>
                </div>
                <span className="text-xs font-bold text-[#7a0d27] inline-flex items-center gap-1">
                  {s.cta} <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 3: PLANS & PRICING (Matches Plan-Scoped Signup Flow) */}
      <section
        id="pricing"
        className="bg-[#f7f0e8]/80 border-y border-[#eadcdf] py-14 px-4 sm:px-6 w-full"
      >
        <div className="max-w-7xl mx-auto w-full">
          <div className="text-center max-w-2xl mx-auto mb-8">
            <div className="inline-block px-3 py-1 rounded-full bg-[#fef7e5] border border-[#edd086] text-[#8a5d07] text-[11px] font-bold uppercase tracking-wider mb-2">
              Transparent Plans
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1f1216]">
              Choose the Exact Plan You Need
            </h2>
            <p className="text-xs sm:text-sm text-[#6e5a60] mt-2">
              Sign in or register first, select your plan, and complete secure Razorpay checkout to unlock premium access immediately.{" "}
              <Link href={gate("/pricing")} className="text-[#7a0d27] font-bold hover:underline">
                Full plan comparison →
              </Link>
            </p>
          </div>

          <PricingGrid
            plans={plans}
            isAuthenticated={Boolean(sessionUser)}
            activePlanCode={sessionUser?.planCode}
            workspaceHref={workspaceHref}
          />
        </div>
      </section>

      {/* SECTION 4: BACK-TO-BACK INTRODUCTION VIDEOS SHOWCASE */}
      <section id="intro-videos" className="bg-white border-b border-[#eadcdf] py-14 px-4 sm:px-6 w-full">
        <div className="max-w-7xl mx-auto w-full">
          <IntroVideosShowcase />
        </div>
      </section>

      {/* ALL 11 MPSC GROUP B & GROUP C SUBJECTS (PRELIMS + MAINS DIRECTORY) */}
      <section id="subjects-directory" className="max-w-7xl mx-auto px-4 sm:px-6 py-14 w-full space-y-6">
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
            href={gate("/exams")}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#7a0d27] hover:underline"
          >
            Open Full Exam Guide &amp; Score Calculator <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <MpscMasterSubjectsDirectory compact isLoggedIn={isAuthed} />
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
              {subjects.map((sub) => {
                const target = SUBJECT_LINK_MAP[sub.id];
                const subHref = gate(
                  sessionUser
                    ? target?.route || "/exam-guide"
                    : target?.tab
                    ? `/exams?tab=${target.tab}`
                    : "/exams"
                );
                return (
                  <Link
                    key={sub.id}
                    href={subHref}
                    className="bg-white rounded-xl border border-[#eadcdf] hover:border-[#7a0d27]/40 hover:bg-[#fdf2f4]/50 p-3.5 shadow-2xs transition flex items-center justify-between gap-2 group"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#1f1216] group-hover:text-[#7a0d27] truncate">
                        {sub.nameEn}
                      </div>
                      <div className="text-[11px] text-[#7a0d27] font-medium truncate">
                        {sub.nameMr}
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-[#7a0d27] opacity-60 group-hover:opacity-100 shrink-0" />
                  </Link>
                );
              })}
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
                href={gate(sessionUser && onboardingDone ? "/my-plan" : "/onboarding")}
                className="inline-flex items-center gap-2 bg-[#e5b339] hover:bg-[#d49a24] text-[#2b1016] font-bold px-5 py-2.5 rounded-xl text-xs"
              >
                {sessionUser && onboardingDone ? "Open My Active Plan" : "Preview Your Study Plan"} <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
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

      <PublicFooter initialUser={sessionUser} />
      <FreeChatbotWidget
        surface="home"
        initialLang={sessionUser?.preferredLanguage ?? "BOTH"}
        userName={sessionUser?.fullName}
      />
    </div>
  );
}
