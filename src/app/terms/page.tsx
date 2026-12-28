import { PublicFooter, PublicHeader } from "@/components/layout/PublicHeaderFooter";

export default function TermsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <PublicHeader />
      <main className="max-w-4xl mx-auto px-3 sm:px-4 py-8 sm:py-12 space-y-6 w-full">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Terms of Use</h1>
        <p className="text-xs text-slate-500">Last updated: 03 December 2026</p>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-4 text-sm text-slate-700 leading-relaxed">
          <section className="space-y-1.5">
            <h2 className="font-bold text-[#7a0d27]">1. Independent Educational Platform</h2>
            <p>
              MyPrepMaster is a private SaaS preparation platform for Maharashtra Public Service
              Commission aspirants. It is not affiliated with MPSC or the Government of Maharashtra.
            </p>
          </section>
          <section className="space-y-1.5">
            <h2 className="font-bold text-slate-900">2. Fair Use &amp; Account Security</h2>
            <p>
              Accounts are for individual student use. Automated scraping, credential sharing, or
              attempting to bypass plan entitlements or OTP rate limits is prohibited.
            </p>
          </section>
          <section className="space-y-1.5">
            <h2 className="font-bold text-slate-900">3. No Selection Guarantee</h2>
            <p>
              Readiness profiles, analytics trends, and AI Mains feedback are indicative preparation
              aids and do not guarantee selection, rank, eligibility, or cutoff clearance.
            </p>
          </section>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
