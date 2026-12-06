import { ArrowLeft, Mail, Phone, MapPin } from "lucide-react";
import { SITE_CONFIG } from "../siteConfig";

export type LegalRoute = "/privacy" | "/terms" | "/refund-policy" | "/contact";

interface LegalPageProps {
  route: LegalRoute;
  onBack: () => void;
}

export default function LegalPages({ route, onBack }: LegalPageProps) {
  return (
    <main className="legal-page">
      <div className="container">
        <div className="legal-card">
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={onBack}
            style={{ marginBottom: 24 }}
          >
            <ArrowLeft size={14} />
            Back to HelloDine
          </button>

          {route === "/privacy" && (
            <>
              <h1>Privacy Policy</h1>
              <p style={{ marginBottom: 18 }}>Last updated: December 2026</p>
              <p>
                {SITE_CONFIG.brandName} ("we", "our", "us") provides cloud-based table QR ordering, kitchen
                display, GST billing, and AI menu management software for restaurants. We are committed to
                protecting the privacy of restaurant partners and their diners.
              </p>

              <h2>1. Information We Collect</h2>
              <ul>
                <li>
                  <strong>Restaurant Partner Data:</strong> Business name, branch address, contact email, phone
                  number, GSTIN (optional), menu items, and merchant UPI ID configured for billing.
                </li>
                <li>
                  <strong>Diner Session Data:</strong> Optional guest name, table session ID, cart selections,
                  and order history required to prepare and deliver food to the table.
                </li>
                <li>
                  <strong>Subscription Billing Data:</strong> SaaS plan selection and payment transaction
                  references processed securely via Razorpay or UPI. We never store credit/debit card numbers or
                  UPI PINs on our servers.
                </li>
              </ul>

              <h2>2. How We Use Information</h2>
              <p>
                We use collected data strictly to operate the {SITE_CONFIG.brandName} ordering platform, transmit
                orders to restaurant kitchens, generate GST-compliant bills, manage SaaS subscriptions, and
                provide customer support. We do not sell personal data to third parties.
              </p>

              <h2>3. Data Security &amp; Retention</h2>
              <p>
                All traffic is encrypted over HTTPS/TLS. Passwords are stored using one-way cryptographic hashes.
                Restaurant partners may request export or deletion of their account data at any time by emailing{" "}
                <a href={`mailto:${SITE_CONFIG.email}`} style={{ color: "var(--saffron)", fontWeight: 600 }}>
                  {SITE_CONFIG.email}
                </a>
                .
              </p>

              <h2>4. Contact for Privacy Inquiries</h2>
              <p>
                {SITE_CONFIG.brandName}, {SITE_CONFIG.address} · Email: {SITE_CONFIG.email} · Phone:{" "}
                {SITE_CONFIG.phone}
              </p>
            </>
          )}

          {route === "/terms" && (
            <>
              <h1>Terms &amp; Conditions</h1>
              <p style={{ marginBottom: 18 }}>Last updated: December 2026</p>
              <p>
                By accessing or subscribing to {SITE_CONFIG.brandName}, you agree to be bound by these Terms &amp;
                Conditions.
              </p>

              <h2>1. Software-as-a-Service (SaaS) License</h2>
              <p>
                {SITE_CONFIG.brandName} grants subscribing restaurants a non-exclusive, non-transferable license
                to use the platform (QR menu, AI menu scanner, Kitchen Display Board, Cashier GST billing, and
                analytics) for the duration of their active subscription plan.
              </p>

              <h2>2. Subscription Plans &amp; Billing</h2>
              <p>
                Subscription fees are billed in Indian Rupees (INR) according to the plan chosen (Lite QR
                ₹799/month, Smart AI ₹1,499/month, Chain Pro Multi-Branch ₹2,999/month, or Annual plans with 2
                months free). New restaurants receive their first 30 days free. Access continues as long as the
                subscription remains active and paid.
              </p>

              <h2>3. Restaurant Food Payments</h2>
              <p>
                When diners pay for food orders via a restaurant&apos;s own UPI QR code or cash at the counter,
                funds settle directly to the restaurant&apos;s bank account. {SITE_CONFIG.brandName} is a
                technology provider and is not responsible for food quality, pricing accuracy, or tax filings of
                individual restaurants.
              </p>

              <h2>4. Acceptable Use</h2>
              <p>
                Partners agree not to misuse the service, attempt unauthorized access to other tenants&apos; data,
                or upload unlawful content.
              </p>

              <h2>5. Governing Law</h2>
              <p>
                These terms are governed by the laws of India, with jurisdiction in Bhubaneswar, Odisha.
              </p>
            </>
          )}

          {route === "/refund-policy" && (
            <>
              <h1>Cancellation &amp; Refund Policy</h1>
              <p style={{ marginBottom: 18 }}>Last updated: December 2026</p>

              <h2>1. Subscription Cancellation</h2>
              <p>
                Restaurant partners may cancel their monthly or annual {SITE_CONFIG.brandName} subscription at
                any time before the next renewal date by contacting us at{" "}
                <a href={`mailto:${SITE_CONFIG.email}`} style={{ color: "var(--saffron)", fontWeight: 600 }}>
                  {SITE_CONFIG.email}
                </a>{" "}
                or calling {SITE_CONFIG.phone}. Your account will remain active until the end of the current paid
                billing cycle.
              </p>

              <h2>2. Refund Eligibility</h2>
              <ul>
                <li>
                  <strong>7-Day New Onboarding Guarantee:</strong> If you are a first-time subscriber and are not
                  satisfied within 7 calendar days of your initial purchase, request a full refund and we will
                  process it within 5–7 business days to your original payment method.
                </li>
                <li>
                  <strong>Duplicate / Failed Charges:</strong> Any accidental double payment or amount debited
                  without plan activation will be refunded 100% within 5–7 business days after verification.
                </li>
                <li>
                  <strong>Renewal Periods:</strong> Partial-month refunds are not issued after 7 days of an
                  active billing cycle.
                </li>
              </ul>

              <h2>3. Food Order Refunds</h2>
              <p>
                Refunds for food orders placed by diners at a restaurant are handled directly by the respective
                restaurant, as diner payments go directly to the restaurant&apos;s merchant account.
              </p>
            </>
          )}

          {route === "/contact" && (
            <>
              <h1>Contact Us</h1>
              <p style={{ marginBottom: 24 }}>
                Need a live demo, onboarding help, or subscription support? Reach our team directly in
                Bhubaneswar, Odisha.
              </p>

              <div style={{ display: "grid", gap: 16, marginBottom: 28 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <Mail size={18} color="#d94e1f" />
                  <div>
                    <div style={{ fontSize: "0.78rem", color: "var(--ink-muted)", fontWeight: 700 }}>EMAIL</div>
                    <a href={`mailto:${SITE_CONFIG.email}`} style={{ fontWeight: 600 }}>
                      {SITE_CONFIG.email}
                    </a>
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <Phone size={18} color="#d94e1f" />
                  <div>
                    <div style={{ fontSize: "0.78rem", color: "var(--ink-muted)", fontWeight: 700 }}>
                      PHONE / WHATSAPP
                    </div>
                    <a href={`tel:${SITE_CONFIG.phoneRaw}`} style={{ fontWeight: 600 }}>
                      {SITE_CONFIG.phone}
                    </a>
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <MapPin size={18} color="#d94e1f" />
                  <div>
                    <div style={{ fontSize: "0.78rem", color: "var(--ink-muted)", fontWeight: 700 }}>LOCATION</div>
                    <div style={{ fontWeight: 600 }}>{SITE_CONFIG.address}</div>
                  </div>
                </div>
              </div>

              <a
                href={SITE_CONFIG.whatsappLink}
                target="_blank"
                rel="noreferrer"
                className="btn btn-primary"
              >
                Chat on WhatsApp for a Free Demo
              </a>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
