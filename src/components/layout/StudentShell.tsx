"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  CalendarDays,
  BookOpen,
  Clock,
  RotateCcw,
  CheckSquare,
  FileSpreadsheet,
  Archive,
  Newspaper,
  Sparkles,
  BarChart3,
  Bookmark,
  FileText,
  CreditCard,
  Settings,
  Bell,
  LogOut,
  Menu,
  X,
  PenTool,
  ShieldCheck,
  Languages,
  LifeBuoy,
  WifiOff,
  RefreshCw,
  GraduationCap,
  Landmark,
  Globe2,
  IndianRupee,
  Atom,
  Leaf,
  ScrollText,
  Scale,
  Calculator,
  ChevronDown,
  ChevronRight,
  History,
  ListChecks,
  AlertTriangle,
  SlidersHorizontal,
  Lock,
  PieChart,
} from "lucide-react";
import { useAppStore } from "@/stores/app-store";
import { cn } from "@/lib/utils/format";
import { flushOfflineQueue, getOfflineQueue } from "@/lib/offline/sync";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { FreeChatbotWidget } from "@/components/chat/FreeChatbotWidget";
import { LanguageSwitcher } from "@/components/i18n/SoftwareTranslator";
import { SiteBreadcrumb } from "@/components/layout/SiteBreadcrumb";
import {
  getRequiredPlanForRoute,
  hasAyushiModuleAccess,
  hasMpscModuleAccess,
  isRouteAllowedForPlan,
  normalizePlanCode,
} from "@/lib/permissions/entitlements";
import type { NotificationItem } from "@/types/domain";

