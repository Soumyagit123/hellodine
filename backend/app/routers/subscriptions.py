"""SaaS Subscription Checkout & Razorpay Webhook Auto-Activation Router."""
import hashlib
import hmac
import json
import uuid
from datetime import datetime, timedelta, timezone

import httpx
from fastapi import APIRouter, Depends, Header, HTTPException, Request
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.database import get_db
from app.models.auth import StaffUser
from app.models.tenancy import Restaurant
from app.routers.restaurant import SAAS_PLANS
from app.services.auth_service import get_current_staff
from app.services.cache_service import cache

router = APIRouter(prefix="/api/subscriptions", tags=["subscriptions"])

PLAN_MAP = {p["id"]: p for p in SAAS_PLANS}


class CreateOrderRequest(BaseModel):
    plan_id: str  # "STARTER" | "PRO_AI" | "ANNUAL_PRO"


class VerifyPaymentRequest(BaseModel):
    plan_id: str
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str


async def _activate_restaurant_plan(
    db: AsyncSession,
    restaurant_id: uuid.UUID,
    plan_id: str,
) -> Restaurant:
    plan = PLAN_MAP.get(plan_id)
    if not plan:
        raise HTTPException(400, f"Invalid subscription plan: {plan_id}")

    res = await db.execute(select(Restaurant).where(Restaurant.id == restaurant_id))
    restaurant = res.scalar_one_or_none()
    if not restaurant:
        raise HTTPException(404, "Restaurant not found")

    now = datetime.now(timezone.utc)
    current_exp = restaurant.subscription_expires_at
    base_time = current_exp if (current_exp and current_exp > now) else now
    restaurant.subscription_plan = plan_id
    restaurant.subscription_status = "ACTIVE"
    restaurant.subscription_expires_at = base_time + timedelta(days=int(plan["duration_days"]))
    plan_branches = int(plan.get("max_branches", 1))
    if (restaurant.max_branches or 1) < plan_branches:
        restaurant.max_branches = plan_branches
    restaurant.pending_renewal_plan = None
    restaurant.pending_renewal_amount = None
    await db.commit()
    await db.refresh(restaurant)

    cache.invalidate_prefix("admin_all_restaurants")
    cache.invalidate_prefix(f"restaurant:{restaurant.id}")
    return restaurant


