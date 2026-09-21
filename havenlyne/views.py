from django.shortcuts import render, redirect, get_object_or_404
from django.http import HttpResponse, JsonResponse
from django.contrib.auth.models import User
from django.contrib import messages
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.decorators import login_required
from django.views.decorators.cache import cache_control
from django.views.decorators.csrf import csrf_exempt
from django.core.mail import send_mail
from django.core.mail import EmailMultiAlternatives
from django.conf import settings
from django.urls import reverse
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_encode, urlsafe_base64_decode
from django.contrib.auth.tokens import default_token_generator
from django.template.loader import render_to_string
from .models import Product, Profile
import uuid
from django.contrib.auth.decorators import login_required
from decimal import Decimal
from .models import Cart,CartItem,Order
from .models import ContactMessage
import requests
import hmac
import hashlib
import json
from collections import OrderedDict

def _decimal_to_float(value):
    if isinstance(value, Decimal):
        return float(value)
    return value


def _decimal_to_str(value):
    if isinstance(value, Decimal):
        return format(value, ".2f")
    return str(value)


def _build_absolute_url(request, path):
    if request:
        return request.build_absolute_uri(path)
    return f"http://127.0.0.1:8000{path}"


def _media_or_static_url(request, image_field=None, static_path="images/profile.webp"):
    if image_field:
        try:
            return _build_absolute_url(request, image_field.url)
        except Exception:
            pass
    return _build_absolute_url(request, settings.STATIC_URL + static_path)


def send_verification_email(user, request=None):
    try:
        uid = urlsafe_base64_encode(force_bytes(user.pk))
        token = default_token_generator.make_token(user)
        verify_path = reverse("verify_email", kwargs={"uidb64": uid, "token": token})
        verify_url = _build_absolute_url(request, verify_path)

        subject = "Verify Your HAVENLYNE Account"
        message = (
            f"Hello {user.first_name or user.username},\n\n"
            f"Welcome to HAVENLYNE.\n\n"
            f"Please verify your email by clicking the secure link below:\n"
            f"{verify_url}\n\n"
            f"If you did not create this account, you can safely ignore this email.\n\n"
            f"Warm regards,\n"
            f"The HAVENLYNE Team"
        )

        send_mail(subject, message, settings.DEFAULT_FROM_EMAIL, [user.email], fail_silently=False)
        return True
    except Exception as exc:
        print(f"[ERROR] Failed to send verification email to {user.email}: {exc}")
        return False


def verify(request, token):
    try:
        profile = Profile.objects.select_related("user").get(email_token=token)
    except Profile.DoesNotExist:
        messages.error(request, "Invalid or expired verification link.")
        return redirect("index_html")

    profile.is_verified = True
    profile.email_token = ""
    profile.save(update_fields=["is_verified", "email_token"])
    profile.user.is_active = True
    profile.user.save(update_fields=["is_active"])
    messages.success(request, "Your email has been verified successfully! You can now log in.")
    return redirect("index_html")


def verify_email(request, uidb64, token):
    try:
        uid = force_str(urlsafe_base64_decode(uidb64))
        user = User.objects.get(pk=uid)
    except (TypeError, ValueError, OverflowError, User.DoesNotExist):
        user = None

    if user is None or not default_token_generator.check_token(user, token):
        messages.error(request, "Invalid or expired verification link.")
        return redirect("index_html")

    user.is_active = True
    user.save(update_fields=["is_active"])
    Profile.objects.filter(user=user).update(is_verified=True, email_token="")
    messages.success(request, "Your email has been verified successfully! You can now log in.")
    return redirect("index_html")

def landing(request):
    return render(request, 'havenlyne/index.html')


def _get_user_cart(user):
    cart, _ = Cart.objects.get_or_create(user=user)
    return cart


def _build_cart_context(user):
    cart = _get_user_cart(user)
    cart_items = list(cart.items.select_related("product"))
    subtotal = sum(item.total_price() for item in cart_items)
    shipping = Decimal("100.00") if cart_items else Decimal("0.00")
    tax = subtotal * Decimal("0.18")
    total = subtotal + shipping + tax
    return {
        "cart": cart,
        "cart_items": cart_items,
        "subtotal": subtotal,
        "shipping": shipping,
        "tax": tax,
        "total": total,
    }


