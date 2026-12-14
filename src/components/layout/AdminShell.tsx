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
} from "lucide-react";
import { cn } from "@/lib/utils/format";
import { BrandLogo } from "@/components/ui/BrandLogo";
import type { ClientUser } from "@/stores/app-store";

const ADMIN_NAV = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/analytics", label: "Product & AI Analytics", icon: BarChart3 },
  { href: "/admin/users", label: "Students & Roles", icon: Users },
  { href: "/admin/syllabus", label: "Exams, Syllabus & CMS", icon: BookOpen },
  { href: "/admin/questions", label: "Questions, Tests & PYQ", icon: FileQuestion },
  { href: "/admin/ai-review", label: "AI Content Review", icon: Sparkles },
  { href: "/admin/current-affairs", label: "Current Affairs", icon: Newspaper },
  { href: "/admin/subscriptions", label: "Plans & Payments", icon: CreditCard },
  { href: "/admin/support", label: "Support Queue", icon: LifeBuoy },
  { href: "/admin/audit-logs", label: "Audit Logs", icon: ScrollText },
  { href: "/admin/settings", label: "Platform Settings", icon: Settings },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<ClientUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/users/me")
      .then(async (res) => {
        if (!res.ok) {
          router.replace("/login");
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
      .catch(() => router.replace("/login"));
    return () => {
      active = false;
    };
  }, [router]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  }

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100">
        <div className="text-sm text-slate-600 font-medium">Verifying Admin RBAC permissions...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-[#faf6f2] text-[#1f1216]">
      <aside className="w-64 bg-[#3b0512] text-[#f4e6ea] flex flex-col shrink-0">
        <div className="px-4 py-3 border-b border-[#5b0a1e] space-y-1.5">
          <Link href="/" className="inline-flex" title="Go to Home Page">
            <BrandLogo variant="light-card" />
          </Link>
          <div className="text-[11px] text-[#e5b339] font-semibold uppercase tracking-wider px-1">
            {user?.role.replace("_", " ")}
          </div>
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
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[#e9cfd5] hover:bg-[#57091c]"
          >
            <ArrowLeft className="w-4 h-4" />
            Switch to Student View
          </Link>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[#e9cfd5] hover:bg-[#57091c]"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-[#eadcdf] px-6 flex items-center justify-between">
          <div className="text-sm font-semibold text-[#1f1216]">
            MyPrepMaster Administration &amp; CMS Console
          </div>
          <div className="text-xs text-slate-500">
            Signed in as <span className="font-semibold text-slate-900">{user?.email}</span>
          </div>
        </header>
        <main className="flex-1 p-6 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
