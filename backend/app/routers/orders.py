"""Orders router — /api/orders  (kitchen board + WebSocket)"""
import uuid
from datetime import datetime, timezone, timedelta
from fastapi import APIRouter, Depends, HTTPException, WebSocket, WebSocketDisconnect
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, or_, and_
from sqlalchemy.orm import selectinload
from pydantic import BaseModel
from typing import Optional

from app.database import get_db
from app.models.orders import Order, OrderItem, OrderItemModifier, OrderStatus
from app.models.tenancy import Table
from app.services.order_service import create_order_from_cart, CheckoutError
from app.services.ws_manager import manager
from app.services.cache_service import cache

from app.bot.wa_sender import send_text
from app.models.tenancy import Restaurant, Branch
from app.models.customers import TableSession, Customer
from app.config import settings
from app.models.auth import StaffUser, StaffRole
from app.services.auth_service import get_current_staff

router = APIRouter(prefix="/api/orders", tags=["orders"])


class PlaceOrderRequest(BaseModel):
    session_id: uuid.UUID
    parent_order_id: Optional[uuid.UUID] = None


class StatusUpdateRequest(BaseModel):
    status: OrderStatus


@router.post("/place")
async def place_order(data: PlaceOrderRequest, db: AsyncSession = Depends(get_db)):
    try:
        order = await create_order_from_cart(data.session_id, db, data.parent_order_id)
        # Broadcast to kitchen
        table_result = await db.execute(select(Table).where(Table.id == order.table_id))
        table = table_result.scalar_one()

        cache.invalidate_prefix(f"orders_board:{order.branch_id}")
        cache.invalidate_prefix(f"billing_tx:{order.branch_id}")
        cache.invalidate_prefix(f"corp_dashboard:{order.branch_id}")
        cache.invalidate_prefix(f"daily_report:{order.branch_id}")

        await manager.broadcast_to_branch(str(order.branch_id), {
            "event": "NEW_ORDER",
            "order_id": str(order.id),
            "order_number": order.order_number,
            "table_number": table.table_number,
            "total": str(order.total),
        })
        # Return updated state snapshot directly so frontend never needs to make a second GET request
        from app.routers.kiosk import _serialize_session_state
        from app.models.customers import TableSession
        sess_result = await db.execute(select(TableSession).where(TableSession.id == data.session_id))
        session = sess_result.scalar_one()
        state_snapshot = await _serialize_session_state(session, db, include_static_menu=False)

        return {
            "order_id": order.id,
            "order_number": order.order_number,
            "status": order.status,
            "state": state_snapshot,
        }
    except CheckoutError as e:
        raise HTTPException(400, str(e))


