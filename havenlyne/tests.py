from django.contrib.auth.models import User
from django.test import TestCase
from django.urls import reverse


class AuthenticationFlowTests(TestCase):
    def test_active_user_login_creates_a_session_and_renders_account_controls(self):
        user = User.objects.create_user(
            username="member@example.com",
            email="member@example.com",
            password="correct-password",
            is_active=True,
        )

        response = self.client.post(
            reverse("login"),
            {"email": user.email, "password": "correct-password"},
        )

        self.assertRedirects(response, reverse("home_html"))
        self.assertEqual(str(user.pk), self.client.session.get("_auth_user_id"))

        home_response = self.client.get(reverse("home_html"))
        self.assertContains(home_response, "Logout")
        self.assertNotContains(home_response, "Login / Sign Up")

        product_response = self.client.get(reverse("product_html"))
        self.assertEqual(product_response.status_code, 200)

    def test_inactive_user_is_not_logged_in(self):
        User.objects.create_user(
            username="unverified@example.com",
            email="unverified@example.com",
            password="correct-password",
            is_active=False,
        )

        response = self.client.post(
            reverse("login"),
            {"email": "unverified@example.com", "password": "correct-password"},
        )

        self.assertRedirects(response, reverse("index_html"))
        self.assertNotIn("_auth_user_id", self.client.session)

    def test_logout_clears_the_django_session(self):
        user = User.objects.create_user(username="member@example.com", password="correct-password")
        self.client.force_login(user)

        response = self.client.get(reverse("logout"))

        self.assertRedirects(response, reverse("index_html"))
        self.assertNotIn("_auth_user_id", self.client.session)

    def test_signup_creates_a_django_user(self):
        response = self.client.post(
            reverse("signup"),
            {
                "name": "New Member",
                "email": "new-member@example.com",
                "password": "a-secure-password",
            },
        )

        self.assertRedirects(response, reverse("index_html"))
        self.assertTrue(User.objects.filter(username="new-member@example.com").exists())

    def test_password_reset_request_uses_the_confirmation_page(self):
        User.objects.create_user(
            username="member@example.com",
            email="member@example.com",
            password="correct-password",
        )

        response = self.client.post(reverse("reset_password"), {"email": "member@example.com"})

        self.assertRedirects(response, reverse("password_reset_done"))
        confirmation_response = self.client.get(reverse("password_reset_done"))
        self.assertContains(confirmation_response, "Check your email")