def _cart_payload(cart):
    cart_items = list(cart.items.select_related("product"))
    return {
        "cart_count": sum(item.quantity for item in cart_items),
        "subtotal": float(sum(item.total_price() for item in cart_items)),
        "items": [
            {
                "id": str(item.product_id),
                "name": item.product.name,
                "price": float(item.product.price),
                "quantity": item.quantity,
                "image": item.product.image.url if item.product.image else "",
            }
            for item in cart_items
        ],
    }


def _generate_order_number():
    return f"HVN-{uuid.uuid4().hex[:10].upper()}"


def _prepare_order_summary(request, order_number, cart_items, total, checkout_data, created_orders):
    return {
        "order_number": order_number,
        "items": [
            {
                "name": item.product.name,
                "quantity": item.quantity,
                "price": _decimal_to_str(item.product.price),
                "line_total": _decimal_to_str(item.total_price()),
                "image_url": _media_or_static_url(request, item.product.image),
            }
            for item in cart_items
        ],
        "total": _decimal_to_str(total),
        "email": checkout_data["email"],
        "name": f'{checkout_data["first_name"]} {checkout_data["last_name"]}'.strip(),
        "shipping_address": f'{checkout_data["address"]}, {checkout_data["city"]} - {checkout_data["zip_code"]}',
        "payment_status": created_orders[0].get_payment_status_display() if created_orders else "Pending",
    }


def _send_order_confirmation_email(request, checkout_data, order_summary):
    product_lines = "\n".join([
        f"- {item['name']} x{item['quantity']} (Rs. {item['line_total']})"
        for item in order_summary["items"]
    ])
    subject = f"Order Confirmation - {order_summary['order_number']}"
    text_message = f"""
Hello {checkout_data["first_name"]},

Thank you for shopping with HAVENLYNE.

Your order {order_summary["order_number"]} has been placed successfully.

Items:
{product_lines}

Total Amount: Rs. {order_summary["total"]}
Shipping Address: {order_summary["shipping_address"]}

Estimated delivery: 4-7 business days.

We will send you another update when your order is shipped.

Warm regards,
HAVENLYNE Team
"""
    html_message = render_to_string(
        "havenlyne/emails/order_confirmation.html",
        {
            "order_summary": order_summary,
            "customer_name": checkout_data["first_name"] or checkout_data["email"],
            "brand_home_url": _build_absolute_url(request, reverse("home_html")),
            "logo_text": "HAVENLYNE",
            "logo_url": _build_absolute_url(request, settings.STATIC_URL + "images/logo.jpg"),
        },
    )
    email = EmailMultiAlternatives(
        subject,
        text_message,
        settings.DEFAULT_FROM_EMAIL,
        [checkout_data["email"]],
    )
    email.attach_alternative(html_message, "text/html")
    email.send(fail_silently=False)


def _place_order(request, cart_context, checkout_data):
    cart_items = cart_context["cart_items"]
    total = cart_context["total"]
    order_number = _generate_order_number()
    payment_status = Order.PaymentStatus.PAID if checkout_data["payment_method"] != "cod" else Order.PaymentStatus.PENDING
    payment_reference = checkout_data.get("payment_reference", "")
    created_orders = []

    for item in cart_items:
        product = item.product
        if product.stock < item.quantity:
            messages.error(request, f"Not enough stock for {product.name}. Only {product.stock} left.")
            return None

        order = Order.objects.create(
            order_number=order_number,
            user=request.user,
            product=product,
            quantity=item.quantity,
            address=checkout_data["address"],
            city=checkout_data["city"],
            zip_code=checkout_data["zip_code"],
            payment_method=checkout_data["payment_method"],
            payment_status=payment_status,
            payment_reference=payment_reference,
            total_amount=total,
        )
        created_orders.append(order)

        product.stock -= item.quantity
        product.save(update_fields=["stock"])

    order_summary = _prepare_order_summary(
        request, order_number, cart_items, total, checkout_data, created_orders
    )
    _send_order_confirmation_email(request, checkout_data, order_summary)
    request.session["last_order_summary"] = order_summary
    cart_context["cart"].items.all().delete()
    return True


