from django.urls import path
from .import views
from django.conf import settings
from django.conf.urls.static import static 
from django.contrib.auth import views as auth_views



urlpatterns = [
    path('', views.landing),
    path('index.html', views.landing, name='index_html'),
    path('verify/<str:token>/', views.verify, name='verify_email_legacy'),
    path('verify-email/<uidb64>/<token>/', views.verify_email, name='verify_email'),
    path('login/', views.user_login, name='login'),
    path('signup.html', views.signup, name='signup'),
    path('home.html', views.home, name='home_html'),
    path('contact/submit/', views.contact_submit, name='contact_submit'),
    path('product.html', views.product, name='product_html'),
    path('product1.html', views.product1, name='product1_html'),
    path('product2.html', views.product2, name='product2_html'),
    path('product3.html', views.product3, name='product3_html'),
    path('product4.html', views.product4, name='product4_html'),
    path('product5.html', views.product5, name='product5_html'),
    path('product6.html', views.product6, name='product6_html'),
    path('product7.html', views.product7, name='product7_html'),
    path('product8.html', views.product8, name='product8_html'),
    path('product9.html', views.product9, name='product9_html'),
    path('checkout.html', views.checkout, name='checkout_html'),
    path('product/<int:id>', views.product_view),
    path('thankyou/', views.thankyou, name='thankyou_page'),
    path('ai.html', views.ai, name='ai_html'),
    path('about.html', views.about, name='about_html'),
    path('sync_cart/', views.sync_cart, name='sync_cart'),
    path('cart/', views.cart, name='cart'),
    path('cart/remove/<int:product_id>/', views.remove_from_cart, name='remove_from_cart'),
    path('cart/increase/<int:product_id>/', views.increment_cart_item, name='increment_cart_item'),
    path('cart/decrease/<int:product_id>/', views.decrement_cart_item, name='decrement_cart_item'),
    path('add-to-cart/<int:product_id>/', views.add_to_cart, name='add_to_cart'),
    path('buy-now/<int:product_id>/', views.buy_now, name='buy_now'),
    path('orders/', views.orders, name='orders'),
    path('profile/update/', views.update_profile, name='update_profile'),
    path('payments/razorpay/order/', views.create_razorpay_order, name='create_razorpay_order'),
    path('ai/recommend/', views.ai_recommendations, name='ai_recommendations'),

    path('logout/', views.logout_user, name='logout'),


path('reset_password/', 
         auth_views.PasswordResetView.as_view(
             template_name="havenlyne/password_reset_page.html",
             email_template_name="havenlyne/password_reset_email.html",
             subject_template_name="havenlyne/password_reset_subject.txt",
             success_url='/reset_password_sent/'
         ), 
         name="reset_password"),

    path('reset_password_sent/', 
         auth_views.PasswordResetDoneView.as_view(
             template_name="havenlyne/password_reset_sent_page.html"
         ), 
         name="password_reset_done"),

    path('reset/<uidb64>/<token>/', 
         auth_views.PasswordResetConfirmView.as_view(
             template_name="havenlyne/password_reset_form_page.html",
             success_url='/reset_password_complete/'
         ), 
         name="password_reset_confirm"),

    path('reset_password_complete/', 
         auth_views.PasswordResetCompleteView.as_view(
             template_name="havenlyne/password_reset_done_page.html"
         ), 
         name="password_reset_complete"),
]

if settings.DEBUG:
    urlpatterns += static(settings.STATIC_URL, document_root=settings.STATIC_ROOT)


# WhiteNoise serves collectstatic output under /static/. Product and profile
# uploads live under /media/, so they need their own route on Render as well.
# The repository's current product media is deployed with the application.
urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
