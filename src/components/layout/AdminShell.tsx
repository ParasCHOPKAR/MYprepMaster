"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  BookOpen,
  FileQuestion,
  Sparkles,
  Newspaper,
  CreditCard,
  ScrollText,
  Settings,
  LogOut,
  ArrowLeft,
  BarChart3,
  LifeBuoy,
  Menu,
  X,
  Eye,
} from "lucide-react";
import { cn } from "@/lib/utils/format";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { SiteBreadcrumb } from "@/components/layout/SiteBreadcrumb";
import { useAppStore } from "@/stores/app-store";

const ADMIN_SECTIONS = [
  {
    title: "Command & Insights",
    items: [
      { href: "/admin", label: "Executive Overview", icon: LayoutDashboard },
      { href: "/admin/analytics", label: "Product & AI Analytics", icon: BarChart3 },
    ],
  },
  {
    title: "Users & Revenue",
    items: [
      { href: "/admin/users", label: "Users & Registrations", icon: Users },
      { href: "/admin/student-dashboard", label: "Student Dashboard View", icon: Eye },
      { href: "/admin/subscriptions", label: "Plans & Razorpay", icon: CreditCard },
      { href: "/admin/support", label: "Support Queue", icon: LifeBuoy },
    ],
  },
  {
    title: "Curriculum & AI",
    items: [
      { href: "/admin/syllabus", label: "Exams & Syllabus CMS", icon: BookOpen },
      { href: "/admin/ayushi-aim", label: "Ayushi Aim Syllabus", icon: Sparkles },
      { href: "/admin/questions", label: "Questions, Tests & PYQ", icon: FileQuestion },
      { href: "/admin/ai-review", label: "AI Content Review", icon: Sparkles },
      { href: "/admin/current-affairs", label: "Current Affairs", icon: Newspaper },
    ],
  },
  {
    title: "Governance",
    items: [
      { href: "/admin/audit-logs", label: "Audit Logs", icon: ScrollText },
      { href: "/admin/settings", label: "Platform Settings", icon: Settings },
    ],
  },
];

