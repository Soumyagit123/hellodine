export const SITE_CONFIG = {
  brandName: "HelloDine",
  tagline: "Table QR Ordering, Live Kitchen Display & AI Waiter for Indian Restaurants",
  email: "hellodine.support@gmail.com",
  phone: "+91 70088 61660",
  phoneRaw: "+917008861660",
  whatsappLink:
    "https://wa.me/917008861660?text=Hi%20HelloDine%20team%2C%20I%20would%20like%20to%20book%20a%20live%20demo%20for%20my%20restaurant.",
  address: "Bhubaneswar, Odisha, India",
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
    name: "Starter All-In-One",
    subtitle: "1st month ₹0 FREE for new restaurants — then ₹1,999/mo with every AI feature.",
    price: "₹1,999",
    period: "/ month (1st Month Free)",
    durationDays: 30,
    badge: "1st Month Free · Launch Offer",
    highlighted: true,
    features: [
      "First Month 100% FREE for New Restaurants (Zero Risk Trial)",
      "Smart Table QR Menu & Kiosk UI with Visual Food Photos",
      "AI Voice & Chat Waiter (English, Hindi & Odia)",
      "AI Menu Scanner (Import from Excel, CSV, PDF or Menu Card Photo)",
      "Live Kitchen Kanban Board with Per-Item Reject & Status Alerts",
      "Cashier GST Billing (CGST + SGST) & Daily Sales Reports",
      "Direct Table UPI QR Payments to Your Bank (0% Gateway Fee)",
    ],
  },
  {
    id: "PRO_AI",
    name: "Pro AI Multi-Table",
    subtitle: "1st month FREE for new restaurants — built for busy multi-outlet chains.",
    price: "₹3,499",
    period: "/ month (1st Month Free)",
    durationDays: 30,
    badge: "1st Month Free · Multi-Branch",
    features: [
      "First Month 100% FREE for New Restaurants",
      "Everything in Starter Plan + Unlimited Tables",
      "Multi-Branch Chain Management & Consolidated Analytics",
      "Advanced AI Voice Personalization & Guest CRM",
      "Custom Branding & Priority 24/7 Support",
    ],
  },
  {
    id: "ANNUAL_PRO",
    name: "Annual All-Access",
    subtitle: "Full 12-month license with 2 months free and white-glove setup.",
    price: "₹19,990",
    period: "/ year",
    durationDays: 365,
    badge: "Save 2 Months",
    features: [
      "Full Year Access to All Kiosk, Kitchen, Cashier & AI Waiter Features",
      "2 Months Free Compared to Monthly Billing",
      "Free Done-For-You Menu Digitization & Table QR Stand Setup",
      "Priority Onboarding & WhatsApp Support",
    ],
  },
];
