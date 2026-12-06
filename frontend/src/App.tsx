import { useState, useEffect, lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate, NavLink, useNavigate } from "react-router-dom";
import {
    UtensilsCrossed,
    Tablet,
    Receipt,
    BookOpen,
    Armchair,
    Users,
    BarChart3,
    Building2,
    Globe,
    KeyRound,
    LogOut,
    Menu as MenuIcon,
    Moon,
    Sun,
    CreditCard,
} from "lucide-react";
import { BranchProvider, useBranch } from "./context/BranchContext";
import client from "./api/client";

// Code-split routes with React.lazy
const Login = lazy(() => import("./pages/Login"));
const OrdersBoard = lazy(() => import("./pages/OrdersBoard"));
const Billing = lazy(() => import("./pages/Billing"));
const MenuAdmin = lazy(() => import("./pages/admin/MenuAdmin"));
const TablesAdmin = lazy(() => import("./pages/admin/TablesAdmin"));
const StaffAdmin = lazy(() => import("./pages/admin/StaffAdmin"));
const DailyReport = lazy(() => import("./pages/admin/DailyReport"));
const BranchAdmin = lazy(() => import("./pages/admin/BranchAdmin"));
const SubscriptionsAdmin = lazy(() => import("./pages/admin/SubscriptionsAdmin"));
const SystemAdmin = lazy(() => import("./pages/admin/SystemAdmin"));
const OwnerAnalytics = lazy(() => import("./pages/admin/OwnerAnalytics"));
const TableKiosk = lazy(() => import("./pages/kiosk/TableKiosk"));


function isLoggedIn() {
    return !!localStorage.getItem("hd_token");
}

function getRole() {
    try {
        const s = JSON.parse(localStorage.getItem("hd_staff") || "{}");
        return s.role || "";
    } catch {
        return "";
    }
}

function getDefaultHomePath(role: string) {
    if (role === "SYSTEM_ADMIN") return "/system";
    return "/orders";
}

function RequireRole({ allowedRoles, children }: { allowedRoles: string[]; children: React.ReactElement }) {
    const role = getRole();
    if (!role) return <Navigate to="/login" replace />;
    if (!allowedRoles.includes(role)) {
        return <Navigate to={getDefaultHomePath(role)} replace />;
    }
    return children;
}

