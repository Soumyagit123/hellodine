import { useEffect, useState } from "react";
import {
  ArrowRight,
  Check,
  FileSpreadsheet,
  Mic,
  ChefHat,
  IndianRupee,
  Clock,
  ShieldCheck,
  Phone,
  Mail,
  MapPin,
  BarChart3,
  Building2,
  Ban,
} from "lucide-react";
import InteractiveDemoStage from "./components/InteractiveDemoStage";
import LegalPages, { LegalRoute } from "./components/LegalPages";
import { PRICING_PLANS, SITE_CONFIG } from "./siteConfig";

const LEGAL_ROUTES: LegalRoute[] = ["/privacy", "/terms", "/refund-policy", "/contact"];

function getCurrentRoute(): string {
  const path = window.location.pathname.replace(/\/+$/, "") || "/";
  return path;
}

export default function App() {
  const [route, setRoute] = useState<string>(getCurrentRoute);

  useEffect(() => {
    const onPop = () => setRoute(getCurrentRoute());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  function navigate(path: string) {
    if (path !== route) {
      window.history.pushState({}, "", path);
      setRoute(path);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  const isLegal = LEGAL_ROUTES.includes(route as LegalRoute);

  return (
    <div>
      {/* Sticky Navigation */}
      <header className="site-nav">
        <div className="container nav-inner">
          <a
            href="/"
            className="brand-mark"
            onClick={(e) => {
              e.preventDefault();
              navigate("/");
            }}
          >
            <span className="brand-dot" />
            {SITE_CONFIG.brandName}
          </a>

          {!isLegal && (
            <nav className="nav-links" aria-label="Primary Navigation">
              <a href="#features">Features</a>
              <a href="#how-it-works">How It Works</a>
              <a href="#pricing">Pricing</a>
              <a
                href="/contact"
                onClick={(e) => {
                  e.preventDefault();
                  navigate("/contact");
                }}
              >
                Contact
              </a>
            </nav>
          )}

          <div className="nav-actions">
            <a href={SITE_CONFIG.appLoginUrl} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm">
              Staff Login
            </a>
            <a href={SITE_CONFIG.whatsappLink} target="_blank" rel="noreferrer" className="btn btn-primary btn-sm">
              Book Demo
            </a>
          </div>
        </div>
      </header>

      {isLegal ? (
        <LegalPages route={route as LegalRoute} onBack={() => navigate("/")} />
      ) : (
        <main>
          {/* Hero Section */}
          <section className="hero">
            <div className="container hero-grid">
              <div>
                <div className="eyebrow">Built for Indian Dining Rooms</div>
                <h1 className="hero-title">
                  Turn every table into a <em>self-ordering</em> station.
                </h1>
                <p className="hero-sub">
                  Guests scan your table QR, browse photos, order in seconds, and pay straight to your bank via
                  0%-fee UPI—while your kitchen gets live tickets with zero misheard orders.
                </p>

                <div className="hero-cta">
                  <a href={SITE_CONFIG.whatsappLink} target="_blank" rel="noreferrer" className="btn btn-primary">
                    Book a Live Demo <ArrowRight size={16} />
                  </a>
                  <a href="#pricing" className="btn btn-outline">
                    View Pricing (INR)
                  </a>
                </div>

                <div className="hero-proof">
                  <div>
                    <div className="proof-value">0%</div>
                    <div className="proof-label">Commission on diner UPI bills</div>
                  </div>
                  <div>
                    <div className="proof-value">60 sec</div>
                    <div className="proof-label">AI menu import from Excel/Photo</div>
                  </div>
                  <div>
                    <div className="proof-value">EN · HI · OR</div>
                    <div className="proof-label">Multilingual AI voice waiter</div>
                  </div>
                </div>
              </div>

              <InteractiveDemoStage />
            </div>
          </section>

          {/* Editorial Feature Bento */}
          <section id="features" className="section">
            <div className="container">
              <div className="section-head">
                <div className="eyebrow">Real Capabilities</div>
                <h2 className="section-title">Designed for rush hour, not just screenshots.</h2>
                <p className="section-sub">
                  Every feature in HelloDine solves a daily floor bottleneck—from digitizing paper menus to
                  handling sold-out dishes mid-service without cancelling the entire table&apos;s order.
                </p>
              </div>

              <div className="bento-grid">
                <article className="bento-card col-7">
                  <FileSpreadsheet size={24} color="#d94e1f" style={{ marginBottom: 14 }} />
                  <h3 style={{ fontSize: "1.45rem", marginBottom: 10 }}>
                    AI Menu Scanner — Excel, CSV, PDF &amp; Paper Photos
                  </h3>
                  <p style={{ color: "var(--ink-secondary)", marginBottom: 14 }}>
                    Stop typing 200 dishes one by one. Upload your existing Excel sheet, PDF, or a phone photo of
                    your printed menu card. Our scanner extracts categories, prices, veg/non-veg badges, and GST,
                    highlights any missing prices for quick approval, and publishes your live menu in under a
                    minute.
                  </p>
                  <div style={{ fontSize: "0.82rem", fontWeight: 700, color: "var(--herb)" }}>
                    ✓ Zero-cost local Excel/CSV parsing + Gemini Vision for menu photos
                  </div>
                </article>

                <article className="bento-card col-5">
                  <ChefHat size={24} color="#d94e1f" style={{ marginBottom: 14 }} />
                  <h3 style={{ fontSize: "1.45rem", marginBottom: 10 }}>
                    Live Kitchen Board &amp; Per-Item Reject
                  </h3>
                  <p style={{ color: "var(--ink-secondary)" }}>
                    If Mutton Biryani runs out mid-service, chefs tap ✕ on that single dish without cancelling
                    the rest of the table&apos;s order. The guest&apos;s phone immediately shows an apology popup
                    and recalculates the GST bill automatically.
                  </p>
                </article>

                <article className="bento-card col-5">
                  <IndianRupee size={24} color="#d94e1f" style={{ marginBottom: 14 }} />
                  <h3 style={{ fontSize: "1.45rem", marginBottom: 10 }}>
                    Direct UPI QR Billing (0% Fee)
                  </h3>
                  <p style={{ color: "var(--ink-secondary)" }}>
                    Plug in your restaurant&apos;s own Merchant UPI ID. Diners scan the exact CGST + SGST bill
                    amount on their phone and pay directly into your bank account—zero aggregator commissions.
                  </p>
                </article>

                <article className="bento-card col-7">
                  <Mic size={24} color="#d94e1f" style={{ marginBottom: 14 }} />
                  <h3 style={{ fontSize: "1.45rem", marginBottom: 10 }}>
                    Multilingual AI Waiter (English, Hindi &amp; Odia)
                  </h3>
                  <p style={{ color: "var(--ink-secondary)" }}>
                    Guests can ask for veg starters, chef bestsellers, or their live GST bill by voice or chat.
                    Pair with table tablets or let guests scan from their own smartphones with automatic
                    empty-session expiry when they leave.
                  </p>
                </article>

                <article className="bento-card col-4">
                  <BarChart3 size={24} color="#d94e1f" style={{ marginBottom: 14 }} />
                  <h3 style={{ fontSize: "1.3rem", marginBottom: 8 }}>
                    Live Revenue &amp; GST Analytics
                  </h3>
                  <p style={{ color: "var(--ink-secondary)", fontSize: "0.93rem" }}>
                    Track Today&apos;s Revenue, MTD, Average Order Value (AOV), 7-Day trends, CGST/SGST tax
                    summaries, Top 5 bestselling dishes, and UPI vs. Cash share in real time.
                  </p>
                </article>

                <article className="bento-card col-4">
                  <Building2 size={24} color="#d94e1f" style={{ marginBottom: 14 }} />
                  <h3 style={{ fontSize: "1.3rem", marginBottom: 8 }}>
                    Multi-Branch &amp; Role-Based Staff
                  </h3>
                  <p style={{ color: "var(--ink-secondary)", fontSize: "0.93rem" }}>
                    Manage multiple outlets from one Super Admin login. Dedicated logins for Branch Admins,
                    Chefs (Kitchen Board only), and Cashiers (Billing &amp; Settlement).
                  </p>
                </article>

                <article className="bento-card col-4">
                  <Ban size={24} color="#d94e1f" style={{ marginBottom: 14 }} />
                  <h3 style={{ fontSize: "1.3rem", marginBottom: 8 }}>
                    1-Click Out-of-Stock &amp; Smart QR Reset
                  </h3>
                  <p style={{ color: "var(--ink-secondary)", fontSize: "0.93rem" }}>
                    Disable finished dishes instantly so they dim out on every table menu. Empty QR scans
                    auto-reset cleanly so the next guest always starts fresh.
                  </p>
                </article>
              </div>
            </div>
          </section>

          {/* Real Product Showcase: Owner Analytics Dashboard */}
          <section id="analytics" className="section section-dark">
            <div className="container">
              <div className="section-head" style={{ maxWidth: 740 }}>
                <div className="eyebrow">Owner Command Center</div>
                <h2 className="section-title" style={{ color: "#ffffff" }}>
                  Know your exact revenue, GST &amp; top sellers at a glance.
                </h2>
                <p className="section-sub">
                  No more end-of-night calculator mistakes. HelloDine automatically compiles live daily revenue,
                  statutory CGST/SGST tax breakdowns, bestselling items, and UPI vs. Cash payment splits from
                  every settled table.
                </p>
              </div>

              <div
                style={{
                  borderRadius: 20,
                  overflow: "hidden",
                  border: "1px solid rgba(255,255,255,0.14)",
                  boxShadow: "0 32px 72px rgba(0,0,0,0.5)",
                  background: "#0e111a",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "10px 16px",
                    borderBottom: "1px solid rgba(255,255,255,0.08)",
                    fontSize: "0.76rem",
                    color: "rgba(250,247,242,0.6)",
                  }}
                >
                  <div style={{ display: "flex", gap: 6 }}>
                    <span style={{ width: 10, height: 10, borderRadius: "50%", background: "#ef4444" }} />
                    <span style={{ width: 10, height: 10, borderRadius: "50%", background: "#f59e0b" }} />
                    <span style={{ width: 10, height: 10, borderRadius: "50%", background: "#22c55e" }} />
                  </div>
                  <span>app.hellodine · Restaurant Analytics &amp; Daily GST Report</span>
                  <span style={{ color: "#4ade80", fontWeight: 700 }}>● LIVE</span>
                </div>
                <img
                  src="/analytics-preview.png"
                  alt="HelloDine Restaurant Analytics Dashboard showing Today's Revenue, 7-Day Revenue Trend, Tax & GST Breakdown, Top 5 Items, and Payment Channels"
                  loading="lazy"
                  style={{ width: "100%", display: "block", height: "auto" }}
                />
              </div>
            </div>
          </section>

          {/* 3-Step Onboarding */}
          <section id="how-it-works" className="section section-warm">
            <div className="container">
              <div className="section-head">
                <div className="eyebrow">Go Live in 10 Minutes</div>
                <h2 className="section-title">No expensive POS hardware required.</h2>
                <p className="section-sub">
                  Runs on any existing kitchen tablet, cashier laptop, and every customer&apos;s smartphone
                  browser.
                </p>
              </div>

              <div className="steps-grid">
                <div className="bento-card">
                  <div className="step-num">01</div>
                  <h3 style={{ fontSize: "1.3rem", marginBottom: 8 }}>Upload Your Menu</h3>
                  <p style={{ color: "var(--ink-secondary)", fontSize: "0.94rem" }}>
                    Drop in your Excel sheet, PDF, or menu photo. Review flagged items, set your Merchant UPI ID,
                    and publish.
                  </p>
                </div>

                <div className="bento-card">
                  <div className="step-num">02</div>
                  <h3 style={{ fontSize: "1.3rem", marginBottom: 8 }}>Print Table QR Stands</h3>
                  <p style={{ color: "var(--ink-secondary)", fontSize: "0.94rem" }}>
                    Generate secure per-table QR codes in one click. Place them on tables—no app download needed
                    for guests.
                  </p>
                </div>

                <div className="bento-card">
                  <div className="step-num">03</div>
                  <h3 style={{ fontSize: "1.3rem", marginBottom: 8 }}>Take Orders &amp; Settle</h3>
                  <p style={{ color: "var(--ink-secondary)", fontSize: "0.94rem" }}>
                    Orders appear live on your Kitchen Board with audio/visual alerts. Cashiers close GST bills
                    via UPI or Cash.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Pricing Section (Synced with backend SAAS_PLANS) */}
          <section id="pricing" className="section">
            <div className="container">
              <div className="section-head">
                <div className="eyebrow">Transparent INR Pricing</div>
                <h2 className="section-title">First month free. Keep 100% of your food sales.</h2>
                <p className="section-sub">
                  Every new restaurant starts with a full 30-day free trial—zero setup fees, no per-order
                  commission, and cancel anytime.
                </p>
              </div>

              <div className="free-month-banner">
                <div>
                  <div style={{ fontWeight: 800, fontSize: "1.02rem", color: "var(--herb)" }}>
                    🎁 First Month Subscription is 100% FREE for New Restaurants
                  </div>
                  <div style={{ fontSize: "0.88rem", color: "var(--ink-secondary)", marginTop: 2 }}>
                    Test HelloDine live on your tables for 30 full days with AI Menu Scanner, Kitchen Board &amp;
                    0%-fee UPI billing before paying a single rupee.
                  </div>
                </div>
                <a href={SITE_CONFIG.whatsappLink} target="_blank" rel="noreferrer" className="btn btn-dark btn-sm">
                  Claim Free 1st Month →
                </a>
              </div>

              <div className="pricing-grid">
                {PRICING_PLANS.map((plan) => (
                  <div key={plan.id} className={`price-card ${plan.highlighted ? "featured" : ""}`}>
                    <div>
                      {plan.badge && <span className="price-badge">{plan.badge}</span>}
                      <h3 style={{ fontSize: "1.45rem", marginBottom: 8 }}>{plan.name}</h3>
                      <p
                        style={{
                          fontSize: "0.9rem",
                          color: plan.highlighted ? "rgba(250,247,242,0.72)" : "var(--ink-secondary)",
                        }}
                      >
                        {plan.subtitle}
                      </p>

                      <div className="price-amount">
                        {plan.price}{" "}
                        <span
                          style={{
                            fontFamily: "'Plus Jakarta Sans', sans-serif",
                            fontSize: "0.9rem",
                            fontWeight: 500,
                            opacity: 0.72,
                          }}
                        >
                          {plan.period}
                        </span>
                      </div>

                      <ul className="price-list">
                        {plan.features.map((feat) => (
                          <li key={feat}>
                            <Check size={16} color={plan.highlighted ? "#d94e1f" : "#1b7f4b"} style={{ flexShrink: 0, marginTop: 3 }} />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <a
                      href={SITE_CONFIG.whatsappLink}
                      target="_blank"
                      rel="noreferrer"
                      className={`btn ${plan.highlighted ? "btn-primary" : "btn-dark"}`}
                      style={{ width: "100%" }}
                    >
                      Get Started with {plan.name.split(" ")[0]}
                    </a>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Final CTA Strip */}
          <section className="section section-dark">
            <div className="container" style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 28 }}>
              <div style={{ maxWidth: 620 }}>
                <div className="eyebrow">Ready to Modernize Your Floor?</div>
                <h2 className="section-title" style={{ color: "#ffffff" }}>
                  See HelloDine running on your own menu today.
                </h2>
                <p className="section-sub">
                  Send us your menu photo or Excel sheet on WhatsApp—we&apos;ll set up a live demo table for you
                  in 10 minutes.
                </p>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
                <a href={SITE_CONFIG.whatsappLink} target="_blank" rel="noreferrer" className="btn btn-primary">
                  Book Free Demo <ArrowRight size={16} />
                </a>
                <a
                  href={`tel:${SITE_CONFIG.phoneRaw}`}
                  className="btn btn-outline"
                  style={{ color: "#ffffff", borderColor: "rgba(255,255,255,0.28)" }}
                >
                  <Phone size={15} /> Call {SITE_CONFIG.phone}
                </a>
              </div>
            </div>
          </section>
        </main>
      )}

      {/* Footer with Razorpay-Required Contact & Legal Links */}
      <footer className="site-footer">
        <div className="container">
          <div className="footer-grid">
            <div>
              <div className="brand-mark" style={{ color: "#ffffff", marginBottom: 12 }}>
                <span className="brand-dot" />
                {SITE_CONFIG.brandName}
              </div>
              <p style={{ fontSize: "0.9rem", maxWidth: "34ch", lineHeight: 1.6 }}>
                Smart table QR ordering, live kitchen display, AI menu digitization, and 0%-fee UPI billing built
                for Indian restaurants.
              </p>
            </div>

            <div>
              <div className="footer-title">Product</div>
              <ul className="footer-links">
                <li>
                  <a href="#features" onClick={() => isLegal && navigate("/")}>
                    Features
                  </a>
                </li>
                <li>
                  <a href="#how-it-works" onClick={() => isLegal && navigate("/")}>
                    How It Works
                  </a>
                </li>
                <li>
                  <a href="#pricing" onClick={() => isLegal && navigate("/")}>
                    Pricing (INR)
                  </a>
                </li>
                <li>
                  <a href={SITE_CONFIG.appLoginUrl} target="_blank" rel="noreferrer">
                    Staff &amp; Admin Login
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <div className="footer-title">Legal &amp; Policies</div>
              <ul className="footer-links">
                <li>
                  <button type="button" className="link-btn" onClick={() => navigate("/privacy")}>
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button type="button" className="link-btn" onClick={() => navigate("/terms")}>
                    Terms &amp; Conditions
                  </button>
                </li>
                <li>
                  <button type="button" className="link-btn" onClick={() => navigate("/refund-policy")}>
                    Cancellation &amp; Refund Policy
                  </button>
                </li>
                <li>
                  <button type="button" className="link-btn" onClick={() => navigate("/contact")}>
                    Contact Us
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <div className="footer-title">Contact</div>
              <ul className="footer-links">
                <li style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <Mail size={14} color="#d94e1f" />
                  <a href={`mailto:${SITE_CONFIG.email}`}>{SITE_CONFIG.email}</a>
                </li>
                <li style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <Phone size={14} color="#d94e1f" />
                  <a href={`tel:${SITE_CONFIG.phoneRaw}`}>{SITE_CONFIG.phone}</a>
                </li>
                <li style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <MapPin size={14} color="#d94e1f" />
                  <span>{SITE_CONFIG.address}</span>
                </li>
              </ul>
            </div>
          </div>

          <div
            style={{
              paddingTop: 22,
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 12,
              fontSize: "0.82rem",
              color: "rgba(250,247,242,0.58)",
            }}
          >
            <span>© {new Date().getFullYear()} {SITE_CONFIG.brandName}. All rights reserved.</span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 14 }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                <Clock size={13} /> 10-Min Onboarding
              </span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                <ShieldCheck size={13} /> GST-Ready Billing
              </span>
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
