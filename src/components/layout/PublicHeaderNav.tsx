"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Archive,
  Award,
  BookOpen,
  CalendarDays,
  ChevronDown,
  FileText,
  GraduationCap,
  Landmark,
  Menu,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { LanguageSwitcher } from "@/components/i18n/SoftwareTranslator";
import { PublicHeaderAccount } from "@/components/layout/PublicHeaderAccount";
import { SiteBreadcrumb } from "@/components/layout/SiteBreadcrumb";
import { toAuthGateHref } from "@/lib/auth/redirect-gate";
import { hasAyushiModuleAccess, hasMpscModuleAccess } from "@/lib/permissions/entitlements";
import { useAppStore, type ClientUser } from "@/stores/app-store";

type DropdownKey = "exams" | "subjects" | "resources" | null;

const EXAM_LINKS = [
  {
    href: "/exams",
    title: "Complete Exam Guide & Pattern",
    sub: "Prelims, Mains Paper 1 & 2, negative marking & PYQs",
    icon: GraduationCap,
  },
  {
    href: "/exams?group=GROUP_B",
    title: "MPSC Group B Combined",
    sub: "STI (State Tax Inspector), ASO & PSI combined blueprint",
    icon: Landmark,
  },
  {
    href: "/exams?group=GROUP_C",
    title: "MPSC Group C Services",
    sub: "Clerk-Typist, Tax Assistant, Excise & Tech Assistant",
    icon: Users,
  },
  {
    href: "/ayushi-aim",
    title: "Ayushi Aim — Nursing & Paramedical",
    sub: "NORCET, CHO, RRB, CRPF & ESIC daily study tracker & live timer",
    icon: Sparkles,
  },
  {
    href: "/onboarding",
    title: "24h Routine & Study Plan Setup",
    sub: "Generate a realistic schedule tailored to your daily hours",
    icon: CalendarDays,
  },
];

const SUBJECT_LINKS = [
  { href: "/polity", title: "Indian Polity & RTI/RTS", chapters: "30 Ch" },
  { href: "/history", title: "History & MH Reformers", chapters: "55 Ch" },
  { href: "/geography", title: "Geography & Maharashtra", chapters: "72 Ch" },
  { href: "/economy", title: "Economy & STI Finance", chapters: "84 Ch" },
  { href: "/science", title: "General Science & Tech", chapters: "56 Ch" },
  { href: "/environment", title: "Environment & Ecology", chapters: "49 Ch" },
  { href: "/aptitude", title: "Maths & Reasoning", chapters: "34 Ch" },
  { href: "/current-affairs", title: "Current Affairs", chapters: "36 Ch" },
  { href: "/english", title: "English Grammar", chapters: "26 Ch" },
  { href: "/marathi", title: "Marathi Grammar", chapters: "28 Ch" },
];

const RESOURCE_LINKS = [
  { href: "/pyq", title: "MPSC PYQ Archive", sub: "Previous questions mapped to topics", icon: Archive },
  { href: "/ai-tutor", title: "Bilingual AI Study Coach", sub: "Grounded EN + मराठी doubts & quizzes", icon: Sparkles },
  { href: "/docs", title: "Platform Documentation", sub: "Architecture, syllabus & user workflows", icon: FileText },
  { href: "/contact", title: "Contact & Student Support", sub: "Help desk, corrections & guidance", icon: ShieldCheck },
];

