"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  Clock,
  FileSpreadsheet,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Pause,
  Play,
  ShieldCheck,
  Sparkles,
  Square,
  X,
} from "lucide-react";
import { LanguageSwitcher } from "@/components/i18n/SoftwareTranslator";
import { SiteBreadcrumb } from "@/components/layout/SiteBreadcrumb";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { hasAyushiModuleAccess, hasMpscModuleAccess } from "@/lib/permissions/entitlements";
import { cn } from "@/lib/utils/format";
import { formatElapsedHms, getIstClockParts } from "@/lib/utils/ist-time";
import { useAppStore } from "@/stores/app-store";
import type { AyushiStudyRecord, AyushiStudySessionLog } from "@/types/domain";

export interface AyushiActiveTimerState {
  log: AyushiStudySessionLog;
  record: AyushiStudyRecord;
  elapsedSeconds: number;
}

const AYUSHI_NAV_ITEMS = [
  { href: "/ayushi-aim", label: "Dashboard", labelMr: "डॅशबोर्ड", icon: LayoutDashboard },
  { href: "/ayushi-aim/timesheet", label: "Daily Timesheet", labelMr: "दैनंदिन टाइमशीट", icon: FileSpreadsheet },
  { href: "/ayushi-aim/syllabus", label: "Exam & Syllabus", labelMr: "परीक्षा व अभ्यासक्रम", icon: BookOpen },
  { href: "/ayushi-aim/history", label: "Study History", labelMr: "अभ्यास इतिहास", icon: History },
  { href: "/ayushi-aim/analytics", label: "Analytics", labelMr: "विश्लेषण", icon: BarChart3 },
];

