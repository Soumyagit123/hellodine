import { useEffect, useState } from "react";
import { Check, CreditCard, ShieldCheck, AlertTriangle, Sparkles } from "lucide-react";
import { QRCodeCanvas } from "qrcode.react";
import client from "../../api/client";

interface SaasPlan {
    id: string;
    name: string;
    price_monthly: number;
    duration_days: number;
    badge?: string;
    features: string[];
}

interface SubscriptionStatus {
    restaurant_id: string;
    restaurant_name: string;
    subscription_plan: string;
    subscription_status: string;
    subscription_expires_at: string | null;
    is_expired: boolean;
    days_remaining: number | null;
    razorpay_enabled: boolean;
    razorpay_key_id: string | null;
    owner_upi_id: string;
    plans: SaasPlan[];
}

function loadRazorpayScript(): Promise<boolean> {
    return new Promise((resolve) => {
        if ((window as any).Razorpay) return resolve(true);
        const script = document.createElement("script");
        script.src = "https://checkout.razorpay.com/v1/checkout.js";
        script.onload = () => resolve(true);
        script.onerror = () => resolve(false);
        document.body.appendChild(script);
    });
}

export default function SubscriptionsAdmin() {
    const [status, setStatus] = useState<SubscriptionStatus | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [successMsg, setSuccessMsg] = useState("");

    // Payment Modal State (UPI fallback)
    const [selectedPlan, setSelectedPlan] = useState<SaasPlan | null>(null);
    const [utrInput, setUtrInput] = useState("");
    const [submitting, setSubmitting] = useState(false);

    async function fetchStatus() {
        setLoading(true);
        setError("");
        try {
            const res = await client.get("/subscriptions/my-status");
            setStatus(res.data);
        } catch (err: any) {
            setError(err?.response?.data?.detail || "Failed to load subscription details.");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        fetchStatus();
    }, []);

    async function handleSelectPlan(plan: SaasPlan) {
        if (submitting || !status) return;
        setError("");
        setSuccessMsg("");

        // If Razorpay is configured on the backend, open Razorpay Checkout for instant auto-activation
        if (status.razorpay_enabled && status.razorpay_key_id) {
            setSubmitting(true);
            try {
                const loaded = await loadRazorpayScript();
                if (!loaded) {
                    setSelectedPlan(plan);
                    return;
                }
                const orderRes = await client.post("/subscriptions/create-order", { plan_id: plan.id });
                const { order_id, amount, currency, key_id } = orderRes.data;

                const rzp = new (window as any).Razorpay({
                    key: key_id,
                    amount,
                    currency,
                    name: "HelloDine SaaS",
                    description: plan.name,
                    order_id,
                    handler: async (response: any) => {
                        try {
                            await client.post("/subscriptions/verify-payment", {
                                plan_id: plan.id,
                                razorpay_order_id: response.razorpay_order_id,
                                razorpay_payment_id: response.razorpay_payment_id,
                                razorpay_signature: response.razorpay_signature,
                            });
                            setSuccessMsg(`${plan.name} activated automatically!`);
                            await fetchStatus();
                        } catch (verifyErr: any) {
                            setError(verifyErr?.response?.data?.detail || "Payment verification failed.");
                        }
                    },
                    modal: {
                        ondismiss: () => {
                            setError("Payment cancelled. No amount was charged.");
                        },
                    },
                    theme: { color: "#d94e1f" },
                });
                rzp.on("payment.failed", (resp: any) => {
                    const reason = resp?.error?.description || resp?.error?.reason || "Payment failed.";
                    setError(`Payment failed: ${reason}`);
                });
                rzp.open();
            } catch (err: any) {
                setError(err?.response?.data?.detail || "Failed to initiate Razorpay checkout.");
            } finally {
                setSubmitting(false);
            }
            return;
        }

        // Otherwise open Direct 0%-Fee UPI QR Modal
        setUtrInput("");
        setSelectedPlan(plan);
    }

    async function handleSubmitUpiRenewal(e: React.FormEvent) {
        e.preventDefault();
        if (!selectedPlan || !status || submitting) return;
        if (!utrInput.trim()) {
            setError("Please enter the 12-digit UPI UTR / Transaction Reference ID.");
            return;
        }
        setSubmitting(true);
        setError("");
        try {
            await client.post(`/admin/restaurants/${status.restaurant_id}/request-renewal`, {
                plan: selectedPlan.id,
                utr_reference: utrInput.trim(),
                amount: selectedPlan.price_monthly,
            });
            setSelectedPlan(null);
            setUtrInput("");
            setSuccessMsg(
                `Renewal request submitted for ${selectedPlan.name}. Your plan will be extended as soon as payment is verified.`
            );
            await fetchStatus();
        } catch (err: any) {
            setError(err?.response?.data?.detail || "Failed to submit renewal request.");
        } finally {
            setSubmitting(false);
        }
    }

    if (loading) {
        return <div className="p-6 text-muted">Loading subscription details...</div>;
    }

    return (
        <div>
            <div className="page-header">
                <div>
                    <h1 className="page-title">Subscriptions</h1>
                    <p className="page-sub">View your current HelloDine plan, expiry date, and upgrade or renew anytime</p>
                </div>
            </div>

            {error && (
                <div
                    className="card mb-4"
                    style={{
                        borderColor: "var(--red)",
                        background: "rgba(239, 68, 68, 0.08)",
                        color: "var(--red)",
                        padding: "12px 16px",
                    }}
                >
                    {error}
                </div>
            )}

            {successMsg && (
                <div
                    className="card mb-4"
                    style={{
                        borderColor: "var(--green)",
                        background: "rgba(34, 197, 94, 0.1)",
                        color: "var(--green)",
                        padding: "12px 16px",
                        fontWeight: 600,
                    }}
                >
                    {successMsg}
                </div>
            )}

            {/* Current Subscription Summary Card */}
            {status && (
                <div
                    className="card mb-6"
                    style={{
                        display: "flex",
                        flexWrap: "wrap",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 16,
                        borderColor: status.is_expired ? "var(--red)" : "var(--border)",
                    }}
                >
                    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                        <div
                            style={{
                                width: 46,
                                height: 46,
                                borderRadius: 12,
                                display: "grid",
                                placeItems: "center",
                                background: status.is_expired ? "rgba(239,68,68,0.14)" : "rgba(34,197,94,0.14)",
                                color: status.is_expired ? "var(--red)" : "var(--green)",
                            }}
                        >
                            {status.is_expired ? <AlertTriangle size={22} /> : <ShieldCheck size={22} />}
                        </div>
                        <div>
                            <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", fontWeight: 700, letterSpacing: "0.05em" }}>
                                CURRENT PLAN · {status.restaurant_name}
                            </div>
                            <div style={{ fontSize: "1.35rem", fontWeight: 800, marginTop: 2 }}>
                                {status.subscription_plan}
                                <span
                                    className="badge"
                                    style={{
                                        marginLeft: 10,
                                        background: status.is_expired ? "rgba(239,68,68,0.15)" : "rgba(34,197,94,0.15)",
                                        color: status.is_expired ? "var(--red)" : "var(--green)",
                                    }}
                                >
                                    {status.subscription_status}
                                </span>
                            </div>
                        </div>
                    </div>

                    <div style={{ textAlign: "right" }}>
                        <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", fontWeight: 600 }}>
                            EXPIRY DATE
                        </div>
                        <div style={{ fontSize: "1.05rem", fontWeight: 700, marginTop: 2 }}>
                            {status.subscription_expires_at
                                ? new Date(status.subscription_expires_at).toLocaleDateString("en-IN", {
                                      day: "2-digit",
                                      month: "short",
                                      year: "numeric",
                                  })
                                : "No expiry set"}
                        </div>
                        {status.days_remaining !== null && (
                            <div
                                style={{
                                    fontSize: "0.8rem",
                                    fontWeight: 600,
                                    color: status.days_remaining <= 5 ? "var(--red)" : "var(--text-muted)",
                                }}
                            >
                                {status.is_expired ? "Subscription expired — renew below" : `${status.days_remaining} day(s) remaining`}
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Multi-Branch Pricing Banner */}
            <div
                className="card mb-6"
                style={{
                    background: "rgba(99, 102, 241, 0.08)",
                    borderColor: "rgba(99, 102, 241, 0.25)",
                    padding: "14px 18px",
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 12,
                }}
            >
                <div>
                    <div style={{ fontWeight: 700, fontSize: "0.95rem" }}>
                        Multi-Branch Pricing &amp; Branch Unlocks
                    </div>
                    <div className="text-muted text-sm" style={{ marginTop: 2 }}>
                        Lite QR includes <strong>1 branch</strong> (+₹599/extra branch) · Smart AI includes{" "}
                        <strong>2 branches</strong> (+₹999/extra branch) · Upgrade to <strong>Chain Pro (₹2,999/mo)</strong>{" "}
                        to automatically unlock your <strong>3rd to 5th branches</strong>.
                    </div>
                </div>
            </div>

            {/* Available Plans Grid */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))", gap: 20 }}>
                {status?.plans.map((plan) => {
                    const isCurrent = status.subscription_plan === plan.id && !status.is_expired;
                    return (
                        <div
                            key={plan.id}
                            className="card"
                            style={{
                                display: "flex",
                                flexDirection: "column",
                                justifyContent: "space-between",
                                border: isCurrent ? "2px solid var(--accent)" : "1px solid var(--border)",
                            }}
                        >
                            <div>
                                {plan.badge && (
                                    <div
                                        style={{
                                            display: "inline-flex",
                                            alignItems: "center",
                                            gap: 5,
                                            fontSize: "0.72rem",
                                            fontWeight: 700,
                                            color: "var(--accent)",
                                            background: "rgba(99, 102, 241, 0.12)",
                                            padding: "4px 10px",
                                            borderRadius: 999,
                                            marginBottom: 12,
                                        }}
                                    >
                                        <Sparkles size={12} /> {plan.badge}
                                    </div>
                                )}
                                <h3 style={{ margin: "0 0 6px", fontSize: "1.15rem" }}>{plan.name}</h3>
                                <div style={{ fontSize: "1.9rem", fontWeight: 800, margin: "10px 0 16px" }}>
                                    ₹{plan.price_monthly.toLocaleString("en-IN")}
                                    <span style={{ fontSize: "0.85rem", fontWeight: 500, color: "var(--text-muted)" }}>
                                        {plan.duration_days >= 365 ? " / year" : " / month"}
                                    </span>
                                </div>

                                <ul style={{ listStyle: "none", padding: 0, margin: "0 0 22px", display: "flex", flexDirection: "column", gap: 8 }}>
                                    {plan.features.map((f, idx) => (
                                        <li key={idx} style={{ display: "flex", alignItems: "flex-start", gap: 8, fontSize: "0.86rem" }}>
                                            <Check size={15} color="var(--green)" style={{ flexShrink: 0, marginTop: 3 }} />
                                            <span>{f}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            <button
                                className={`btn ${isCurrent ? "btn-outline" : "btn-primary"}`}
                                style={{ width: "100%", justifyContent: "center" }}
                                disabled={submitting}
                                onClick={() => handleSelectPlan(plan)}
                            >
                                <CreditCard size={15} />
                                {submitting
                                    ? "Processing..."
                                    : isCurrent
                                    ? `Renew ${plan.id === "ANNUAL_PRO" ? "+1 Year" : "+30 Days"}`
                                    : `Subscribe to ${plan.name.split(" ")[0]}`}
                            </button>
                        </div>
                    );
                })}
            </div>

            {/* Direct UPI QR Fallback Modal (when Razorpay keys are not yet configured) */}
            {selectedPlan && status && (
                <div className="modal-overlay" onClick={() => !submitting && setSelectedPlan(null)}>
                    <div className="card modal" style={{ maxWidth: 440, textAlign: "center" }} onClick={(e) => e.stopPropagation()}>
                        <h3 style={{ marginBottom: 6 }}>{selectedPlan.name}</h3>
                        <p className="text-muted text-sm" style={{ marginBottom: 16 }}>
                            Scan the UPI QR code with GPay, PhonePe, or Paytm to pay{" "}
                            <strong>₹{selectedPlan.price_monthly.toLocaleString("en-IN")}</strong>
                        </p>

                        <div
                            style={{
                                display: "inline-block",
                                background: "#ffffff",
                                padding: 14,
                                borderRadius: 12,
                                marginBottom: 12,
                            }}
                        >
                            <QRCodeCanvas
                                size={180}
                                value={`upi://pay?pa=${encodeURIComponent(status.owner_upi_id)}&pn=${encodeURIComponent(
                                    "HelloDine SaaS"
                                )}&am=${selectedPlan.price_monthly}&cu=INR&tn=${encodeURIComponent(
                                    `HelloDine_${selectedPlan.id}_${status.restaurant_name}`
                                )}`}
                            />
                        </div>

                        <div className="text-sm text-muted" style={{ marginBottom: 16 }}>
                            Payable to UPI ID: <strong>{status.owner_upi_id}</strong>
                        </div>

                        <form onSubmit={handleSubmitUpiRenewal}>
                            <div className="input-group" style={{ textAlign: "left" }}>
                                <label className="input-label">UPI Transaction / UTR Reference Number</label>
                                <input
                                    className="input"
                                    placeholder="e.g. 432918273645"
                                    value={utrInput}
                                    onChange={(e) => setUtrInput(e.target.value)}
                                    required
                                />
                            </div>
                            <div className="flex gap-2 justify-end mt-4">
                                <button
                                    type="button"
                                    className="btn btn-outline"
                                    disabled={submitting}
                                    onClick={() => setSelectedPlan(null)}
                                >
                                    Cancel
                                </button>
                                <button type="submit" className="btn btn-primary" disabled={submitting}>
                                    {submitting ? "Submitting..." : "Confirm Payment"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
