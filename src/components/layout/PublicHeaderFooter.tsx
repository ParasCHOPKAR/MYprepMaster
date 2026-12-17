import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { PublicHeaderAccount } from "@/components/layout/PublicHeaderAccount";
import type { ClientUser } from "@/stores/app-store";

export function PublicHeader({
  activeNav = "home",
  initialUser = null,
}: {
  activeNav?: string;
  initialUser?: ClientUser | null;
}) {
  return (
    <header className="bg-white/95 backdrop-blur border-b border-[#eadcdf] sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-[74px] flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center shrink-0 h-full overflow-hidden">
          <BrandLogo variant="compact" className="h-[62px] sm:h-[68px] w-auto" />
        </Link>

        <nav className="hidden lg:flex items-center gap-6 text-[13px] font-medium text-[#3b2329]">
          <Link
            href="/"
            className={`py-1 transition-colors ${
              activeNav === "home"
                ? "text-[#7a0d27] font-bold border-b-2 border-[#7a0d27]"
                : "hover:text-[#7a0d27]"
            }`}
          >
            Home
          </Link>
          <Link
            href="/exams"
            className={`inline-flex items-center gap-1 py-1 transition-colors ${
              activeNav === "exams"
                ? "text-[#7a0d27] font-bold border-b-2 border-[#7a0d27]"
                : "hover:text-[#7a0d27]"
            }`}
          >
            Exams <ChevronDown className="w-3.5 h-3.5 opacity-70" />
          </Link>
          <Link href="/#subjects" className="inline-flex items-center gap-1 py-1 hover:text-[#7a0d27]">
            Subjects <ChevronDown className="w-3.5 h-3.5 opacity-70" />
          </Link>
          <Link href="/#features" className="py-1 hover:text-[#7a0d27]">
            Mock Tests
          </Link>
          <Link href="/#study-plan" className="py-1 hover:text-[#7a0d27]">
            Study Plan
          </Link>
          <Link href="/docs" className="inline-flex items-center gap-1 py-1 hover:text-[#7a0d27]">
            Resources <ChevronDown className="w-3.5 h-3.5 opacity-70" />
          </Link>
          <Link
            href="/pricing"
            className={`py-1 transition-colors ${
              activeNav === "pricing"
                ? "text-[#7a0d27] font-bold border-b-2 border-[#7a0d27]"
                : "hover:text-[#7a0d27]"
            }`}
          >
            Pricing
          </Link>
        </nav>

        <PublicHeaderAccount initialUser={initialUser} />
      </div>
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="bg-[#3d0613] text-[#f3e3e7] py-10 px-4 text-xs mt-auto border-t border-[#5c0b1f]">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3 w-fit" title="Go to Home Page">
            <BrandLogo variant="light-card" />
            <div>
              <div className="font-bold text-white text-sm">MyPrepMaster</div>
              <div className="text-[11px] text-[#e5b339] tracking-wider uppercase font-semibold">
                Learn • Practice • Achieve
              </div>
            </div>
          </Link>
          <div className="flex flex-wrap items-center gap-4 text-[#f5dfe4]">
            <Link href="/exams" className="hover:text-[#e5b339]">
              Exams Overview
            </Link>
            <Link href="/privacy" className="hover:text-[#e5b339]">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-[#e5b339]">
              Terms of Use
            </Link>
            <Link href="/refund" className="hover:text-[#e5b339]">
              Refund &amp; Cancellation
            </Link>
            <Link href="/disclaimer" className="hover:text-[#e5b339]">
              AI &amp; Official Disclaimer
            </Link>
            <Link href="/contact" className="hover:text-[#e5b339]">
              Contact &amp; Support
            </Link>
            <Link href="/docs" className="hover:text-[#e5b339]">
              Project Docs
            </Link>
          </div>
        </div>
        <div className="text-[11px] text-[#d9b8c0] border-t border-[#5a0d20] pt-4">
          Disclaimer: MyPrepMaster is an independent educational preparation platform and is not
          affiliated with the Maharashtra Public Service Commission (MPSC) or the Government of
          Maharashtra. Always verify official notifications, dates, eligibility, and answer keys at{" "}
          <a
            href="https://mpsc.gov.in"
            target="_blank"
            rel="noreferrer"
            className="text-[#e5b339] underline"
          >
            mpsc.gov.in
          </a>
          .
        </div>
      </div>
    </footer>
  );
}
