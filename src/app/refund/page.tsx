import { PublicFooter, PublicHeader } from "@/components/layout/PublicHeaderFooter";

export default function RefundPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <PublicHeader />
      <main className="max-w-4xl mx-auto px-3 sm:px-4 py-8 sm:py-12 space-y-6 w-full">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
          Refund &amp; Cancellation Policy
        </h1>
        <p className="text-xs text-slate-500">Last updated: 03 December 2026</p>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-4 text-sm text-slate-700 leading-relaxed">
          <section className="space-y-1.5">
            <h2 className="font-bold text-slate-900">1. Transparent Subscription Cancellation</h2>
            <p>
              You may cancel auto-renewal at any time from your Subscription page without dark
              patterns or hidden lock-ins. Your paid features remain active until the end of your
              current billing period.
            </p>
          </section>
          <section className="space-y-1.5">
            <h2 className="font-bold text-slate-900">2. Duplicate Payments &amp; Refunds</h2>
            <p>
              If a payment fails or is charged twice due to network interruption, our idempotency
              and reconciliation workflow automatically prevents duplicate fulfilment, and eligible
              refunds are processed back to the original payment method within 5–7 business days.
            </p>
          </section>
          <section className="space-y-1.5">
            <h2 className="font-bold text-slate-900">3. Billing Support</h2>
            <p>
              For billing queries or refund requests, raise a Billing ticket in the Support module
              or email support@mpscmaster.in with your invoice number.
            </p>
          </section>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