@router.get("/my-status")
async def get_my_subscription_status(
    current_staff: StaffUser = Depends(get_current_staff),
    db: AsyncSession = Depends(get_db),
):
    """Return the logged-in restaurant's live subscription status, expiry, and available plans."""
    res = await db.execute(select(Restaurant).where(Restaurant.id == current_staff.restaurant_id))
    restaurant = res.scalar_one_or_none()
    if not restaurant:
        raise HTTPException(404, "Restaurant not found")

    now = datetime.now(timezone.utc)
    exp = restaurant.subscription_expires_at
    is_expired = (restaurant.subscription_status != "ACTIVE") or (exp is not None and exp < now)
    days_remaining = max(0, int((exp - now).total_seconds() // 86400)) if exp else None

    return {
        "restaurant_id": str(restaurant.id),
        "restaurant_name": restaurant.name,
        "subscription_plan": restaurant.subscription_plan,
        "subscription_status": "EXPIRED" if is_expired else restaurant.subscription_status,
        "subscription_expires_at": exp.isoformat() if exp else None,
        "is_expired": is_expired,
        "days_remaining": days_remaining,
        "razorpay_enabled": bool(settings.RAZORPAY_KEY_ID and settings.RAZORPAY_KEY_SECRET),
        "razorpay_key_id": settings.RAZORPAY_KEY_ID or None,
        "owner_upi_id": settings.SAAS_OWNER_UPI_ID,
        "plans": SAAS_PLANS,
    }


@router.post("/create-order")
async def create_razorpay_order(
    data: CreateOrderRequest,
    current_staff: StaffUser = Depends(get_current_staff),
):
    """Create a Razorpay Order for SaaS subscription payment."""
    if not settings.RAZORPAY_KEY_ID or not settings.RAZORPAY_KEY_SECRET:
        raise HTTPException(
            503,
            "Razorpay is not configured yet. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in backend .env.",
        )

    plan = PLAN_MAP.get(data.plan_id)
    if not plan:
        raise HTTPException(400, f"Invalid plan_id '{data.plan_id}'")

    amount_paise = int(plan["price_monthly"]) * 100
    if amount_paise < 100:
        raise HTTPException(400, "Order amount must be at least 100 paise (₹1).")
    receipt = f"hd_{str(current_staff.restaurant_id)[:8]}_{int(datetime.now(timezone.utc).timestamp())}"

    async with httpx.AsyncClient(timeout=15.0) as client:
        resp = await client.post(
            "https://api.razorpay.com/v1/orders",
            auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET),
            json={
                "amount": amount_paise,
                "currency": "INR",
                "receipt": receipt,
                "notes": {
                    "restaurant_id": str(current_staff.restaurant_id),
                    "plan_id": data.plan_id,
                },
            },
        )
    if resp.status_code == 401:
        raise HTTPException(401, "Razorpay authentication failed. Check RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET.")
    if resp.status_code >= 400:
        raise HTTPException(500, f"Razorpay order creation failed: {resp.text}")

    order_data = resp.json()
    return {
        "order_id": order_data["id"],
        "amount": order_data["amount"],
        "currency": order_data["currency"],
        "key_id": settings.RAZORPAY_KEY_ID,
        "plan": plan,
    }


@router.post("/verify-payment")
async def verify_razorpay_payment(
    data: VerifyPaymentRequest,
    current_staff: StaffUser = Depends(get_current_staff),
    db: AsyncSession = Depends(get_db),
):
    """Verify Razorpay Checkout HMAC signature and immediately auto-activate the restaurant's plan."""
    if not settings.RAZORPAY_KEY_SECRET:
        raise HTTPException(503, "Razorpay secret not configured")
    if not data.razorpay_order_id or not data.razorpay_payment_id or not data.razorpay_signature:
        raise HTTPException(400, "Missing Razorpay payment verification fields")

    expected_sig = hmac.new(
        settings.RAZORPAY_KEY_SECRET.encode("utf-8"),
        f"{data.razorpay_order_id}|{data.razorpay_payment_id}".encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()

    if not hmac.compare_digest(expected_sig, data.razorpay_signature):
        raise HTTPException(400, "Invalid Razorpay payment signature")

    restaurant = await _activate_restaurant_plan(db, current_staff.restaurant_id, data.plan_id)
    return {
        "ok": True,
        "subscription_plan": restaurant.subscription_plan,
        "subscription_status": restaurant.subscription_status,
        "subscription_expires_at": restaurant.subscription_expires_at.isoformat() if restaurant.subscription_expires_at else None,
    }


@router.post("/webhook")
async def razorpay_webhook(
    request: Request,
    x_razorpay_signature: str = Header(default=""),
    db: AsyncSession = Depends(get_db),
):
    """Signed Razorpay Webhook endpoint for automatic plan activation on payment.captured / order.paid."""
    if not settings.RAZORPAY_WEBHOOK_SECRET:
        raise HTTPException(503, "RAZORPAY_WEBHOOK_SECRET not configured")

    raw_body = await request.body()
    expected_sig = hmac.new(
        settings.RAZORPAY_WEBHOOK_SECRET.encode("utf-8"),
        raw_body,
        hashlib.sha256,
    ).hexdigest()

    if not hmac.compare_digest(expected_sig, x_razorpay_signature):
        raise HTTPException(400, "Invalid Razorpay webhook signature")

    payload = json.loads(raw_body.decode("utf-8"))
    event = payload.get("event", "")
    if event in ("payment.captured", "order.paid"):
        entity = (
            payload.get("payload", {}).get("payment", {}).get("entity")
            or payload.get("payload", {}).get("order", {}).get("entity")
            or {}
        )
        notes = entity.get("notes") or {}
        rest_id_str = notes.get("restaurant_id")
        plan_id = notes.get("plan_id")
        if rest_id_str and plan_id in PLAN_MAP:
            await _activate_restaurant_plan(db, uuid.UUID(rest_id_str), plan_id)

    return {"ok": True, "event": event}