@router.get("")
async def list_orders(
    branch_id: uuid.UUID,
    status: Optional[OrderStatus] = None,
    served_filter: Optional[str] = None,
    page: Optional[int] = None,
    limit: int = 20,
    current_staff: StaffUser = Depends(get_current_staff),
    db: AsyncSession = Depends(get_db),
):
    import math
    from sqlalchemy import func
    # Multi-tenant security check: ensure staff belongs to requested branch
    user_role = current_staff.role.value if hasattr(current_staff.role, "value") else str(current_staff.role)
    if user_role != "SYSTEM_ADMIN":
        if current_staff.branch_id and current_staff.branch_id != branch_id:
            raise HTTPException(403, "Access denied: unauthorized for this branch")

    # Calculate IST date window for served_filter ("today", "all", or "YYYY-MM-DD")
    tz_ist = timezone(timedelta(hours=5, minutes=30))
    today_ist = datetime.now(tz_ist).date()

    # Default filter mode: Cashier defaults to "today", Admins default to "all"
    effective_served_filter = (served_filter or ("today" if user_role == "CASHIER" else "all")).strip()

    safe_limit = max(1, min(limit, 100))
    safe_page = max(1, page) if page is not None else None
    page_suffix = f":p{safe_page}:l{safe_limit}" if safe_page is not None else ""

    cache_key = f"orders_board:{branch_id}:{user_role}:{effective_served_filter}:{today_ist.isoformat()}:{status.value if status else 'all'}{page_suffix}"
    cached = await cache.aget(cache_key)
    if cached is not None:
        return cached

    q = select(Order).where(Order.branch_id == branch_id)
    if status:
        q = q.where(Order.status == status)
    elif user_role == "KITCHEN":
        # Chef (KITCHEN) only sees active kitchen preparation & ready orders (hide SERVED & CANCELLED)
        q = q.where(Order.status.in_([
            OrderStatus.NEW,
            OrderStatus.ACCEPTED,
            OrderStatus.PREPARING,
            OrderStatus.READY,
        ]))
    elif user_role in ["SUPER_ADMIN", "BRANCH_ADMIN", "SYSTEM_ADMIN"]:
        # Admins use the comprehensive Orders Table with status/date filters (including CANCELLED)
        if effective_served_filter.lower() != "all":
            if effective_served_filter.lower() == "today":
                target_date = today_ist
            else:
                try:
                    target_date = datetime.strptime(effective_served_filter, "%Y-%m-%d").date()
                except Exception:
                    target_date = today_ist

            start_of_day = datetime.combine(target_date, datetime.min.time(), tzinfo=tz_ist).astimezone(timezone.utc)
            end_of_day = datetime.combine(target_date, datetime.max.time(), tzinfo=tz_ist).astimezone(timezone.utc)
            q = q.where(Order.created_at >= start_of_day, Order.created_at <= end_of_day)
    else:
        # Cashier:
        # Show all active orders (NEW, ACCEPTED, PREPARING, READY) PLUS filtered SERVED orders
        if effective_served_filter.lower() == "all":
            q = q.where(Order.status.in_([
                OrderStatus.NEW,
                OrderStatus.ACCEPTED,
                OrderStatus.PREPARING,
                OrderStatus.READY,
                OrderStatus.SERVED,
            ]))
        else:
            if effective_served_filter.lower() == "today":
                target_date = today_ist
            else:
                try:
                    target_date = datetime.strptime(effective_served_filter, "%Y-%m-%d").date()
                except Exception:
                    target_date = today_ist

            start_of_day = datetime.combine(target_date, datetime.min.time(), tzinfo=tz_ist).astimezone(timezone.utc)
            end_of_day = datetime.combine(target_date, datetime.max.time(), tzinfo=tz_ist).astimezone(timezone.utc)

            q = q.where(
                or_(
                    Order.status.in_([
                        OrderStatus.NEW,
                        OrderStatus.ACCEPTED,
                        OrderStatus.PREPARING,
                        OrderStatus.READY,
                    ]),
                    and_(
                        Order.status == OrderStatus.SERVED,
                        Order.created_at >= start_of_day,
                        Order.created_at <= end_of_day,
                    ),
                )
            )

    total_count: Optional[int] = None
    if safe_page is not None:
        total_count = (await db.execute(select(func.count()).select_from(q.subquery()))).scalar() or 0
        q = q.options(
            selectinload(Order.table),
            selectinload(Order.items).selectinload(OrderItem.menu_item),
            selectinload(Order.items).selectinload(OrderItem.variant),
            selectinload(Order.items).selectinload(OrderItem.modifiers),
        ).order_by(Order.created_at.desc()).offset((safe_page - 1) * safe_limit).limit(safe_limit)
    else:
        q = q.options(
            selectinload(Order.table),
            selectinload(Order.items).selectinload(OrderItem.menu_item),
            selectinload(Order.items).selectinload(OrderItem.variant),
            selectinload(Order.items).selectinload(OrderItem.modifiers),
        ).order_by(Order.created_at.desc()).limit(250)
    result = await db.execute(q)
    orders = result.scalars().all()

    orders_out = []
    for o in orders:
        items_out = []
        for oi in o.items:
            items_out.append({
                "id": str(oi.id),
                "order_id": str(oi.order_id),
                "menu_item_id": str(oi.menu_item_id),
                "quantity": oi.quantity,
                "unit_price": float(oi.unit_price),
                "line_total": float(oi.line_total),
                "notes": oi.notes,
                "menu_item": {"id": str(oi.menu_item.id), "name": oi.menu_item.name} if oi.menu_item else None,
                "variant": {"id": str(oi.variant.id), "name": oi.variant.name} if oi.variant else None,
                "modifiers": [
                    {
                        "id": str(m.id),
                        "modifier_id": str(m.modifier_id),
                        "modifier_name_snapshot": m.modifier_name_snapshot,
                        "price_delta_snapshot": float(m.price_delta_snapshot),
                    }
                    for m in oi.modifiers
                ]
            })
        orders_out.append({
            "id": str(o.id),
            "branch_id": str(o.branch_id),
            "table_id": str(o.table_id),
            "table": {"id": str(o.table.id), "table_number": o.table.table_number} if o.table else None,
            "session_id": str(o.session_id),
            "order_number": o.order_number,
            "parent_order_id": str(o.parent_order_id) if o.parent_order_id else None,
            "cart_hash": o.cart_hash,
            "status": str(o.status.value if hasattr(o.status, "value") else o.status),
            "subtotal": float(o.subtotal),
            "cgst_amount": float(o.cgst_amount),
            "sgst_amount": float(o.sgst_amount),
            "total": float(o.total),
            "created_at": o.created_at.isoformat() if o.created_at else None,
            "items": items_out,
        })

    if safe_page is not None:
        paginated = {
            "items": orders_out,
            "total": total_count or 0,
            "page": safe_page,
            "limit": safe_limit,
            "total_pages": max(1, math.ceil((total_count or 0) / safe_limit)),
        }
        cache.set(cache_key, paginated, ttl_seconds=600)
        return paginated

    cache.set(cache_key, orders_out, ttl_seconds=600)
    return orders_out


