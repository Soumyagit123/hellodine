export const SITE_CONFIG = {
  brandName: "HelloDine",
  tagline: "Table QR Ordering, Live Kitchen Display & AI Waiter for Indian Restaurants",
  email: "hellodine.support@gmail.com",
  phone: "+91 70088 61660",
  phoneRaw: "+917008861660",
  whatsappLink:
    "https://wa.me/917008861660?text=Hi%20HelloDine%20team%2C%20I%20would%20like%20to%20book%20a%20live%20demo%20for%20my%20restaurant.",
  address: "Bhubaneswar, Odisha, India",
  websiteUrl: "https://hellodine-web.vercel.app",
  appUrl: "https://hellodine.vercel.app",
  appLoginUrl: "https://hellodine.vercel.app/login",
};

export interface PricingPlan {
  id: string;
  name: string;
  subtitle: string;
  price: string;
  period: string;
  durationDays: number;
  badge?: string;
  highlighted?: boolean;
  features: string[];
}

// Mirrored directly from backend/app/routers/restaurant.py -> SAAS_PLANS
export const PRICING_PLANS: PricingPlan[] = [
  {
    id: "STARTER",
    name: "Lite QR",
    subtitle: "1st month ₹0 FREE — built for cafés, dhabas & 5–12 table restaurants. (1 Branch included; +₹599/extra branch)",
    price: "₹799",
    period: "/ month (1st Month Free)",
    durationDays: 30,
    badge: "1st Month Free · Entry",
    features: [
      "First Month 100% FREE for New Restaurants",
      "1 Branch Included (+₹599/mo per extra branch · ₹7,990/yr annual)",
      "Smart Table QR Menu with Visual Food Photos",
      "Live Kitchen Kanban Board with Per-Item Reject",
      "Cashier GST Billing (CGST + SGST) & 0%-Fee Direct UPI QR",
      "AI Menu Scanner (Import from Excel, CSV, PDF or Menu Photo)",
    ],
  },
  {
    id: "PRO_AI",
    name: "Smart AI",
    subtitle: "1st month ₹0 FREE — our bestseller for family restaurants. (Up to 2 Branches; +₹999/extra branch)",
    price: "₹1,499",
    period: "/ month (1st Month Free)",
    durationDays: 30,
    badge: "Most Popular · 1st Month Free",
    highlighted: true,
    features: [
      "First Month 100% FREE for New Restaurants",
      "Up to 2 Branches Included (+₹999/mo per extra branch · ₹14,990/yr annual)",
      "Everything in Lite QR + Unlimited Tables",
      "Multilingual AI Voice & Chat Waiter (English, Hindi & Odia)",
      "Live Revenue, GST & Top-5 Bestseller Analytics Dashboard",
      "Smart QR Session Auto-Reset & 1-Click Out-of-Stock Toggles",
    ],
  },
  {
    id: "CHAIN_PRO",
    name: "Chain Pro Multi-Branch",
    subtitle: "Unlocks 3rd to 5th branches automatically with centralized chain control. (₹899/branch for 5+ outlets)",
    price: "₹2,999",
    period: "/ month (or ₹29,990/yr)",
    durationDays: 30,
    badge: "Up to 5 Branches · Save 2 Mo Annual",
    features: [
      "Up to 5 Branches Included (Unlocks 3rd–5th Branches Instantly)",
      "Everything in Smart AI Plan across All Outlets",
      "Centralized Multi-Branch Super Admin & Consolidated Analytics",
      "Priority 24/7 WhatsApp Support & Custom Branding",
      "Free Done-For-You Menu Digitization & Table QR Stand Setup",
    ],
  },
];
