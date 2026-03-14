from datetime import timedelta
from decimal import Decimal

from django.contrib.auth.models import User
from django.db.models import Count, DecimalField, ExpressionWrapper, F, Max, Sum
from django.db.models.functions import TruncDate, TruncMonth
from django.urls import reverse
from django.utils import timezone

from .models import Order, Product


def _to_float(value):
    if value is None:
        return 0.0
    if isinstance(value, Decimal):
        return float(value)
    return float(value)


def _currency(value):
    return f"Rs. {_to_float(value):,.2f}"


def dashboard_callback(request, context):
    today = timezone.now()
    seven_days_ago = today - timedelta(days=6)
    six_months_ago = today - timedelta(days=180)

    order_qs = Order.objects.all()
    fulfilled_qs = order_qs.exclude(payment_status=Order.PaymentStatus.FAILED)

    total_orders = order_qs.values("order_number").distinct().count()
    total_users = User.objects.filter(is_staff=False).count()
    total_products = Product.objects.count()
    pending_orders = order_qs.filter(order_status=Order.OrderStatus.PROCESSING).values("order_number").distinct().count()

    revenue_rows = (
        fulfilled_qs.values("order_number")
        .annotate(order_total=Max("total_amount"))
        .order_by()
    )
    total_revenue = sum((row["order_total"] or Decimal("0.00")) for row in revenue_rows)

    line_revenue = ExpressionWrapper(
        F("product__price") * F("quantity"),
        output_field=DecimalField(max_digits=12, decimal_places=2),
    )

    daily_sales_rows = (
        fulfilled_qs.filter(ordered_at__date__gte=seven_days_ago.date())
        .annotate(day=TruncDate("ordered_at"))
        .values("day")
        .annotate(revenue=Sum(line_revenue), orders=Count("order_number", distinct=True))
        .order_by("day")
    )

    daily_sales_map = {row["day"]: row for row in daily_sales_rows}
    daily_labels = []
    daily_revenue_values = []
    daily_order_values = []
    for offset in range(7):
        day = (seven_days_ago + timedelta(days=offset)).date()
        row = daily_sales_map.get(day, {})
        daily_labels.append(day.strftime("%b %d"))
        daily_revenue_values.append(round(_to_float(row.get("revenue")), 2))
        daily_order_values.append(int(row.get("orders", 0)))

    monthly_sales_rows = (
        fulfilled_qs.filter(ordered_at__gte=six_months_ago)
        .annotate(month=TruncMonth("ordered_at"))
        .values("month")
        .annotate(revenue=Sum(line_revenue))
        .order_by("month")
    )
    monthly_labels = [row["month"].strftime("%b %Y") for row in monthly_sales_rows]
    monthly_revenue_values = [round(_to_float(row["revenue"]), 2) for row in monthly_sales_rows]

    top_products = list(
        fulfilled_qs.values("product__name")
        .annotate(quantity_sold=Sum("quantity"), revenue=Sum(line_revenue))
        .order_by("-quantity_sold")[:5]
    )

    low_stock_products = list(Product.objects.filter(stock__lte=5).order_by("stock", "name")[:6])

    recent_orders = (
        order_qs.values("order_number", "user__username", "payment_status", "order_status", "ordered_at")
        .annotate(total=Max("total_amount"), items=Count("id"))
        .order_by("-ordered_at")[:6]
    )

    failed_payments = order_qs.filter(payment_status=Order.PaymentStatus.FAILED).values("order_number").distinct().count()
    new_orders = order_qs.filter(ordered_at__gte=today - timedelta(hours=24)).values("order_number").distinct().count()

    notifications = []
    if new_orders:
        notifications.append(
            {
                "title": f"{new_orders} new order{'s' if new_orders != 1 else ''} in the last 24 hours",
                "tone": "info",
            }
        )
    if low_stock_products:
        notifications.append(
            {
                "title": f"{len(low_stock_products)} product{'s are' if len(low_stock_products) != 1 else ' is'} running low on stock",
                "tone": "warning",
            }
        )
    if failed_payments:
        notifications.append(
            {
                "title": f"{failed_payments} failed payment{'s' if failed_payments != 1 else ''} require review",
                "tone": "danger",
            }
        )

    context.update(
        {
            "dashboard_metrics": [
                {
                    "label": "Total Orders",
                    "value": f"{total_orders:,}",
                    "hint": "Distinct HAVENLYNE orders",
                    "tone": "accent",
                },
                {
                    "label": "Total Revenue",
                    "value": _currency(total_revenue),
                    "hint": "Across successful and pending orders",
                    "tone": "success",
                },
                {
                    "label": "Total Users",
                    "value": f"{total_users:,}",
                    "hint": "Registered customers",
                    "tone": "neutral",
                },
                {
                    "label": "Total Products",
                    "value": f"{total_products:,}",
                    "hint": "Live catalog items",
                    "tone": "accent-soft",
                },
                {
                    "label": "Pending Orders",
                    "value": f"{pending_orders:,}",
                    "hint": "Still processing",
                    "tone": "warning",
                },
            ],
            "dashboard_sales_chart": {
                "labels": daily_labels,
                "sales": daily_revenue_values,
                "orders": daily_order_values,
            },
            "dashboard_monthly_chart": {
                "labels": monthly_labels,
                "sales": monthly_revenue_values,
            },
            "dashboard_top_products": [
                {
                    "name": row["product__name"],
                    "quantity_sold": int(row["quantity_sold"] or 0),
                    "revenue": _currency(row["revenue"] or 0),
                }
                for row in top_products
            ],
            "dashboard_recent_orders": [
                {
                    "order_number": row["order_number"],
                    "customer": row["user__username"],
                    "payment_status": row["payment_status"].title(),
                    "order_status": row["order_status"].title(),
                    "ordered_at": row["ordered_at"],
                    "total": _currency(row["total"]),
                    "items": row["items"],
                }
                for row in recent_orders
            ],
            "dashboard_low_stock_products": low_stock_products,
            "dashboard_notifications": notifications,
            "dashboard_quick_links": [
                {"label": "Manage Orders", "url": reverse("admin:havenlyne_order_changelist")},
                {"label": "Manage Products", "url": reverse("admin:havenlyne_product_changelist")},
                {"label": "Customers", "url": reverse("admin:auth_user_changelist")},
                {"label": "Add Product", "url": reverse("admin:havenlyne_product_add")},
            ],
        }
    )

    return context
