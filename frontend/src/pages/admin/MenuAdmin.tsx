import { useEffect, useState } from "react";
import { Upload, Plus, Pencil, Trash2, Star } from "lucide-react";
import api, { getClientCached, isClientCacheFresh } from "../../api/client";
import MenuImportModal from "../../components/MenuImportModal";
import { useBranch } from "../../context/BranchContext";

export default function MenuAdmin() {
    const { selectedBranchId } = useBranch();
    const initialStaff = (() => {
        try {
            return JSON.parse(localStorage.getItem("hd_staff") || "{}");
        } catch {
            return {};
        }
    })();
    const initialBranchId = initialStaff.branch_id || selectedBranchId || localStorage.getItem("hd_selected_branch") || "";
    const initialCats = initialBranchId ? getClientCached<any[]>(`/menu/categories?branch_id=${initialBranchId}`) || [] : [];
    const initialCatId = initialCats.length > 0 ? initialCats[0].id : "";
    const initialItems = initialBranchId && initialCatId
        ? getClientCached<any[]>(`/menu/items?branch_id=${initialBranchId}&category_id=${initialCatId}`) || []
        : [];

    const [categories, setCategories] = useState<any[]>(initialCats);
    const [items, setItems] = useState<any[]>(initialItems);
    const [selectedCat, setSelectedCat] = useState<string>(initialCatId);
    const [branchId, setBranchId] = useState<string>(initialBranchId);

    // Category Modals
    const [showNewCat, setShowNewCat] = useState(false);
    const [showImportModal, setShowImportModal] = useState(false);
    const [editingCategory, setEditingCategory] = useState<any | null>(null);
    const [catName, setCatName] = useState("");

    // Item Modals
    const [showNewItem, setShowNewItem] = useState(false);
    const [editingItem, setEditingItem] = useState<any | null>(null);
    const [itemForm, setItemForm] = useState({
        name: "",
        base_price: "",
        gst_percent: "5",
        is_veg: true,
        is_bestseller: false,
        description: "",
        category_id: "",
    });

    useEffect(() => {
        if (selectedBranchId && !initialStaff.branch_id) {
            setBranchId(selectedBranchId);
        }
    }, [selectedBranchId]);

    useEffect(() => {
        if (!branchId) return;
        const catUrl = `/menu/categories?branch_id=${branchId}`;
        const cachedCats = getClientCached<any[]>(catUrl, 120_000);
        if (cachedCats && cachedCats.length > 0) {
            setCategories(cachedCats);
            if (!selectedCat) setSelectedCat(cachedCats[0].id);
            if (isClientCacheFresh(catUrl, 90_000)) return;
        }
        api.get(catUrl).then((r) => {
            setCategories(r.data);
            if (r.data.length > 0 && !selectedCat) {
                setSelectedCat(r.data[0].id);
            }
        });
    }, [branchId]);

    useEffect(() => {
        if (!selectedCat || !branchId) return;
        const itemUrl = `/menu/items?branch_id=${branchId}&category_id=${selectedCat}`;
        const cachedItems = getClientCached<any[]>(itemUrl, 120_000);
        if (cachedItems) {
            setItems(cachedItems);
            if (isClientCacheFresh(itemUrl, 90_000)) return;
        }
        api.get(itemUrl).then((r) => setItems(r.data));
    }, [selectedCat, branchId]);

    async function reloadCategories() {
        const r = await api.get(`/menu/categories?branch_id=${branchId}`);
        setCategories(r.data);
    }

    async function reloadItems() {
        const r = await api.get(`/menu/items?branch_id=${branchId}&category_id=${selectedCat}`);
        setItems(r.data);
    }

    const [submitting, setSubmitting] = useState(false);

    // ── Category Actions ────────────────────────────────────────────────────────
    async function createCategory() {
        if (!catName.trim() || submitting) return;
        setSubmitting(true);
        try {
            await api.post("/menu/categories", { branch_id: branchId, name: catName.trim(), sort_order: categories.length });
            setCatName("");
            setShowNewCat(false);
            await reloadCategories();
        } finally {
            setSubmitting(false);
        }
    }

    async function updateCategory() {
        if (!editingCategory || !catName.trim() || submitting) return;
        setSubmitting(true);
        try {
            await api.patch(`/menu/categories/${editingCategory.id}`, { name: catName.trim() });
            setEditingCategory(null);
            setCatName("");
            await reloadCategories();
        } finally {
            setSubmitting(false);
        }
    }

    async function deleteCategory(cat: any) {
        if (submitting || !window.confirm(`Are you sure you want to delete category "${cat.name}"?`)) return;
        setSubmitting(true);
        try {
            await api.delete(`/menu/categories/${cat.id}`);
            if (selectedCat === cat.id) {
                setSelectedCat("");
                setItems([]);
            }
            await reloadCategories();
        } finally {
            setSubmitting(false);
        }
    }

    // ── Item Actions ────────────────────────────────────────────────────────────
    async function createItem() {
        if (!itemForm.name.trim() || !itemForm.base_price || submitting) return;
        setSubmitting(true);
        try {
            await api.post("/menu/items", {
                ...itemForm,
                branch_id: branchId,
                category_id: selectedCat,
                base_price: parseFloat(itemForm.base_price),
                gst_percent: parseInt(itemForm.gst_percent),
            });
            setShowNewItem(false);
            setItemForm({ name: "", base_price: "", gst_percent: "5", is_veg: true, is_bestseller: false, description: "", category_id: "" });
            await reloadItems();
        } finally {
            setSubmitting(false);
        }
    }

    async function updateItem() {
        if (!editingItem || !itemForm.name.trim() || !itemForm.base_price || submitting) return;
        setSubmitting(true);
        try {
            await api.patch(`/menu/items/${editingItem.id}`, {
                name: itemForm.name.trim(),
                description: itemForm.description.trim(),
                base_price: parseFloat(itemForm.base_price),
                gst_percent: parseInt(itemForm.gst_percent),
                is_veg: itemForm.is_veg,
                is_bestseller: itemForm.is_bestseller,
                category_id: itemForm.category_id || selectedCat,
            });
            setEditingItem(null);
            await reloadItems();
        } finally {
            setSubmitting(false);
        }
    }

    async function deleteItem(item: any) {
        if (submitting || !window.confirm(`Are you sure you want to delete "${item.name}" from the menu?`)) return;
        setSubmitting(true);
        try {
            await api.delete(`/menu/items/${item.id}`);
            await reloadItems();
        } finally {
            setSubmitting(false);
        }
    }

    async function toggleBestseller(item: any) {
        if (submitting) return;
        setSubmitting(true);
        try {
            await api.patch(`/menu/items/${item.id}`, { is_bestseller: !item.is_bestseller });
            await reloadItems();
        } finally {
            setSubmitting(false);
        }
    }

    async function toggleAvailability(item: any) {
        if (submitting) return;
        setSubmitting(true);
        try {
            await api.patch(`/menu/items/${item.id}`, { is_available: !item.is_available });
            await reloadItems();
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div>
            <div className="page-header">
                <div>
                    <h1 className="page-title">Menu Management</h1>
                    <p className="page-sub">Manage food categories, items, prices, and chef bestsellers</p>
                </div>
                <div className="flex gap-2">
                    <button className="btn btn-outline btn-sm" onClick={() => setShowImportModal(true)}>
                        <Upload size={14} />
                        <span>Import Menu</span>
                    </button>
                    <button className="btn btn-primary btn-sm" onClick={() => { setCatName(""); setShowNewCat(true); }}>
                        <Plus size={14} />
                        <span>New Category</span>
                    </button>
                </div>
            </div>

            <div style={{ display: "flex", gap: 20, alignItems: "stretch", height: "calc(100dvh - 160px)", flexWrap: "wrap" }}>
                {/* Categories sidebar */}
                <div
                    className="card"
                    style={{
                        width: 268,
                        flexShrink: 0,
                        padding: "14px 12px",
                        background: "var(--bg-card)",
                        border: "1px solid var(--border)",
                        borderRadius: "var(--radius)",
                        boxShadow: "var(--shadow)",
                        height: "100%",
                        display: "flex",
                        flexDirection: "column",
                    }}
                >
                    <div className="flex justify-between items-center" style={{ marginBottom: 10, paddingBottom: 10, borderBottom: "1px solid var(--border)", flexShrink: 0 }}>
                        <span className="text-muted text-xs" style={{ fontWeight: 700, letterSpacing: "0.06em" }}>CATEGORIES</span>
                        <span className="badge" style={{ background: "var(--accent-glow)", color: "var(--accent)" }}>{categories.length}</span>
                    </div>

                    <div style={{ display: "flex", flexDirection: "column", gap: 4, overflowY: "auto", paddingRight: 2, flex: 1 }}>
                        {categories.map((c) => (
                            <div
                                key={c.id}
                                style={{
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "space-between",
                                    background: selectedCat === c.id ? "var(--accent-glow)" : "transparent",
                                    border: selectedCat === c.id ? "1px solid var(--accent)" : "1px solid transparent",
                                    borderRadius: "var(--radius-sm)",
                                    padding: "7px 10px",
                                    transition: "var(--transition)",
                                }}
                            >
                                <button
                                    type="button"
                                    style={{
                                        border: "none",
                                        background: "transparent",
                                        textAlign: "left",
                                        flex: 1,
                                        fontWeight: selectedCat === c.id ? 600 : 500,
                                        fontSize: "0.875rem",
                                        color: selectedCat === c.id ? "var(--accent)" : "var(--text)",
                                        cursor: "pointer",
                                        padding: 0,
                                    }}
                                    onClick={() => setSelectedCat(c.id)}
                                >
                                    {c.name}
                                </button>
                                <div className="flex gap-1" style={{ opacity: selectedCat === c.id ? 1 : 0.6 }}>
                                    <button
                                        type="button"
                                        style={{ background: "none", border: "none", cursor: "pointer", padding: "3px 4px", color: "var(--text-muted)", display: "inline-flex" }}
                                        title="Edit Category Name"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setEditingCategory(c);
                                            setCatName(c.name);
                                        }}
                                    >
                                        <Pencil size={13} />
                                    </button>
                                    <button
                                        type="button"
                                        style={{ background: "none", border: "none", cursor: "pointer", padding: "3px 4px", color: "var(--red)", display: "inline-flex" }}
                                        title="Delete Category"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            deleteCategory(c);
                                        }}
                                    >
                                        <Trash2 size={13} />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Items table */}
                <div style={{ flex: 1, minWidth: 320, display: "flex", flexDirection: "column", height: "100%" }}>
                    {selectedCat ? (
                        <>
                            <div className="flex justify-between items-center mb-3" style={{ flexShrink: 0 }}>
                                <span style={{ fontWeight: 600, fontSize: "0.92rem", color: "var(--text)" }}>
                                    {categories.find((c) => c.id === selectedCat)?.name || "Dishes"}{" "}
                                    <span className="text-muted" style={{ fontWeight: 500 }}>({items.length} items)</span>
                                </span>
                                <button
                                    className="btn btn-primary btn-sm"
                                    onClick={() => {
                                        setItemForm({
                                            name: "",
                                            base_price: "",
                                            gst_percent: "5",
                                            is_veg: true,
                                            is_bestseller: false,
                                            description: "",
                                            category_id: selectedCat,
                                        });
                                        setShowNewItem(true);
                                    }}
                                >
                                    <Plus size={14} />
                                    <span>Add Dish</span>
                                </button>
                            </div>
                            <div
                                className="card"
                                style={{
                                    background: "var(--bg-card)",
                                    border: "1px solid var(--border)",
                                    borderRadius: "var(--radius)",
                                    boxShadow: "var(--shadow)",
                                    flex: 1,
                                    padding: 0,
                                    overflow: "hidden",
                                    display: "flex",
                                    flexDirection: "column",
                                }}
                            >
                                <div style={{ flex: 1, overflowY: "auto", overflowX: "auto" }}>
                                    <table style={{ width: "100%", borderCollapse: "collapse" }}>
                                        <thead>
                                            <tr>
                                                <th style={{ position: "sticky", top: 0, zIndex: 10 }}>Dish Name</th>
                                                <th style={{ position: "sticky", top: 0, zIndex: 10 }}>Type</th>
                                                <th style={{ position: "sticky", top: 0, zIndex: 10 }}>Price</th>
                                                <th style={{ position: "sticky", top: 0, zIndex: 10 }}>GST</th>
                                                <th style={{ position: "sticky", top: 0, zIndex: 10 }}>Bestseller</th>
                                                <th style={{ position: "sticky", top: 0, zIndex: 10 }}>Status</th>
                                                <th style={{ position: "sticky", top: 0, zIndex: 10, textAlign: "right" }}>Actions</th>
                                            </tr>
                                        </thead>
                                    <tbody>
                                        {items.length === 0 ? (
                                            <tr>
                                                <td colSpan={7} className="text-muted text-center" style={{ padding: 28 }}>
                                                    No dishes in this category yet. Click "Add Dish" above.
                                                </td>
                                            </tr>
                                        ) : (
                                            items.map((item) => (
                                                <tr key={item.id}>
                                                    <td>
                                                        <div style={{ fontWeight: 600, color: "var(--text)" }}>{item.name}</div>
                                                        {item.description && (
                                                            <div className="text-muted" style={{ fontSize: "0.78rem" }}>
                                                                {item.description}
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td>
                                                        {item.is_veg ? (
                                                            <span className="badge badge-veg" style={{ gap: 5 }}>
                                                                <span className="fssai-mark fssai-veg" style={{ width: 11, height: 11 }} />
                                                                <span>Veg</span>
                                                            </span>
                                                        ) : (
                                                            <span className="badge badge-nonveg" style={{ gap: 5 }}>
                                                                <span className="fssai-mark fssai-nonveg" style={{ width: 11, height: 11 }} />
                                                                <span>Non-Veg</span>
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td style={{ fontWeight: 600 }}>₹{Number(item.base_price).toFixed(2)}</td>
                                                    <td>{item.gst_percent}%</td>
                                                    <td>
                                                        <button
                                                            className={`btn btn-sm ${item.is_bestseller ? "btn-primary" : "btn-outline"}`}
                                                            style={{ fontSize: "0.75rem", padding: "4px 9px" }}
                                                            onClick={() => toggleBestseller(item)}
                                                            title="Toggle Chef Recommendation"
                                                        >
                                                            <Star size={12} fill={item.is_bestseller ? "currentColor" : "none"} />
                                                            <span>{item.is_bestseller ? "Bestseller" : "Mark Best"}</span>
                                                        </button>
                                                    </td>
                                                    <td>
                                                        <span className={`badge ${item.is_available ? "badge-ready" : "badge-cancelled"}`}>
                                                            {item.is_available ? "Available" : "Disabled"}
                                                        </span>
                                                    </td>
                                                    <td>
                                                        <div className="flex gap-2 justify-end">
                                                            <button
                                                                className="btn btn-outline btn-sm"
                                                                style={{ padding: "4px 8px", fontSize: "0.75rem" }}
                                                                onClick={() => toggleAvailability(item)}
                                                            >
                                                                {item.is_available ? "Disable" : "Enable"}
                                                            </button>
                                                            <button
                                                                className="btn btn-outline btn-sm"
                                                                style={{ padding: "4px 8px", fontSize: "0.75rem" }}
                                                                title="Edit Dish"
                                                                onClick={() => {
                                                                    setEditingItem(item);
                                                                    setItemForm({
                                                                        name: item.name,
                                                                        base_price: String(item.base_price),
                                                                        gst_percent: String(item.gst_percent || 5),
                                                                        is_veg: item.is_veg,
                                                                        is_bestseller: item.is_bestseller,
                                                                        description: item.description || "",
                                                                        category_id: item.category_id || selectedCat,
                                                                    });
                                                                }}
                                                            >
                                                                <Pencil size={12} />
                                                                <span>Edit</span>
                                                            </button>
                                                            <button
                                                                className="btn btn-outline btn-sm"
                                                                style={{ padding: "4px 8px", fontSize: "0.75rem", borderColor: "var(--red)", color: "var(--red)" }}
                                                                title="Delete Dish"
                                                                onClick={() => deleteItem(item)}
                                                            >
                                                                <Trash2 size={12} />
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
                            </div>
                        </>
                    ) : (
                        <p className="text-muted">Select a category to view dishes</p>
                    )}
                </div>
            </div>

            {/* New Category Modal */}
            {showNewCat && (
                <div className="modal-overlay" onClick={() => setShowNewCat(false)}>
                    <div className="card modal" onClick={(e) => e.stopPropagation()}>
                        <h2 style={{ marginBottom: 20 }}>+ New Menu Category</h2>
                        <div className="input-group">
                            <label className="input-label">Category Name</label>
                            <input
                                className="input"
                                placeholder="e.g. Starters, Tandoor, Main Course, Desserts"
                                value={catName}
                                onChange={(e) => setCatName(e.target.value)}
                                autoFocus
                            />
                        </div>
                        <div className="flex gap-2 justify-end">
                            <button className="btn btn-outline" onClick={() => setShowNewCat(false)} disabled={submitting}>Cancel</button>
                            <button className="btn btn-primary" onClick={createCategory} disabled={submitting}>
                                {submitting ? "Creating…" : "Create Category"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Edit Category Modal */}
            {editingCategory && (
                <div className="modal-overlay" onClick={() => !submitting && setEditingCategory(null)}>
                    <div className="card modal" onClick={(e) => e.stopPropagation()}>
                        <h2 style={{ marginBottom: 20, fontSize: "1.15rem", fontWeight: 700 }}>Edit Category Name</h2>
                        <div className="input-group">
                            <label className="input-label">Category Name</label>
                            <input
                                className="input"
                                value={catName}
                                onChange={(e) => setCatName(e.target.value)}
                                autoFocus
                            />
                        </div>
                        <div className="flex gap-2 justify-end">
                            <button className="btn btn-outline" onClick={() => setEditingCategory(null)} disabled={submitting}>Cancel</button>
                            <button className="btn btn-primary" onClick={updateCategory} disabled={submitting}>
                                {submitting ? "Saving…" : "Save Changes"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* New / Edit Item Modal */}
            {(showNewItem || editingItem) && (
                <div className="modal-overlay" onClick={() => { if (!submitting) { setShowNewItem(false); setEditingItem(null); } }}>
                    <div className="card modal" onClick={(e) => e.stopPropagation()}>
                        <h2 style={{ marginBottom: 20 }}>
                            {editingItem ? `Edit Dish: ${editingItem.name}` : "Add New Menu Item"}
                        </h2>
                        <div className="input-group">
                            <label className="input-label">Dish Name</label>
                            <input
                                className="input"
                                placeholder="e.g. Paneer Butter Masala, Butter Naan"
                                value={itemForm.name}
                                onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })}
                                autoFocus
                            />
                        </div>
                        <div className="input-group">
                            <label className="input-label">Description / Preparation Info</label>
                            <input
                                className="input"
                                placeholder="e.g. Rich cashew gravy with cottage cheese cubes"
                                value={itemForm.description}
                                onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })}
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div className="input-group">
                                <label className="input-label">Base Price (₹)</label>
                                <input
                                    className="input"
                                    type="number"
                                    placeholder="250"
                                    value={itemForm.base_price}
                                    onChange={(e) => setItemForm({ ...itemForm, base_price: e.target.value })}
                                />
                            </div>
                            <div className="input-group">
                                <label className="input-label">GST %</label>
                                <select
                                    className="select"
                                    style={{ width: "100%" }}
                                    value={itemForm.gst_percent}
                                    onChange={(e) => setItemForm({ ...itemForm, gst_percent: e.target.value })}
                                >
                                    <option value="0">0%</option>
                                    <option value="5">5% (Restaurant Standard)</option>
                                    <option value="12">12%</option>
                                    <option value="18">18%</option>
                                </select>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="input-group">
                                <label className="input-label">Food Type</label>
                                <select
                                    className="select"
                                    style={{ width: "100%" }}
                                    value={itemForm.is_veg ? "veg" : "nonveg"}
                                    onChange={(e) => setItemForm({ ...itemForm, is_veg: e.target.value === "veg" })}
                                >
                                    <option value="veg">Pure Veg</option>
                                    <option value="nonveg">Non-Veg</option>
                                </select>
                            </div>
                            <div className="input-group">
                                <label className="input-label">Category</label>
                                <select
                                    className="select"
                                    style={{ width: "100%" }}
                                    value={itemForm.category_id || selectedCat}
                                    onChange={(e) => setItemForm({ ...itemForm, category_id: e.target.value })}
                                >
                                    {categories.map((c) => (
                                        <option key={c.id} value={c.id}>
                                            {c.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="input-group" style={{ marginTop: 8 }}>
                            <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: "0.9rem" }}>
                                <input
                                    type="checkbox"
                                    checked={itemForm.is_bestseller}
                                    onChange={(e) => setItemForm({ ...itemForm, is_bestseller: e.target.checked })}
                                />
                                Mark as Chef's Bestseller (Recommended to customers)
                            </label>
                        </div>

                        <div className="flex gap-2 justify-end" style={{ marginTop: 16 }}>
                            <button
                                className="btn btn-outline"
                                onClick={() => { setShowNewItem(false); setEditingItem(null); }}
                                disabled={submitting}
                            >
                                Cancel
                            </button>
                            <button
                                className="btn btn-primary"
                                onClick={editingItem ? updateItem : createItem}
                                disabled={submitting}
                            >
                                {submitting ? "Saving…" : editingItem ? "Save Dish Changes" : "Add Food Item"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
            {showImportModal && branchId && (
                <MenuImportModal
                    branchId={branchId}
                    onClose={() => setShowImportModal(false)}
                    onSuccess={async () => {
                        await reloadCategories();
                        if (selectedCat) await reloadItems();
                    }}
                />
            )}
        </div>
    );
}