function BranchSelector() {
    const { branches, selectedBranchId, setSelectedBranch } = useBranch();

    if (branches.length === 0) return null;

    return (
        <div style={{ padding: "0 14px", marginBottom: "16px" }}>
            <label style={{ fontSize: "0.65rem", textTransform: "uppercase", color: "var(--text-muted)", display: "block", marginBottom: "4px" }}>Active Branch</label>
            <select
                className="select"
                style={{ width: "100%", fontSize: "0.8rem", padding: "6px" }}
                value={selectedBranchId}
                onChange={(e) => setSelectedBranch(e.target.value)}
            >
                {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
        </div>
    );
}

function Sidebar({
    isOpen,
    hideSidebar,
    openPasswordModal,
    theme,
    toggleTheme,
}: {
    isOpen: boolean;
    hideSidebar: () => void;
    openPasswordModal: () => void;
    theme: "light" | "dark";
    toggleTheme: () => void;
}) {
    const navigate = useNavigate();
    const role = getRole();
    const staff = JSON.parse(localStorage.getItem("hd_staff") || "{}");

    function logout() {
        localStorage.clear();
        navigate("/login");
    }

    function openKioskFullscreen() {
        hideSidebar();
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
        navigate("/kiosk");
    }

    return (
        <aside className={`sidebar ${isOpen ? "open" : ""}`}>
            <div className="logo" style={{ flexDirection: "column", alignItems: "flex-start", height: "auto", gap: "2px", flexShrink: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <div className="logo-dot" />
                    <span style={{ fontSize: "1.02rem", fontWeight: 700, letterSpacing: "-0.02em" }}>{staff.restaurant_name || "HelloDine"}</span>
                </div>
                {staff.restaurant_name && (
                    <div style={{ fontSize: "0.68rem", color: "var(--text-muted)", fontWeight: 500, marginLeft: "16px" }}>
                        Powered by HelloDine
                    </div>
                )}
            </div>

            <div style={{ padding: "6px 10px 10px", marginBottom: "4px", borderBottom: "1px solid var(--border)", flexShrink: 0 }}>
                <div style={{ fontSize: "0.84rem", fontWeight: 600, color: "var(--text)" }}>{staff.name}</div>
                <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.04em", marginTop: "1px" }}>
                    {(staff.role || "").replace(/_/g, " ")}
                </div>
            </div>

            <div className="sidebar-nav">
                {role === "SUPER_ADMIN" && <BranchSelector />}

                {role !== "SYSTEM_ADMIN" && (
                    <NavLink to="/orders" className={({ isActive }) => `nav-link${isActive ? " active" : ""}`} onClick={hideSidebar} style={{ flexShrink: 0 }}>
                        <UtensilsCrossed size={16} strokeWidth={1.9} />
                        <span>Orders</span>
                    </NavLink>
                )}

                {(role === "SUPER_ADMIN" || role === "BRANCH_ADMIN") && (
                    <button type="button" className="nav-link" onClick={openKioskFullscreen} style={{ flexShrink: 0 }}>
                        <Tablet size={16} strokeWidth={1.9} />
                        <span>Table Kiosk</span>
                    </button>
                )}

                {(role === "CASHIER" || role === "BRANCH_ADMIN" || role === "SUPER_ADMIN") && (
                    <NavLink to="/billing" className={({ isActive }) => `nav-link${isActive ? " active" : ""}`} onClick={hideSidebar} style={{ flexShrink: 0 }}>
                        <Receipt size={16} strokeWidth={1.9} />
                        <span>Billing</span>
                    </NavLink>
                )}

                {(role === "BRANCH_ADMIN" || role === "SUPER_ADMIN") && (
                    <>
                        <div className="sidebar-section-label">Management</div>
                        <NavLink to="/admin/menu" className={({ isActive }) => `nav-link${isActive ? " active" : ""}`} onClick={hideSidebar} style={{ flexShrink: 0 }}>
                            <BookOpen size={16} strokeWidth={1.9} />
                            <span>Menu</span>
                        </NavLink>
                        <NavLink to="/admin/tables" className={({ isActive }) => `nav-link${isActive ? " active" : ""}`} onClick={hideSidebar} style={{ flexShrink: 0 }}>
                            <Armchair size={16} strokeWidth={1.9} />
                            <span>Tables & QR</span>
                        </NavLink>
                        <NavLink to="/admin/staff" className={({ isActive }) => `nav-link${isActive ? " active" : ""}`} onClick={hideSidebar} style={{ flexShrink: 0 }}>
                            <Users size={16} strokeWidth={1.9} />
                            <span>Staff</span>
                        </NavLink>
                        <NavLink to="/admin/report" className={({ isActive }) => `nav-link${isActive ? " active" : ""}`} onClick={hideSidebar} style={{ flexShrink: 0 }}>
                            <BarChart3 size={16} strokeWidth={1.9} />
                            <span>Daily Report</span>
                        </NavLink>
                        {role === "SUPER_ADMIN" && (
                            <NavLink to="/admin/branches" className={({ isActive }) => `nav-link${isActive ? " active" : ""}`} onClick={hideSidebar} style={{ flexShrink: 0 }}>
                                <Building2 size={16} strokeWidth={1.9} />
                                <span>Branches</span>
                            </NavLink>
                        )}
                        {(role === "SUPER_ADMIN" || role === "BRANCH_ADMIN") && (
                            <NavLink to="/admin/subscriptions" className={({ isActive }) => `nav-link${isActive ? " active" : ""}`} onClick={hideSidebar} style={{ flexShrink: 0 }}>
                                <CreditCard size={16} strokeWidth={1.9} />
                                <span>Subscriptions</span>
                            </NavLink>
                        )}
                    </>
                )}

                {role === "SYSTEM_ADMIN" && (
                    <>
                        <div className="sidebar-section-label">Platform</div>
                        <NavLink to="/system" end className={({ isActive }) => `nav-link${isActive ? " active" : ""}`} onClick={hideSidebar} style={{ flexShrink: 0 }}>
                            <Globe size={16} strokeWidth={1.9} />
                            <span>System Dashboard</span>
                        </NavLink>
                        <NavLink to="/system/analytics" className={({ isActive }) => `nav-link${isActive ? " active" : ""}`} onClick={hideSidebar} style={{ flexShrink: 0 }}>
                            <BarChart3 size={16} strokeWidth={1.9} />
                            <span>Owner Analytics</span>
                        </NavLink>
                    </>
                )}
            </div>

            <div className="sidebar-footer">
                <button type="button" className="nav-link" onClick={toggleTheme} style={{ flexShrink: 0 }}>
                    {theme === "dark" ? <Sun size={16} strokeWidth={1.9} /> : <Moon size={16} strokeWidth={1.9} />}
                    <span>{theme === "dark" ? "Light Mode" : "Dark Mode"}</span>
                </button>

                <button className="nav-link" onClick={() => { hideSidebar(); openPasswordModal(); }} style={{ flexShrink: 0 }}>
                    <KeyRound size={16} strokeWidth={1.9} />
                    <span>Change Password</span>
                </button>

                <button className="nav-link" onClick={logout} style={{ color: "var(--red)", flexShrink: 0 }}>
                    <LogOut size={16} strokeWidth={1.9} style={{ color: "var(--red)" }} />
                    <span>Sign Out</span>
                </button>
            </div>
        </aside>
    );
}

function PasswordModal({ onClose }: { onClose: () => void }) {
    const [current, setCurrent] = useState("");
    const [newPass, setNewPass] = useState("");
    const [loading, setLoading] = useState(false);

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setLoading(true);
        try {
            await client.post("/auth/change-password", {
                current_password: current,
                new_password: newPass
            });
            alert("Password changed successfully!");
            onClose();
        } catch (err: any) {
            alert(err.response?.data?.detail || "Failed to change password");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="modal-overlay">
            <div className="modal" style={{ maxWidth: "400px" }}>
                <h2>Change Password</h2>
                <form onSubmit={handleSubmit} style={{ marginTop: "20px" }}>
                    <div className="input-group">
                        <label className="input-label">Current Password</label>
                        <input type="password" required className="input" value={current} onChange={e => setCurrent(e.target.value)} />
                    </div>
                    <div className="input-group">
                        <label className="input-label">New Password</label>
                        <input type="password" required className="input" value={newPass} onChange={e => setNewPass(e.target.value)} />
                    </div>
                    <div style={{ display: "flex", gap: "12px", marginTop: "24px" }}>
                        <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={loading}>
                            {loading ? "Changing..." : "Update Password"}
                        </button>
                        <button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button>
                    </div>
                </form>
            </div>
        </div>
    );
}

function ProtectedLayout({ theme, toggleTheme }: { theme: "light" | "dark"; toggleTheme: () => void }) {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [showPasswordModal, setShowPasswordModal] = useState(false);

    const staff = JSON.parse(localStorage.getItem("hd_staff") || "{}");
    const restaurantName = staff.restaurant_name || "HelloDine";

    useEffect(() => {
        document.title = `${restaurantName} | HelloDine`;
    }, [restaurantName]);

    if (!isLoggedIn()) return <Navigate to="/login" replace />;

    return (
        <div className="app-shell">
            <div className={`sidebar-overlay ${sidebarOpen ? "show" : ""}`} onClick={() => setSidebarOpen(false)} />
            <Sidebar
                isOpen={sidebarOpen}
                hideSidebar={() => setSidebarOpen(false)}
                openPasswordModal={() => setShowPasswordModal(true)}
                theme={theme}
                toggleTheme={toggleTheme}
            />
            <main className="main-content">
                <header className="mobile-header">
                    <button className="menu-btn" onClick={() => setSidebarOpen(true)} aria-label="Open menu">
                        <MenuIcon size={18} />
                    </button>
                    <div className="logo-text" style={{ fontSize: "0.95rem", flex: 1 }}>
                        {JSON.parse(localStorage.getItem("hd_staff") || "{}").restaurant_name || "HelloDine"}
                    </div>
                    <button className="menu-btn" onClick={toggleTheme} aria-label="Toggle theme" title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}>
                        {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
                    </button>
                </header>
                <Routes>
                    <Route path="/" element={<Navigate to={getDefaultHomePath(getRole())} replace />} />
                    <Route
                        path="/orders"
                        element={
                            <RequireRole allowedRoles={["KITCHEN", "CASHIER", "BRANCH_ADMIN", "SUPER_ADMIN"]}>
                                <OrdersBoard />
                            </RequireRole>
                        }
                    />
                    <Route
                        path="/billing"
                        element={
                            <RequireRole allowedRoles={["CASHIER", "BRANCH_ADMIN", "SUPER_ADMIN"]}>
                                <Billing />
                            </RequireRole>
                        }
                    />
                    <Route
                        path="/admin/menu"
                        element={
                            <RequireRole allowedRoles={["BRANCH_ADMIN", "SUPER_ADMIN"]}>
                                <MenuAdmin />
                            </RequireRole>
                        }
                    />
                    <Route
                        path="/admin/tables"
                        element={
                            <RequireRole allowedRoles={["BRANCH_ADMIN", "SUPER_ADMIN"]}>
                                <TablesAdmin />
                            </RequireRole>
                        }
                    />
                    <Route
                        path="/admin/staff"
                        element={
                            <RequireRole allowedRoles={["BRANCH_ADMIN", "SUPER_ADMIN"]}>
                                <StaffAdmin />
                            </RequireRole>
                        }
                    />
                    <Route
                        path="/admin/report"
                        element={
                            <RequireRole allowedRoles={["BRANCH_ADMIN", "SUPER_ADMIN"]}>
                                <DailyReport />
                            </RequireRole>
                        }
                    />
                    <Route
                        path="/admin/branches"
                        element={
                            <RequireRole allowedRoles={["SUPER_ADMIN"]}>
                                <BranchAdmin />
                            </RequireRole>
                        }
                    />
                    <Route
                        path="/admin/subscriptions"
                        element={
                            <RequireRole allowedRoles={["BRANCH_ADMIN", "SUPER_ADMIN"]}>
                                <SubscriptionsAdmin />
                            </RequireRole>
                        }
                    />
                    <Route
                        path="/system"
                        element={
                            <RequireRole allowedRoles={["SYSTEM_ADMIN"]}>
                                <SystemAdmin />
                            </RequireRole>
                        }
                    />
                    <Route
                        path="/system/analytics"
                        element={
                            <RequireRole allowedRoles={["SYSTEM_ADMIN"]}>
                                <OwnerAnalytics />
                            </RequireRole>
                        }
                    />
                    <Route path="*" element={<Navigate to={getDefaultHomePath(getRole())} replace />} />
                </Routes>
            </main>

            {showPasswordModal && <PasswordModal onClose={() => setShowPasswordModal(false)} />}
        </div>
    );
}

function PageLoader() {
    return (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "60vh", color: "var(--text-muted)" }}>
            <div style={{ textAlign: "center" }}>
                <div className="spinner" style={{ margin: "0 auto 12px" }}></div>
                <div style={{ fontSize: "0.85rem" }}>Loading...</div>
            </div>
        </div>
    );
}

export default function App() {
    const [theme, setTheme] = useState<"light" | "dark">(() => {
        const saved = localStorage.getItem("hd_theme");
        return saved === "dark" ? "dark" : "light";
    });

    useEffect(() => {
        document.documentElement.setAttribute("data-theme", theme);
        localStorage.setItem("hd_theme", theme);
    }, [theme]);

    function toggleTheme() {
        setTheme((prev) => (prev === "dark" ? "light" : "dark"));
    }

    return (
        <BranchProvider>
            <BrowserRouter>
                <Suspense fallback={<PageLoader />}>
                    <Routes>
                        <Route path="/login" element={<Login />} />
                        <Route path="/kiosk" element={<TableKiosk />} />
                        <Route path="/table/:token" element={<TableKiosk />} />
                        <Route path="/*" element={<ProtectedLayout theme={theme} toggleTheme={toggleTheme} />} />
                    </Routes>
                </Suspense>
            </BrowserRouter>
        </BranchProvider>
    );
}