@router.get("/{order_id}")
async def get_order(
    order_id: uuid.UUID,
    current_staff: StaffUser = Depends(get_current_staff),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(Order).where(Order.id == order_id)
        .options(
            selectinload(Order.table),
            selectinload(Order.items).selectinload(OrderItem.menu_item),
            selectinload(Order.items).selectinload(OrderItem.variant),
            selectinload(Order.items).selectinload(OrderItem.modifiers)
        )
    )
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(404, "Order not found")

    user_role = current_staff.role.value if hasattr(current_staff.role, "value") else str(current_staff.role)
    if user_role != "SYSTEM_ADMIN":
        if current_staff.branch_id and order.branch_id != current_staff.branch_id:
            raise HTTPException(403, "Access denied: unauthorized for this branch")
        if current_staff.restaurant_id and order.restaurant_id != current_staff.restaurant_id:
            raise HTTPException(403, "Access denied: unauthorized for this restaurant")

    return order


@router.patch("/{order_id}/status")
async def update_status(
    order_id: uuid.UUID,
    data: StatusUpdateRequest,
    current_staff: StaffUser = Depends(get_current_staff),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Order)
        .where(Order.id == order_id)
        .options(
            selectinload(Order.session).selectinload(TableSession.customer),
            selectinload(Order.table),
        )
    )
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(404, "Order not found")

    # Multi-tenant security check: ensure staff belongs to order's branch or restaurant
    user_role = current_staff.role.value if hasattr(current_staff.role, "value") else str(current_staff.role)
    if user_role != "SYSTEM_ADMIN":
        # Check branch alignment
        branch_res = await db.execute(select(Branch).where(Branch.id == order.branch_id))
        branch = branch_res.scalar_one_or_none()
        if not branch or branch.restaurant_id != current_staff.restaurant_id:
            raise HTTPException(403, "Access denied to orders outside your restaurant")

    # Role-based workflow validation:
    # 1. KITCHEN (Chef): Can advance food preparation (ACCEPTED, PREPARING, READY) or handover (SERVED)
    # 2. CASHIER: Can serve food (SERVED) or cancel order (CANCELLED)
    # 3. Admins (SUPER_ADMIN, BRANCH_ADMIN): Can cancel orders if needed, but not routine food prep/serve
    if user_role == "KITCHEN":
        if data.status not in [OrderStatus.ACCEPTED, OrderStatus.PREPARING, OrderStatus.READY, OrderStatus.SERVED, OrderStatus.CANCELLED]:
            raise HTTPException(403, "Kitchen staff can only advance kitchen prep statuses, mark served, or cancel/reject")
    elif user_role == "CASHIER":
        if data.status not in [OrderStatus.SERVED, OrderStatus.CANCELLED]:
            raise HTTPException(403, "Cashier can only mark orders served or cancelled")
    elif user_role in ["SUPER_ADMIN", "BRANCH_ADMIN"]:
        if data.status != OrderStatus.CANCELLED:
            raise HTTPException(403, "Admins cannot advance food prep or serving steps; this is reserved for Chef and Cashier")

    old_status = order.status
    if old_status == data.status:
        return {"ok": True, "status": order.status}

    order.status = data.status
    await db.commit()

    cache.invalidate_prefix(f"orders_board:{order.branch_id}")
    cache.invalidate_prefix(f"billing_tx:{order.branch_id}")
    cache.invalidate_prefix(f"corp_dashboard:{order.branch_id}")
    cache.invalidate_prefix(f"daily_report:{order.branch_id}")

    # 1. Broadcast status update instantly to kitchen PWA & Cashier via WebSocket (0ms lag)
    status_str = str(order.status.value if hasattr(order.status, "value") else order.status)
    await manager.broadcast_to_branch(str(order.branch_id), {
        "event": "ORDER_STATUS_UPDATED",
        "order_id": str(order.id),
        "order_number": order.order_number,
        "status": status_str,
    })

    # 1b. Broadcast status update to Customer Table Tablet UI
    await manager.broadcast_to_table(str(order.session_id), {
        "event": "ORDER_STATUS_UPDATED",
        "order_id": str(order.id),
        "order_number": order.order_number,
        "status": status_str,
    })

    # Only recalculate session bill if an order was CANCELLED
    if data.status == OrderStatus.CANCELLED:
        try:
            from app.services.billing_service import sync_session_bill
            await sync_session_bill(order.session_id, db)
        except Exception as bill_err:
            print(f"Warning: bill sync on order cancellation failed: {bill_err}")

    # 2. WhatsApp Notification in Background (non-blocking, and skip tablet kiosk sessions)
    raw_phone = order.session.customer.wa_user_id if order.session and order.session.customer else None
    if raw_phone and not raw_phone.startswith("kiosk_") and data.status != old_status and data.status != OrderStatus.NEW:
        import asyncio
        async def _send_wa_background(phone_str: str, ord_num: str, new_st: OrderStatus, b_id: uuid.UUID):
            try:
                from app.database import AsyncSessionLocal
                async with AsyncSessionLocal() as bg_db:
                    branch_res = await bg_db.execute(select(Branch).where(Branch.id == b_id))
                    br = branch_res.scalar_one_or_none()
                    if br:
                        rest_res = await bg_db.execute(select(Restaurant).where(Restaurant.id == br.restaurant_id))
                        rst = rest_res.scalar_one_or_none()
                        wa_pid = (rst.whatsapp_phone_number_id if rst else None) or settings.WA_PHONE_NUMBER_ID
                        wa_tok = (rst.whatsapp_access_token if rst else None) or settings.WA_ACCESS_TOKEN
                        clean_num = "".join(filter(str.isdigit, phone_str))
                        if clean_num and wa_pid and wa_tok:
                            status_msgs = {
                                OrderStatus.ACCEPTED: f"✅ Your order *#{ord_num}* has been accepted by the kitchen!",
                                OrderStatus.PREPARING: f"👨‍🍳 We are now preparing your order *#{ord_num}*.",
                                OrderStatus.READY: f"🔔 Hot & Ready! Your order *#{ord_num}* is ready to be served.",
                                OrderStatus.SERVED: f"🍽️ Your order *#{ord_num}* has been served. Enjoy your meal!",
                                OrderStatus.CANCELLED: f"⚠️ Your order *#{ord_num}* has been cancelled.",
                            }
                            msg = status_msgs.get(new_st)
                            if msg:
                                await send_text(clean_num, msg, wa_pid, wa_tok)
            except Exception as e:
                print(f"Background WhatsApp notification skipped: {e}")

        asyncio.create_task(_send_wa_background(raw_phone, order.order_number, data.status, order.branch_id))

    return {"ok": True, "status": order.status}


