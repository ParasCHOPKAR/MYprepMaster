import { PublicFooter, PublicHeader } from "@/components/layout/PublicHeaderFooter";

export default function DisclaimerPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <PublicHeader />
      <main className="max-w-4xl mx-auto px-3 sm:px-4 py-8 sm:py-12 space-y-6 w-full">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
          AI Limitations &amp; Official Source Disclaimer
        </h1>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-4 text-sm text-slate-700 leading-relaxed">
          <section className="space-y-1.5">
            <h2 className="font-bold text-[#7a0d27]">1. Official MPSC Authority</h2>
            <p>
              MyPrepMaster is an independent study operating system. Official MPSC notifications,
              gazettes, syllabus revisions, exam dates, eligibility criteria, and final answer keys
              published on{" "}
              <a
                href="https://mpsc.gov.in"
                target="_blank"
                rel="noreferrer"
                className="text-blue-700 underline font-semibold"
              >
                mpsc.gov.in
              </a>{" "}
              are always authoritative.
            </p>
          </section>
          <section className="space-y-1.5">
            <h2 className="font-bold text-slate-900">2. AI Assistant Guardrails</h2>
            <p>
              AI Tutor responses, AI-generated flashcards, practice questions, and Mains answer
              evaluations are clearly labelled as AI-assisted. Unreviewed AI outputs are never marked
              as Official PYQs. When verified context is insufficient, the AI explicitly states
              uncertainty rather than fabricating dates or rules.
            </p>
          </section>
          <section className="space-y-1.5">
            <h2 className="font-bold text-slate-900">3. Readiness Profile</h2>
            <p>
              The Readiness Profile separates syllabus coverage, accuracy, recall recency, and
              consistency alongside sample size warnings. It is a self-assessment metric, not a
              prediction of selection or rank.
            </p>
          </section>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