def _verify_razorpay_signature(order_id, payment_id, signature):
    secret = settings.RAZORPAY_KEY_SECRET
    generated_signature = hmac.new(
        secret.encode(),
        f"{order_id}|{payment_id}".encode(),
        hashlib.sha256,
    ).hexdigest()
    return hmac.compare_digest(generated_signature, signature)

def user_login(request):
    if request.method == 'POST':
        email = request.POST.get('email', '').strip().lower()
        password = request.POST.get('password')
        user = authenticate(request, username=email, password=password)
        if user is not None:
            # authenticate() returns only active users, so reaching this branch
            # means Django has accepted the credentials and it is safe to create
            # the server-side session.
            login(request, user)
            messages.success(request, 'Login successful!')
            return redirect('home_html')

        # Django deliberately rejects inactive users in authenticate(). Report
        # that case separately without ever creating an authenticated session.
        if User.objects.filter(username=email, is_active=False).exists():
            messages.warning(request, 'Account not verified. Please check your email for the verification link.')
        else:
            messages.error(request, 'Invalid email or password.')
        return redirect('index_html')
    return redirect('index_html')

def signup(request):
    if request.method == "POST":
        full_name = request.POST.get('name')
        email = request.POST.get('email', '').strip().lower()
        password = request.POST.get('password')
        if User.objects.filter(username=email).exists():
            messages.error(request, 'An account with this email already exists!')
            return redirect('index_html')
        try:
            myuser = User.objects.create_user(username=email, email=email, password=password)
            myuser.first_name = full_name
            myuser.is_active = not settings.REQUIRE_EMAIL_VERIFICATION
            myuser.save()
            profile = Profile.objects.create(
                user=myuser,
                email_token="",
                is_verified=not settings.REQUIRE_EMAIL_VERIFICATION,
            )
            if settings.REQUIRE_EMAIL_VERIFICATION and send_verification_email(myuser, request):
                messages.info(request, 'Account created successfully! Please check your email to verify your account before logging in.')
            elif settings.REQUIRE_EMAIL_VERIFICATION:
                messages.error(request, 'Account created, but email failed to send. Please contact support.')
            else:
                profile.is_verified = True
                profile.save(update_fields=['is_verified'])
                messages.success(request, 'Account created successfully. You can now log in immediately.')
            return redirect('index_html')
        except Exception as e:
            messages.error(request, f'An error occurred during signup: {e}')
            return redirect('index_html')
    return redirect('home_html')

@login_required 
@cache_control(no_cache=True, must_revalidate=True, no_store=True)
def home(request):
    featured_products = Product.objects.order_by("-created_at")[:4]
    return render(request, 'havenlyne/home.html', {"featured_products": featured_products})

# @login_required 
# @cache_control(no_cache=True, must_revalidate=True, no_store=True)
# def product(request):
#     products = Product.objects.all() 
#     new = {
#         'products': products 
#     }
#     return render(request, 'havenlyne/product.html',new)

@login_required 
@cache_control(no_cache=True, must_revalidate=True, no_store=True)
def product1(request):
    return render(request, 'havenlyne/product1.html')
@login_required 
@cache_control(no_cache=True, must_revalidate=True, no_store=True)
def product2(request):
    return render(request, 'havenlyne/product2.html')
@login_required 
@cache_control(no_cache=True, must_revalidate=True, no_store=True)
def product3(request):
    return render(request, 'havenlyne/product3.html')
@login_required 
@cache_control(no_cache=True, must_revalidate=True, no_store=True)
def product4(request):
    return render(request, 'havenlyne/product4.html')
@login_required 
@cache_control(no_cache=True, must_revalidate=True, no_store=True)
def product5(request):
    return render(request, 'havenlyne/product5.html')
@login_required 
@cache_control(no_cache=True, must_revalidate=True, no_store=True)
def product6(request):
    return render(request, 'havenlyne/product6.html')
@login_required 
@cache_control(no_cache=True, must_revalidate=True, no_store=True)
def product7(request):
    return render(request, 'havenlyne/product7.html')
@login_required 
@cache_control(no_cache=True, must_revalidate=True, no_store=True)
def product8(request):
    return render(request, 'havenlyne/product8.html')
