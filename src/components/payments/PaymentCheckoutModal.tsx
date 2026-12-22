"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  CreditCard,
  ShieldCheck,
  Smartphone,
  Wallet,
  X,
} from "lucide-react";
import type { PaymentRecord, SubscriptionPlan } from "@/types/domain";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, handler: (resp: Record<string, unknown>) => void) => void;
    };
  }
}

type DummyMethod = "UPI" | "CARD" | "NETBANKING" | "WALLET";

interface CheckoutModalProps {
  plan: SubscriptionPlan | null;
  billingCycle: "MONTHLY" | "ANNUAL";
  userEmail: string;
  userName: string;
  razorpayConfigured: boolean;
  razorpayMode?: "test" | "live" | "unconfigured";
  dummyPaymentEnabled: boolean;
  afterHref?: string;
  afterLabel?: string;
  onClose: () => void;
  onCompleted: (result: {
    ok: boolean;
    message: string;
    payment?: PaymentRecord;
  }) => Promise<void> | void;
}

function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);

  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(Boolean(window.Razorpay)));
      existing.addEventListener("error", () => resolve(false));
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function PaymentCheckoutModal({
  plan,
  billingCycle,
  userEmail,
  userName,
  razorpayConfigured,
  razorpayMode = "unconfigured",
  dummyPaymentEnabled,
  afterHref = "/dashboard",
  afterLabel = "Open Student Dashboard",
  onClose,
  onCompleted,
}: CheckoutModalProps) {
  const [gatewayMode, setGatewayMode] = useState<"DUMMY" | "RAZORPAY">(
    razorpayConfigured ? "RAZORPAY" : "DUMMY"
  );
  const [method, setMethod] = useState<DummyMethod>("UPI");
  const [upiId, setUpiId] = useState("aspirant@okaxis");
  const [cardPreset, setCardPreset] = useState<"VISA" | "RUPAY">("VISA");
  const [cardExpiry, setCardExpiry] = useState("12/29");
  const [cardCvv, setCardCvv] = useState("424");
  const [bankName, setBankName] = useState("State Bank of India");
  const [walletName, setWalletName] = useState("PhonePe Wallet");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [paidReceipt, setPaidReceipt] = useState<PaymentRecord | null>(null);

  if (!plan) return null;

  const amountInr =
    billingCycle === "ANNUAL" ? plan.annualPriceInr : plan.monthlyPriceInr;

  function buildPaymentLabel(): string {
    if (method === "UPI") {
      return `Dummy UPI • ${upiId.trim() || "student@upi"}`;
    }
    if (method === "CARD") {
      return `Dummy Card •••• ${cardPreset === "VISA" ? "4242" : "1234"}`;
    }
    if (method === "NETBANKING") {
      return `Dummy NetBanking • ${bankName}`;
    }
    return `Dummy Wallet • ${walletName}`;
  }

  async function runDummyCheckout(simulateFailure: boolean) {
    if (!plan) return;
    setBusy(true);
    setError("");

    try {
      const orderRes = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create-order",
          planCode: plan.code,
          billingCycle,
          checkoutMode: "DUMMY",
        }),
      });
      const orderData = await orderRes.json();
      if (!orderRes.ok) {
        setError(orderData.error || "Could not create dummy checkout order");
        setBusy(false);
        return;
      }

      if (simulateFailure) {
        await fetch("/api/payments", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "mark-failed",
            orderId: orderData.orderId,
            reason: `Simulated ${method} failure by user in test checkout`,
          }),
        });
        setError(
          `Simulated ${method} payment failure recorded for Order ${orderData.orderId}. No plan change was applied.`
        );
        await onCompleted({
          ok: false,
          message: `Simulated ${method} failure recorded cleanly (${orderData.orderId}).`,
        });
        setBusy(false);
        return;
      }

      const verifyRes = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "verify",
          ...orderData.sandboxPayload,
          paymentMethod: method,
          paymentDetailsLabel: buildPaymentLabel(),
        }),
      });
      const verifyData = await verifyRes.json();
      if (!verifyRes.ok) {
        setError(verifyData.error || "Payment verification failed");
        setBusy(false);
        return;
      }

      setPaidReceipt(verifyData.payment);
      await onCompleted({
        ok: true,
        message: `${plan.name} Plan (${billingCycle}) activated via Dummy ${method} (${orderData.invoiceNumber}).`,
        payment: verifyData.payment,
      });
    } catch {
      setError("Network error during payment checkout. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function runRazorpayCheckout() {
    if (!plan) return;
    setBusy(true);
    setError("");

    try {
      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        setError("Could not load Razorpay Checkout script. Check network or switch to Dummy Test mode.");
        setBusy(false);
        return;
      }

      const orderRes = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create-order",
          planCode: plan.code,
          billingCycle,
          checkoutMode: "RAZORPAY",
        }),
      });
      const orderData = await orderRes.json();
      if (!orderRes.ok || !orderData.razorpayKeyId) {
        setError(orderData.error || "Razorpay order initialization failed");
        setBusy(false);
        return;
      }

      const rzp = new window.Razorpay({
        key: orderData.razorpayKeyId,
        amount: Math.round(orderData.amountInr * 100),
        currency: "INR",
        name: "MyPrepMaster",
        description: `${plan.name} (${billingCycle})`,
        order_id: orderData.orderId,
        prefill: {
          name: userName,
          email: userEmail,
        },
        theme: { color: "#7a0d27" },
        handler: async (resp: Record<string, string>) => {
          try {
            const verifyRes = await fetch("/api/payments", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                action: "verify",
                razorpay_order_id: resp.razorpay_order_id,
                razorpay_payment_id: resp.razorpay_payment_id,
                razorpay_signature: resp.razorpay_signature,
                paymentMethod: "UPI",
                paymentDetailsLabel: "Razorpay Verified Checkout",
              }),
            });
            const verifyData = await verifyRes.json();
            if (verifyRes.ok) {
              setPaidReceipt(verifyData.payment);
              await onCompleted({
                ok: true,
                message: `${plan.name} Plan activated via Razorpay (${orderData.invoiceNumber}).`,
                payment: verifyData.payment,
              });
            } else {
              setError(verifyData.error || "Razorpay verification failed");
            }
          } catch {
            setError(
              "Could not verify payment right away. If deducted, our webhook will confirm it shortly."
            );
          } finally {
            setBusy(false);
          }
        },
        modal: {
          ondismiss: () => setBusy(false),
        },
      });

      rzp.on("payment.failed", async (resp: Record<string, unknown>) => {
        const errObj = (resp.error as Record<string, unknown> | undefined) || {};
        const desc = String(errObj.description || "Razorpay payment failed");
        await fetch("/api/payments", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "mark-failed",
            orderId: orderData.orderId,
            reason: desc,
          }),
        });
        setError(desc);
        setBusy(false);
      });

      rzp.open();
    } catch {
      setError("Failed to start Razorpay checkout.");
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-white rounded-2xl border border-[#eadcdf] shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        {/* Top Banner */}
        <div className="bg-gradient-to-r from-[#7a0d27] to-[#4c0617] text-white px-5 py-4 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#e5b339]">
              MyPrepMaster Secure Checkout
            </div>
            <h2 className="text-base font-extrabold mt-0.5">
              {paidReceipt
                ? "Payment Confirmed & Plan Activated"
                : `${plan.name} Plan • ₹${amountInr} (${billingCycle})`}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close checkout"
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-4 overflow-y-auto">
          {paidReceipt ? (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <div className="text-sm font-extrabold text-emerald-950">
                    {plan.name} Plan is now active!
                  </div>
                  <p className="text-xs text-emerald-800 mt-0.5">
                    Your account permissions, daily MCQ limits, and dashboard modules have been updated immediately.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500">Invoice Number</span>
                  <strong className="font-mono text-slate-900">
                    {paidReceipt.invoiceNumber || paidReceipt.id}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Order ID</span>
                  <strong className="font-mono text-slate-900">{paidReceipt.orderId}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Payment ID</span>
                  <strong className="font-mono text-slate-900">{paidReceipt.paymentId}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Method &amp; Gateway</span>
                  <strong className="text-slate-900">
                    {paidReceipt.paymentDetailsLabel || paidReceipt.gateway || "DUMMY"}
                  </strong>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2">
                  <span className="font-semibold text-slate-700">Amount Paid</span>
                  <strong className="text-base text-[#7a0d27]">₹{paidReceipt.amountInr}</strong>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <Link
                  href={afterHref}
                  onClick={onClose}
                  className="flex-1 text-center py-2.5 px-4 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white text-sm font-bold"
                >
                  {afterLabel} →
                </Link>
                <button
                  type="button"
                  onClick={onClose}
                  className="py-2.5 px-4 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold"
                >
                  View Billing &amp; Invoices
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Summary Strip */}
              <div className="p-3.5 rounded-xl bg-[#faf6f2] border border-[#eadcdf] flex items-center justify-between text-xs">
                <div>
                  <div className="font-bold text-[#1f1216]">
                    {plan.name} ({billingCycle === "ANNUAL" ? "12 Months" : "30 Days"})
                  </div>
                  <div className="text-[11px] text-[#6e5a60]">
                    {userName} • {userEmail}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xl font-extrabold text-[#7a0d27]">₹{amountInr}</div>
                  <div className="text-[10px] text-slate-500">Incl. server verification</div>
                </div>
              </div>

              {/* Gateway Switcher — Always show both Razorpay & Dummy options clearly */}
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-xl text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setError("");
                      setGatewayMode("RAZORPAY");
                    }}
                    className={`py-2 px-2 rounded-lg font-semibold ${
                      gatewayMode === "RAZORPAY" ? "bg-white shadow-xs text-slate-900" : "text-slate-600"
                    }`}
                  >
                    {razorpayMode === "live"
                      ? "Razorpay Live Pay"
                      : razorpayConfigured
                      ? "Razorpay Test Gateway"
                      : "Razorpay (Needs Server Keys)"}
                  </button>
                  {dummyPaymentEnabled && (
                    <button
                      type="button"
                      onClick={() => {
                        setError("");
                        setGatewayMode("DUMMY");
                      }}
                      className={`py-2 px-2 rounded-lg font-semibold ${
                        gatewayMode === "DUMMY" ? "bg-white shadow-xs text-slate-900" : "text-slate-600"
                      }`}
                    >
                      Dummy Test Payment
                    </button>
                  )}
                </div>
                {!razorpayConfigured && gatewayMode === "RAZORPAY" && (
                  <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-950">
                    <strong>Razorpay keys not active on this server:</strong> Add{" "}
                    <code className="font-mono">RAZORPAY_KEY_ID</code>,{" "}
                    <code className="font-mono">RAZORPAY_KEY_SECRET</code> &amp;{" "}
                    <code className="font-mono">RAZORPAY_WEBHOOK_SECRET</code> in Vercel /{" "}
                    <code className="font-mono">.env.local</code>, or use{" "}
                    <strong>Dummy Test Payment</strong> on the right tab.
                  </div>
                )}
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {gatewayMode === "DUMMY" ? (
                <div className="space-y-4">
                  <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0" />
                    <span>
                      <strong>Dummy Test Payment Gateway:</strong> Simulates real payment signature verification &amp; MongoDB invoice recording with zero real money charged.
                    </span>
                  </div>

                  {/* Method Selector */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[11px]">
                    {(
                      [
                        { id: "UPI", label: "UPI", icon: Smartphone },
                        { id: "CARD", label: "Card", icon: CreditCard },
                        { id: "NETBANKING", label: "Bank", icon: Building2 },
                        { id: "WALLET", label: "Wallet", icon: Wallet },
                      ] as const
                    ).map((tab) => {
                      const Icon = tab.icon;
                      const active = method === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setMethod(tab.id)}
                          className={`py-2 px-2 rounded-xl border font-bold flex flex-col items-center gap-1 transition ${
                            active
                              ? "border-[#7a0d27] bg-[#fdf2f4] text-[#7a0d27]"
                              : "border-slate-200 text-slate-600 hover:bg-slate-50"
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                          <span>{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Dynamic Dummy Method Form */}
                  {method === "UPI" && (
                    <div className="space-y-2">
                      <label className="block text-xs font-semibold text-slate-700">
                        Enter Test UPI ID
                      </label>
                      <input
                        value={upiId}
                        onChange={(e) => setUpiId(e.target.value)}
                        placeholder="student@okaxis"
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                      />
                      <div className="flex flex-wrap gap-1.5">
                        {["aspirant@okaxis", "gpay@okicici", "phonepe@ybl"].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setUpiId(preset)}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[11px] font-medium text-slate-700"
                          >
                            {preset}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {method === "CARD" && (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => setCardPreset("VISA")}
                          className={`p-2.5 rounded-xl border text-left ${
                            cardPreset === "VISA"
                              ? "border-[#7a0d27] bg-[#fdf2f4]"
                              : "border-slate-200"
                          }`}
                        >
                          <div className="font-bold">Visa Test Card</div>
                          <div className="text-[11px] font-mono text-slate-500">4242 •••• 4242</div>
                        </button>
                        <button
                          type="button"
                          onClick={() => setCardPreset("RUPAY")}
                          className={`p-2.5 rounded-xl border text-left ${
                            cardPreset === "RUPAY"
                              ? "border-[#7a0d27] bg-[#fdf2f4]"
                              : "border-slate-200"
                          }`}
                        >
                          <div className="font-bold">RuPay Test Card</div>
                          <div className="text-[11px] font-mono text-slate-500">6070 •••• 1234</div>
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Test Expiry
                          </label>
                          <input
                            value={cardExpiry}
                            onChange={(e) => setCardExpiry(e.target.value)}
                            className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Test CVV
                          </label>
                          <input
                            value={cardCvv}
                            maxLength={4}
                            onChange={(e) => setCardCvv(e.target.value)}
                            className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-mono"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {method === "NETBANKING" && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Select Test Bank
                      </label>
                      <select
                        value={bankName}
                        onChange={(e) => setBankName(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                      >
                        <option>State Bank of India</option>
                        <option>HDFC Bank</option>
                        <option>ICICI Bank</option>
                        <option>Bank of Maharashtra</option>
                        <option>Axis Bank</option>
                      </select>
                    </div>
                  )}

                  {method === "WALLET" && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Select Test Wallet
                      </label>
                      <select
                        value={walletName}
                        onChange={(e) => setWalletName(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                      >
                        <option>PhonePe Wallet</option>
                        <option>Paytm Wallet</option>
                        <option>Amazon Pay</option>
                      </select>
                    </div>
                  )}

                  <div className="space-y-2 pt-1">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => runDummyCheckout(false)}
                      className="w-full py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-sm font-extrabold transition"
                    >
                      {busy ? "Processing Test Payment..." : `Pay ₹${amountInr} Now (Simulate Success)`}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => runDummyCheckout(true)}
                      className="w-full py-2 rounded-xl border border-rose-200 hover:bg-rose-50 disabled:opacity-60 text-rose-700 text-xs font-semibold transition"
                    >
                      Simulate Payment Failure / Decline
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {razorpayConfigured ? (
                    <>
                      <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 text-[11px] text-sky-950 space-y-1">
                        <div className="font-bold">
                          {razorpayMode === "live"
                            ? "Razorpay Live Checkout Active"
                            : "Razorpay Test Mode Gateway Active (No real money deducted)"}
                        </div>
                        {razorpayMode !== "live" && (
                          <div className="text-sky-800 leading-relaxed">
                            Use test UPI <strong className="font-mono">success@razorpay</strong> (or{" "}
                            <strong className="font-mono">failure@razorpay</strong> to test fail) or Visa Test
                            Card <strong className="font-mono">4111 1111 1111 1111</strong> inside Razorpay&apos;s modal.
                          </div>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        Click below to open the official Razorpay Checkout popup for{" "}
                        <strong>₹{amountInr}</strong> via UPI, Card, NetBanking, or Wallet.
                      </p>
                    </>
                  ) : (
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Razorpay checkout is currently awaiting API keys on this server. Configure{" "}
                      <code className="font-mono">RAZORPAY_KEY_ID</code> &amp;{" "}
                      <code className="font-mono">RAZORPAY_KEY_SECRET</code> or switch to{" "}
                      <strong>Dummy Test Payment</strong> above.
                    </p>
                  )}
                  <button
                    type="button"
                    disabled={busy || !razorpayConfigured}
                    onClick={runRazorpayCheckout}
                    className="w-full py-3 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] disabled:opacity-50 text-white text-sm font-extrabold"
                  >
                    {busy
                      ? "Opening Razorpay..."
                      : !razorpayConfigured
                      ? "Razorpay Not Configured on Server"
                      : razorpayMode === "live"
                      ? `Pay ₹${amountInr} via Razorpay`
                      : `Pay ₹${amountInr} via Razorpay Test`}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
