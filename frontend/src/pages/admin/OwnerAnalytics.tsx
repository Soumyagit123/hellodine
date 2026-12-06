import { useEffect, useState } from "react";
import {
    IndianRupee,
    Building2,
    TrendingUp,
    AlertTriangle,
    Award,
    RefreshCw,
    ShoppingBag,
    UserPlus,
} from "lucide-react";
import client from "../../api/client";

interface OwnerAnalyticsData {
    kpis: {
        mrr: number;
        arr: number;
        total_restaurants: number;
        active_restaurants: number;
        expired_restaurants: number;
        new_onboarded_30d: number;
        expiring_7d: number;
        pending_renewals: number;
        total_branches: number;
        total_platform_orders: number;
        total_platform_gmv: number;
        paid_bills_count: number;
    };
    best_plan: { plan_id: string; label: string; count: number; mrr: number } | null;
    plan_breakdown: Array<{ plan_id: string; label: string; count: number; mrr: number }>;
    onboarding_trend: Array<{ month: string; count: number }>;
    renewal_queue: Array<{
        id: string;
        name: string;
        plan: string;
        status: string;
        expires_at: string | null;
        pending_plan: string | null;
        pending_amount: number | null;
        branches: number;
        max_branches: number;
    }>;
    top_restaurants: Array<{
        id: string;
        name: string;
        plan: string;
        branches: number;
        max_branches: number;
        orders_count: number;
        gmv: number;
        status: string;
    }>;
}

const fmtINR = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