const NAV_SECTIONS = [
  {
    id: "workspace",
    titleEn: "Daily Study Flow",
    titleHi: "दैनिक अध्ययन प्रवाह",
    titleMr: "दैनंदिन अभ्यास प्रवाह",
    items: [
      { href: "/ayushi-aim", label: "Ayushi Aim Tracker", labelHi: "आयुषी एम ट्रैकर", labelMr: "आयुषी एम ट्रॅकर", icon: Sparkles },
      { href: "/dashboard", label: "Overview", labelHi: "ओवरव्यू", labelMr: "डॅशबोर्ड", icon: LayoutDashboard },
      { href: "/today", label: "Today's Study", labelHi: "आज का अध्ययन", labelMr: "आजचा अभ्यास", icon: ListChecks },
      { href: "/my-plan", label: "My Study Plan", labelHi: "मेरी अध्ययन योजना", labelMr: "अभ्यास योजना", icon: CalendarDays },
      { href: "/weightage", label: "Weightage & PYQ (10-Yr)", labelHi: "विषय-वार वेटेज (PYQ)", labelMr: "विषयवार भारांश (PYQ)", icon: PieChart },
      { href: "/calendar", label: "Timer & Calendar", labelHi: "टाइमर और कैलेंडर", labelMr: "टायमर व वेळापत्रक", icon: Clock },
      { href: "/timesheet", label: "Daily Timesheet", labelHi: "दैनिक टाइमशीट", labelMr: "दैनंदिन वेळापत्रक नोंद", icon: History },
      { href: "/study-history", label: "Study History (Excel)", labelHi: "अध्ययन इतिहास (एक्सेल)", labelMr: "अभ्यास इतिहास (एक्सेल)", icon: FileSpreadsheet },
    ],
  },
  {
    id: "practice",
    titleEn: "Learn & Practice",
    titleHi: "सीखें और अभ्यास करें",
    titleMr: "अध्ययन व सराव",
    items: [
      { href: "/learning", label: "Learning Centre", labelHi: "लर्निंग सेंटर", labelMr: "अध्ययन केंद्र", icon: BookOpen },
      { href: "/syllabus", label: "Syllabus Explorer", labelHi: "पाठ्यक्रम एक्सप्लोरर", labelMr: "अभ्यासक्रम", icon: GraduationCap },
      { href: "/revision", label: "Revision Centre", labelHi: "रिवीजन सेंटर", labelMr: "उजळणी केंद्र", icon: RotateCcw },
      { href: "/practice", label: "Practice MCQs", labelHi: "अभ्यास प्रश्न", labelMr: "सराव प्रश्न", icon: CheckSquare },
      { href: "/tests", label: "Mock Tests", labelHi: "मॉक टेस्ट", labelMr: "सराव परीक्षा", icon: FileSpreadsheet },
      { href: "/pyq", label: "PYQ Archive", labelHi: "पिछले प्रश्नपत्र", labelMr: "मागील प्रश्नपत्रिका", icon: Archive },
      { href: "/mains", label: "Mains Writing", labelHi: "मुख्य परीक्षा लेखन", labelMr: "मुख्य लेखन", icon: PenTool },
    ],
  },
  {
    id: "subjects",
    titleEn: "11 MPSC Subjects",
    titleHi: "11 MPSC विषय",
    titleMr: "११ विषय मॉड्यूल्स",
    collapsible: true,
    items: [
      { href: "/exam-guide", label: "11-Subject Exam Guide", labelHi: "11-विषय परीक्षा गाइड", labelMr: "११ विषय मार्गदर्शक", icon: GraduationCap },
      { href: "/polity", label: "Polity & RTI/RTS", labelHi: "राजव्यवस्था और RTI/RTS", labelMr: "राज्यघटना", icon: Scale },
      { href: "/history", label: "History & MH Reformers", labelHi: "इतिहास", labelMr: "इतिहास", icon: Landmark },
      { href: "/geography", label: "Geography & MH", labelHi: "भूगोल", labelMr: "भूगोल", icon: Globe2 },
      { href: "/economy", label: "Economy + STI", labelHi: "अर्थव्यवस्था + STI", labelMr: "अर्थशास्त्र", icon: IndianRupee },
      { href: "/science", label: "Science & Tech", labelHi: "विज्ञान और तकनीक", labelMr: "सामान्य विज्ञान", icon: Atom },
      { href: "/environment", label: "Environment", labelHi: "पर्यावरण", labelMr: "पर्यावरण", icon: Leaf },
      { href: "/aptitude", label: "Maths & Reasoning", labelHi: "गणित और तर्कशक्ति", labelMr: "गणित व बुद्धिमत्ता", icon: Calculator },
      { href: "/current-affairs", label: "Current Affairs", labelHi: "करंट अफेयर्स", labelMr: "चालू घडामोडी", icon: Newspaper },
      { href: "/english", label: "English Grammar", labelHi: "अंग्रेज़ी व्याकरण", labelMr: "इंग्रजी व्याकरण", icon: Languages },
      { href: "/marathi", label: "Marathi Grammar", labelHi: "मराठी व्याकरण", labelMr: "मराठी व्याकरण", icon: ScrollText },
    ],
  },
  {
    id: "account",
    titleEn: "Analytics, AI & Account",
    titleHi: "प्रदर्शन, AI और खाता",
    titleMr: "प्रगती, AI व खाते",
    items: [
      { href: "/performance", label: "My Performance", labelHi: "मेरा प्रदर्शन", labelMr: "माझी प्रगती", icon: BarChart3 },
      { href: "/mistakes", label: "Mistake Notebook", labelHi: "गलती नोटबुक", labelMr: "चूक नोंदवही", icon: AlertTriangle },
      { href: "/ai-tutor", label: "AI Study Coach", labelHi: "AI स्टडी कोच", labelMr: "AI अभ्यास मार्गदर्शक", icon: Sparkles },
      { href: "/bookmarks", label: "Bookmarks", labelHi: "बुकमार्क", labelMr: "बुकमार्क्स", icon: Bookmark },
      { href: "/notes", label: "Personal Notes", labelHi: "व्यक्तिगत नोट्स", labelMr: "वैयक्तिक टिपणे", icon: FileText },
      { href: "/settings/study", label: "24h Routine & Prefs", labelHi: "रूटीन और प्राथमिकताएं", labelMr: "वेळापत्रक व प्राधान्ये", icon: SlidersHorizontal },
      { href: "/subscription", label: "My Plan & Billing", labelHi: "सदस्यता योजना", labelMr: "सदस्यत्व", icon: CreditCard },
      { href: "/support", label: "Support & Feedback", labelHi: "सहायता और सुझाव", labelMr: "मदत व अभिप्राय", icon: LifeBuoy },
      { href: "/settings", label: "Account Settings", labelHi: "सेटिंग्स", labelMr: "सेटिंग्ज", icon: Settings },
    ],
  },
];

