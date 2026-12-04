import { useEffect, useState } from "react";
import { QrCode, ChefHat, Receipt, Plus, Minus, CheckCircle2, Sparkles, Smartphone, Play, Pause } from "lucide-react";

interface DemoDish {
  id: string;
  name: string;
  category: string;
  price: number;
  isVeg: boolean;
  image: string;
  tag?: string;
}

const DEMO_DISHES: DemoDish[] = [
  {
    id: "d1",
    name: "Hyderabadi Chicken Biryani",
    category: "Biryani",
    price: 260,
    isVeg: false,
    image: "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=200&q=75",
    tag: "Bestseller",
  },
  {
    id: "d2",
    name: "Paneer Tikka Masala",
    category: "Starter",
    price: 220,
    isVeg: true,
    image: "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=200&q=75",
    tag: "Chef's Pick",
  },
  {
    id: "d3",
    name: "Butter Chicken Boneless",
    category: "Main Course",
    price: 246,
    isVeg: false,
    image: "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=200&q=75",
  },
  {
    id: "d4",
    name: "Mineral Water (1L)",
    category: "Water",
    price: 20,
    isVeg: true,
    image: "https://images.unsplash.com/photo-1548839140-29a749e1cf4d?auto=format&fit=crop&w=200&q=75",
  },
];

type StageStep = "menu" | "kitchen" | "bill";
type OrderStage = "NEW" | "ACCEPTED" | "PREPARING" | "READY";

const STEP_DESCRIPTIONS: Record<StageStep, { title: string; summary: string; benefit: string }> = {
  menu: {
    title: "Step 1 · Guest Scans Table QR & Orders in Seconds",
    summary:
      "Diners point their camera at your Table T4 QR stand. Your photo menu opens instantly in Chrome or Safari—with Veg/Non-Veg filters, Starter & Water categories, and an AI Waiter in English, Hindi & Odia.",
    benefit: "Zero app download · Faster ordering during peak dinner rush",
  },
  kitchen: {
    title: "Step 2 · Instant Kitchen Ticket & Per-Item Control",
    summary:
      "The order lands on your Kitchen Display Board in real time. Chefs advance status (Accepted → Preparing → Ready) or tap ✕ on a single sold-out dish without cancelling the whole table.",
    benefit: "Guest gets live voice + popup updates · Zero misheard KOTs",
  },
  bill: {
    title: "Step 3 · Auto GST Bill & Direct ₹0-Fee UPI Settlement",
    summary:
      "HelloDine calculates CGST + SGST automatically and shows a dynamic UPI QR code linked to your restaurant's own bank account. Once paid, Table T4 resets cleanly for the next guest.",
    benefit: "100% of food revenue settles straight to your bank · 0% commission",
  },
};

