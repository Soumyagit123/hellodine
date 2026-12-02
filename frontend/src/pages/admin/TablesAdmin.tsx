import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Tablet, QrCode, Pencil, Trash2, Download, ExternalLink } from "lucide-react";
import api, { getClientCached, isClientCacheFresh } from "../../api/client";
import { QRCodeCanvas } from "qrcode.react";
import { useBranch } from "../../context/BranchContext";

export default function TablesAdmin() {
    const navigate = useNavigate();
    const { selectedBranchId } = useBranch();
    const initialStaff = (() => {
        try {
            return JSON.parse(localStorage.getItem("hd_staff") || "{}");
        } catch {
            return {};
        }
    })();
    const initialBranchId = initialStaff.branch_id || selectedBranchId || localStorage.getItem("hd_selected_branch") || "";
    const initialTables = initialBranchId ? getClientCached<any[]>(`/admin/tables?branch_id=${initialBranchId}`) || [] : [];

    const [tables, setTables] = useState<any[]>(initialTables);
    const [branchId, setBranchId] = useState<string>(initialBranchId);
    const [newNum, setNewNum] = useState("");
    const [showAdd, setShowAdd] = useState(false);
    const [editingTable, setEditingTable] = useState<any | null>(null);
    const [editNum, setEditNum] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const [qrResult, setQrResult] = useState<{
        table_number: number;
        wa_link: string;
        kiosk_path?: string;
        token?: string;
    } | null>(null);

    useEffect(() => {
        const staff = JSON.parse(localStorage.getItem("hd_staff") || "{}");
        const selectedBranchId = localStorage.getItem("hd_selected_branch");

        if (staff.branch_id) {
            setBranchId(staff.branch_id);
        } else if (selectedBranchId) {
            setBranchId(selectedBranchId);
        } else {
            const token = localStorage.getItem("hd_token");
            if (token) {
                try {
                    const payload = JSON.parse(atob(token.split(".")[1]));
                    if (payload.restaurant_id) {
                        api.get(`/admin/branches?restaurant_id=${payload.restaurant_id}`).then((r) => {
                            if (r.data.length > 0) setBranchId(r.data[0].id);
                        });
                    }
                } catch { }
            }
        }
    }, [showAdd]);

    useEffect(() => {
        if (selectedBranchId && !initialStaff.branch_id) {
            setBranchId(selectedBranchId);
        }
    }, [selectedBranchId]);

    useEffect(() => {
        if (!branchId) return;
        const url = `/admin/tables?branch_id=${branchId}`;
        const cached = getClientCached<any[]>(url);
        if (cached) {
            setTables(cached);
            if (isClientCacheFresh(url, 86_400_000)) return;
        }
        reloadTables();
    }, [branchId]);

    async function reloadTables() {
        const r = await api.get(`/admin/tables?branch_id=${branchId}`);
        setTables(r.data);
    }

    async function addTable() {
        if (!newNum || submitting) {
            alert("Please enter a table number");
            return;
        }
        if (!branchId) {
            alert("No branch selected. Please select a branch from the sidebar.");
            return;
        }
        setSubmitting(true);
        try {
            await api.post("/admin/tables", { branch_id: branchId, table_number: parseInt(newNum) });
            setNewNum("");
            setShowAdd(false);
            await reloadTables();
        } catch (err: any) {
            alert(err.response?.data?.detail || "Failed to add table");
        } finally {
            setSubmitting(false);
        }
    }

    async function updateTableNumber() {
        if (!editingTable || !editNum || submitting) return;
        setSubmitting(true);
        try {
            await api.patch(`/admin/tables/${editingTable.id}`, { table_number: parseInt(editNum) });
            setEditingTable(null);
            setEditNum("");
            await reloadTables();
        } catch (err: any) {
            alert(err.response?.data?.detail || "Failed to update table");
        } finally {
            setSubmitting(false);
        }
    }

    async function toggleTableStatus(table: any) {
        if (submitting) return;
        setSubmitting(true);
        try {
            await api.patch(`/admin/tables/${table.id}`, { is_active: !table.is_active });
            await reloadTables();
        } catch (err: any) {
            alert(err.response?.data?.detail || "Failed to update table status");
        } finally {
            setSubmitting(false);
        }
    }

    async function deleteTable(table: any) {
        if (submitting || !window.confirm(`Are you sure you want to delete Table T${table.table_number}?`)) return;
        setSubmitting(true);
        try {
            await api.delete(`/admin/tables/${table.id}`);
            await reloadTables();
        } catch (err: any) {
            alert(err.response?.data?.detail || "Failed to delete table");
        } finally {
            setSubmitting(false);
        }
    }

    async function generateQR(tableId: string) {
        if (submitting) return;
        setSubmitting(true);
        try {
            const r = await api.post(`/admin/tables/${tableId}/qr`);
            setQrResult(r.data);
        } catch (err: any) {
            alert("Failed to generate QR code");
        } finally {
            setSubmitting(false);
        }
    }

    function launchKioskFullscreen(path: string) {
        try {
            const docEl = document.documentElement as any;
            const requestLock = () => {
                try {
                    docEl.requestPointerLock?.();
                } catch { }
            };
            if (!document.fullscreenElement && !(document as any).webkitFullscreenElement) {
                if (docEl.requestFullscreen) {
                    Promise.resolve(docEl.requestFullscreen({ navigationUI: "hide" }))
                        .then(requestLock)
                        .catch(() => { });
                } else if (docEl.webkitRequestFullscreen) {
                    docEl.webkitRequestFullscreen();
                    requestLock();
                } else if (docEl.msRequestFullscreen) {
                    docEl.msRequestFullscreen();
                }
            } else {
                requestLock();
            }
        } catch {
            // ignore fullscreen restrictions
        }
        navigate(path);
    }

    return (
        <div>
            <div className="page-header">
                <div>
                    <h1 className="page-title">Table Management</h1>
                    <p className="page-sub">{tables.length} tables configured for this branch</p>
                </div>
                <button className="btn btn-primary" onClick={() => setShowAdd(true)}>
                    <Plus size={15} />
                    <span>Add Table</span>
                </button>
            </div>

            <div className="card table-wrap">
                <table>
                    <thead>
                        <tr>
                            <th>Table #</th>
                            <th>Status</th>
                            <th>Smart Tablet Kiosk & QR</th>
                            <th style={{ textAlign: "right" }}>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {tables.length === 0 ? (
                            <tr>
                                <td colSpan={4} className="text-muted text-center" style={{ padding: 24 }}>
                                    No tables configured yet. Click "+ Add New Table" above!
                                </td>
                            </tr>
                        ) : (
                            tables.map((t) => (
                                <tr key={t.id}>
                                    <td style={{ fontWeight: 700, fontSize: "0.95rem", color: "var(--text)" }}>
                                        Table T{t.table_number}
                                    </td>
                                    <td>
                                        <span className={`badge ${t.is_active ? "badge-ready" : "badge-cancelled"}`}>
                                            {t.is_active ? "Active" : "Inactive"}
                                        </span>
                                    </td>
                                    <td>
                                        <div className="flex gap-2">
                                            <button
                                                type="button"
                                                className="btn btn-primary btn-sm"
                                                onClick={() => launchKioskFullscreen(`/kiosk?table_id=${t.id}`)}
                                            >
                                                <Tablet size={13} />
                                                <span>Launch Kiosk</span>
                                            </button>
                                            <button className="btn btn-outline btn-sm" onClick={() => generateQR(t.id)}>
                                                <QrCode size={13} />
                                                <span>QR Code</span>
                                            </button>
                                        </div>
                                    </td>
                                    <td>
                                        <div className="flex gap-2 justify-end">
                                            <button
                                                className="btn btn-outline btn-sm"
                                                style={{ padding: "4px 8px", fontSize: "0.78rem" }}
                                                onClick={() => toggleTableStatus(t)}
                                            >
                                                {t.is_active ? "Deactivate" : "Activate"}
                                            </button>
                                            <button
                                                className="btn btn-outline btn-sm"
                                                style={{ padding: "4px 8px", fontSize: "0.78rem" }}
                                                title="Edit Table Number"
                                                onClick={() => {
                                                    setEditingTable(t);
                                                    setEditNum(String(t.table_number));
                                                }}
                                            >
                                                <Pencil size={13} />
                                                <span>Edit</span>
                                            </button>
                                            <button
                                                className="btn btn-outline btn-sm"
                                                style={{ padding: "4px 8px", fontSize: "0.78rem", borderColor: "var(--red)", color: "var(--red)" }}
                                                title="Delete Table"
                                                onClick={() => deleteTable(t)}
                                            >
                                                <Trash2 size={13} />
                                                <span>Delete</span>
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Add Table Modal */}
            {showAdd && (
                <div className="modal-overlay" onClick={() => setShowAdd(false)}>
                    <div className="card modal" onClick={(e) => e.stopPropagation()}>
                        <h2 style={{ marginBottom: 20 }}>+ Add New Restaurant Table</h2>
                        <div className="input-group">
                            <label className="input-label">Table Number</label>
                            <input
                                className="input"
                                type="number"
                                placeholder="Enter table number (e.g. 5)"
                                value={newNum}
                                onChange={(e) => setNewNum(e.target.value)}
                                autoFocus
                            />
                        </div>
                        <p className="text-muted text-sm" style={{ marginBottom: 20 }}>
                            This table will be added to your active restaurant branch.
                        </p>
                        <div className="flex gap-2 justify-end">
                            <button className="btn btn-outline" onClick={() => setShowAdd(false)} disabled={submitting}>Cancel</button>
                            <button className="btn btn-primary" onClick={addTable} disabled={submitting}>
                                {submitting ? "Creating…" : "Create Table"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Edit Table Modal */}
            {editingTable && (
                <div className="modal-overlay" onClick={() => !submitting && setEditingTable(null)}>
                    <div className="card modal" onClick={(e) => e.stopPropagation()}>
                        <h2 style={{ marginBottom: 20 }}>✏️ Edit Table Number</h2>
                        <div className="input-group">
                            <label className="input-label">Table Number</label>
                            <input
                                className="input"
                                type="number"
                                value={editNum}
                                onChange={(e) => setEditNum(e.target.value)}
                                autoFocus
                            />
                        </div>
                        <div className="flex gap-2 justify-end">
                            <button className="btn btn-outline" onClick={() => setEditingTable(null)} disabled={submitting}>Cancel</button>
                            <button className="btn btn-primary" onClick={updateTableNumber} disabled={submitting}>
                                {submitting ? "Saving…" : "Save Table"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* QR Modal */}
            {qrResult && (
                <div className="modal-overlay" onClick={() => setQrResult(null)}>
                    <div className="card modal" onClick={(e) => e.stopPropagation()}>
                        <h2 style={{ marginBottom: 12, fontSize: "1.1rem", fontWeight: 700 }}>Table {qrResult.table_number} — QR Ordering Link</h2>
                        <p className="text-muted text-sm" style={{ marginBottom: 16 }}>
                            Print and place this QR code on the table so guests can scan and order directly from their phones.
                        </p>

                        <div style={{ display: "flex", justifyContent: "center", marginBottom: 16, background: "#ffffff", padding: 16, borderRadius: 8, border: "1px solid var(--border)" }}>
                            <QRCodeCanvas
                                id="qr-canvas"
                                value={`${window.location.origin}${qrResult.kiosk_path || `/table/${qrResult.token}`}`}
                                size={200}
                                level="H"
                                includeMargin={true}
                            />
                        </div>

                        <div className="flex gap-2" style={{ marginBottom: 16, justifyContent: "center", flexWrap: "wrap" }}>
                            <button className="btn btn-outline btn-sm" onClick={() => {
                                const canvas = document.getElementById("qr-canvas") as HTMLCanvasElement;
                                if (canvas) {
                                    const a = document.createElement("a");
                                    a.href = canvas.toDataURL("image/png");
                                    a.download = `Table-${qrResult.table_number}-Kiosk-QR.png`;
                                    a.click();
                                }
                            }}>
                                <Download size={14} />
                                <span>Download QR</span>
                            </button>
                            <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={() => launchKioskFullscreen(qrResult.kiosk_path || `/table/${qrResult.token}`)}
                            >
                                <Tablet size={14} />
                                <span>Open Kiosk UI</span>
                            </button>
                            <a
                                className="btn btn-outline btn-sm"
                                href={qrResult.wa_link}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{ display: "inline-flex", textDecoration: "none" }}
                            >
                                <ExternalLink size={14} />
                                <span>WhatsApp Link</span>
                            </a>
                        </div>

                        <div style={{ background: "var(--bg-base)", padding: 12, borderRadius: 8, wordBreak: "break-all", fontSize: "0.8rem", color: "var(--green)", marginBottom: 16 }}>
                            {`${window.location.origin}${qrResult.kiosk_path || `/table/${qrResult.token}`}`}
                        </div>

                        <div style={{ textAlign: "center" }}>
                            <button className="btn btn-outline" onClick={() => setQrResult(null)}>Close</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