@router.post("/{order_id}/items/{item_id}/reject")
async def reject_order_item(
    order_id: uuid.UUID,
    item_id: uuid.UUID,
    current_staff: StaffUser = Depends(get_current_staff),
    db: AsyncSession = Depends(get_db),
):
    """Reject a single unavailable/finished item from an order without cancelling the rest."""
    user_role = current_staff.role.value if hasattr(current_staff.role, "value") else str(current_staff.role)
    if user_role not in ("KITCHEN", "CASHIER", "SUPER_ADMIN", "BRANCH_ADMIN", "SYSTEM_ADMIN"):
        raise HTTPException(403, "Not authorized to reject order items")

    result = await db.execute(
        select(Order)
        .where(Order.id == order_id)
        .options(selectinload(Order.items).selectinload(OrderItem.menu_item))
    )
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(404, "Order not found")

    if user_role in ("KITCHEN", "CASHIER", "BRANCH_ADMIN"):
        if str(current_staff.branch_id) != str(order.branch_id):
            raise HTTPException(403, "Access denied: order belongs to a different branch")
    elif user_role == "SUPER_ADMIN":
        from app.models.tenancy import Branch
        br_res = await db.execute(select(Branch).where(Branch.id == order.branch_id))
        br = br_res.scalar_one_or_none()
        if not br or str(br.restaurant_id) != str(current_staff.restaurant_id):
            raise HTTPException(403, "Access denied: order belongs to a different restaurant")

    target_item = next((it for it in order.items if it.id == item_id), None)
    if not target_item:
        raise HTTPException(404, "Order item not found")

    rejected_name = target_item.menu_item.name if target_item.menu_item else "Item"
    remaining_items = [it for it in order.items if it.id != item_id]
    await db.delete(target_item)

    if not remaining_items:
        order.status = OrderStatus.CANCELLED
        order.subtotal = 0
        order.cgst_amount = 0
        order.sgst_amount = 0
        order.total = 0
    else:
        new_subtotal = sum(float(it.line_total or 0) for it in remaining_items)
        new_tax = sum(float(it.line_total or 0) * float(getattr(it, "gst_percent", 5) or 0) / 100.0 for it in remaining_items)
        half_tax = round(new_tax / 2.0, 2)
        order.subtotal = round(new_subtotal, 2)
        order.cgst_amount = half_tax
        order.sgst_amount = half_tax
        order.total = round(new_subtotal + new_tax, 2)

    await db.commit()

    cache.invalidate_prefix(f"orders_board:{order.branch_id}")
    cache.invalidate_prefix(f"billing_tx:{order.branch_id}")
    cache.invalidate_prefix(f"corp_dashboard:{order.branch_id}")
    cache.invalidate_prefix(f"daily_report:{order.branch_id}")

    try:
        from app.services.billing_service import sync_session_bill
        await sync_session_bill(order.session_id, db)
        await db.commit()
    except Exception as bill_err:
        print(f"Warning: bill sync on item rejection failed: {bill_err}")

    payload = {
        "event": "ITEM_REJECTED",
        "order_id": str(order.id),
        "order_number": order.order_number,
        "item_name": rejected_name,
        "order_cancelled": len(remaining_items) == 0,
    }
    await manager.broadcast_to_branch(str(order.branch_id), payload)
    await manager.broadcast_to_table(str(order.session_id), payload)

    return {"ok": True, "item_name": rejected_name, "order_cancelled": len(remaining_items) == 0}


@router.websocket("/ws/kitchen/{branch_id}")
async def kitchen_ws(websocket: WebSocket, branch_id: str):
    await manager.connect(websocket, branch_id)
    try:
        while True:
            await websocket.receive_text()  # heartbeat
    except WebSocketDisconnect:
        manager.disconnect(websocket, branch_id)


@router.websocket("/ws/table/{session_id}")
async def table_ws(websocket: WebSocket, session_id: str):
    await manager.connect_table(websocket, session_id)
    try:
        while True:
            await websocket.receive_text()  # heartbeat
    except WebSocketDisconnect:
        manager.disconnect_table(websocket, session_id)