export default function InteractiveDemoStage() {
  const [step, setStep] = useState<StageStep>("menu");
  const [filter, setFilter] = useState<"ALL" | "VEG" | "NONVEG">("ALL");
  const [cart, setCart] = useState<Record<string, number>>({ d1: 1, d2: 1 });
  const [orderStatus, setOrderStatus] = useState<OrderStage>("NEW");
  const [paid, setPaid] = useState(false);
  const [tilt, setTilt] = useState({ rx: 3, ry: -5 });
  const [autoPlay, setAutoPlay] = useState<boolean>(() =>
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches ? false : true
  );
  const [seqIndex, setSeqIndex] = useState(0);

  // Automatic end-to-end visual walkthrough: QR Scan -> Menu -> Kitchen (NEW->ACCEPTED->PREPARING->READY) -> UPI Bill -> Paid
  useEffect(() => {
    if (!autoPlay) return;
    const timeline: Array<() => void> = [
      () => {
        setStep("menu");
        setPaid(false);
        setOrderStatus("NEW");
        setCart({ d1: 1 });
      },
      () => {
        setStep("menu");
        setCart({ d1: 1, d2: 1, d4: 1 });
      },
      () => {
        setStep("kitchen");
        setOrderStatus("NEW");
      },
      () => {
        setStep("kitchen");
        setOrderStatus("ACCEPTED");
      },
      () => {
        setStep("kitchen");
        setOrderStatus("PREPARING");
      },
      () => {
        setStep("kitchen");
        setOrderStatus("READY");
      },
      () => {
        setStep("bill");
        setPaid(false);
      },
      () => {
        setStep("bill");
        setPaid(true);
      },
    ];

    const timer = window.setTimeout(() => {
      const next = (seqIndex + 1) % timeline.length;
      timeline[next]();
      setSeqIndex(next);
    }, 2400);

    return () => window.clearTimeout(timer);
  }, [autoPlay, seqIndex]);

  const visibleDishes = DEMO_DISHES.filter((d) => {
    if (filter === "VEG") return d.isVeg;
    if (filter === "NONVEG") return !d.isVeg;
    return true;
  });

  const cartItems = DEMO_DISHES.filter((d) => (cart[d.id] || 0) > 0);
  const subtotal = cartItems.reduce((sum, d) => sum + d.price * (cart[d.id] || 0), 0);
  const cgst = Math.round(subtotal * 0.025 * 100) / 100;
  const sgst = cgst;
  const grandTotal = subtotal + cgst + sgst;
  const desc = STEP_DESCRIPTIONS[step];

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -py * 8, ry: px * 10 });
  }

  function handleMouseLeave() {
    setTilt({ rx: 3, ry: -5 });
  }

  function adjustQty(id: string, delta: number) {
    setAutoPlay(false);
    setPaid(false);
    setCart((prev) => {
      const next = Math.max(0, (prev[id] || 0) + delta);
      const copy = { ...prev, [id]: next };
      if (next === 0) delete copy[id];
      return copy;
    });
  }

  function advanceOrder() {
    setAutoPlay(false);
    const seq: OrderStage[] = ["NEW", "ACCEPTED", "PREPARING", "READY"];
    const idx = seq.indexOf(orderStatus);
    if (idx < seq.length - 1) {
      setOrderStatus(seq[idx + 1]);
    } else {
      setStep("bill");
    }
  }

  return (
    <div
      className="stage-wrapper"
      aria-label="Interactive 3D HelloDine Table-to-Kitchen Demo"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <div
        className="stage-card"
        style={{
          transform: `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`,
        }}
      >
        {/* Top Floating Depth Pills */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 8,
            marginBottom: 14,
          }}
        >
          <span className="float-pill-3d">
            <Sparkles size={13} color="#d94e1f" />
            Interactive 3D Tabletop Demo · Table T4
          </span>
          <button
            type="button"
            className="float-pill-3d"
            style={{ cursor: "pointer" }}
            onClick={() => setAutoPlay((p) => !p)}
            title={autoPlay ? "Pause automatic flow" : "Play automatic flow"}
          >
            {autoPlay ? <Pause size={12} color="#4ade80" /> : <Play size={12} color="#d94e1f" />}
            {autoPlay ? "Auto-Playing Flow" : "Paused · Click to Play"}
          </button>
        </div>

        {/* 3-Step Switcher */}
        <div className="stage-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={step === "menu"}
            className={`stage-tab ${step === "menu" ? "active" : ""}`}
            onClick={() => {
              setAutoPlay(false);
              setStep("menu");
            }}
          >
            <QrCode size={14} />
            1. QR Menu
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={step === "kitchen"}
            className={`stage-tab ${step === "kitchen" ? "active" : ""}`}
            onClick={() => {
              setAutoPlay(false);
              setStep("kitchen");
            }}
          >
            <ChefHat size={14} />
            2. Kitchen
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={step === "bill"}
            className={`stage-tab ${step === "bill" ? "active" : ""}`}
            onClick={() => {
              setAutoPlay(false);
              setStep("bill");
            }}
          >
            <Receipt size={14} />
            3. UPI Bill
          </button>
        </div>

        {/* 3D Tabletop Scene: QR Tent Card + Interactive Smartphone */}
        <div className="stage-3d-grid">
          <div className="qr-tent-3d" aria-hidden="true">
            <div>
              <div style={{ fontSize: "0.64rem", fontWeight: 800, letterSpacing: "0.08em", color: "#d94e1f" }}>
                TABLE T4
              </div>
              <div style={{ fontFamily: "Fraunces, Georgia, serif", fontWeight: 700, fontSize: "0.95rem" }}>
                Scan to Order
              </div>
            </div>

            <div className="qr-matrix">
              <QrCode size={58} color="#161311" strokeWidth={1.7} />
            </div>

            <div>
              <div style={{ fontSize: "0.68rem", color: "#5c554e", fontWeight: 600 }}>
                No App Needed
              </div>
              <div
                style={{
                  marginTop: 4,
                  fontSize: "0.65rem",
                  fontWeight: 700,
                  color: "#1b7f4b",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                <Smartphone size={11} /> Instant Menu
              </div>
            </div>
          </div>

          <div className="phone-bezel-3d">
            <div className="phone-notch" />
            {step === "menu" && (
              <div className="phone-frame">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, gap: 6 }}>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: "0.88rem" }}>Spice Courtyard</div>
                    <div style={{ fontSize: "0.68rem", color: "#6e665e" }}>Table 4 · Live Digital Menu</div>
                  </div>
                  <div style={{ display: "flex", gap: 3 }}>
                    {(["ALL", "VEG", "NONVEG"] as const).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setFilter(f)}
                        style={{
                          border: "1px solid rgba(22,19,17,0.14)",
                          background: filter === f ? "#161311" : "#ffffff",
                          color: filter === f ? "#ffffff" : "#433d37",
                          borderRadius: 999,
                          padding: "2px 7px",
                          fontSize: "0.64rem",
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        {f === "ALL" ? "All" : f === "VEG" ? "Veg" : "Non-Veg"}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  {visibleDishes.map((dish) => {
                    const qty = cart[dish.id] || 0;
                    return (
                      <div key={dish.id} className="dish-row" style={{ padding: "7px 0" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 9, minWidth: 0 }}>
                          <img
                            src={dish.image}
                            alt={dish.name}
                            loading="lazy"
                            style={{
                              width: 42,
                              height: 42,
                              borderRadius: 9,
                              objectFit: "cover",
                              flexShrink: 0,
                              border: "1px solid rgba(22,19,17,0.1)",
                            }}
                          />
                          <div style={{ minWidth: 0 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                              <span className={`veg-dot ${dish.isVeg ? "" : "nonveg-dot"}`} />
                              <span
                                style={{
                                  fontWeight: 700,
                                  fontSize: "0.78rem",
                                  lineHeight: 1.2,
                                  whiteSpace: "nowrap",
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                }}
                              >
                                {dish.name}
                              </span>
                            </div>
                            <div style={{ fontSize: "0.71rem", color: "#5c554e", fontWeight: 600, marginTop: 2 }}>
                              ₹{dish.price} · {dish.category}
                            </div>
                          </div>
                        </div>

                        {qty === 0 ? (
                          <button
                            type="button"
                            onClick={() => adjustQty(dish.id, 1)}
                            style={{
                              border: "1px solid #d94e1f",
                              background: "#ffffff",
                              color: "#d94e1f",
                              borderRadius: 7,
                              padding: "3px 9px",
                              fontSize: "0.72rem",
                              fontWeight: 700,
                              cursor: "pointer",
                            }}
                          >
                            + Add
                          </button>
                        ) : (
                          <div
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 6,
                              background: "#161311",
                              color: "#ffffff",
                              borderRadius: 7,
                              padding: "2px 6px",
                              fontSize: "0.74rem",
                              fontWeight: 700,
                            }}
                          >
                            <button
                              type="button"
                              aria-label={`Remove ${dish.name}`}
                              onClick={() => adjustQty(dish.id, -1)}
                              style={{ background: "none", border: "none", color: "#fff", cursor: "pointer", padding: 2 }}
                            >
                              <Minus size={11} />
                            </button>
                            <span>{qty}</span>
                            <button
                              type="button"
                              aria-label={`Add another ${dish.name}`}
                              onClick={() => adjustQty(dish.id, 1)}
                              style={{ background: "none", border: "none", color: "#fff", cursor: "pointer", padding: 2 }}
                            >
                              <Plus size={11} />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div
                  style={{
                    marginTop: 10,
                    paddingTop: 10,
                    borderTop: "1px solid rgba(22,19,17,0.1)",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <div>
                    <div style={{ fontSize: "0.68rem", color: "#6e665e" }}>{cartItems.length} item(s)</div>
                    <div style={{ fontWeight: 800, fontSize: "0.92rem" }}>₹{subtotal.toFixed(0)} + GST</div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    style={{ padding: "7px 13px", fontSize: "0.78rem" }}
                    disabled={cartItems.length === 0}
                    onClick={() => {
                      setOrderStatus("NEW");
                      setStep("kitchen");
                    }}
                  >
                    Send to Kitchen →
                  </button>
                </div>
              </div>
            )}

            {step === "kitchen" && (
              <div className="phone-frame" style={{ background: "#141824", color: "#f8fafc", borderColor: "#262d3f" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: "0.88rem" }}>Kitchen Ticket #ORD-409</div>
                    <div style={{ fontSize: "0.68rem", color: "#94a3b8" }}>Table T4 · WebSocket Live</div>
                  </div>
                  <span
                    style={{
                      fontSize: "0.66rem",
                      fontWeight: 800,
                      padding: "3px 8px",
                      borderRadius: 999,
                      background:
                        orderStatus === "READY"
                          ? "rgba(27,127,75,0.22)"
                          : orderStatus === "PREPARING"
                          ? "rgba(245,158,11,0.2)"
                          : "rgba(217,78,31,0.22)",
                      color: orderStatus === "READY" ? "#4ade80" : orderStatus === "PREPARING" ? "#fbbf24" : "#fb923c",
                    }}
                  >
                    {orderStatus}
                  </span>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 14 }}>
                  {cartItems.length === 0 ? (
                    <div style={{ fontSize: "0.78rem", color: "#94a3b8", padding: "8px 0" }}>
                      No items in ticket. Add dishes on Step 1.
                    </div>
                  ) : (
                    cartItems.map((item) => (
                      <div
                        key={item.id}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          background: "rgba(255,255,255,0.04)",
                          border: "1px solid rgba(255,255,255,0.08)",
                          borderRadius: 9,
                          padding: "7px 10px",
                          fontSize: "0.78rem",
                        }}
                      >
                        <span>
                          <strong>×{cart[item.id]}</strong> {item.name}
                        </span>
                        {orderStatus === "NEW" && (
                          <button
                            type="button"
                            onClick={() => adjustQty(item.id, -(cart[item.id] || 1))}
                            title="Reject single unavailable item"
                            style={{
                              background: "transparent",
                              border: "1px solid rgba(248,113,113,0.4)",
                              color: "#f87171",
                              borderRadius: 6,
                              padding: "2px 6px",
                              fontSize: "0.64rem",
                              cursor: "pointer",
                            }}
                          >
                            ✕ Reject
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: "0.68rem", color: "#94a3b8" }}>Live table voice + toast alert</span>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    style={{ padding: "7px 12px", fontSize: "0.76rem" }}
                    onClick={advanceOrder}
                  >
                    {orderStatus === "NEW"
                      ? "Accept Order"
                      : orderStatus === "ACCEPTED"
                      ? "Start Cooking"
                      : orderStatus === "PREPARING"
                      ? "Mark Ready"
                      : "View GST Bill →"}
                  </button>
                </div>
              </div>
            )}

            {step === "bill" && (
              <div className="phone-frame">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: "0.88rem" }}>GST Bill · Table T4</div>
                    <div style={{ fontSize: "0.68rem", color: "#6e665e" }}>Direct UPI · ₹0 Gateway Fee</div>
                  </div>
                  <span
                    style={{
                      fontSize: "0.68rem",
                      fontWeight: 700,
                      color: "#1b7f4b",
                      background: "rgba(27,127,75,0.12)",
                      padding: "3px 8px",
                      borderRadius: 999,
                    }}
                  >
                    {paid ? "PAID" : "UNPAID"}
                  </span>
                </div>

                <div style={{ fontSize: "0.78rem", display: "flex", flexDirection: "column", gap: 5, marginBottom: 12 }}>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ color: "#5c554e" }}>Subtotal</span>
                    <span>₹{subtotal.toFixed(2)}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ color: "#5c554e" }}>CGST (2.5%)</span>
                    <span>₹{cgst.toFixed(2)}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ color: "#5c554e" }}>SGST (2.5%)</span>
                    <span>₹{sgst.toFixed(2)}</span>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      paddingTop: 7,
                      marginTop: 3,
                      borderTop: "1px solid rgba(22,19,17,0.12)",
                      fontWeight: 800,
                      fontSize: "0.94rem",
                    }}
                  >
                    <span>Grand Total</span>
                    <span>₹{grandTotal.toFixed(2)}</span>
                  </div>
                </div>

                {paid ? (
                  <div
                    style={{
                      background: "rgba(27,127,75,0.1)",
                      color: "#1b7f4b",
                      borderRadius: 10,
                      padding: "10px 12px",
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      fontWeight: 700,
                      fontSize: "0.78rem",
                    }}
                  >
                    <CheckCircle2 size={16} />
                    Paid! Table T4 session closed automatically.
                  </div>
                ) : (
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                    <div style={{ fontSize: "0.68rem", color: "#5c554e" }}>GPay, PhonePe, Paytm &amp; Cash</div>
                    <button
                      type="button"
                      className="btn btn-dark btn-sm"
                      style={{ padding: "7px 12px", fontSize: "0.76rem" }}
                      onClick={() => setPaid(true)}
                    >
                      Simulate UPI Pay
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Descriptive Walkthrough Narrative synced to current 3D step */}
        <div className="demo-narrative">
          <div style={{ fontWeight: 700, fontSize: "0.86rem", color: "#ffffff", marginBottom: 4 }}>
            {desc.title}
          </div>
          <p style={{ fontSize: "0.78rem", color: "rgba(250,247,242,0.76)", lineHeight: 1.5, marginBottom: 6 }}>
            {desc.summary}
          </p>
          <div style={{ fontSize: "0.72rem", fontWeight: 700, color: "#4ade80" }}>
            ✓ {desc.benefit}
          </div>
        </div>
      </div>
    </div>
  );
}
