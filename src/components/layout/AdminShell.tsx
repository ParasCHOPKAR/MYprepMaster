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
} from "lucide-react";
import { cn } from "@/lib/utils/format";
import { BrandLogo } from "@/components/ui/BrandLogo";
import type { ClientUser } from "@/stores/app-store";

const ADMIN_NAV = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/users", label: "Users & Registrations", icon: Users },
  { href: "/admin/subscriptions", label: "Plans & Payments", icon: CreditCard },
  { href: "/admin/analytics", label: "Product & AI Analytics", icon: BarChart3 },
  { href: "/admin/syllabus", label: "Exams, Syllabus & CMS", icon: BookOpen },
  { href: "/admin/questions", label: "Questions, Tests & PYQ", icon: FileQuestion },
  { href: "/admin/ai-review", label: "AI Content Review", icon: Sparkles },
  { href: "/admin/current-affairs", label: "Current Affairs", icon: Newspaper },
  { href: "/admin/support", label: "Support Queue", icon: LifeBuoy },
  { href: "/admin/audit-logs", label: "Audit Logs", icon: ScrollText },
  { href: "/admin/settings", label: "Platform Settings", icon: Settings },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<ClientUser | null>(null);
  const [ready, setReady] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/users/me", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) {
          router.replace("/auth");
          return;
        }
        const data = await res.json();
        if (data.user?.role === "student") {
          router.replace("/dashboard");
          return;
        }
        if (active) {
          setUser(data.user);
          setReady(true);
        }
      })
      .catch(() => router.replace("/auth"));
    return () => {
      active = false;
    };
  }, [router]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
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
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {ADMIN_NAV.map((item) => {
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
                "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                active
                  ? "bg-[#7a0d27] text-white border-l-4 border-[#e5b339]"
                  : "text-[#e9cfd5] hover:bg-[#57091c] hover:text-white"
              )}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="p-3 border-t border-[#5b0a1e] space-y-1.5">
        <Link
          href="/dashboard"
          onClick={() => isMobile && setMobileOpen(false)}
          className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[#e9cfd5] hover:bg-[#57091c]"
        >
          <ArrowLeft className="w-4 h-4" />
          Switch to Student View
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[#e9cfd5] hover:bg-[#57091c]"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen flex bg-[#faf6f2] text-[#1f1216] overflow-x-hidden">
      <aside className="hidden lg:flex lg:w-64 bg-[#3b0512] text-[#f4e6ea] flex-col shrink-0">
        {navContent(false)}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/55"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#3b0512] text-[#f4e6ea] flex flex-col z-10">
            {navContent(true)}
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-[#eadcdf] px-4 sm:px-6 flex items-center justify-between gap-3 sticky top-0 z-30">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open admin menu"
              className="lg:hidden p-2 rounded-lg border border-[#eadcdf] text-[#7a0d27]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm font-bold text-[#1f1216] truncate">
              MyPrepMaster Administration &amp; Operations Control
            </div>
          </div>
          <div className="text-xs text-slate-500 truncate">
            Signed in as <span className="font-semibold text-slate-900">{user?.email}</span>
          </div>
        </header>
        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto min-w-0">
          {children}
        </main>
      </div>
    </div>
  );
}
