import { useEffect, useState } from "react";
import {
  CheckCircle2,
  AlertCircle,
  Loader2,
  Crown,
  Sparkles,
  ShieldCheck,
  XCircle,
  Clock,
} from "lucide-react";

import client from "../api/client";

// ------------------------------------------------------------
// PLAN DEFINITIONS (must match SUBSCRIPTION_PLANS in views.py)
// ------------------------------------------------------------
const PLANS = [
  {
    id: "premium_3",
    name: "Premium — 3 Months",
    priceLabel: "₹199",
    period: "for 3 months",
    perks: [
      "Unlimited job applications tracking",
      "AI interview preparation",
      "Gmail auto-sync & touchpoints",
      "Priority support",
    ],
  },
  {
    id: "premium_6",
    name: "Premium — 6 Months",
    priceLabel: "₹399",
    period: "for 6 months",
    perks: [
      "Everything in the 3-month plan",
      "Best value (save vs monthly)",
      "Extended calendar integrations",
      "Priority support",
    ],
    highlight: true,
  },
];

// ------------------------------------------------------------
// Dynamically load the Razorpay checkout script once
// ------------------------------------------------------------
const loadRazorpayScript = () =>
  new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

const Subscription = () => {
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [status, setStatus] = useState(null);

  const [payingPlan, setPayingPlan] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  const loadStatus = async () => {
    try {
      setLoadingStatus(true);
      const response = await client.get("/subscription/status/");
      setStatus(response.data);
    } catch (err) {
      setError(
        err?.response?.data?.error ||
          "Unable to load your subscription status."
      );
    } finally {
      setLoadingStatus(false);
    }
  };

  const loadHistory = async () => {
    try {
      setLoadingHistory(true);
      const response = await client.get("/payments/history/");
      setHistory(response.data || []);
    } catch (err) {
      // Non-critical, fail silently in UI
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    loadStatus();
    loadHistory();
  }, []);

  const handleUpgrade = async (planId) => {
    setError("");
    setSuccess("");
    setPayingPlan(planId);

    try {
      const scriptLoaded = await loadRazorpayScript();

      if (!scriptLoaded) {
        setError(
          "Unable to load the payment gateway. Check your connection and try again."
        );
        setPayingPlan(null);
        return;
      }

      const orderResponse = await client.post(
        "/payment/create-order/",
        { plan: planId }
      );

      const order = orderResponse.data;

      const options = {
        key: order.key || order.key_id,
        amount: order.amount,
        currency: order.currency,
        name: "JobTrack",
        description: order.plan_name,
        order_id: order.order_id,
        prefill: {
          name: order.name,
          email: order.email,
        },
        theme: {
          color: "#635bff",
        },
        handler: async (razorpayResponse) => {
          try {
            const verifyResponse = await client.post(
              "/payment/verify/",
              {
                razorpay_order_id:
                  razorpayResponse.razorpay_order_id,
                razorpay_payment_id:
                  razorpayResponse.razorpay_payment_id,
                razorpay_signature:
                  razorpayResponse.razorpay_signature,
              }
            );

            setSuccess(
              verifyResponse.data?.message ||
                "Payment successful! Your plan has been upgraded."
            );

            await loadStatus();
            await loadHistory();
          } catch (verifyErr) {
            setError(
              verifyErr?.response?.data?.error ||
                "Payment was received but verification failed. Please contact support."
            );
          } finally {
            setPayingPlan(null);
          }
        },
        modal: {
          ondismiss: () => {
            setPayingPlan(null);
          },
        },
      };

      const razorpayInstance = new window.Razorpay(options);

      razorpayInstance.on(
        "payment.failed",
        () => {
          setError("Payment failed. Please try again.");
          setPayingPlan(null);
        }
      );

      razorpayInstance.open();
    } catch (err) {
      setError(
        err?.response?.data?.error ||
          "Unable to start the payment process."
      );
      setPayingPlan(null);
    }
  };

  const handleCancel = async () => {
    setError("");
    setSuccess("");
    setCancelling(true);

    try {
      const response = await client.post(
        "/subscription/cancel/"
      );

      setSuccess(
        response.data?.message ||
          "Your subscription has been cancelled."
      );

      await loadStatus();
    } catch (err) {
      setError(
        err?.response?.data?.error ||
          "Unable to cancel your subscription."
      );
    } finally {
      setCancelling(false);
    }
  };

  if (loadingStatus) {
    return (
      <div className="min-h-screen bg-[#f7f9fc] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2
            className="animate-spin text-[#635bff]"
            size={32}
          />
          <p className="text-sm text-slate-500">
            Loading your subscription...
          </p>
        </div>
      </div>
    );
  }

  const isPremium = status?.is_premium;

  return (
    <div className="min-h-screen bg-[#f7f9fc] px-4 py-6 md:px-8">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#635bff] text-white shadow-lg shadow-indigo-200">
            <Crown size={21} />
          </div>

          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Subscription
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Manage your JobTrack plan and billing.
            </p>
          </div>
        </div>

        {success && (
          <div className="mb-5 flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
            <CheckCircle2 size={18} />
            {success}
          </div>
        )}

        {error && (
          <div className="mb-5 flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        {/* CURRENT PLAN CARD */}
        <div className="mb-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm md:p-7">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-slate-500">
                Current plan
              </p>
              <p className="mt-1 text-xl font-bold text-slate-900">
                {status?.plan_name || "Free"}
              </p>

              {isPremium && status?.current_period_end && (
                <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
                  <Clock size={14} />
                  Renews / expires on{" "}
                  {new Date(
                    status.current_period_end
                  ).toLocaleDateString()}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  isPremium
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {isPremium ? "Premium — Active" : "Free plan"}
              </span>

              {isPremium && (
                <button
                  onClick={handleCancel}
                  disabled={cancelling}
                  className="inline-flex items-center gap-1.5 rounded-2xl border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {cancelling ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <XCircle size={16} />
                  )}
                  Cancel plan
                </button>
              )}
            </div>
          </div>
        </div>

        {/* PLAN OPTIONS */}
        <div className="mb-10 grid grid-cols-1 gap-6 md:grid-cols-2">
          {PLANS.map((plan) => (
            <div
              key={plan.id}
              className={`relative rounded-3xl border bg-white p-6 shadow-sm md:p-7 ${
                plan.highlight
                  ? "border-[#635bff] ring-2 ring-indigo-100"
                  : "border-slate-200"
              }`}
            >
              {plan.highlight && (
                <span className="absolute -top-3 left-6 rounded-full bg-[#635bff] px-3 py-1 text-xs font-semibold text-white shadow">
                  Best value
                </span>
              )}

              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-[#635bff]">
                <Sparkles size={19} />
              </div>

              <h3 className="text-lg font-bold text-slate-900">
                {plan.name}
              </h3>

              <div className="mt-2 flex items-baseline gap-1.5">
                <span className="text-3xl font-bold text-slate-900">
                  {plan.priceLabel}
                </span>
                <span className="text-sm text-slate-500">
                  {plan.period}
                </span>
              </div>

              <ul className="mt-5 space-y-2.5">
                {plan.perks.map((perk) => (
                  <li
                    key={perk}
                    className="flex items-start gap-2 text-sm text-slate-600"
                  >
                    <ShieldCheck
                      size={16}
                      className="mt-0.5 shrink-0 text-emerald-500"
                    />
                    {perk}
                  </li>
                ))}
              </ul>

              <button
                onClick={() => handleUpgrade(plan.id)}
                disabled={payingPlan === plan.id}
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#635bff] px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition hover:bg-[#554df0] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {payingPlan === plan.id ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Opening payment...
                  </>
                ) : (
                  <>Choose this plan</>
                )}
              </button>
            </div>
          ))}
        </div>

        {/* PAYMENT HISTORY */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm md:p-7">
          <h3 className="mb-5 font-bold text-slate-900">
            Payment history
          </h3>

          {loadingHistory ? (
            <p className="text-sm text-slate-500">Loading...</p>
          ) : history.length === 0 ? (
            <p className="text-sm text-slate-500">
              You haven't made any payments yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="text-slate-500">
                    <th className="pb-3 pr-4 font-semibold">Date</th>
                    <th className="pb-3 pr-4 font-semibold">Order ID</th>
                    <th className="pb-3 pr-4 font-semibold">Amount</th>
                    <th className="pb-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((payment) => (
                    <tr
                      key={payment.id}
                      className="border-t border-slate-100 text-slate-700"
                    >
                      <td className="py-3 pr-4">
                        {new Date(
                          payment.created_at
                        ).toLocaleDateString()}
                      </td>
                      <td className="py-3 pr-4 font-mono text-xs text-slate-500">
                        {payment.order_id}
                      </td>
                      <td className="py-3 pr-4">
                        ₹{payment.amount_rupees}
                      </td>
                      <td className="py-3">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                            payment.status === "paid"
                              ? "bg-emerald-50 text-emerald-700"
                              : payment.status === "failed"
                              ? "bg-red-50 text-red-600"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {payment.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Subscription;
