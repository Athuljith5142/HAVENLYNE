from django.db import models
from django.contrib.auth.models import User
from unfold.admin import ModelAdmin
from django.utils.translation import gettext_lazy as _
import uuid
from decimal import Decimal
from unfold.admin import ModelAdmin
from django.core.validators import MinValueValidator

class Profile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE)
    image = models.ImageField(upload_to='profile_pics/', default='profile_pics/default.jpg')
    email_token = models.CharField(max_length=200, blank=True)
    verification_token = models.UUIDField(default=uuid.uuid4)
    is_verified = models.BooleanField(default=False)

    def __str__(self):
        return f'{self.user.username} Profile'
    

class Product(models.Model):
    class ProductStatus(models.TextChoices):
        IN_STOCK = "IN_STOCK", _("In Stock")
        LOW_STOCK = "LOW_STOCK", _("Low Stock")
        OUT_OF_STOCK = "OUT_OF_STOCK", _("Out of Stock")

    name = models.CharField(max_length=255)
    description = models.TextField()
    price = models.DecimalField(max_digits=10, decimal_places=2, validators=[MinValueValidator(0)])
    category = models.CharField(max_length=100)
    stock = models.PositiveIntegerField(default=10)
    sale = models.CharField(max_length=255)
    thumbnail2 = models.ImageField(upload_to='products/', null=True, blank=True)
    thumbnail3 =models.ImageField(upload_to='products/', null=True, blank=True)
    image = models.ImageField(upload_to='products/', null=True, blank=True) 
    description1=models.TextField()
    features1=models.CharField(max_length=255)
    features2=models.CharField(max_length=255)
    features3=models.CharField(max_length=255)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name
    
    @property
    def status(self):
        if self.stock == 0:
            return self.ProductStatus.OUT_OF_STOCK
        elif self.stock < 11:
            return self.ProductStatus.LOW_STOCK
        return self.ProductStatus.IN_STOCK
    

class Cart(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE)
    created_at = models.DateTimeField(auto_now_add=True)

    def total_price(self):
        return sum(item.total_price() for item in self.items.all())

    def __str__(self):
        return f"Cart - {self.user.username}"



class CartItem(models.Model):
    cart = models.ForeignKey(Cart, on_delete=models.CASCADE, related_name="items")
    product = models.ForeignKey(Product, on_delete=models.CASCADE)
    quantity = models.PositiveIntegerField(default=1)

    def total_price(self):
        try:
            return Decimal(self.product.price) * self.quantity
        except:
            return Decimal("0.00")




class ContactMessage(models.Model):
    name = models.CharField(max_length=200)
    email = models.EmailField()
    message = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name
    


class Order(models.Model):
    class PaymentStatus(models.TextChoices):
        PENDING = "pending", _("Pending")
        PAID = "paid", _("Paid")
        FAILED = "failed", _("Failed")

    class OrderStatus(models.TextChoices):
        PROCESSING = "processing", _("Processing")
        SHIPPED = "shipped", _("Shipped")
        DELIVERED = "delivered", _("Delivered")

    PAYMENT_METHODS = [
        ('upi', 'UPI'),
        ('netbanking', 'Net Banking'),
        ('card', 'Card'),
        ('cod', 'Cash on Delivery'),
    ]

    order_number = models.CharField(max_length=32, db_index=True, default="", blank=True)
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    product = models.ForeignKey(Product, on_delete=models.CASCADE)
    quantity = models.PositiveIntegerField(default=1)
    address = models.CharField(max_length=255)
    city = models.CharField(max_length=100)
    zip_code = models.CharField(max_length=20)
    payment_method = models.CharField(max_length=20, choices=PAYMENT_METHODS)
    payment_status = models.CharField(max_length=20, choices=PaymentStatus.choices, default=PaymentStatus.PENDING)
    order_status = models.CharField(max_length=20, choices=OrderStatus.choices, default=OrderStatus.PROCESSING)
    payment_reference = models.CharField(max_length=120, blank=True)
    total_amount = models.DecimalField(max_digits=10, decimal_places=2)
    ordered_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Order {self.order_number} - {self.user.username}"
    


    