export function AyushiAimShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, lang, setUser, setLang, setActivePlan } = useAppStore();
  const [authChecked, setAuthChecked] = useState(() => Boolean(user));
  const [mobileOpen, setMobileOpen] = useState(false);
  const [istClock, setIstClock] = useState(() => getIstClockParts());
  const [activeTimer, setActiveTimer] = useState<AyushiActiveTimerState | null>(null);
  const [liveSec, setLiveSec] = useState(0);
  const [busyAction, setBusyAction] = useState(false);

  const loadActiveTimer = useCallback(async () => {
    try {
      const res = await fetch("/api/ayushi-aim/timer", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setActiveTimer(data.activeTimer ?? null);
      setLiveSec(data.activeTimer?.elapsedSeconds ?? 0);
    } catch {
      // Non-fatal
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/users/me", { cache: "no-store" })
      .then((res) => {
        if (res.status === 401) {
          router.replace(`/auth?next=${encodeURIComponent(pathname || "/ayushi-aim")}`);
          return null;
        }
        return res.ok ? res.json() : null;
      })
      .then((data) => {
        if (!active) return;
        if (!data?.user) {
          setAuthChecked(true);
          return;
        }
        setUser(data.user);
        setActivePlan(data.activePlan ?? null);
        if (data.user.preferredLanguage) {
          setLang(data.user.preferredLanguage, { persistUser: false });
        }
        setAuthChecked(true);
      })
      .catch(() => setAuthChecked(true));

    return () => {
      active = false;
    };
  }, [pathname, router, setActivePlan, setLang, setUser]);

  useEffect(() => {
    if (!user || !hasAyushiModuleAccess(user)) return;
    Promise.resolve().then(() => {
      loadActiveTimer();
    });
    const onSync = () => {
      loadActiveTimer();
    };
    window.addEventListener("ayushi_timer_sync", onSync);
    return () => {
      window.removeEventListener("ayushi_timer_sync", onSync);
    };
  }, [loadActiveTimer, user]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setIstClock(getIstClockParts());
      setLiveSec((prev) => {
        if (!activeTimer || activeTimer.log.status !== "RUNNING") return prev;
        const base = activeTimer.log.accumulatedSeconds || 0;
        const resumedMs = activeTimer.log.lastResumedAt
          ? Date.parse(activeTimer.log.lastResumedAt)
          : Date.now();
        return base + Math.max(0, Math.floor((Date.now() - resumedMs) / 1000));
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeTimer]);

  async function handleQuickTimer(action: "pause" | "resume" | "stop") {
    if (!activeTimer || busyAction) return;
    setBusyAction(true);
    try {
      const res = await fetch("/api/ayushi-aim/timer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, recordId: activeTimer.record.id }),
      });
      if (res.ok) {
        await loadActiveTimer();
        window.dispatchEvent(new Event("ayushi_timer_sync"));
      }
    } finally {
      setBusyAction(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    setUser(null);
    setActivePlan(null);
    router.push("/auth");
  }

  if (!authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#faf6f2]">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-4 border-[#7a0d27] border-t-transparent rounded-full animate-spin mx-auto" />
          <div className="text-sm font-semibold text-[#5a464c]">Loading Ayushi Aim Workspace...</div>
        </div>
      </div>
    );
  }

  if (user && !hasAyushiModuleAccess(user)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#faf6f2] p-4">
        <div className="max-w-md w-full rounded-2xl bg-white border border-[#eadcdf] p-6 text-center space-y-3 shadow-sm">
          <div className="w-11 h-11 rounded-full bg-[#fdf2f4] border border-[#ebd0d6] flex items-center justify-center mx-auto text-[#7a0d27]">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <h1 className="text-lg font-extrabold text-[#1f1216]">Ayushi Aim Access Restricted</h1>
          <p className="text-xs sm:text-sm text-[#634f55]">
            Only accounts approved by an administrator can view and use the Ayushi Aim Study Tracking Module.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
            <Link
              href="/dashboard"
              className="bg-[#7a0d27] hover:bg-[#5e091e] text-white font-bold px-4 py-2 rounded-xl text-xs"
            >
              Return to MPSC Dashboard →
            </Link>
            <Link
              href="/"
              className="border border-[#dcc3c8] hover:bg-[#faf6f2] text-[#523d43] font-bold px-4 py-2 rounded-xl text-xs"
            >
              Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const navBody = (isMobile: boolean) => (
    <>
      <div className="px-4 py-3.5 border-b border-[#5b0a1e] flex items-center justify-between gap-2">
        <div className="space-y-1.5">
          <Link
            href="/"
            onClick={() => isMobile && setMobileOpen(false)}
            className="inline-flex"
            title="Home"
          >
            <BrandLogo variant="light-card" />
          </Link>
          <div className="flex items-center gap-1.5 px-1">
            <Sparkles className="w-3.5 h-3.5 text-[#e5b339]" />
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#e5b339]">
              AYUSHI AIM
            </span>
          </div>
        </div>
        {isMobile && (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation menu"
            className="p-1.5 rounded-lg hover:bg-[#57091c] text-white"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      <nav className="flex-1 p-3 space-y-1.5 overflow-y-auto">
        {AYUSHI_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => isMobile && setMobileOpen(false)}
              className={cn(
                "flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all",
                isActive
                  ? "bg-[#e5b339] text-[#2b1016] shadow-sm font-bold"
                  : "text-[#f8e7eb] hover:bg-[#5b0a1e]"
              )}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{lang === "MR" ? item.labelMr : item.label}</span>
            </Link>
          );
        })}

        {((user && hasMpscModuleAccess(user)) || (user && user.role !== "student")) && (
        <div className="pt-4 mt-4 border-t border-[#5b0a1e] space-y-1">
          <div className="px-3 text-[10px] font-bold uppercase tracking-wider text-[#e5b339]/80">
            MyPrepMaster Platform
          </div>
          {hasMpscModuleAccess(user) && (
            <Link
              href="/dashboard"
              onClick={() => isMobile && setMobileOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#f5dce1] hover:bg-[#5b0a1e]"
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>MPSC Command Centre</span>
            </Link>
          )}
          {user.role !== "student" && (
            <Link
              href="/admin/ayushi-aim"
              onClick={() => isMobile && setMobileOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#e5b339] hover:bg-[#5b0a1e]"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Admin Syllabus CMS</span>
            </Link>
          )}
        </div>
        )}
      </nav>

      <div className="p-3 border-t border-[#5b0a1e] space-y-2">
        {user && (
          <div className="px-2 py-1.5 rounded-xl bg-[#5e091e] text-xs">
            <div className="font-bold text-white truncate">{user.fullName}</div>
            <div className="text-[11px] text-[#f1ced7] truncate">{user.email}</div>
          </div>
        )}
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-[#5b0a1e] hover:bg-[#490616] text-xs font-semibold text-[#ffe8ee] transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen flex bg-[#faf6f2] text-[#1f1216]">
      {/* Desktop Sticky Maroon Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:sticky lg:top-0 lg:h-screen bg-[#7a0d27] text-white shrink-0 shadow-lg">
        {navBody(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-2xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-[#7a0d27] text-white flex flex-col h-full shadow-2xl">
            {navBody(true)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col pb-20 lg:pb-0">
        {/* Top Utility & Live Timer Bar */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-[#eadcdf] px-3 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open Ayushi Aim Menu"
              className="lg:hidden p-2 rounded-xl bg-[#fdf2f4] border border-[#ebd1d7] text-[#7a0d27]"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="px-2 py-0.5 rounded-full bg-[#7a0d27] text-[#e5b339] text-[10px] font-extrabold uppercase tracking-wider">
                  AYUSHI AIM
                </span>
                <span className="hidden sm:inline text-xs font-semibold text-[#5a464c] truncate">
                  NORCET • CHO • RRB • CRPF • ESIC Study Tracker
                </span>
              </div>
              <div className="mt-0.5">
                <SiteBreadcrumb pathname={pathname || "/ayushi-aim"} />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Live IST Clock */}
            <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#faf6f2] border border-[#eadcdf] text-xs font-semibold text-[#523d43]">
              <Clock className="w-3.5 h-3.5 text-[#7a0d27]" />
              <span>{istClock.time12h} IST</span>
            </div>

            {/* Active / Paused Timer Pill persisted across refreshes */}
            {activeTimer && (
              <div
                className={cn(
                  "flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-bold shadow-2xs",
                  activeTimer.log.status === "RUNNING"
                    ? "bg-emerald-50 border-emerald-300 text-emerald-900"
                    : "bg-amber-50 border-amber-300 text-amber-900"
                )}
              >
                <span
                  className={cn(
                    "w-2 h-2 rounded-full",
                    activeTimer.log.status === "RUNNING" ? "bg-emerald-500 animate-pulse" : "bg-amber-500"
                  )}
                />
                <span className="font-mono text-sm">{formatElapsedHms(liveSec)}</span>
                <span className="hidden sm:inline max-w-[140px] truncate text-[11px] font-semibold">
                  {activeTimer.record.topicName}
                </span>
                {activeTimer.log.status === "RUNNING" ? (
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() => handleQuickTimer("pause")}
                    className="p-1 rounded-lg bg-white border border-emerald-200 hover:bg-emerald-100 text-emerald-800"
                    title="Pause timer"
                  >
                    <Pause className="w-3 h-3" />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() => handleQuickTimer("resume")}
                    className="p-1 rounded-lg bg-white border border-amber-200 hover:bg-amber-100 text-amber-800"
                    title="Resume timer"
                  >
                    <Play className="w-3 h-3" />
                  </button>
                )}
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() => handleQuickTimer("stop")}
                  className="p-1 rounded-lg bg-[#7a0d27] hover:bg-[#5e091e] text-white"
                  title="Stop and save session"
                >
                  <Square className="w-3 h-3 fill-white" />
                </button>
              </div>
            )}

            <LanguageSwitcher />
          </div>
        </header>

        <main className="flex-1 p-3 sm:p-6 max-w-7xl w-full mx-auto space-y-5">{children}</main>
      </div>

      {/* Mobile Bottom 5-Tab Bar */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-[#eadcdf] grid grid-cols-5 px-1 py-1.5 shadow-[0_-4px_16px_rgba(31,18,22,0.08)]">
        {AYUSHI_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 py-1 rounded-xl text-[10px] font-bold transition-colors",
                isActive ? "text-[#7a0d27] bg-[#fdf2f4]" : "text-[#6e5a60]"
              )}
            >
              <Icon className={cn("w-4 h-4", isActive && "text-[#7a0d27]")} />
              <span className="truncate max-w-[66px]">{item.label.split(" ")[0]}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