export default function OwnerAnalytics() {
    const [data, setData] = useState<OwnerAnalyticsData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    async function loadAnalytics() {
        setLoading(true);
        setError("");
        try {
            const res = await client.get("/admin/owner/analytics");
            setData(res.data);
        } catch (err: any) {
            setError(err?.response?.data?.detail || "Failed to load platform analytics.");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        loadAnalytics();
    }, []);

    if (loading && !data) {
        return <div className="p-6 text-muted">Loading platform analytics...</div>;
    }

    if (error && !data) {
        return (
            <div className="p-6">
                <div className="card" style={{ borderColor: "var(--red)", color: "var(--red)" }}>
                    {error}
                </div>
            </div>
        );
    }

    if (!data) return null;

    const { kpis, best_plan, plan_breakdown, onboarding_trend, renewal_queue, top_restaurants } = data;
    const maxTrend = Math.max(1, ...onboarding_trend.map((t) => t.count));

    return (
        <div style={{ fontVariantNumeric: "tabular-nums" }}>
            <div className="page-header">
                <div>
                    <h1 className="page-title">Platform Revenue &amp; Owner Analytics</h1>
                    <p className="page-sub">
                        Live SaaS MRR, subscription mix, onboarding pipeline, and restaurant performance across HelloDine
                    </p>
                </div>
                <button className="btn btn-outline btn-sm" onClick={loadAnalytics} disabled={loading}>
                    <RefreshCw size={14} />
                    <span>{loading ? "Refreshing..." : "Refresh Data"}</span>
                </button>
            </div>

            {/* Executive KPI Strip */}
            <div
                style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
                    gap: 16,
                    marginBottom: 24,
                }}
            >
                <div className="card" style={{ padding: "18px 20px" }}>
                    <div className="flex justify-between items-center text-muted text-xs font-bold" style={{ letterSpacing: "0.06em" }}>
                        <span>MONTHLY RECURRING (MRR)</span>
                        <IndianRupee size={15} color="var(--green)" />
                    </div>
                    <div style={{ fontSize: "1.85rem", fontWeight: 800, marginTop: 8, color: "var(--green)" }}>
                        {fmtINR(kpis.mrr)}
                    </div>
                    <div className="text-muted text-sm" style={{ marginTop: 4 }}>
                        ARR Run Rate: <strong>{fmtINR(kpis.arr)}</strong>
                    </div>
                </div>

                <div className="card" style={{ padding: "18px 20px" }}>
                    <div className="flex justify-between items-center text-muted text-xs font-bold" style={{ letterSpacing: "0.06em" }}>
                        <span>ACTIVE RESTAURANTS</span>
                        <Building2 size={15} color="var(--accent)" />
                    </div>
                    <div style={{ fontSize: "1.85rem", fontWeight: 800, marginTop: 8 }}>
                        {kpis.active_restaurants}
                        <span className="text-muted" style={{ fontSize: "1rem", fontWeight: 500 }}>
                            {" "}
                            / {kpis.total_restaurants}
                        </span>
                    </div>
                    <div className="text-muted text-sm" style={{ marginTop: 4 }}>
                        {kpis.total_branches} total branches · {kpis.expired_restaurants} expired
                    </div>
                </div>

                <div className="card" style={{ padding: "18px 20px" }}>
                    <div className="flex justify-between items-center text-muted text-xs font-bold" style={{ letterSpacing: "0.06em" }}>
                        <span>NEW ONBOARDED (30D)</span>
                        <UserPlus size={15} color="var(--accent)" />
                    </div>
                    <div style={{ fontSize: "1.85rem", fontWeight: 800, marginTop: 8 }}>
                        {kpis.new_onboarded_30d}
                    </div>
                    <div className="text-muted text-sm" style={{ marginTop: 4 }}>
                        Restaurants added in last 30 days
                    </div>
                </div>

                <div className="card" style={{ padding: "18px 20px" }}>
                    <div className="flex justify-between items-center text-muted text-xs font-bold" style={{ letterSpacing: "0.06em" }}>
                        <span>RENEWAL PIPELINE</span>
                        <AlertTriangle size={15} color="var(--orange)" />
                    </div>
                    <div style={{ fontSize: "1.85rem", fontWeight: 800, marginTop: 8, color: kpis.expiring_7d + kpis.pending_renewals > 0 ? "var(--orange)" : "var(--text)" }}>
                        {kpis.pending_renewals + kpis.expiring_7d}
                    </div>
                    <div className="text-muted text-sm" style={{ marginTop: 4 }}>
                        {kpis.pending_renewals} pending · {kpis.expiring_7d} expiring in 7d
                    </div>
                </div>

                <div className="card" style={{ padding: "18px 20px" }}>
                    <div className="flex justify-between items-center text-muted text-xs font-bold" style={{ letterSpacing: "0.06em" }}>
                        <span>PLATFORM FOOD GMV</span>
                        <ShoppingBag size={15} color="var(--green)" />
                    </div>
                    <div style={{ fontSize: "1.85rem", fontWeight: 800, marginTop: 8 }}>
                        {fmtINR(kpis.total_platform_gmv)}
                    </div>
                    <div className="text-muted text-sm" style={{ marginTop: 4 }}>
                        {kpis.total_platform_orders.toLocaleString("en-IN")} orders · {kpis.paid_bills_count} paid bills
                    </div>
                </div>
            </div>

            {/* Middle Row: Subscription Plan Breakdown + Monthly Onboarding Trend */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: 20, marginBottom: 24 }}>
                <div className="card">
                    <div className="flex justify-between items-center mb-4">
                        <div>
                            <h3 style={{ margin: 0, fontSize: "1.05rem" }}>Subscription Revenue by Plan</h3>
                            <p className="text-muted text-sm" style={{ margin: "2px 0 0" }}>
                                Distribution of restaurants and monthly recurring revenue
                            </p>
                        </div>
                        {best_plan && (
                            <span
                                className="badge"
                                style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: 5,
                                    background: "rgba(34,197,94,0.14)",
                                    color: "var(--green)",
                                }}
                            >
                                <Award size={12} /> Top: {best_plan.plan_id}
                            </span>
                        )}
                    </div>

                    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                        {plan_breakdown.map((p) => {
                            const share = kpis.total_restaurants > 0 ? Math.round((p.count / kpis.total_restaurants) * 100) : 0;
                            return (
                                <div key={p.plan_id}>
                                    <div className="flex justify-between text-sm" style={{ marginBottom: 5 }}>
                                        <span style={{ fontWeight: 600 }}>{p.label}</span>
                                        <span>
                                            <strong>{p.count}</strong> ({share}%) · <strong>{fmtINR(p.mrr)}/mo</strong>
                                        </span>
                                    </div>
                                    <div
                                        style={{
                                            height: 8,
                                            borderRadius: 999,
                                            background: "var(--border)",
                                            overflow: "hidden",
                                        }}
                                    >
                                        <div
                                            style={{
                                                width: `${share}%`,
                                                height: "100%",
                                                background: p.plan_id === best_plan?.plan_id ? "var(--green)" : "var(--accent)",
                                                borderRadius: 999,
                                            }}
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                <div className="card">
                    <div className="flex justify-between items-center mb-4">
                        <div>
                            <h3 style={{ margin: 0, fontSize: "1.05rem" }}>New Restaurant Onboarding Trend</h3>
                            <p className="text-muted text-sm" style={{ margin: "2px 0 0" }}>
                                Last 6 months acquisition volume
                            </p>
                        </div>
                        <TrendingUp size={18} color="var(--accent)" />
                    </div>

                    <div
                        style={{
                            display: "grid",
                            gridTemplateColumns: `repeat(${onboarding_trend.length}, 1fr)`,
                            gap: 10,
                            alignItems: "end",
                            height: 150,
                            paddingTop: 16,
                        }}
                    >
                        {onboarding_trend.map((pt) => {
                            const pct = Math.max(8, Math.round((pt.count / maxTrend) * 100));
                            return (
                                <div key={pt.month} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, height: "100%", justifyContent: "flex-end" }}>
                                    <span style={{ fontSize: "0.78rem", fontWeight: 700 }}>{pt.count}</span>
                                    <div
                                        style={{
                                            width: "70%",
                                            height: `${pct}%`,
                                            background: "var(--accent)",
                                            borderRadius: "6px 6px 0 0",
                                            opacity: pt.count > 0 ? 1 : 0.25,
                                        }}
                                    />
                                    <span className="text-muted" style={{ fontSize: "0.72rem" }}>
                                        {pt.month.split(" ")[0]}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* Bottom Row: Renewal & Expiry Action Queue + Top Restaurants by GMV */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(380px, 1fr))", gap: 20 }}>
                <div className="card table-wrap" style={{ padding: 0 }}>
                    <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)" }}>
                        <h3 style={{ margin: 0, fontSize: "1.02rem" }}>Actionable Renewal &amp; Expiry Queue</h3>
                        <p className="text-muted text-sm" style={{ margin: "2px 0 0" }}>
                            Pending approvals, expired accounts, and subscriptions expiring within 14 days
                        </p>
                    </div>
                    <table>
                        <thead>
                            <tr>
                                <th>Restaurant</th>
                                <th>Plan</th>
                                <th>Status</th>
                                <th style={{ textAlign: "right" }}>Expiry</th>
                            </tr>
                        </thead>
                        <tbody>
                            {renewal_queue.length === 0 ? (
                                <tr>
                                    <td colSpan={4} className="text-muted text-center" style={{ padding: 24 }}>
                                        All restaurant subscriptions are healthy — no urgent renewals.
                                    </td>
                                </tr>
                            ) : (
                                renewal_queue.map((r) => (
                                    <tr key={r.id}>
                                        <td>
                                            <div style={{ fontWeight: 600 }}>{r.name}</div>
                                            <div className="text-muted" style={{ fontSize: "0.75rem" }}>
                                                {r.branches}/{r.max_branches} branches
                                            </div>
                                        </td>
                                        <td>{r.plan}</td>
                                        <td>
                                            <span
                                                className="badge"
                                                style={{
                                                    background:
                                                        r.status === "EXPIRED"
                                                            ? "rgba(239,68,68,0.14)"
                                                            : "rgba(245,158,11,0.16)",
                                                    color: r.status === "EXPIRED" ? "var(--red)" : "var(--orange)",
                                                }}
                                            >
                                                {r.status.replace("_", " ")}
                                            </span>
                                        </td>
                                        <td style={{ textAlign: "right", fontSize: "0.84rem" }}>
                                            {r.expires_at ? new Date(r.expires_at).toLocaleDateString("en-IN") : "—"}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="card table-wrap" style={{ padding: 0 }}>
                    <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)" }}>
                        <h3 style={{ margin: 0, fontSize: "1.02rem" }}>Top Restaurants by Food GMV</h3>
                        <p className="text-muted text-sm" style={{ margin: "2px 0 0" }}>
                            Highest-volume tenants (prime candidates for Chain Pro upgrades)
                        </p>
                    </div>
                    <table>
                        <thead>
                            <tr>
                                <th>Restaurant</th>
                                <th>Plan</th>
                                <th style={{ textAlign: "right" }}>Orders</th>
                                <th style={{ textAlign: "right" }}>Food GMV</th>
                            </tr>
                        </thead>
                        <tbody>
                            {top_restaurants.map((r) => (
                                <tr key={r.id}>
                                    <td>
                                        <div style={{ fontWeight: 600 }}>{r.name}</div>
                                        <div className="text-muted" style={{ fontSize: "0.75rem" }}>
                                            {r.branches}/{r.max_branches} branches
                                        </div>
                                    </td>
                                    <td>{r.plan}</td>
                                    <td style={{ textAlign: "right" }}>{r.orders_count}</td>
                                    <td style={{ textAlign: "right", fontWeight: 700 }}>{fmtINR(r.gmv)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