export function PublicHeaderNav({
  activeNav = "home",
  initialUser = null,
}: {
  activeNav?: string;
  initialUser?: ClientUser | null;
}) {
  const storeUser = useAppStore((s) => s.user);
  const effectiveUser = initialUser ?? storeUser;
  const isAuthed = Boolean(effectiveUser);
  const canSeeAyushi = Boolean(effectiveUser && hasAyushiModuleAccess(effectiveUser));
  const canSeeMpsc = !effectiveUser || hasMpscModuleAccess(effectiveUser);
  const visibleExamLinks = EXAM_LINKS.filter((item) =>
    item.href === "/ayushi-aim" ? canSeeAyushi : canSeeMpsc
  );
  const [openMenu, setOpenMenu] = useState<DropdownKey>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpenMenu(null);
        setMobileOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const navBtnClass = (isActive: boolean) =>
    `inline-flex items-center gap-1 px-2 xl:px-3 py-2 rounded-xl text-[12px] xl:text-[13px] font-semibold whitespace-nowrap transition-colors ${
      isActive
        ? "bg-[#fdf2f4] text-[#7a0d27] font-bold"
        : "text-[#3b2329] hover:bg-[#faf6f2] hover:text-[#7a0d27]"
    }`;

  return (
    <>
    <header className="bg-white/95 backdrop-blur-md border-b border-[#eadcdf] sticky top-0 z-40 shadow-2xs">
      <div
        ref={navRef}
        className="max-w-7xl mx-auto px-2.5 sm:px-4 lg:px-5 xl:px-6 h-16 sm:h-[72px] flex items-center justify-between gap-2 lg:gap-2 xl:gap-3"
      >
        {/* Left: Mobile Trigger + Brand */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            className="lg:hidden p-1.5 sm:p-2 rounded-xl border border-[#eadcdf] bg-[#faf6f2] text-[#7a0d27] hover:bg-[#fdf2f4]"
          >
            <Menu className="w-5 h-5" />
          </button>
          <Link href="/" className="flex items-center shrink-0 overflow-hidden">
            <BrandLogo variant="compact" className="!h-9 min-[360px]:!h-10 sm:!h-12 lg:!h-11 xl:!h-[56px] w-auto" />
          </Link>
        </div>

        {/* Center: Clean Non-Wrapping Desktop Navigation with Real Dropdowns */}
        <nav className="hidden lg:flex items-center gap-0.5 xl:gap-1 min-w-0">
          <Link href="/" className={navBtnClass(activeNav === "home")}>
            Home
          </Link>

          {/* Exams Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === "exams" ? null : "exams"))}
              aria-expanded={openMenu === "exams"}
              className={navBtnClass(activeNav === "exams" || openMenu === "exams")}
            >
              <span>Exams</span>
              <ChevronDown
                className={`w-3.5 h-3.5 opacity-75 transition-transform ${
                  openMenu === "exams" ? "rotate-180" : ""
                }`}
              />
            </button>
            {openMenu === "exams" && (
              <div className="absolute left-0 mt-2 w-80 max-w-[calc(100vw-1.5rem)] rounded-2xl bg-white border border-[#eadcdf] shadow-xl p-2 z-50 space-y-1">
                {visibleExamLinks.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={toAuthGateHref(item.href, isAuthed)}
                      onClick={() => setOpenMenu(null)}
                      className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-[#fdf2f4] transition group"
                    >
                      <span className="w-8 h-8 rounded-lg bg-[#faf6f2] border border-[#eadcdf] text-[#7a0d27] flex items-center justify-center shrink-0 group-hover:bg-white">
                        <Icon className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#1f1216] group-hover:text-[#7a0d27]">
                          {item.title}
                        </div>
                        <div className="text-[11px] text-[#6e5a60] leading-snug mt-0.5">
                          {item.sub}
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {/* Subjects Mega Dropdown (MPSC permitted / public) */}
          {canSeeMpsc && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === "subjects" ? null : "subjects"))}
              aria-expanded={openMenu === "subjects"}
              className={navBtnClass(activeNav === "subjects" || openMenu === "subjects")}
            >
              <span>Subjects</span>
              <ChevronDown
                className={`w-3.5 h-3.5 opacity-75 transition-transform ${
                  openMenu === "subjects" ? "rotate-180" : ""
                }`}
              />
            </button>
            {openMenu === "subjects" && (
              <div className="absolute left-0 mt-2 w-[420px] max-w-[92vw] rounded-2xl bg-white border border-[#eadcdf] shadow-xl p-3 z-50 space-y-2.5">
                <div className="flex items-center justify-between px-1">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#7a0d27]">
                    All 11 MPSC Prelims &amp; Mains Modules
                  </span>
                  <Link
                    href={toAuthGateHref(effectiveUser ? "/exam-guide" : "/exams", isAuthed)}
                    onClick={() => setOpenMenu(null)}
                    className="text-[11px] font-bold text-[#7a0d27] hover:underline"
                  >
                    11-Subject Hub →
                  </Link>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {SUBJECT_LINKS.map((sub) => (
                    <Link
                      key={sub.href}
                      href={toAuthGateHref(sub.href, isAuthed)}
                      onClick={() => setOpenMenu(null)}
                      className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border border-transparent hover:border-[#eadcdf] hover:bg-[#fdf2f4] text-xs font-semibold text-[#2b171c] hover:text-[#7a0d27] transition"
                    >
                      <span className="truncate">{sub.title}</span>
                      <span className="text-[10px] font-bold text-[#6e5a60] bg-[#faf6f2] px-1.5 py-0.5 rounded shrink-0">
                        {sub.chapters}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
          )}

          {canSeeMpsc && (
            <>
              <Link
                href={toAuthGateHref("/tests", isAuthed)}
                className={navBtnClass(activeNav === "tests")}
              >
                Mock Tests
              </Link>

              <Link
                href={toAuthGateHref(effectiveUser ? "/my-plan" : "/onboarding", isAuthed)}
                className={navBtnClass(activeNav === "plan")}
              >
                Study Plan
              </Link>
            </>
          )}

          {canSeeAyushi && (
            <Link
              href="/ayushi-aim"
              className={navBtnClass(false)}
            >
              Ayushi Aim
            </Link>
          )}

          {/* Resources Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === "resources" ? null : "resources"))}
              aria-expanded={openMenu === "resources"}
              className={navBtnClass(activeNav === "resources" || openMenu === "resources")}
            >
              <span>Resources</span>
              <ChevronDown
                className={`w-3.5 h-3.5 opacity-75 transition-transform ${
                  openMenu === "resources" ? "rotate-180" : ""
                }`}
              />
            </button>
            {openMenu === "resources" && (
              <div className="absolute right-0 mt-2 w-72 max-w-[calc(100vw-1rem)] rounded-2xl bg-white border border-[#eadcdf] shadow-xl p-2 z-50 space-y-1">
                {RESOURCE_LINKS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={toAuthGateHref(item.href, isAuthed)}
                      onClick={() => setOpenMenu(null)}
                      className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-[#fdf2f4] transition group"
                    >
                      <span className="w-8 h-8 rounded-lg bg-[#faf6f2] border border-[#eadcdf] text-[#7a0d27] flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#1f1216] group-hover:text-[#7a0d27]">
                          {item.title}
                        </div>
                        <div className="text-[11px] text-[#6e5a60] leading-snug mt-0.5">
                          {item.sub}
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          <Link
            href={toAuthGateHref("/pricing", isAuthed)}
            className={navBtnClass(activeNav === "pricing")}
          >
            Pricing
          </Link>
        </nav>

        {/* Right: Language Dropdown, Search, Account/Auth */}
        <PublicHeaderAccount initialUser={initialUser} />
      </div>
    </header>

      {/* Route Breadcrumb for effortless return to Home ("/") on all non-home public pages */}
      <SiteBreadcrumb variant="bar" />

      {/* Mobile Full Slide-Over Navigation Drawer (Rendered outside backdrop-blur header so fixed inset-0 covers full viewport) */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[70] lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#2b060f]/55 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-80 max-w-[88vw] bg-white text-[#1f1216] flex flex-col z-10 shadow-2xl h-full max-h-[100dvh]">
            <div className="h-16 sm:h-[70px] px-4 border-b border-[#eadcdf] flex items-center justify-between shrink-0">
              <Link href="/" onClick={() => setMobileOpen(false)}>
                <BrandLogo variant="compact" className="!h-10 sm:!h-12 w-auto" />
              </Link>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close mobile menu"
                className="p-2 rounded-xl border border-[#eadcdf] text-[#7a0d27]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-5">
              <div className="space-y-1">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#6e5a60] px-2">
                  Explore Platform
                </div>
                {[
                  { href: "/", label: "Home", icon: Award, show: true },
                  { href: "/ayushi-aim", label: "Ayushi Aim Tracker", icon: Sparkles, show: canSeeAyushi },
                  { href: "/exams", label: "MPSC Exams & Pattern", icon: GraduationCap, show: canSeeMpsc },
                  { href: "/tests", label: "Mock Tests & Practice", icon: BookOpen, show: canSeeMpsc },
                  { href: initialUser ? "/my-plan" : "/onboarding", label: "24h Study Plan Builder", icon: CalendarDays, show: canSeeMpsc },
                  { href: "/pyq", label: "PYQ Archive", icon: Archive, show: canSeeMpsc },
                  { href: "/ai-tutor", label: "AI Study Coach", icon: Sparkles, show: canSeeMpsc },
                  { href: "/pricing", label: "Subscription Plans", icon: Award, show: canSeeMpsc },
                  { href: "/docs", label: "Platform Docs", icon: FileText, show: true },
                  { href: "/contact", label: "Contact & Support", icon: ShieldCheck, show: true },
                ].filter((l) => l.show).map((link) => {
                  const Icon = link.icon;
                  return (
                    <Link
                      key={link.href}
                      href={toAuthGateHref(link.href, isAuthed)}
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-semibold text-[#2b171c] hover:bg-[#fdf2f4] hover:text-[#7a0d27]"
                    >
                      <Icon className="w-4 h-4 text-[#7a0d27] shrink-0" />
                      <span className="truncate">{link.label}</span>
                    </Link>
                  );
                })}
              </div>

              {canSeeMpsc && (
              <div className="space-y-2 border-t border-[#f0e4e7] pt-4">
                <div className="flex items-center justify-between px-2">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#6e5a60]">
                    Subject Modules
                  </span>
                  <Link
                    href={toAuthGateHref(effectiveUser ? "/exam-guide" : "/exams", isAuthed)}
                    onClick={() => setMobileOpen(false)}
                    className="text-[11px] font-bold text-[#7a0d27] hover:underline"
                  >
                    All 11 →
                  </Link>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {SUBJECT_LINKS.map((sub) => (
                    <Link
                      key={sub.href}
                      href={toAuthGateHref(sub.href, isAuthed)}
                      onClick={() => setMobileOpen(false)}
                      className="px-2.5 py-2 rounded-xl bg-[#faf6f2] border border-[#eadcdf] text-[11px] font-bold text-[#3b2329] hover:text-[#7a0d27] truncate"
                    >
                      {sub.title}
                    </Link>
                  ))}
                </div>
              </div>
              )}

              <div className="space-y-2 border-t border-[#f0e4e7] pt-4">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#6e5a60] px-1">
                  Language &amp; Translator
                </div>
                <LanguageSwitcher />
              </div>
            </div>

            <div className="p-3.5 border-t border-[#eadcdf] bg-[#faf6f2] shrink-0">
              {initialUser ? (
                <div className="flex items-center justify-between gap-2">
                  <Link
                    href={initialUser.role !== "student" ? "/admin" : "/dashboard"}
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 py-2.5 px-3 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white text-xs font-bold text-center"
                  >
                    {initialUser.role !== "student" ? "Open Admin Console" : "Open Dashboard"}
                  </Link>
                  <Link
                    href="/settings"
                    onClick={() => setMobileOpen(false)}
                    className="py-2.5 px-3 rounded-xl border border-[#cda3ae] bg-white text-[#7a0d27] text-xs font-bold"
                  >
                    Settings
                  </Link>
                </div>
              ) : (
                <Link
                  href="/auth"
                  onClick={() => setMobileOpen(false)}
                  className="block w-full py-2.5 px-4 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white text-xs font-bold text-center"
                >
                  Sign In / Create Free Account →
                </Link>
              )}
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
