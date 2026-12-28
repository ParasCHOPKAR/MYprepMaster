import { PublicFooter, PublicHeader } from "@/components/layout/PublicHeaderFooter";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <PublicHeader />
      <main className="max-w-4xl mx-auto px-3 sm:px-4 py-8 sm:py-12 space-y-6 w-full">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1f1216]">Privacy Policy</h1>
        <p className="text-xs text-[#6e5a60]">Last updated: 04 December 2026</p>
        <div className="bg-white rounded-2xl border border-[#eadcdf] p-4 sm:p-6 space-y-4 text-sm text-[#4b383d] leading-relaxed">
          <section className="space-y-1.5">
            <h2 className="font-bold text-[#7a0d27]">1. Data Minimization &amp; Purpose</h2>
            <p>
              MyPrepMaster collects only the personal information necessary to operate your
              preparation workspace: your name, email for authentication, study goals,
              availability schedule, topic progress, practice attempts, and subscription records.
            </p>
          </section>
          <section className="space-y-1.5">
            <h2 className="font-bold text-slate-900">2. Controlled AI Memory &amp; Consent</h2>
            <p>
              Optional analytics, marketing communications, and AI Memory personalisation are
              separated from essential processing. You can inspect, edit, toggle opt-in, or
              permanently delete your AI Memory records anytime from AI Coach or Settings. Private
              student content is never used for model training without explicit informed permission.
            </p>
          </section>
          <section className="space-y-1.5">
            <h2 className="font-bold text-slate-900">3. Export &amp; Deletion Rights</h2>
            <p>
              You may export a full JSON copy of your profile, study plans, notes, and test history
              or request account deletion directly in Settings.
            </p>
          </section>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
