import Link from "next/link";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { PublicHeaderNav } from "@/components/layout/PublicHeaderNav";
import { toAuthGateHref } from "@/lib/auth/redirect-gate";
import type { ClientUser } from "@/stores/app-store";

export function PublicHeader({
  activeNav = "home",
  initialUser = null,
}: {
  activeNav?: string;
  initialUser?: ClientUser | null;
}) {
  return <PublicHeaderNav activeNav={activeNav} initialUser={initialUser} />;
}

export function PublicFooter({
  initialUser = null,
}: {
  initialUser?: ClientUser | null;
} = {}) {
  const isLoggedIn = Boolean(initialUser);
  const gate = (href: string) => toAuthGateHref(href, isLoggedIn);
  return (
    <footer className="bg-[#360511] text-[#f3e3e7] py-12 px-4 sm:px-6 text-xs mt-auto border-t border-[#5c0b1f]">
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-3">
            <Link href="/" className="flex items-center gap-3 w-fit" title="Go to Home Page">
              <BrandLogo variant="light-card" />
              <div>
                <div className="font-extrabold text-white text-sm">MyPrepMaster</div>
                <div className="text-[10px] text-[#e5b339] tracking-wider uppercase font-bold">
                  Learn &bull; Practice &bull; Achieve
                </div>
              </div>
            </Link>
            <p className="text-[11px] text-[#dfc2c9] leading-relaxed">
              Structured trilingual (English, हिंदी &amp; मराठी) study planning, syllabus mastery, PYQ practice, and AI coaching built for MPSC Group B &amp; Group C aspirants.
            </p>
          </div>

          <div className="space-y-2.5">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#e5b339]">
              Exam Preparation
            </div>
            <ul className="space-y-1.5 text-[#f5dfe4]">
              <li><Link href={gate("/exams")} className="hover:text-[#e5b339]">MPSC Exam Guide &amp; Pattern</Link></li>
              <li><Link href={gate("/exam-guide")} className="hover:text-[#e5b339]">11-Subject Blueprint</Link></li>
              <li><Link href={gate("/tests")} className="hover:text-[#e5b339]">Prelims &amp; Mains Mock Tests</Link></li>
              <li><Link href={gate("/pyq")} className="hover:text-[#e5b339]">Previous Year Questions (PYQ)</Link></li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#e5b339]">
              Platform &amp; Plans
            </div>
            <ul className="space-y-1.5 text-[#f5dfe4]">
              <li><Link href={gate("/onboarding")} className="hover:text-[#e5b339]">24h Routine Builder</Link></li>
              <li><Link href={gate("/pricing")} className="hover:text-[#e5b339]">Pricing &amp; Subscription Plans</Link></li>
              <li><Link href={gate("/ai-tutor")} className="hover:text-[#e5b339]">Bilingual AI Study Coach</Link></li>
              <li><Link href={gate("/docs")} className="hover:text-[#e5b339]">System Docs</Link></li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#e5b339]">
              Support &amp; Trust
            </div>
            <ul className="space-y-1.5 text-[#f5dfe4]">
              <li><Link href="/contact" className="hover:text-[#e5b339]">Contact &amp; Support</Link></li>
              <li><Link href="/privacy" className="hover:text-[#e5b339]">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-[#e5b339]">Terms of Use</Link></li>
              <li><Link href="/refund" className="hover:text-[#e5b339]">Refund &amp; Cancellation</Link></li>
              <li><Link href="/disclaimer" className="hover:text-[#e5b339]">AI &amp; Official Disclaimer</Link></li>
            </ul>
          </div>
        </div>

        <div className="text-[11px] text-[#d9b8c0] border-t border-[#5a0d20] pt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span>
            Disclaimer: MyPrepMaster is an independent preparation platform and is not affiliated with MPSC or the Government of Maharashtra. Verify official notifications at{" "}
            <a
              href="https://mpsc.gov.in"
              target="_blank"
              rel="noreferrer"
              className="text-[#e5b339] underline"
            >
              mpsc.gov.in
            </a>
            .
          </span>
          <span className="text-[#e9cfd6] font-semibold shrink-0">
            &copy; {new Date().getFullYear()} MyPrepMaster
          </span>
        </div>
      </div>
    </footer>
  );
}