const FLAT_ADMIN_ITEMS = ADMIN_SECTIONS.flatMap((s) => s.items);

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user: storeUser, setUser: setStoreUser } = useAppStore();
  const user = storeUser && storeUser.role !== "student" ? storeUser : null;
  const [ready, setReady] = useState(() => Boolean(storeUser && storeUser.role !== "student"));
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    let active = true;
    const storeState = useAppStore.getState();
    if (
      storeState.user &&
      storeState.user.role !== "student" &&
      Date.now() - storeState.lastMeSyncedAt < 15_000
    ) {
      return;
    }
    fetch("/api/users/me", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) {
          setStoreUser(null);
          router.replace(pathname ? `/auth?next=${encodeURIComponent(pathname)}` : "/auth");
          return;
        }
        const data = await res.json();
        if (data.user?.role === "student") {
          setStoreUser(data.user);
          router.replace("/dashboard");
          return;
        }
        if (active) {
          setStoreUser(data.user);
          useAppStore.getState().markMeSynced();
          setReady(true);
        }
      })
      .catch(() => router.replace(pathname ? `/auth?next=${encodeURIComponent(pathname)}` : "/auth"));
    return () => {
      active = false;
    };
  }, [pathname, router, setStoreUser]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setStoreUser(null);
    router.push("/auth");
  }

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#faf6f2]">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-4 border-[#7a0d27] border-t-transparent rounded-full animate-spin mx-auto" />
          <div className="text-sm text-[#5a464c] font-medium">
            Verifying Admin RBAC permissions...
          </div>
        </div>
      </div>
    );
  }

  const navContent = (isMobile: boolean) => (
    <>
      <div className="px-4 py-3 border-b border-[#5b0a1e] flex items-center justify-between gap-2">
        <div className="space-y-1">
          <Link
            href="/"
            onClick={() => isMobile && setMobileOpen(false)}
            className="inline-flex"
            title="Go to Home Page"
          >
            <BrandLogo variant="light-card" />
          </Link>
          <div className="text-[11px] text-[#e5b339] font-semibold uppercase tracking-wider px-1">
            {user?.role.replace("_", " ")}
          </div>
        </div>
        {isMobile && (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close admin menu"
            className="p-1.5 rounded-lg hover:bg-[#57091c]"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>
      <nav className="flex-1 p-3 space-y-4 overflow-y-auto">
        {ADMIN_SECTIONS.map((sec) => (
          <div key={sec.title} className="space-y-1">
            <div className="px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#e5b339]/90">
              {sec.title}
            </div>
            {sec.items.map((item) => {
              const Icon = item.icon;
              const active =
                pathname === item.href ||
                (item.href !== "/admin" && pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => isMobile && setMobileOpen(false)}
                  className={cn(
                    "flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium transition-all",
                    active
                      ? "bg-[#7a0d27] text-white font-semibold border-l-4 border-[#e5b339] shadow-xs"
                      : "text-[#e9cfd5] hover:bg-[#57091c] hover:text-white"
                  )}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
      <div className="p-3 border-t border-[#5b0a1e] space-y-1.5 shrink-0">
        {isMobile && (
          <Link
            href="/"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-[#e5b339] hover:bg-[#57091c]"
          >
            <ArrowLeft className="w-4 h-4" />
            Public Home Site
          </Link>
        )}
        <Link
          href="/dashboard"
          onClick={() => isMobile && setMobileOpen(false)}
          className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-[#e9cfd5] hover:bg-[#57091c]"
        >
          <ArrowLeft className="w-4 h-4" />
          Student Workspace
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-[#e9cfd5] hover:bg-[#57091c]"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </>
  );

  const activeAdminItem = FLAT_ADMIN_ITEMS.find(
    (item) => pathname === item.href || (item.href !== "/admin" && pathname.startsWith(item.href))
  );

  return (
    <div className="min-h-screen flex bg-[#faf6f2] text-[#1f1216] overflow-x-clip">
      <aside className="hidden lg:flex lg:fixed lg:inset-y-0 lg:left-0 lg:w-64 lg:z-30 bg-gradient-to-b from-[#3b0512] to-[#27030b] text-[#f4e6ea] flex-col shadow-xl">
        {navContent(false)}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-[70] lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] h-full max-h-[100dvh] bg-[#3b0512] text-[#f4e6ea] flex flex-col z-10 shadow-2xl">
            {navContent(true)}
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0 lg:pl-64 overflow-x-clip">
        <header className="h-16 bg-white/95 backdrop-blur-md border-b border-[#eadcdf] px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-3 sticky top-0 z-30">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1 overflow-hidden">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open admin menu"
              className="lg:hidden p-1.5 sm:p-2 rounded-xl border border-[#eadcdf] bg-[#faf6f2] text-[#7a0d27] shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              MongoDB Live
            </span>
            <div className="text-xs sm:text-sm font-extrabold text-[#1f1216] truncate">
              {activeAdminItem?.label || "Admin Control Centre"}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0 text-xs">
            <Link
              href="/"
              className="hidden md:inline-flex px-2.5 py-1.5 rounded-lg border border-[#eadcdf] bg-[#faf6f2] hover:bg-[#fdf2f4] font-semibold text-[#7a0d27]"
            >
              Public Site
            </Link>
            <span className="sm:hidden px-2 py-1 rounded-lg bg-[#fdf2f4] border border-[#e7c5ce] text-[10px] font-extrabold text-[#7a0d27] uppercase">
              {user?.role.replace("_", " ")}
            </span>
            <div className="hidden sm:block px-2.5 py-1 rounded-xl bg-[#fdf2f4] border border-[#e7c5ce] text-[#4b232d] truncate max-w-[200px]">
              <span className="font-bold text-[#7a0d27]">{user?.email}</span>
            </div>
          </div>
        </header>
        <main className="flex-1 p-3 min-[360px]:p-4 sm:p-6 max-w-7xl w-full mx-auto min-w-0 overflow-x-hidden">
          <SiteBreadcrumb className="mb-4" />
          {children}
        </main>
      </div>
    </div>
  );
}
