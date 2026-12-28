import Link from "next/link";
import { PublicFooter, PublicHeader } from "@/components/layout/PublicHeaderFooter";

export default function ContactPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <PublicHeader />
      <main className="max-w-4xl mx-auto px-3 sm:px-4 py-8 sm:py-12 space-y-6 w-full">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Contact &amp; Grievance Desk</h1>
        <div className="grid md:grid-cols-2 gap-4 sm:gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-3">
            <h2 className="font-bold text-slate-900">Student &amp; Content Support</h2>
            <p className="text-sm text-slate-600">
              Registered students can report syllabus errors, question key discrepancies, or
              billing issues directly inside the Support Ticketing Portal with live status
              tracking.
            </p>
            <Link
              href="/support"
              className="inline-block px-4 py-2 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white text-xs font-semibold"
            >
              Open Support Portal
            </Link>
          </div>
          <div className="bg-white rounded-2xl border border-[#eadcdf] p-6 space-y-2 text-sm text-[#4b383d]">
            <h2 className="font-bold text-[#7a0d27]">Direct Channels</h2>
            <div>Support Email: support@myprepmaster.in</div>
            <div>Editorial Corrections: editorial@myprepmaster.in</div>
            <div>Region: Pune / Mumbai, Maharashtra, India</div>
            <div>Response SLA: Within 24–48 business hours</div>
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
