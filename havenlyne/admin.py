from django.contrib import admin
from unfold.admin import ModelAdmin
from .models import Profile, Product, Cart, CartItem, ContactMessage, Order
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from django.contrib.auth.models import User
from django.utils.safestring import mark_safe

from django.utils.html import format_html

@admin.register(Profile)
class ProfileAdmin(ModelAdmin):
    list_display = ('user', 'is_verified')
    search_fields = ('user__username', 'email_token')
    list_filter = ('is_verified',)
    readonly_fields = ('verification_token',)
    fieldsets = (
        ("User Info", {"fields": ("user", "image")}),
        ("Verification", {"fields": ("is_verified", "email_token", "verification_token")}),
    )

    def has_module_permission(self, request):
        return request.user.is_superuser

    def has_view_permission(self, request, obj=None):
        return request.user.is_superuser

@admin.register(Product)
class ProductAdmin(ModelAdmin):
    list_display = ('image_preview', 'name', 'category', 'price', 'stock', 'status', 'created_at')
    list_filter = ('category',)
    search_fields = ('name', 'category')
    list_editable = ('price', 'stock')
    ordering = ('-created_at',)
    readonly_fields = ('created_at', 'image_preview')
    list_per_page = 20

    fieldsets = (
        ("Basic Info", {"fields": ("name", "category", "price", "sale", "stock")}),
        ("Images", {"fields": ("image_preview", "image", "thumbnail2", "thumbnail3")}),
        ("Details", {"fields": ("description", "description1", "features1", "features2", "features3")}),
        ("Metadata", {"fields": ("created_at",)}),
    )

    def image_preview(self, obj):
        if obj.image:
            return format_html('<img src="{}" width="60" height="60" style="border-radius:8px; object-fit:cover;" />', obj.image.url)
        return "(No Image)"
    image_preview.short_description = "Preview"

    def has_delete_permission(self, request, obj=None):
        return request.user.is_superuser


@admin.register(Cart)
class CartAdmin(ModelAdmin):
    list_display = ('user', 'created_at', 'total_price')
    readonly_fields = ('created_at',)
    search_fields = ('user__username', 'user__email')


@admin.register(CartItem)
class CartItemAdmin(ModelAdmin):
    list_display = ('cart', 'product', 'quantity', 'total_price')
    list_editable = ('quantity',)
    search_fields = ('product__name', 'cart__user__username')

# Contact Message Admin
@admin.register(ContactMessage)
class ContactMessageAdmin(ModelAdmin):
    list_display = ('name', 'email', 'created_at')
    search_fields = ('name', 'email')
    list_filter = ('created_at',)
    readonly_fields = ('created_at',)

    def has_module_permission(self, request):
        return request.user.is_superuser

    def has_view_permission(self, request, obj=None):
        return request.user.is_superuser

# Order Admin
@admin.register(Order)
class OrderAdmin(ModelAdmin):
    list_display = ('order_number', 'user', 'product', 'quantity', 'payment_method', 'payment_status', 'order_status', 'total_amount', 'ordered_at')
    list_filter = ('payment_method', 'payment_status', 'order_status', 'ordered_at')
    search_fields = ('order_number', 'user__username', 'product__name', 'payment_reference')
    ordering = ('-ordered_at',)
    readonly_fields = ('ordered_at',)
    list_editable = ('order_status',)
    list_select_related = ('user', 'product')
    list_per_page = 25
    actions = ('mark_processing', 'mark_shipped', 'mark_delivered')
    
    fieldsets = (
        ("Order Info", {
            "fields": ("order_number", "user", "product", "quantity", "total_amount")
        }),
        ("Delivery Details", {
            "fields": ("address", "city", "zip_code")
        }),
        ("Payment", {
            "fields": ("payment_method", "payment_status", "payment_reference")
        }),
        ("Fulfillment", {
            "fields": ("order_status",)
        }),
        ("Timestamps", {
            "fields": ("ordered_at",)
        }),
    )

    @admin.action(description="Mark selected orders as Processing")
    def mark_processing(self, request, queryset):
        queryset.update(order_status=Order.OrderStatus.PROCESSING)

    @admin.action(description="Mark selected orders as Shipped")
    def mark_shipped(self, request, queryset):
        queryset.update(order_status=Order.OrderStatus.SHIPPED)

    @admin.action(description="Mark selected orders as Delivered")
    def mark_delivered(self, request, queryset):
        queryset.update(order_status=Order.OrderStatus.DELIVERED)

    def get_readonly_fields(self, request, obj=None):
        readonly = list(super().get_readonly_fields(request, obj))
        if not request.user.is_superuser:
            readonly.extend([
                'order_number', 'user', 'product', 'quantity', 'total_amount',
                'address', 'city', 'zip_code', 'payment_method', 'payment_status',
                'payment_reference',
            ])
        return readonly

    def has_delete_permission(self, request, obj=None):
        return request.user.is_superuser


admin.site.unregister(User)


@admin.register(User)
class UserAdmin(BaseUserAdmin, ModelAdmin):
    list_display = ('username', 'email', 'is_staff', 'is_active', 'customer_orders', 'customer_spend')
    search_fields = ('username', 'email', 'first_name', 'last_name')
    list_filter = ('is_staff', 'is_active', 'is_superuser')
    ordering = ('-date_joined',)
    readonly_fields = ('customer_order_history',)

    fieldsets = BaseUserAdmin.fieldsets + (
        ("HAVENLYNE Customer Insights", {
            "fields": ("customer_order_history",),
        }),
    )

    def customer_orders(self, obj):
        return Order.objects.filter(user=obj).values('order_number').distinct().count()
    customer_orders.short_description = "Orders"

    def customer_spend(self, obj):
        orders = Order.objects.filter(user=obj).select_related('product')
        total = sum((order.product.price or 0) * order.quantity for order in orders)
        return f"Rs. {total:,.2f}"
    customer_spend.short_description = "Spend"

    def customer_order_history(self, obj):
        orders = Order.objects.filter(user=obj).select_related('product').order_by('-ordered_at')[:8]
        if not orders:
            return "No purchases yet."
        rows = [
            f"<li><strong>{order.order_number}</strong> - {order.product.name} x{order.quantity} - {order.get_order_status_display()} / {order.get_payment_status_display()}</li>"
            for order in orders
        ]
        return mark_safe("<ul>" + "".join(rows) + "</ul>")
    customer_order_history.short_description = "Purchase history"

    def has_module_permission(self, request):
        return request.user.is_superuser

    def has_view_permission(self, request, obj=None):
        return request.user.is_superuser


    
