import { useState, FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { UtensilsCrossed, Tablet, ArrowRight } from "lucide-react";
import api from "../api/client";

export default function Login() {
    const navigate = useNavigate();
    const [phone, setPhone] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    async function handleSubmit(e: FormEvent) {
        e.preventDefault();
        setLoading(true);
        setError("");
        try {
            const params = new URLSearchParams();
            params.append("username", phone.trim());
            params.append("password", password);
            const res = await api.post("/auth/login", params);
            localStorage.setItem("hd_token", res.data.access_token);
            localStorage.setItem("hd_staff", JSON.stringify(res.data));

            if (res.data.role === "SYSTEM_ADMIN") {
                navigate("/system");
            } else {
                navigate("/orders");
            }
        } catch {
            setError("Invalid phone number or password. Please try again.");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="login-wrap">
            <div className="card login-card">
                <div className="login-logo">
                    <span
                        style={{
                            width: 32,
                            height: 32,
                            borderRadius: 8,
                            background: "var(--accent)",
                            color: "#ffffff",
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                        }}
                    >
                        <UtensilsCrossed size={17} strokeWidth={2.2} />
                    </span>
                    <span>HelloDine</span>
                </div>
                <p className="login-sub">Sign in to your restaurant operations dashboard</p>

                <form onSubmit={handleSubmit}>
                    <div className="input-group">
                        <label className="input-label" htmlFor="phone">Mobile Number or Username</label>
                        <input
                            id="phone"
                            className="input"
                            type="text"
                            placeholder="e.g. 9000000001"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            required
                            autoFocus
                        />
                    </div>
                    <div className="input-group">
                        <label className="input-label" htmlFor="password">Password</label>
                        <input
                            id="password"
                            className="input"
                            type="password"
                            placeholder="Enter your password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                    </div>

                    {error && (
                        <div
                            style={{
                                background: "var(--red-bg)",
                                color: "var(--red)",
                                fontSize: "0.82rem",
                                fontWeight: 500,
                                padding: "8px 12px",
                                borderRadius: "var(--radius-sm)",
                                marginBottom: "14px",
                            }}
                        >
                            {error}
                        </div>
                    )}

                    <button
                        id="login-btn"
                        className="btn btn-primary"
                        style={{ width: "100%", padding: "10px 16px" }}
                        disabled={loading}
                    >
                        <span>{loading ? "Signing in…" : "Sign In"}</span>
                        {!loading && <ArrowRight size={15} />}
                    </button>
                </form>

                <div style={{ marginTop: "20px", paddingTop: "16px", borderTop: "1px solid var(--border)" }}>
                    <a
                        href="/kiosk"
                        className="btn btn-outline"
                        style={{ width: "100%" }}
                    >
                        <Tablet size={15} />
                        <span>Open Table Kiosk Mode</span>
                    </a>
                </div>
            </div>
        </div>
    );
}
