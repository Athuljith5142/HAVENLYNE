from .models import Cart


def cart_state(request):
    if not request.user.is_authenticated:
        return {"cart_items_json": [], "cart_total_quantity": 0}

    cart, _ = Cart.objects.get_or_create(user=request.user)
    cart_items = list(cart.items.select_related("product"))

    serialized_items = [
        {
            "id": str(item.product_id),
            "name": item.product.name,
            "price": float(item.product.price),
            "quantity": item.quantity,
            "image": item.product.image.url if item.product.image else "",
        }
        for item in cart_items
    ]

    return {
        "cart_items_json": serialized_items,
        "cart_total_quantity": sum(item["quantity"] for item in serialized_items),
    }
