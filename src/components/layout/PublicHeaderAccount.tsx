"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Search,
  Settings,
  Shield,
} from "lucide-react";
import { useAppStore, type ClientUser } from "@/stores/app-store";
import { normalizePlanCode } from "@/lib/permissions/entitlements";
import { toAuthGateHref } from "@/lib/auth/redirect-gate";
import { LanguageSwitcher } from "@/components/i18n/SoftwareTranslator";

function getInitials(name?: string | null): string {
  const parts = (name || "U").trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
  }
  return (parts[0]?.slice(0, 2) || "U").toUpperCase();
}

export function PublicHeaderAccount({
  initialUser = null,
}: {
  initialUser?: ClientUser | null;
}) {
  const router = useRouter();
  const {
    user: storeUser,
    setUser,
    setLang,
    setActivePlan,
    setUnreadNotifications,
  } = useAppStore();
  const [authResolved, setAuthResolved] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initialUser && !useAppStore.getState().user) {
      setUser(initialUser);
      useAppStore.getState().markMeSynced();
    }
  }, [initialUser, setUser]);

  useEffect(() => {
    let active = true;
    let lastCheckedAt = 0;

    async function refreshMe(force = false) {
      const now = Date.now();
      const storeState = useAppStore.getState();
      if (!force && storeState.user && now - storeState.lastMeSyncedAt < 15_000) {
        await Promise.resolve();
        if (active) setAuthResolved(true);
        return;
      }
      if (!force && now - lastCheckedAt < 2500) return;
      lastCheckedAt = now;
      try {
        const res = await fetch("/api/users/me", { cache: "no-store" });
        if (!active) return;
        if (!res.ok) {
          setUser(null);
          setActivePlan(null);
          setUnreadNotifications(0);
          setAuthResolved(true);
          return;
        }
        const data = await res.json();
        if (!active) return;
        setUser(data.user ?? null);
        useAppStore.getState().markMeSynced();
        if (data.user?.preferredLanguage) {
          setLang(data.user.preferredLanguage, { persistUser: false });
        }
        setActivePlan(data.activePlan ?? null);
        setUnreadNotifications(data.unreadNotifications || 0);
        setAuthResolved(true);
      } catch {
        if (active) setAuthResolved(true);
      }
    }

    function handleSync() {
      if (document.visibilityState === "hidden") return;
      if (Date.now() - lastCheckedAt < 5000) return;
      void refreshMe(true);
    }
    function handleForceSync() {
      void refreshMe(true);
    }

    void refreshMe(false);
    window.addEventListener("focus", handleSync);
    document.addEventListener("visibilitychange", handleSync);
    window.addEventListener("mpsc-user-updated", handleForceSync);
    return () => {
      active = false;
      window.removeEventListener("focus", handleSync);
      document.removeEventListener("visibilitychange", handleSync);
      window.removeEventListener("mpsc-user-updated", handleForceSync);
    };
  }, [setUser, setLang, setActivePlan, setUnreadNotifications]);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    if (menuOpen) {
      document.addEventListener("mousedown", handleOutsideClick);
    }
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [menuOpen]);

  async function handleLogout() {
    setMenuOpen(false);
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setActivePlan(null);
    setUnreadNotifications(0);
    setAuthResolved(true);
    router.refresh();
  }

  const displayUser = authResolved ? storeUser : storeUser ?? initialUser;
  const isStaff = displayUser ? displayUser.role !== "student" : false;
  const normalizedPlanLabel = displayUser
    ? normalizePlanCode(displayUser.planCode).replace("_", " ")
    : "";
  const planLabel = displayUser
    ? isStaff
      ? displayUser.role.replace("_", " ").toUpperCase()
      : normalizedPlanLabel
    : "";
  const workspaceHref = isStaff
    ? "/admin"
    : displayUser && displayUser.onboardingCompleted === false
    ? "/onboarding"
    : "/dashboard";

  return (
    <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
      <LanguageSwitcher variant="dropdown" />
      <Link
        href={toAuthGateHref("/exams", Boolean(displayUser))}
        aria-label="Search Exams & Syllabus"
        className="hidden xl:inline-flex items-center justify-center w-9 h-9 rounded-xl border border-[#eadcdf] bg-[#faf6f2] text-[#4b2d35] hover:bg-[#fdf2f4] hover:text-[#7a0d27] transition"
      >
        <Search className="w-4 h-4" />
      </Link>

      {displayUser ? (
        <>
          <Link
            href={workspaceHref}
            className="hidden md:inline-flex items-center gap-1.5 bg-[#7a0d27] hover:bg-[#5e091e] text-white text-xs font-bold px-2.5 xl:px-3.5 py-1.5 xl:py-2 rounded-xl shadow-sm transition-colors whitespace-nowrap"
          >
            {isStaff ? (
              <Shield className="w-3.5 h-3.5 text-[#e5b339]" />
            ) : (
              <LayoutDashboard className="w-3.5 h-3.5 text-[#e5b339]" />
            )}
            <span>{isStaff ? "Admin Panel" : "Dashboard"}</span>
          </Link>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-expanded={menuOpen}
              aria-label="Account profile menu"
              className="flex items-center gap-1.5 sm:gap-2 pl-1 pr-2 sm:pl-1.5 sm:pr-2.5 py-1 rounded-full border border-[#d8b8c0] bg-[#fdf2f4] hover:border-[#7a0d27] transition-colors"
            >
              <span className="w-7 h-7 rounded-full bg-[#7a0d27] border border-[#e5b339] text-[#fff6df] text-[11px] font-extrabold flex items-center justify-center shrink-0">
                {getInitials(displayUser.fullName)}
              </span>
              <span className="hidden sm:flex lg:hidden xl:flex flex-col items-start text-left leading-tight">
                <span className="text-xs font-bold text-[#1f1216] max-w-[115px] truncate">
                  {displayUser.fullName}
                </span>
                <span className="text-[10px] font-extrabold text-[#7a0d27] tracking-wide">
                  {planLabel} {isStaff ? "" : "PLAN"}
                </span>
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-[#6e5a60]" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-64 max-w-[calc(100vw-1.5rem)] rounded-2xl bg-white border border-[#eadcdf] shadow-xl p-2 z-50">
                <div className="px-3 py-2.5 rounded-xl bg-[#faf6f2] border border-[#f0e4e7] mb-1.5">
                  <div className="text-xs font-bold text-[#1f1216] truncate">
                    {displayUser.fullName}
                  </div>
                  <div className="text-[11px] text-[#6e5a60] truncate">{displayUser.email}</div>
                  <span className="inline-block mt-1.5 px-2 py-0.5 rounded-full bg-[#7a0d27] text-[#e5b339] text-[10px] font-extrabold uppercase tracking-wider">
                    {isStaff ? `${planLabel} • ${normalizedPlanLabel} PLAN` : `${planLabel} Plan`}
                  </span>
                </div>

                <Link
                  href={workspaceHref}
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#2b171c] hover:bg-[#fdf2f4] hover:text-[#7a0d27]"
                >
                  <LayoutDashboard className="w-4 h-4 text-[#7a0d27]" />
                  {isStaff ? "Admin Console" : "Student Dashboard"}
                </Link>

                {isStaff && (
                  <Link
                    href="/dashboard"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#2b171c] hover:bg-[#fdf2f4] hover:text-[#7a0d27]"
                  >
                    <LayoutDashboard className="w-4 h-4 text-[#7a0d27]" />
                    Student View (/dashboard)
                  </Link>
                )}

                <Link
                  href="/settings"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#2b171c] hover:bg-[#fdf2f4] hover:text-[#7a0d27]"
                >
                  <Settings className="w-4 h-4 text-[#7a0d27]" />
                  My Profile &amp; Settings
                </Link>

                {!isStaff && (
                  <Link
                    href="/subscription"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#2b171c] hover:bg-[#fdf2f4] hover:text-[#7a0d27]"
                  >
                    <CreditCard className="w-4 h-4 text-[#7a0d27]" />
                    My Plan ({planLabel})
                  </Link>
                )}

                <div className="border-t border-[#f0e4e7] mt-1.5 pt-1.5">
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-700 hover:bg-rose-50"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      ) : (
        <Link
          href="/auth"
          className="bg-[#7a0d27] hover:bg-[#5e091e] text-white text-xs sm:text-sm font-semibold px-3 sm:px-5 py-1.5 sm:py-2 rounded-lg shadow-sm transition-colors whitespace-nowrap"
        >
          <span className="sm:hidden">Sign In</span>
          <span className="hidden sm:inline">Sign In / Get Started</span>
        </Link>
      )}
    </div>
  );
}
