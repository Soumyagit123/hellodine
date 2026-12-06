import { useState, useEffect } from "react";
import Pagination from "../../components/Pagination";
import { Pencil, Check } from "lucide-react";
import client from "../../api/client";

interface Restaurant {
    id: string;
    name: string;
    gstin?: string;
    fssai_license_number?: string;
    merchant_upi_id?: string;
    subscription_plan?: string;
    subscription_status?: string;
    subscription_expires_at?: string;
    pending_renewal_plan?: string;
    pending_renewal_utr?: string;
    pending_renewal_amount?: number;
    whatsapp_display_number?: string;
    max_branches: number;
    is_active: boolean;
    created_at: string;
}

export default function SystemAdmin() {
    const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(15);
    const [loading, setLoading] = useState(true);
    const [showAdd, setShowAdd] = useState(false);
    const [editTarget, setEditTarget] = useState<Restaurant | null>(null);
    const [resetTarget, setResetTarget] = useState<Restaurant | null>(null);
    const [newPass, setNewPass] = useState("");
    const [formData, setFormData] = useState({
        name: "",
        contact_phone: "",
        gstin: "",
        fssai_license_number: "",
        merchant_upi_id: "",
        subscription_plan: "STARTER",
        max_branches: 1,
        owner_phone: "",
        owner_password: ""
    });

    useEffect(() => {
        fetchRestaurants();
    }, []);

    const fetchRestaurants = async () => {
        try {
            const res = await client.get("/admin/restaurants");
            setRestaurants(res.data);
        } catch (err) {
            console.error("Failed to fetch restaurants", err);
        } finally {
            setLoading(false);
        }
    };

    const [submittingAction, setSubmittingAction] = useState(false);

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (submittingAction) return;
        setSubmittingAction(true);
        try {
            // 1. Create Restaurant (Kiosk SaaS — no Meta/WhatsApp API tokens required)
            const restRes = await client.post("/admin/restaurants", {
                name: formData.name,
                gstin: formData.gstin || undefined,
                fssai_license_number: formData.fssai_license_number || undefined,
                merchant_upi_id: formData.merchant_upi_id || undefined,
                subscription_plan: formData.subscription_plan || "STARTER",
                whatsapp_display_number: formData.contact_phone || formData.owner_phone,
                max_branches: formData.max_branches
            });

            const restaurantId = restRes.data.id;

            // 2. Create Owner Account (SUPER_ADMIN)
            await client.post("/admin/staff", {
                restaurant_id: restaurantId,
                role: "SUPER_ADMIN",
                name: `${formData.name} Owner`,
                phone: formData.owner_phone,
                password: formData.owner_password
            });

            setFormData({
                name: "",
                contact_phone: "",
                gstin: "",
                fssai_license_number: "",
                merchant_upi_id: "",
                subscription_plan: "STARTER",
                max_branches: 1,
                owner_phone: "",
                owner_password: ""
            });
            setShowAdd(false);
            fetchRestaurants();
            alert("Restaurant and Owner Account created successfully!");
        } catch (err: any) {
            alert(err.response?.data?.detail || "Failed to create restaurant");
        } finally {
            setSubmittingAction(false);
        }
    };

    const handleUpdate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editTarget || submittingAction) return;
        setSubmittingAction(true);
        try {
            await client.patch(`/admin/restaurants/${editTarget.id}`, {
                name: formData.name,
                gstin: formData.gstin || null,
                fssai_license_number: formData.fssai_license_number || null,
                merchant_upi_id: formData.merchant_upi_id || null,
                subscription_plan: formData.subscription_plan,
                whatsapp_display_number: formData.contact_phone || undefined,
                max_branches: formData.max_branches,
            });
            setEditTarget(null);
            fetchRestaurants();
        } catch (err) {
            alert("Failed to update restaurant");
        } finally {
            setSubmittingAction(false);
        }
    };

    const handleApproveRenewal = async (r: Restaurant, days: number, planOverride?: string) => {
        if (submittingAction) return;
        setSubmittingAction(true);
        try {
            await client.post(`/admin/restaurants/${r.id}/approve-renewal`, {
                days,
                plan: planOverride || r.pending_renewal_plan || r.subscription_plan || "STARTER",
            });
            fetchRestaurants();
            alert(`✅ Subscription activated for ${r.name} (+${days} days)!`);
        } catch {
            alert("Failed to approve subscription renewal");
        } finally {
            setSubmittingAction(false);
        }
    };

    const handleResetPassword = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!resetTarget || submittingAction) return;
        setSubmittingAction(true);
        try {
            await client.post(`/admin/restaurants/${resetTarget.id}/reset-owner-password`, {
                new_password: newPass
            });
            setResetTarget(null);
            setNewPass("");
            alert("✅ Owner password reset successfully!");
        } catch {
            alert("Failed to reset password");
        } finally {
            setSubmittingAction(false);
        }
    };

    const openEdit = (r: Restaurant) => {
        setEditTarget(r);
        setFormData({
            ...formData,
            name: r.name,
            contact_phone: r.whatsapp_display_number || "",
            gstin: r.gstin || "",
            fssai_license_number: r.fssai_license_number || "",
            merchant_upi_id: r.merchant_upi_id || "",
            subscription_plan: r.subscription_plan || "STARTER",
            max_branches: r.max_branches
        });
    };

    if (loading) return <div className="p-8">Loading System Dashboard...</div>;

    return (
        <div className="p-8">
            <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "32px" }}>
                <div>
                    <h1 style={{ fontSize: "2rem", fontWeight: 800 }}>Provider Dashboard</h1>
                    <p style={{ color: "var(--text-muted)" }}>Manage restaurants and branch limits</p>
                </div>
                <button className="btn btn-primary" onClick={() => { setEditTarget(null); setShowAdd(true); }}>+ Onboard Restaurant</button>
            </header>

            {resetTarget && (
                <div className="modal-overlay">
                    <div className="modal" style={{ maxWidth: "400px" }}>
                        <h2>Reset Owner Password</h2>
                        <p style={{ fontSize: "0.9rem", color: "var(--text-muted)", margin: "12px 0" }}>
                            Resetting password for <strong>{resetTarget.name}</strong> owner.
                        </p>
                        <form onSubmit={handleResetPassword}>
                            <div className="input-group">
                                <label className="input-label">New Password</label>
                                <input
                                    type="password"
                                    className="input"
                                    required
                                    value={newPass}
                                    onChange={e => setNewPass(e.target.value)}
                                    placeholder="Enter new complex password"
                                />
                            </div>
                            <div style={{ display: "flex", gap: "12px", marginTop: "24px" }}>
                                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>Reset Password</button>
                                <button type="button" className="btn btn-outline" onClick={() => setResetTarget(null)}>Cancel</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {(showAdd || editTarget) && (
                <div className="modal-overlay">
                    <div className="modal" style={{ maxWidth: "500px" }}>
                        <h2>{editTarget ? "Edit Restaurant" : "Onboard New Restaurant"}</h2>
                        <form onSubmit={editTarget ? handleUpdate : handleCreate} style={{ marginTop: "20px" }}>
                            <div className="input-group">
                                <label className="input-label">Restaurant Name</label>
                                <input
                                    className="input"
                                    required
                                    value={formData.name}
                                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                                    placeholder="e.g. Pizza Paradise"
                                />
                            </div>

                            {!editTarget && (
                                <div style={{ background: "var(--bg-subtle)", padding: "16px", borderRadius: "8px", marginBottom: "20px", border: "1px solid var(--border)" }}>
                                    <h3 style={{ fontSize: "0.9rem", marginBottom: "12px", color: "var(--orange)" }}>Initial Owner Account</h3>
                                    <div className="input-group">
                                        <label className="input-label">Owner Login ID (10-Digit Mobile or Custom Username)</label>
                                        <input
                                            className="input"
                                            required
                                            value={formData.owner_phone}
                                            onChange={e => setFormData({ ...formData, owner_phone: e.target.value })}
                                            placeholder="e.g. 9876543210 or pizza_owner"
                                        />
                                    </div>
                                    <div className="input-group" style={{ marginBottom: 0 }}>
                                        <label className="input-label">Owner Password</label>
                                        <input
                                            type="password"
                                            className="input"
                                            required
                                            value={formData.owner_password}
                                            onChange={e => setFormData({ ...formData, owner_password: e.target.value })}
                                            placeholder="Initial password"
                                        />
                                    </div>
                                </div>
                            )}

                            <div className="input-group">
                                <label className="input-label">Restaurant Merchant UPI ID (For Table QR Payments)</label>
                                <input
                                    className="input"
                                    value={formData.merchant_upi_id}
                                    onChange={e => setFormData({ ...formData, merchant_upi_id: e.target.value })}
                                    placeholder="e.g. restaurantname@okaxis or 9876543210@ybl"
                                />
                            </div>
                            <div className="input-group">
                                <label className="input-label">SaaS Subscription Plan</label>
                                <select
                                    className="select"
                                    style={{ width: "100%" }}
                                    value={formData.subscription_plan}
                                    onChange={e => setFormData({ ...formData, subscription_plan: e.target.value })}
                                >
                                    <option value="STARTER">Lite QR Plan (₹799/mo — 1 Branch)</option>
                                    <option value="PRO_AI">Smart AI Plan (₹1,499/mo — Up to 2 Branches)</option>
                                    <option value="CHAIN_PRO">Chain Pro Plan (₹2,999/mo — Up to 5 Branches)</option>
                                    <option value="ANNUAL_PRO">Smart AI Annual (₹14,990/yr — 2 Months Free)</option>
                                </select>
                            </div>
                            <div className="input-group">
                                <label className="input-label">Restaurant Contact Phone Number</label>
                                <input
                                    className="input"
                                    value={formData.contact_phone}
                                    onChange={e => setFormData({ ...formData, contact_phone: e.target.value })}
                                    placeholder="e.g. +91 98765 43210"
                                />
                            </div>
                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                                <div className="input-group">
                                    <label className="input-label">GSTIN (Optional)</label>
                                    <input
                                        className="input"
                                        value={formData.gstin}
                                        onChange={e => setFormData({ ...formData, gstin: e.target.value })}
                                        placeholder="e.g. 21AABCS1429B1Z1"
                                    />
                                </div>
                                <div className="input-group">
                                    <label className="input-label">FSSAI License (Optional)</label>
                                    <input
                                        className="input"
                                        value={formData.fssai_license_number}
                                        onChange={e => setFormData({ ...formData, fssai_license_number: e.target.value })}
                                        placeholder="14-digit FSSAI #"
                                    />
                                </div>
                            </div>
                            <div className="input-group">
                                <label className="input-label">Max Allowed Branches</label>
                                <input
                                    type="number"
                                    className="input"
                                    required
                                    min="1"
                                    value={formData.max_branches}
                                    onChange={e => setFormData({ ...formData, max_branches: parseInt(e.target.value) })}
                                />
                            </div>
                            <div style={{ display: "flex", gap: "12px", marginTop: "24px" }}>
                                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>{editTarget ? "Save Changes" : "Onboard"}</button>
                                <button type="button" className="btn btn-outline" onClick={() => { setShowAdd(false); setEditTarget(null); }}>Cancel</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <div className="card" style={{ padding: 0, overflow: "hidden" }}>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                    <thead>
                        <tr style={{ background: "var(--bg-subtle)", borderBottom: "1px solid var(--border)" }}>
                            <th style={{ padding: "16px", textAlign: "left" }}>Restaurant & UPI</th>
                            <th style={{ padding: "16px", textAlign: "left" }}>SaaS Plan & Expiry</th>
                            <th style={{ padding: "16px", textAlign: "center" }}>Branches</th>
                            <th style={{ padding: "16px", textAlign: "center" }}>Status</th>
                            <th style={{ padding: "16px", textAlign: "center" }}>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {restaurants.slice((page - 1) * limit, page * limit).map(r => (
                            <tr key={r.id} style={{ borderBottom: "1px solid var(--border)" }}>
                                <td style={{ padding: "16px" }}>
                                    <div style={{ fontWeight: 700 }}>{r.name}</div>
                                    <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>{r.whatsapp_display_number}</div>
                                    <div style={{ fontSize: "0.76rem", color: "var(--green)", marginTop: "4px" }}>
                                        🏦 UPI: {r.merchant_upi_id || "Default (.env)"}
                                    </div>
                                </td>
                                <td style={{ padding: "16px", fontSize: "0.82rem" }}>
                                    <div style={{ fontWeight: 700, color: "var(--accent)" }}>
                                        {r.subscription_plan || "STARTER"}
                                    </div>
                                    <div style={{ color: "var(--text-muted)", fontSize: "0.75rem" }}>
                                        {r.subscription_expires_at
                                            ? `Expires: ${new Date(r.subscription_expires_at).toLocaleDateString()}`
                                            : "No expiry set"}
                                    </div>
                                    {r.pending_renewal_plan && (
                                        <div style={{ marginTop: "6px", padding: "6px 10px", background: "var(--orange-bg)", border: "1px solid var(--orange)", borderRadius: "6px" }}>
                                            <div style={{ color: "var(--orange)", fontWeight: 700, fontSize: "0.75rem" }}>
                                                Paid ₹{r.pending_renewal_amount} ({r.pending_renewal_plan})
                                            </div>
                                            <div style={{ fontSize: "0.72rem" }}>UTR: <strong>{r.pending_renewal_utr}</strong></div>
                                            <button
                                                className="btn btn-success btn-sm"
                                                style={{ marginTop: "4px", padding: "3px 8px", fontSize: "0.72rem" }}
                                                onClick={() => handleApproveRenewal(r, r.pending_renewal_plan === "ANNUAL_PRO" ? 365 : 30)}
                                            >
                                                <Check size={12} />
                                                <span>Approve & Extend</span>
                                            </button>
                                        </div>
                                    )}
                                </td>
                                <td style={{ padding: "16px", textAlign: "center" }}>
                                    <span className="badge badge-new">
                                        {r.max_branches}
                                    </span>
                                </td>
                                <td style={{ padding: "16px", textAlign: "center" }}>
                                    <span className={`badge ${r.is_active ? "badge-ready" : "badge-cancelled"}`}>
                                        {r.is_active ? "ACTIVE" : "INACTIVE"}
                                    </span>
                                </td>
                                <td style={{ padding: "16px", textAlign: "center" }}>
                                    <div style={{ display: "flex", gap: "6px", justifyContent: "center", flexWrap: "wrap" }}>
                                        <button className="btn btn-outline btn-sm" onClick={() => openEdit(r)}>
                                            <Pencil size={12} />
                                            <span>Edit</span>
                                        </button>
                                        <button
                                            className="btn btn-outline btn-sm"
                                            style={{ borderColor: "var(--green)", color: "var(--green)" }}
                                            onClick={() => handleApproveRenewal(r, 30)}
                                        >
                                            +30d Plan
                                        </button>
                                        <button className="btn btn-outline btn-sm" style={{ borderColor: "var(--orange)", color: "var(--orange)" }} onClick={() => setResetTarget(r)}>
                                            Reset Password
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                <Pagination
                    page={page}
                    totalPages={Math.max(1, Math.ceil(restaurants.length / limit))}
                    total={restaurants.length}
                    limit={limit}
                    onPageChange={(next) => setPage(next)}
                    onLimitChange={(nextLimit) => {
                        setLimit(nextLimit);
                        setPage(1);
                    }}
                />
            </div>
        </div>
    );
}