const PLAN_UPGRADE_DETAILS: Record<
  "STARTER" | "AI_COACH" | "PRO",
  { name: string; price: string; summary: string }
> = {
  STARTER: {
    name: "Starter",
    price: "₹99/month",
    summary: "Unlocks full adaptive planner, timer & calendar, spaced repetition (1/3/7/15/30/60d), and 100 daily MCQs.",
  },
  AI_COACH: {
    name: "AI Coach",
    price: "₹199/month",
    summary: "Unlocks everything in Starter plus the Bilingual AI Tutor, AI Quiz & Flashcard Generators, and AI Memory.",
  },
  PRO: {
    name: "Pro",
    price: "₹299/month",
    summary: "Unlocks all unlimited Prelims & Mains mock tests, complete PYQ archive, Explainable Readiness, and Mains Evaluation.",
  },
};

const SUBJECT_PATHS = [
  "/exam-guide",
  "/polity",
  "/history",
  "/geography",
  "/economy",
  "/science",
  "/environment",
  "/aptitude",
  "/current-affairs",
  "/english",
  "/marathi",
];

export function StudentShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    user,
    activePlan,
    lang,
    setUser,
    setLang,
    setActivePlan,
    unreadNotifications,
    setUnreadNotifications,
  } = useAppStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [subjectsExpanded, setSubjectsExpanded] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [authChecked, setAuthChecked] = useState(() => Boolean(user));
  const [isOnline, setIsOnline] = useState(true);
  const [pendingSyncCount, setPendingSyncCount] = useState(0);
  const [timerBadge, setTimerBadge] = useState<{ running: boolean; seconds: number; title: string } | null>(null);

  useEffect(() => {
    function computeTimerBadge() {
      try {
        const raw = window.localStorage.getItem("mpsc_architect_focus_timer_v1");
        if (!raw) {
          setTimerBadge(null);
          return;
        }
        const st = JSON.parse(raw) as {
          running?: boolean;
          accumulatedSec?: number;
          startedAtMs?: number | null;
          title?: string;
        };
        const acc = Number(st.accumulatedSec || 0);
        const liveSec =
          st.running && st.startedAtMs
            ? acc + Math.max(0, Math.floor((Date.now() - st.startedAtMs) / 1000))
            : acc;
        if (!st.running && liveSec === 0) {
          setTimerBadge(null);
          return;
        }
        setTimerBadge({
          running: Boolean(st.running),
          seconds: liveSec,
          title: st.title || "Focus Session",
        });
      } catch {
        setTimerBadge(null);
      }
    }

    Promise.resolve().then(() => {
      computeTimerBadge();
      setIsOnline(typeof navigator !== "undefined" ? navigator.onLine : true);
      setPendingSyncCount(getOfflineQueue().length);
    });

    const interval = window.setInterval(computeTimerBadge, 1000);
    window.addEventListener("storage", computeTimerBadge);
    window.addEventListener("mpsc_timer_sync", computeTimerBadge);

    async function handleOnline() {
      setIsOnline(true);
      const res = await flushOfflineQueue();
      setPendingSyncCount(res.remaining);
    }
    function handleOffline() {
      setIsOnline(false);
    }
    function handleQueueUpdate() {
      setPendingSyncCount(getOfflineQueue().length);
    }

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    window.addEventListener("mpsc-offline-queue-updated", handleQueueUpdate);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("storage", computeTimerBadge);
      window.removeEventListener("mpsc_timer_sync", computeTimerBadge);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("mpsc-offline-queue-updated", handleQueueUpdate);
    };
  }, []);

  useEffect(() => {
    let active = true;
    let lastCheckedAt = useAppStore.getState().lastMeSyncedAt;

    async function loadMe(force = false) {
      const now = Date.now();
      const storeState = useAppStore.getState();
      if (!force && storeState.user && now - storeState.lastMeSyncedAt < 15_000) {
        if (active) setAuthChecked(true);
        return;
      }
      if (!force && now - lastCheckedAt < 2500) return;
      lastCheckedAt = now;
      const res = await fetch("/api/users/me", { cache: "no-store" });
      if (res.status === 401) {
        setUser(null);
        setActivePlan(null);
        setUnreadNotifications(0);
        router.replace(pathname ? `/auth?next=${encodeURIComponent(pathname)}` : "/auth");
        return;
      }
      if (res.ok) {
        const data = await res.json();
        if (!active) return;
        setUser(data.user);
        useAppStore.getState().markMeSynced();
        if (data.user?.preferredLanguage) {
          setLang(data.user.preferredLanguage, { persistUser: false });
        }
        setActivePlan(data.activePlan ?? null);
        setUnreadNotifications(data.unreadNotifications ?? 0);
        if (
          data.user?.role === "student" &&
          !hasMpscModuleAccess(data.user) &&
          hasAyushiModuleAccess(data.user)
        ) {
          router.replace("/ayushi-aim");
          return;
        }
        if (
          data.user?.role === "student" &&
          data.onboardingCompleted === false &&
          pathname === "/dashboard"
        ) {
          router.replace("/onboarding");
          return;
        }
      }
      if (active) setAuthChecked(true);
    }

    function handleSyncTrigger() {
      if (document.visibilityState === "hidden") return;
      if (Date.now() - lastCheckedAt < 5000) return;
      void loadMe(true);
    }
    function handleForceSync() {
      void loadMe(true);
    }

    // Use cached store session immediately across navigations; refresh quietly when stale
    void loadMe(false);
    window.addEventListener("focus", handleSyncTrigger);
    document.addEventListener("visibilitychange", handleSyncTrigger);
    window.addEventListener("mpsc-user-updated", handleForceSync);
    return () => {
      active = false;
      window.removeEventListener("focus", handleSyncTrigger);
      document.removeEventListener("visibilitychange", handleSyncTrigger);
      window.removeEventListener("mpsc-user-updated", handleForceSync);
    };
  }, [pathname, router, setActivePlan, setLang, setUnreadNotifications, setUser]);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    }
    if (notifOpen) {
      document.addEventListener("mousedown", handleOutsideClick);
    }
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [notifOpen]);

  async function toggleNotif() {
    const next = !notifOpen;
    setNotifOpen(next);
    if (next) {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications || []);
        if (typeof data.unreadCount === "number") {
          setUnreadNotifications(data.unreadCount);
        }
      }
    }
  }

  async function markNotificationRead(notificationId: string) {
    setNotifications((prev) =>
      prev.map((n) => (n.id === notificationId ? { ...n, read: true } : n))
    );
    const nextUnread = Math.max(0, unreadNotifications - 1);
    setUnreadNotifications(nextUnread);
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notificationId }),
    }).catch(() => undefined);
  }

  async function markAllRead() {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAllRead: true }),
    });
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnreadNotifications(0);
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setActivePlan(null);
    setUnreadNotifications(0);
    router.push("/auth");
    router.refresh();
  }

  if (!authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#faf6f2]">
        <div className="text-center space-y-2">
          <div className="w-9 h-9 border-4 border-[#7a0d27] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm text-[#5a464c] font-medium">Loading MyPrepMaster workspace...</p>
        </div>
      </div>
    );
  }

  if (user && user.role === "student" && !hasMpscModuleAccess(user) && hasAyushiModuleAccess(user)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#faf6f2] p-4">
        <div className="max-w-md w-full rounded-2xl bg-white border border-[#eadcdf] p-6 text-center space-y-3 shadow-sm">
          <h1 className="text-lg font-extrabold text-[#1f1216]">Ayushi Aim Only Account</h1>
          <p className="text-xs text-[#634f55]">
            Your account is configured for Ayushi Aim study tracking only. Contact an administrator if you also need MPSC workspace access.
          </p>
          <Link
            href="/ayushi-aim"
            className="inline-flex items-center justify-center bg-[#7a0d27] hover:bg-[#5e091e] text-white font-bold px-4 py-2.5 rounded-xl text-xs"
          >
            Go to Ayushi Aim →
          </Link>
        </div>
      </div>
    );
  }

  const visibleSections = NAV_SECTIONS.map((sec) => ({
    ...sec,
    items: sec.items.filter(
      (item) => item.href !== "/ayushi-aim" || Boolean(user && hasAyushiModuleAccess(user))
    ),
  }));
  const routeAllowed = user ? isRouteAllowedForPlan(user, pathname) : true;
  const requiredPlan = getRequiredPlanForRoute(pathname);
  const normalizedRequiredPlan = normalizePlanCode(requiredPlan);
  const requiredUpgradeInfo =
    normalizedRequiredPlan !== "FREE" ? PLAN_UPGRADE_DETAILS[normalizedRequiredPlan] : null;
  const currentPlanLabel = activePlan?.name || normalizePlanCode(user?.planCode).replace("_", " ");
  const isSubjectRoute = SUBJECT_PATHS.some((p) => pathname.startsWith(p));
  const showSubjects = subjectsExpanded || isSubjectRoute;
  const activeNavItem = visibleSections
    .flatMap((s) => s.items)
    .find((item) => pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href)));

  return (
    <div className="min-h-screen flex bg-[#faf6f2] text-[#1f1216] overflow-x-clip">
      {/* Desktop Sidebar — fixed to viewport so scrolling right pane keeps sidebar anchored full-height */}
      <aside className="hidden lg:flex lg:fixed lg:inset-y-0 lg:left-0 lg:w-64 lg:z-30 lg:flex-col bg-gradient-to-b from-[#4a0717] via-[#400513] to-[#2e030d] text-[#f9eef1] shadow-xl">
        <div className="h-[70px] px-4 py-2.5 flex items-center justify-center border-b border-[#630c21]/80">
          <Link href="/" className="w-full flex justify-center" title="Go to Public Home Page">
            <BrandLogo variant="light-card" />
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-4">
          {visibleSections.map((section) => {
            const isCollapsible = Boolean(section.collapsible);
            const open = !isCollapsible || showSubjects;
            return (
              <div key={section.id} className="space-y-1">
                {isCollapsible ? (
                  <button
                    type="button"
                    onClick={() => setSubjectsExpanded((prev) => !prev)}
                    className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[#380410]/70 border border-[#681026]/70 text-[10px] font-extrabold uppercase tracking-wider text-[#e5b339] hover:text-white transition"
                  >
                    <span>
                      {lang === "MR"
                        ? section.titleMr
                        : lang === "HI"
                        ? section.titleHi
                        : section.titleEn}{" "}
                      (11)
                    </span>
                    {open ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                  </button>
                ) : (
                  <div className="px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#e5b339]/90">
                    {lang === "MR"
                      ? section.titleMr
                      : lang === "HI"
                      ? section.titleHi
                      : section.titleEn}
                  </div>
                )}

                {open && (
                  <div className="space-y-0.5">
                    {section.items.map((item) => {
                      const Icon = item.icon;
                      const isActive =
                        pathname === item.href ||
                        (item.href !== "/dashboard" && pathname.startsWith(item.href));
                      const itemAllowed = user ? isRouteAllowedForPlan(user, item.href) : true;
                      const itemMinPlan = normalizePlanCode(getRequiredPlanForRoute(item.href));
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          className={cn(
                            "flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-[13px] font-medium transition-all",
                            isActive
                              ? "bg-[#7a0d27] text-white font-semibold border-l-4 border-[#e5b339] shadow-xs"
                              : itemAllowed
                              ? "text-[#ebd4da] hover:bg-[#620c21]/80 hover:text-white"
                              : "text-[#cfa9b3] hover:bg-[#620c21]/60 hover:text-white"
                          )}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <Icon className="w-4 h-4 shrink-0" />
                            <span className="truncate">
                              {lang === "MR"
                                ? item.labelMr
                                : lang === "HI"
                                ? item.labelHi
                                : item.label}
                            </span>
                          </span>
                          {!itemAllowed && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#360410] border border-[#70162b] text-[9px] font-bold uppercase text-[#e5b339] shrink-0">
                              <Lock className="w-2.5 h-2.5" />
                              {itemMinPlan === "AI_COACH" ? "AI" : itemMinPlan}
                            </span>
                          )}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}

          {user && user.role !== "student" && (
            <Link
              href="/admin"
              className="mt-3 flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium bg-amber-500/15 text-amber-300 hover:bg-amber-500/25 border border-amber-500/30"
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Admin Console</span>
            </Link>
          )}
        </nav>

        <div className="p-3 border-t border-[#630c21]">
          <div className="px-3 py-2 rounded-lg bg-[#3a0512] mb-2">
            <div className="text-xs font-semibold text-white truncate">{user?.fullName}</div>
            <div className="text-[11px] text-[#e7ccd2] flex items-center justify-between mt-0.5">
              <span>{currentPlanLabel} Plan</span>
              <Link href="/subscription" className="text-[#e5b339] hover:underline font-semibold">
                Details
              </Link>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[#ebd4da] hover:bg-[#620c21] hover:text-white"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[70] lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#2b060f]/60"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] h-full max-h-[100dvh] bg-[#4a0717] text-white flex flex-col z-10 shadow-2xl">
            <div className="h-16 px-4 flex items-center justify-between border-b border-[#630c21] shrink-0">
              <Link href="/" onClick={() => setMobileOpen(false)} className="inline-flex" title="Go to Home Page">
                <BrandLogo variant="light-card" className="!px-2 !py-0.5" />
              </Link>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close menu"
                className="p-2 rounded-xl hover:bg-[#620c21]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-3">
              {visibleSections.map((section) => {
                const isCollapsible = Boolean(section.collapsible);
                const open = !isCollapsible || showSubjects;
                return (
                  <div key={section.id} className="space-y-1">
                    {isCollapsible ? (
                      <button
                        type="button"
                        onClick={() => setSubjectsExpanded((prev) => !prev)}
                        className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[#380410]/70 border border-[#681026]/70 text-[10px] font-extrabold uppercase tracking-wider text-[#e5b339] hover:text-white transition"
                      >
                        <span>
                          {lang === "MR"
                            ? section.titleMr
                            : lang === "HI"
                            ? section.titleHi
                            : section.titleEn}{" "}
                          (11)
                        </span>
                        {open ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                      </button>
                    ) : (
                      <div className="px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#e5b339]">
                        {lang === "MR"
                          ? section.titleMr
                          : lang === "HI"
                          ? section.titleHi
                          : section.titleEn}
                      </div>
                    )}
                    {open &&
                      section.items.map((item) => {
                        const Icon = item.icon;
                        const isActive =
                          pathname === item.href ||
                          (item.href !== "/dashboard" && pathname.startsWith(item.href));
                        const itemAllowed = user ? isRouteAllowedForPlan(user, item.href) : true;
                        const itemMinPlan = normalizePlanCode(getRequiredPlanForRoute(item.href));
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setMobileOpen(false)}
                            className={cn(
                              "flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm font-medium",
                              isActive
                                ? "bg-[#7a0d27] text-white border-l-4 border-[#e5b339]"
                                : itemAllowed
                                ? "text-[#ebd4da] hover:bg-[#620c21]"
                                : "text-[#cfa9b3] hover:bg-[#620c21]/70"
                            )}
                          >
                            <span className="flex items-center gap-3 min-w-0">
                              <Icon className="w-4 h-4 shrink-0" />
                              <span className="truncate">
                                {lang === "MR"
                                  ? item.labelMr
                                  : lang === "HI"
                                  ? item.labelHi
                                  : item.label}
                              </span>
                            </span>
                            {!itemAllowed && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#360410] border border-[#70162b] text-[9px] font-bold uppercase text-[#e5b339] shrink-0">
                                <Lock className="w-2.5 h-2.5" />
                                {itemMinPlan === "AI_COACH" ? "AI" : itemMinPlan}
                              </span>
                            )}
                          </Link>
                        );
                      })}
                  </div>
                );
              })}

              {user && user.role !== "student" && (
                <Link
                  href="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="mt-2 flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium bg-amber-500/15 text-amber-300 hover:bg-amber-500/25 border border-amber-500/30"
                >
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>Admin Console</span>
                </Link>
              )}
            </nav>
            <div className="p-3 border-t border-[#630c21] space-y-2 shrink-0">
              <div className="px-3 py-2 rounded-xl bg-[#3a0512]">
                <div className="text-xs font-semibold text-white truncate">{user?.fullName}</div>
                <div className="text-[11px] text-[#e7ccd2] flex items-center justify-between mt-0.5">
                  <span>{currentPlanLabel} Plan</span>
                  <Link href="/subscription" onClick={() => setMobileOpen(false)} className="text-[#e5b339] hover:underline font-semibold">
                    Details
                  </Link>
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-[#ebd4da] hover:bg-[#620c21] hover:text-white"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64 overflow-x-clip">
        <header className="h-16 bg-white/95 backdrop-blur-md border-b border-[#eadcdf] px-2.5 sm:px-5 lg:px-6 flex items-center justify-between gap-1.5 sm:gap-2 sticky top-0 z-30">
          <div className="flex items-center gap-2 min-w-0 flex-1 overflow-hidden">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 sm:p-2 rounded-xl border border-[#eadcdf] bg-[#faf6f2] text-[#7a0d27] shrink-0"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-1.5 sm:gap-2 text-xs text-[#6e5a60] min-w-0 overflow-hidden">
              <span className="px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg bg-[#fdf2f4] border border-[#e7c5ce] text-[#7a0d27] text-[10px] sm:text-xs font-extrabold shrink-0 whitespace-nowrap">
                {currentPlanLabel}
              </span>
              {activeNavItem && (
                <>
                  <span className="hidden sm:inline text-[#d2bcc2] shrink-0">/</span>
                  <span className="font-bold text-[#1f1216] truncate text-xs">
                    {lang === "MR"
                      ? activeNavItem.labelMr
                      : lang === "HI"
                      ? activeNavItem.labelHi
                      : activeNavItem.label}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {pathname !== "/today" && (
              <Link
                href="/today"
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white text-xs font-bold whitespace-nowrap transition shadow-xs"
              >
                <ListChecks className="w-3.5 h-3.5 text-[#e5b339]" />
                <span>Today&apos;s Study</span>
              </Link>
            )}

            {/* Global Shared Study Timer Pill */}
            {timerBadge && (
              <Link
                href="/calendar"
                title={`Active Study Timer: ${timerBadge.title}`}
                className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-mono font-bold transition ${
                  timerBadge.running
                    ? "bg-emerald-50 border-emerald-300 text-emerald-800 animate-pulse"
                    : "bg-[#faf6f2] border-[#eadcdf] text-[#7a0d27]"
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>
                  {String(Math.floor(timerBadge.seconds / 60)).padStart(2, "0")}:
                  {String(timerBadge.seconds % 60).padStart(2, "0")}
                </span>
                <span className="hidden xl:inline max-w-[110px] truncate font-sans font-semibold">
                  • {timerBadge.title}
                </span>
              </Link>
            )}

            {/* Sleek Dropdown Language + Translator Switcher */}
            <LanguageSwitcher variant="dropdown" />

            {/* Notification Bell */}
            <div className="relative" ref={notifRef}>
              <button
                onClick={toggleNotif}
                className="relative p-2 rounded-xl border border-[#eadcdf] hover:bg-[#fdf2f4] text-[#7a0d27] transition"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadNotifications > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#7a0d27] text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadNotifications}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-[min(20rem,calc(100vw-1.5rem))] bg-white rounded-2xl shadow-xl border border-[#eadcdf] z-40 overflow-hidden">
                  <div className="px-4 py-2.5 border-b border-[#f1e5e8] flex items-center justify-between">
                    <span className="text-xs font-bold text-[#1f1216]">Notifications</span>
                    <button
                      onClick={markAllRead}
                      className="text-xs text-[#7a0d27] hover:underline font-semibold"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-[#f5ebee]">
                    {notifications.length === 0 ? (
                      <div className="p-5 text-xs text-[#6e5a60] text-center">
                        No notifications yet.
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <Link
                          key={n.id}
                          href={n.href || "/dashboard"}
                          onClick={() => {
                            if (!n.read) markNotificationRead(n.id);
                            setNotifOpen(false);
                          }}
                          className={cn(
                            "block px-4 py-3 hover:bg-[#faf6f2]",
                            !n.read && "bg-[#fdf2f4]/60"
                          )}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[#1f1216]">{n.title}</span>
                            {!n.read && <span className="w-2 h-2 rounded-full bg-[#7a0d27] shrink-0" />}
                          </div>
                          <div className="text-[11px] text-[#6e5a60] mt-0.5">{n.message}</div>
                        </Link>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {(!isOnline || pendingSyncCount > 0) && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 lg:px-8 py-2 flex items-center justify-between text-xs text-amber-900">
            <div className="flex items-center gap-2 font-medium">
              <WifiOff className="w-3.5 h-3.5 text-amber-700" />
              {!isOnline
                ? "Offline mode active — viewing cached study shell. Changes will queue safely."
                : `${pendingSyncCount} offline update(s) pending sync.`}
            </div>
            {isOnline && pendingSyncCount > 0 && (
              <button
                onClick={async () => {
                  const res = await flushOfflineQueue();
                  setPendingSyncCount(res.remaining);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-amber-700 text-white font-semibold"
              >
                <RefreshCw className="w-3 h-3" /> Sync Now
              </button>
            )}
          </div>
        )}

        <main className="flex-1 p-3 min-[360px]:p-4 lg:p-6 xl:p-8 pb-24 lg:pb-8 max-w-7xl w-full mx-auto min-w-0 overflow-x-clip">
          <SiteBreadcrumb className="mb-4" />
          {routeAllowed ? (
            children
          ) : (
            <div className="max-w-lg mx-auto my-12 bg-white rounded-2xl border border-[#eadcdf] p-8 text-center space-y-4 shadow-sm">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold">
                <Lock className="w-3.5 h-3.5" />
                Active Plan: {currentPlanLabel}
              </div>
              <h1 className="text-xl font-bold text-[#1f1216]">
                Upgrade to {requiredUpgradeInfo?.name || requiredPlan.replace("_", " ")} to Unlock This Feature
              </h1>
              <p className="text-xs text-[#6e5a60] leading-relaxed">
                Your account is currently on the <b>{currentPlanLabel}</b> plan. This module requires{" "}
                <b>
                  {requiredUpgradeInfo
                    ? `${requiredUpgradeInfo.name} (${requiredUpgradeInfo.price})`
                    : requiredPlan.replace("_", " ")}
                </b>
                .{requiredUpgradeInfo ? ` ${requiredUpgradeInfo.summary}` : ""}
              </p>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <Link
                  href={`/subscription?upgrade=${normalizedRequiredPlan}&billing=MONTHLY&checkout=1`}
                  className="px-4 py-2.5 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white text-xs font-bold"
                >
                  Upgrade to {requiredUpgradeInfo?.name || requiredPlan.replace("_", " ")}
                  {requiredUpgradeInfo ? ` (${requiredUpgradeInfo.price})` : ""} →
                </Link>
                <Link
                  href="/pricing"
                  className="px-4 py-2.5 rounded-xl border border-[#e3cfd4] text-[#4b232d] text-xs font-semibold hover:bg-[#faf6f2]"
                >
                  Compare All Plans
                </Link>
                <Link
                  href="/dashboard"
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-50"
                >
                  Back to Dashboard
                </Link>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Mobile Bottom Quick-Navigation Bar */}
      <nav
        aria-label="Mobile quick workspace navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#eadcdf] px-1.5 sm:px-2 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] grid grid-cols-5 gap-1 shadow-lg"
      >
        {[
          { href: "/dashboard", label: "Home", icon: LayoutDashboard },
          { href: "/today", label: "Today", icon: ListChecks },
          { href: "/practice", label: "Practice", icon: CheckSquare },
          user && isRouteAllowedForPlan(user, "/ai-tutor")
            ? { href: "/ai-tutor", label: "AI Coach", icon: Sparkles }
            : { href: "/my-plan", label: "My Plan", icon: CalendarDays },
        ].map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center py-1 rounded-xl text-[10px] font-bold transition ${
                active ? "bg-[#fdf2f4] text-[#7a0d27]" : "text-[#6e5a60] hover:text-[#7a0d27]"
              }`}
            >
              <Icon className="w-4 h-4 mb-0.5" />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="flex flex-col items-center justify-center py-1 rounded-xl text-[10px] font-bold text-[#6e5a60] hover:text-[#7a0d27]"
        >
          <Menu className="w-4 h-4 mb-0.5" />
          <span>Menu</span>
        </button>
      </nav>

      {pathname !== "/dashboard" && (
        <FreeChatbotWidget
          surface="dashboard"
          initialLang={lang}
          userName={user?.fullName}
        />
      )}
    </div>
  );
}