@login_required 
@cache_control(no_cache=True, must_revalidate=True, no_store=True)
def product9(request):
    return render(request, 'havenlyne/product9.html')

@login_required 
@cache_control(no_cache=True, must_revalidate=True, no_store=True)
def product_view(request, id):
    product = Product.objects.get(pk=id)
    return render(request, 'havenlyne/product_view.html', {'product':product})

# @login_required 
# @cache_control(no_cache=True, must_revalidate=True, no_store=True)
# def checkout(request):
#     return render(request, 'havenlyne/checkout.html')

@login_required 
@cache_control(no_cache=True, must_revalidate=True, no_store=True)
def ai(request):
    return render(request, 'havenlyne/ai.html', {'products': Product.objects.all()})


@login_required
@csrf_exempt
def ai_recommendations(request):
    if request.method != "POST":
        return JsonResponse({"error": "Invalid method."}, status=405)

    if not settings.GEMINI_API_KEY:
        return JsonResponse({"error": "AI recommendations are not configured."}, status=500)

    try:
        payload = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON payload."}, status=400)

    image_data = payload.get("image")
    product_names = payload.get("products", [])

    if not image_data or not isinstance(product_names, list) or not product_names:
        return JsonResponse({"error": "Image and product list are required."}, status=400)

    prompt = (
        "Based on the style and color palette of the room in the image, "
        f"recommend four different items from this list: {', '.join(product_names)}. "
        "Do not explain your choices. Just respond with a comma-separated list of the item names."
    )

    model_names = [
        "gemini-2.5-flash",
        "gemini-2.5-flash-lite",
        "gemini-2.5-pro",
        "gemini-pro-latest",
    ]
    base_url = "https://generativelanguage.googleapis.com/v1beta/models"
    headers = {"Content-Type": "application/json"}
    request_body = {
        "contents": [
            {
                "parts": [
                    {"text": prompt},
                    {
                        "inline_data": {
                            "mime_type": "image/jpeg",
                            "data": image_data,
                        }
                    },
                ]
            }
        ]
    }

    last_error = None

    for model_name in model_names:
        try:
            response = requests.post(
                f"{base_url}/{model_name}:generateContent",
                params={"key": settings.GEMINI_API_KEY},
                headers=headers,
                json=request_body,
                timeout=30,
            )
        except requests.RequestException as exc:
            last_error = str(exc)
            continue

        if response.ok:
            result = response.json()
            text = result.get("candidates", [{}])[0].get("content", {}).get("parts", [{}])[0].get("text", "")
            return JsonResponse({"text": text})

        if response.status_code not in {404, 429}:
            error_payload = response.json() if response.headers.get("Content-Type", "").startswith("application/json") else {}
            return JsonResponse(
                {
                    "error": error_payload.get("error", {}).get("message", "AI request failed.")
                },
                status=response.status_code,
            )

        last_error = response.text

    return JsonResponse({"error": last_error or "Unable to generate recommendations."}, status=502)
@login_required 
@cache_control(no_cache=True, must_revalidate=True, no_store=True)
def about(request):
    return render(request, 'havenlyne/about.html')

def logout_user(request):
    logout(request)
    messages.success(request, "You have been logged out successfully.")
    return redirect('index_html')



@login_required 
@cache_control(no_cache=True, must_revalidate=True, no_store=True)
def product(request):
    sort_option = request.GET.get('sort', 'default')  
    products = Product.objects.all()

    if sort_option == 'price-asc':
        products = products.order_by('price')
    elif sort_option == 'price-desc':
        products = products.order_by('-price')
    elif sort_option == 'name-asc':
        products = products.order_by('name')
    elif sort_option == 'name-desc':
        products = products.order_by('-name')

    context = {
        'products': products,
        'selected_sort': sort_option,
    }
    return render(request, 'havenlyne/product.html', context)


