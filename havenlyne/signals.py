
from django.db.models.signals import post_delete
from django.dispatch import receiver
from django.core.mail import send_mail
from .models import Order
from django.conf import settings

@receiver(post_delete, sender=Order)
def send_order_cancellation_email(sender, instance, **kwargs):
    user_email = instance.user.email
    if user_email:
        subject = "Your Order Has Been Cancelled"
        message = (
            f"Hello {instance.user.username},\n\n"
            f"Your order for '{instance.product.name}' (Quantity: {instance.quantity}) "
            f"has been cancelled by our team.\n\n"
            f"If you have any questions, feel free to contact us.\n\n"
            f"Thank you,\nThe Havenlyne Team"
        )

        send_mail(
            subject,
            message,
            settings.DEFAULT_FROM_EMAIL,
            [user_email],
            fail_silently=False,
        )


from django.db.models.signals import post_save


# @receiver(post_save, sender=Order)
# def reduce_stock(sender, instance, created, **kwargs):
#     if created:
#         product = instance.product
#         if product.stock >= instance.quantity:
#             product.stock -= instance.quantity
#             product.save()
#         else:
#             raise ValueError("Not enough stock available.")
