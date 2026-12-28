"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, Home } from "lucide-react";
import { buildBreadcrumbTrail, pickBreadcrumbLabel } from "@/lib/utils/breadcrumbs";
import { cn } from "@/lib/utils/format";
import { useAppStore } from "@/stores/app-store";

interface SiteBreadcrumbProps {
  /** Optional explicit pathname (for server components or testing); defaults to usePathname(). */
  pathname?: string;
  /** Visual container style: floating cream card inside <main> or slim sub-header bar. */
  variant?: "card" | "bar";
  className?: string;
  innerClassName?: string;
}

export function SiteBreadcrumb({
  pathname: explicitPathname,
  variant = "card",
  className,
  innerClassName,
}: SiteBreadcrumbProps) {
  const hookPathname = usePathname();
  const lang = useAppStore((s) => s.lang);
  const effectivePath = explicitPathname ?? hookPathname ?? "/";
  const trail = buildBreadcrumbTrail(effectivePath);

  if (trail.length === 0) return null;

  const listNode = (
    <ol className="flex flex-wrap items-center gap-1.5 text-[11px] sm:text-xs min-w-0">
      {trail.map((item, idx) => {
        const isFirst = idx === 0;
        const isLast = idx === trail.length - 1;
        const text = pickBreadcrumbLabel(item, lang);

        return (
          <li key={`${item.href}-${idx}`} className="flex items-center gap-1.5 min-w-0">
            {idx > 0 && (
              <ChevronRight className="w-3.5 h-3.5 text-[#a0848b] shrink-0" aria-hidden="true" />
            )}

            {isLast ? (
              <span
                aria-current="page"
                className="font-extrabold text-[#1f1216] truncate max-w-[155px] min-[375px]:max-w-[200px] sm:max-w-[320px]"
              >
                {text}
              </span>
            ) : isFirst ? (
              <Link
                href={item.href}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#fdf4f6] hover:bg-[#7a0d27] border border-[#e7c5ce] hover:border-[#7a0d27] text-[#7a0d27] hover:text-white font-bold transition shrink-0"
                title="Return to Home Page"
              >
                <Home className="w-3 h-3 shrink-0" />
                <span>{text}</span>
              </Link>
            ) : (
              <Link
                href={item.href}
                className="font-semibold text-[#6e5a60] hover:text-[#7a0d27] hover:underline truncate max-w-[150px] sm:max-w-[220px] transition"
              >
                {text}
              </Link>
            )}
          </li>
        );
      })}
    </ol>
  );

  if (variant === "bar") {
    return (
      <nav
        aria-label="Breadcrumb"
        className={cn(
          "bg-[#fffaf5]/95 border-b border-[#eadcdf]/80 text-[#1f1216]",
          className
        )}
      >
        <div
          className={cn(
            "max-w-7xl mx-auto px-3 sm:px-6 py-2 flex items-center justify-between gap-2",
            innerClassName
          )}
        >
          {listNode}
          <Link
            href="/"
            className="hidden sm:inline-flex items-center gap-1 text-[11px] font-bold text-[#7a0d27] hover:underline shrink-0"
          >
            <Home className="w-3 h-3" /> Back to Home
          </Link>
        </div>
      </nav>
    );
  }

  return (
    <nav
      aria-label="Breadcrumb"
      className={cn(
        "bg-white/90 border border-[#eadcdf] rounded-xl px-3 sm:px-3.5 py-2 shadow-2xs flex flex-wrap items-center justify-between gap-2",
        className
      )}
    >
      {listNode}
      <Link
        href="/"
        className="hidden sm:inline-flex items-center gap-1 text-[11px] font-bold text-[#7a0d27] hover:underline shrink-0"
      >
        <Home className="w-3 h-3" /> Return Home
      </Link>
    </nav>
  );
}