@login_required
def checkout(request):
    user = request.user
    cart_context = _build_cart_context(user)
    cart_items = cart_context["cart_items"]
    total = cart_context["total"]
    cart_context["razorpay_enabled"] = bool(settings.RAZORPAY_KEY_ID and settings.RAZORPAY_KEY_SECRET)
    cart_context["razorpay_key_id"] = settings.RAZORPAY_KEY_ID

    if not cart_items:
        messages.info(request, "Your cart is empty. Add a few products before checkout.")
        return redirect("product_html")

    if request.method == "POST":
        checkout_data = {
            "email": request.POST.get("email", "").strip(),
            "first_name": request.POST.get("first_name", "").strip(),
            "last_name": request.POST.get("last_name", "").strip(),
            "address": request.POST.get("address", "").strip(),
            "city": request.POST.get("city", "").strip(),
            "zip_code": request.POST.get("zip_code", "").strip(),
            "payment_method": request.POST.get("payment_method", "cod").strip(),
        }

        if not all(checkout_data.values()):
            messages.error(request, "Please complete all checkout fields before placing your order.")
            return render(request, "havenlyne/checkout.html", cart_context)

        if checkout_data["payment_method"] != "cod":
            order_id = request.POST.get("razorpay_order_id", "").strip()
            payment_id = request.POST.get("razorpay_payment_id", "").strip()
            signature = request.POST.get("razorpay_signature", "").strip()

            if not cart_context["razorpay_enabled"]:
                messages.error(request, "Online payment is not configured yet. Please use Cash on Delivery.")
                return render(request, "havenlyne/checkout.html", cart_context)

            if not all([order_id, payment_id, signature]) or not _verify_razorpay_signature(order_id, payment_id, signature):
                messages.error(request, "We could not verify your payment. Please try again.")
                return render(request, "havenlyne/checkout.html", cart_context)

            checkout_data["payment_reference"] = payment_id

        if _place_order(request, cart_context, checkout_data) is None:
            return redirect("cart")

        return redirect("thankyou_page")

    return render(request, "havenlyne/checkout.html", cart_context)



@login_required
def add_to_cart(request, product_id):
    product = get_object_or_404(Product, id=product_id)
    cart = _get_user_cart(request.user)
    cart_item, created = CartItem.objects.get_or_create(cart=cart, product=product)

    if not created:
        cart_item.quantity += 1  
        cart_item.save()
        messages.info(request, f"{product.name} quantity updated in your cart.")
    else:
        messages.success(request, f"{product.name} added to your cart!")

    if request.headers.get("x-requested-with") == "XMLHttpRequest":
        return JsonResponse({
            "status": "success",
            "message": f"{product.name} added to cart.",
            **_cart_payload(cart),
        })

    return redirect(request.META.get("HTTP_REFERER", "product_list"))

@login_required
def buy_now(request, product_id):
    product = get_object_or_404(Product, id=product_id)
    
    cart = _get_user_cart(request.user)

    cart_item, created = CartItem.objects.get_or_create(cart=cart, product=product)
    
    if not created:
        cart_item.quantity += 1
        cart_item.save()
    else:
        cart_item.quantity = 1
        cart_item.save()

    return redirect('checkout_html')

@login_required
def cart(request):
    cart_context = _build_cart_context(request.user)
    return render(request, 'havenlyne/cart.html', cart_context)


@login_required
def update_cart_item(request, product_id, change):
    product = get_object_or_404(Product, id=product_id)
    cart = _get_user_cart(request.user)
    cart_item = get_object_or_404(CartItem, cart=cart, product=product)

    cart_item.quantity += change
    if cart_item.quantity <= 0:
        cart_item.delete()
    else:
        if cart_item.quantity > product.stock:
            cart_item.quantity = product.stock
            messages.warning(request, f"{product.name} quantity limited to available stock.")
        cart_item.save()

    return redirect("cart")


@login_required
def increment_cart_item(request, product_id):
    return update_cart_item(request, product_id, 1)


@login_required
def decrement_cart_item(request, product_id):
    return update_cart_item(request, product_id, -1)


@login_required
def remove_from_cart(request, product_id):
    product = get_object_or_404(Product, id=product_id)
    cart = _get_user_cart(request.user)
    CartItem.objects.filter(cart=cart, product=product).delete()
    messages.info(request, f"{product.name} removed from your cart.")
    return redirect("cart")


