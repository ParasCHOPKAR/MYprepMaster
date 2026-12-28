import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { readDbAsync } from "@/lib/db/store";
import { getSessionUserFromDb, isUserOnboardingCompleted, sanitizeUser } from "@/lib/auth/session";
import { PublicFooter, PublicHeader } from "@/components/layout/PublicHeaderFooter";
import { PricingGrid } from "@/components/payments/PricingGrid";

export const dynamic = "force-dynamic";

const PLAN_COMPARISON_ROWS = [
  { feature: "MPSC Syllabus Explorer & Basic Study Planner", free: "Included", starter: "Full", aiCoach: "Full", pro: "Full" },
  { feature: "Daily MCQ Practice Limit", free: "15 / day", starter: "100 / day", aiCoach: "250 / day", pro: "1,000 / day" },
  { feature: "Spaced Repetition (1/3/7/15/30/60d) & Calendar Timer", free: "Upgrade", starter: "Included", aiCoach: "Included", pro: "Included" },
  { feature: "Adaptive Missed-Task Recovery & Current Affairs", free: "Upgrade", starter: "Included", aiCoach: "Included", pro: "Included" },
  { feature: "AI Study Coach, Bilingual Tutor & Quiz Generation", free: "5 / mo sample", starter: "25 / mo", aiCoach: "150 / mo (Full)", pro: "500 / mo (Full)" },
  { feature: "Full Prelims & Mains Mocks, Complete PYQs & Readiness", free: "Sample only", starter: "Sample only", aiCoach: "Sample only", pro: "Unlimited + Evaluation" },
];

export default async function PricingPage() {
  const db = await readDbAsync(true);
  const plans = db.subscriptionPlans.filter((p) => p.isActive);
  const rawUser = await getSessionUserFromDb(db);
  const sessionUser = rawUser ? sanitizeUser(rawUser) : null;
  const onboardingDone = rawUser ? isUserOnboardingCompleted(db, rawUser) : false;
  const workspaceHref =
    sessionUser?.role && sessionUser.role !== "student"
      ? "/admin"
      : rawUser && !onboardingDone
      ? "/onboarding"
      : "/dashboard";

  return (
    <div className="min-h-screen flex flex-col bg-[#faf6f2] text-[#1f1216]">
      <PublicHeader activeNav="pricing" initialUser={sessionUser} />

      <main className="flex-1 py-8 sm:py-12 px-3 sm:px-6 max-w-7xl mx-auto w-full space-y-8 sm:space-y-12">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#fef7e5] border border-[#edd086] text-[#8a5d07] text-[11px] font-bold uppercase tracking-wider">
            Transparent Aspirant Plans
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-[#1f1216]">
            Choose Your MyPrepMaster Preparation Plan
          </h1>
          <p className="text-sm text-[#6e5a60]">
            Start free or select Starter (₹99/mo), AI Coach (₹199/mo), or Pro (₹299/mo). Sign in or register once, complete secure Razorpay checkout, and unlock features immediately.
          </p>
        </div>

        <PricingGrid
          plans={plans}
          isAuthenticated={Boolean(sessionUser)}
          activePlanCode={sessionUser?.planCode}
          workspaceHref={workspaceHref}
        />

        {/* Feature Access Matrix */}
        <section className="bg-white rounded-2xl border border-[#eadcdf] shadow-xs overflow-hidden">
          <div className="px-4 sm:px-6 py-4 border-b border-[#f0e4e7] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-[#1f1216]">Plan Feature Comparison</h2>
              <p className="text-xs text-[#6e5a60]">
                Every plan restricts locked modules on both the UI and backend APIs until activated.
              </p>
            </div>
            <Link
              href={sessionUser ? "/subscription" : "/auth"}
              className="text-xs font-bold text-[#7a0d27] hover:underline"
            >
              {sessionUser ? "Open My Subscription & Invoices →" : "Sign In / Create Account →"}
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#faf6f2] text-[#4b232d] font-bold border-b border-[#eadcdf]">
                <tr>
                  <th className="py-3 px-4">Feature</th>
                  <th className="py-3 px-4">Free (₹0)</th>
                  <th className="py-3 px-4">Starter (₹99/mo)</th>
                  <th className="py-3 px-4">AI Coach (₹199/mo)</th>
                  <th className="py-3 px-4">Pro (₹299/mo)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f3e9ec]">
                {PLAN_COMPARISON_ROWS.map((row) => (
                  <tr key={row.feature} className="hover:bg-[#fdfafa]">
                    <td className="py-3 px-4 font-semibold text-[#1f1216]">{row.feature}</td>
                    <td className="py-3 px-4 text-[#6e5a60]">{row.free}</td>
                    <td className="py-3 px-4 text-[#3b2329] font-medium">{row.starter}</td>
                    <td className="py-3 px-4 text-[#3b2329] font-medium">{row.aiCoach}</td>
                    <td className="py-3 px-4 font-bold text-[#7a0d27]">{row.pro}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <div className="rounded-2xl bg-[#fdf2f4] border border-[#e7c5ce] p-5 flex flex-wrap items-center justify-between gap-4 text-xs text-[#4b232d]">
          <div className="flex items-start gap-2.5 max-w-2xl">
            <ShieldCheck className="w-5 h-5 text-[#7a0d27] shrink-0 mt-0.5" />
            <div>
              <strong>Verified Server-Side Payment Activation:</strong> Paid plans are activated only after Razorpay signature, order, and amount verification completes on the server (or automatically via verified Razorpay webhooks).
            </div>
          </div>
          <Link
            href="/refund"
            className="font-bold text-[#7a0d27] underline shrink-0"
          >
            View Cancellation Policy
          </Link>
        </div>
      </main>

      <PublicFooter initialUser={sessionUser} />
    </div>
  );
}