@login_required
def orders(request):
    user_orders = Order.objects.filter(user=request.user).select_related("product").order_by("-ordered_at")
    grouped_orders = OrderedDict()

    for order in user_orders:
        group = grouped_orders.setdefault(
            order.order_number,
            {
                "order_number": order.order_number,
                "ordered_at": order.ordered_at,
                "payment_method": order.get_payment_method_display(),
                "payment_status": order.get_payment_status_display(),
                "order_status": order.get_order_status_display(),
                "total_amount": order.total_amount,
                "shipping_address": f"{order.address}, {order.city} - {order.zip_code}",
                "items": [],
            },
        )
        group["items"].append(
            {
                "name": order.product.name,
                "quantity": order.quantity,
                "price": order.product.price,
                "line_total": order.product.price * order.quantity,
                "image_url": order.product.image.url if order.product.image else None,
            }
        )

    return render(request, "havenlyne/orders.html", {"orders": list(grouped_orders.values())})


def contact_submit(request):
    if request.method == "POST":
        name = request.POST.get('name')
        email = request.POST.get('email')
        message = request.POST.get('message')

        ContactMessage.objects.create(name=name, email=email, message=message)
        send_mail(
            subject=f"Contact Form Message from {name}",
            message=message,
            from_email=email,
            recipient_list=[settings.DEFAULT_FROM_EMAIL],
            fail_silently=False,
        )

        messages.success(request, "Thank you for contacting us! We’ll get back to you soon.")
        return redirect('home_html') 

    return redirect('home_html')



@login_required
@csrf_exempt
def sync_cart(request):
    """Receive frontend cart (from localStorage) and sync to Django Cart model."""
    if request.method == "POST":
        try:
            data = json.loads(request.body)
            user = request.user
            cart = _get_user_cart(user)
            cart.items.all().delete()  

            for item in data:
                product_id = item.get("id")
                quantity = int(item.get("quantity", 1))
                product = get_object_or_404(Product, id=product_id)
                quantity = max(1, min(quantity, product.stock if product.stock else 1))
                CartItem.objects.create(cart=cart, product=product, quantity=quantity)

            return JsonResponse({"status": "success"})
        except Exception as e:
            print(f"Cart sync failed: {e}")
            return JsonResponse({"status": "error", "message": str(e)}, status=400)

    return JsonResponse({"status": "error", "message": "Invalid method"}, status=405)


@login_required
def update_profile(request):
    if request.method == "POST":
        profile = request.user.profile
        uploaded_image = request.FILES.get("profile_image")
        if uploaded_image:
            profile.image = uploaded_image
            profile.save(update_fields=["image"])
            messages.success(request, "Profile picture updated successfully.")
        else:
            messages.warning(request, "Choose an image before saving your profile picture.")

    return redirect(request.META.get("HTTP_REFERER", "home_html"))


@login_required
def create_razorpay_order(request):
    if request.method != "POST":
        return JsonResponse({"status": "error", "message": "Invalid method"}, status=405)

    cart_context = _build_cart_context(request.user)
    if not cart_context["cart_items"]:
        return JsonResponse({"status": "error", "message": "Your cart is empty."}, status=400)

    if not (settings.RAZORPAY_KEY_ID and settings.RAZORPAY_KEY_SECRET):
        return JsonResponse({"status": "error", "message": "Online payment is not configured."}, status=400)

    amount_paise = int(cart_context["total"] * 100)
    payload = {
        "amount": amount_paise,
        "currency": settings.RAZORPAY_CURRENCY,
        "receipt": f"havenlyne-{request.user.id}-{cart_context['cart'].id}",
        "notes": {
            "user_email": request.user.email,
        },
    }

    response = requests.post(
        "https://api.razorpay.com/v1/orders",
        auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET),
        json=payload,
        timeout=20,
    )

    if response.status_code >= 400:
        return JsonResponse({"status": "error", "message": "Unable to initiate online payment."}, status=400)

    order_data = response.json()
    return JsonResponse({
        "status": "success",
        "order_id": order_data["id"],
        "amount": order_data["amount"],
        "currency": order_data["currency"],
        "key": settings.RAZORPAY_KEY_ID,
        "name": "HAVENLYNE",
    })




def thankyou(request):
    order_summary = request.session.pop("last_order_summary", None)
    return render(request, "havenlyne/thankyou_page.html", {"order_summary": order_summary})
